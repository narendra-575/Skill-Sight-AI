import { GoogleGenAI, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const EVALUATION_DISCLAIMER =
  'AI-assisted evaluation based solely on submitted evidence. It reflects demonstrated performance on this task rather than permanent ability.';

const FAIRNESS_SYSTEM_RULES = `You are an objective, evidence-based educational skill evaluator for SkillSight AI.
Strict evaluation principles:
1. Base every score strictly on concrete evidence inside the student's submission.
2. Do NOT award high scores simply because an answer is long, verbose, or polished.
3. Do NOT equate English grammar fluency with intelligence or technical competence; do not penalize spelling/grammar on non-communication tasks.
4. If the submission is empty, off-topic, placeholder text (e.g., "asdf", "test", "idk"), or lacks reasoning/implementation details, set insufficientEvidence=true, score<=25, confidence="Low", and explicitly explain what evidence is missing.
5. Never claim to have executed external GitHub repositories when only a URL and description were provided; evaluate the stated design, problem understanding, architecture, and evidence provided.
6. Never claim this evaluation measures a student's permanent or complete talent.`;

const evaluationResponseSchema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER, description: 'Overall score from 0 to 100 matching sum/weighted rubric criteria.' },
    confidence: { type: Type.STRING, enum: ['Low', 'Moderate', 'High'] },
    insufficientEvidence: { type: Type.BOOLEAN },
    evidenceSummary: { type: Type.STRING, description: 'Concise summary of concrete evidence observed in the submission.' },
    criteriaBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterion: { type: Type.STRING },
          score: { type: Type.NUMBER },
          maxPoints: { type: Type.NUMBER },
          comment: { type: Type.STRING },
        },
        required: ['criterion', 'score', 'maxPoints', 'comment'],
      },
    },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['score', 'confidence', 'insufficientEvidence', 'evidenceSummary', 'criteriaBreakdown', 'strengths', 'improvements'],
};

async function runWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function normalizeEvaluation(raw: Record<string, unknown>) {
  const scoreNum = typeof raw.score === 'number' ? Math.max(0, Math.min(100, Math.round(raw.score))) : 0;
  const confidence = raw.confidence === 'High' || raw.confidence === 'Moderate' ? raw.confidence : 'Low';
  const insufficientEvidence = Boolean(raw.insufficientEvidence);
  const evidenceSummary = typeof raw.evidenceSummary === 'string' && raw.evidenceSummary.trim()
    ? raw.evidenceSummary.trim().slice(0, 1200)
    : 'Evaluation completed from submitted materials.';
  const criteriaBreakdown = Array.isArray(raw.criteriaBreakdown)
    ? raw.criteriaBreakdown.slice(0, 8).map((item: Record<string, unknown>) => ({
        criterion: String(item.criterion || 'Criterion').slice(0, 100),
        score: typeof item.score === 'number' ? Math.max(0, item.score) : 0,
        maxPoints: typeof item.maxPoints === 'number' ? Math.max(1, item.maxPoints) : 25,
        comment: String(item.comment || '').slice(0, 400),
      }))
    : [];
  const strengths = Array.isArray(raw.strengths)
    ? raw.strengths.slice(0, 5).map((s) => String(s).slice(0, 250))
    : [];
  const improvements = Array.isArray(raw.improvements)
    ? raw.improvements.slice(0, 5).map((s) => String(s).slice(0, 250))
    : [];

  return {
    score: scoreNum,
    confidence,
    insufficientEvidence,
    evidenceSummary,
    criteriaBreakdown,
    strengths,
    improvements,
    disclaimer: EVALUATION_DISCLAIMER,
    evaluatedAt: new Date().toISOString(),
  };
}

export async function evaluateOpenEndedAnswer(input: {
  questionPrompt: string;
  category: string;
  educationLevel: string;
  studentAnswer: string;
}) {
  const trimmed = input.studentAnswer.trim();
  if (trimmed.length < 10) {
    return {
      score: 0,
      confidence: 'Low' as const,
      insufficientEvidence: true,
      evidenceSummary: 'Response is too brief to evaluate reasoning or subject understanding.',
      criteriaBreakdown: [
        { criterion: 'Reasoning Depth', score: 0, maxPoints: 50, comment: 'No substantive reasoning provided.' },
        { criterion: 'Clarity & Relevance', score: 0, maxPoints: 50, comment: 'Answer needs concrete explanation.' },
      ],
      strengths: [],
      improvements: ['Provide a clear, step-by-step explanation addressing the core problem.'],
      disclaimer: EVALUATION_DISCLAIMER,
      evaluatedAt: new Date().toISOString(),
    };
  }

  const ai = getAiClient();
  const prompt = `Evaluate this open-ended student assessment response.
Category: ${input.category}
Education Level: ${input.educationLevel}
Prompt: ${input.questionPrompt}
Student Response:
"""
${trimmed.slice(0, 6000)}
"""
Rubric (100 points total):
- Problem Understanding (30 points)
- Reasoning & Evidence (40 points)
- Feasibility / Accuracy (30 points)`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: evaluationResponseSchema,
      },
    })
  );

  const parsed = JSON.parse((result.text || '{}').trim()) as Record<string, unknown>;
  return normalizeEvaluation(parsed);
}

export async function evaluatePracticalChallenge(input: {
  title: string;
  category: string;
  difficulty: string;
  instructions: string;
  expectedOutput: string;
  rubric: Array<{ criterion: string; maxPoints: number; description: string }>;
  educationLevel: string;
  answer: string;
  attachmentName?: string;
}) {
  const trimmed = input.answer.trim();
  if (trimmed.length < 20) {
    return {
      score: 0,
      confidence: 'Low' as const,
      insufficientEvidence: true,
      evidenceSummary: 'Submitted solution lacks enough detail to apply the challenge rubric.',
      criteriaBreakdown: input.rubric.map((r) => ({
        criterion: r.criterion,
        score: 0,
        maxPoints: r.maxPoints,
        comment: 'Insufficient detail submitted.',
      })),
      strengths: [],
      improvements: ['Elaborate on your approach, concrete steps, and expected outcome before re-submitting.'],
      disclaimer: EVALUATION_DISCLAIMER,
      evaluatedAt: new Date().toISOString(),
    };
  }

  const ai = getAiClient();
  const rubricText = input.rubric
    .map((r) => `- ${r.criterion} (${r.maxPoints} pts): ${r.description}`)
    .join('\n');

  const prompt = `Evaluate this practical challenge submission strictly against the rubric.
Challenge Title: ${input.title}
Category: ${input.category}
Difficulty: ${input.difficulty}
Student Education Level: ${input.educationLevel}
Instructions: ${input.instructions}
Expected Output: ${input.expectedOutput}
Attachment Provided: ${input.attachmentName || 'None'}

Rubric:
${rubricText}

Student Submission:
"""
${trimmed.slice(0, 12000)}
"""`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: evaluationResponseSchema,
      },
    })
  );

  const parsed = JSON.parse((result.text || '{}').trim()) as Record<string, unknown>;
  return normalizeEvaluation(parsed);
}

export async function evaluateProjectSubmission(input: {
  mode: 'existing' | 'guided';
  title: string;
  description: string;
  problemStatement?: string;
  technologies: string[];
  githubUrl?: string;
  contribution?: string;
  challengesFaced?: string;
  fileUrls?: string[];
  educationLevel: string;
}) {
  if (input.description.trim().length < 25) {
    return {
      score: 0,
      confidence: 'Low' as const,
      insufficientEvidence: true,
      evidenceSummary: 'Project description is too brief to verify problem understanding or implementation.',
      criteriaBreakdown: [
        { criterion: 'Problem Understanding', score: 0, maxPoints: 20, comment: 'Insufficient explanation.' },
        { criterion: 'Functionality & Design', score: 0, maxPoints: 25, comment: 'Insufficient evidence.' },
        { criterion: 'Creativity', score: 0, maxPoints: 15, comment: 'Insufficient evidence.' },
        { criterion: 'Technical Implementation', score: 0, maxPoints: 25, comment: 'Insufficient evidence.' },
        { criterion: 'Individual Contribution & Feasibility', score: 0, maxPoints: 15, comment: 'Insufficient evidence.' },
      ],
      strengths: [],
      improvements: ['Describe the problem solved, architecture, your exact contributions, and technical trade-offs.'],
      disclaimer: EVALUATION_DISCLAIMER,
      evaluatedAt: new Date().toISOString(),
    };
  }

  const ai = getAiClient();
  const prompt = `Evaluate this student project submission based strictly on the provided metadata, architecture explanation, and supporting links/files.
IMPORTANT: You have NOT executed the external GitHub code; explicitly assess only what is documented and evidenced here.

Submission Mode: ${input.mode === 'guided' ? 'Guided Mini-Project' : 'Existing Project'}
Student Education Level: ${input.educationLevel}
Title: ${input.title}
Problem Being Solved: ${input.problemStatement || 'Not specified'}
Description: ${input.description.slice(0, 7000)}
Technologies Used: ${input.technologies.join(', ') || 'None specified'}
GitHub URL Provided: ${input.githubUrl || 'None'}
Individual Contribution: ${input.contribution || 'Not specified'}
Challenges Faced: ${input.challengesFaced || 'Not specified'}
Uploaded Supporting Evidence Files: ${(input.fileUrls || []).length} file(s)

Rubric (100 points total):
- Problem Understanding (20 points)
- Functionality & Design (25 points)
- Creativity & Originality (15 points)
- Technical Implementation & Feasibility (25 points)
- Individual Contribution & Reflection (15 points)`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: evaluationResponseSchema,
      },
    })
  );

  const parsed = JSON.parse((result.text || '{}').trim()) as Record<string, unknown>;
  return normalizeEvaluation(parsed);
}

export async function generateSkillProfile(input: {
  studentName: string;
  educationLevel: string;
  interests: string[];
  skillSummaries: Array<{
    label: string;
    score: number | null;
    level: string;
    evidenceCount: number;
    evidenceItems: string[];
  }>;
}) {
  const ai = getAiClient();
  const prompt = `Synthesize a clear, encouraging, evidence-based skill profile summary for a student.
Student: ${input.studentName} (${input.educationLevel})
Interests: ${input.interests.join(', ') || 'General'}
Demonstrated Skill Data (only include skills with evidence; mark null scores as Not Assessed):
${JSON.stringify(input.skillSummaries, null, 2)}

Rules:
- Never label the student as "talented" or "untalented".
- Emphasize that skills reflect current demonstrated performance and grow with practice.
- Suggest concrete next activities per skill.`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallSummary: { type: Type.STRING },
            skillGuidance: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  recommendedNextActivity: { type: Type.STRING },
                },
                required: ['label', 'strengths', 'improvements', 'recommendedNextActivity'],
              },
            },
          },
          required: ['overallSummary', 'skillGuidance'],
        },
      },
    })
  );

  return JSON.parse((result.text || '{}').trim()) as {
    overallSummary: string;
    skillGuidance: Array<{
      label: string;
      strengths: string[];
      improvements: string[];
      recommendedNextActivity: string;
    }>;
  };
}

export async function generateLearningRoadmap(input: {
  studentName: string;
  educationLevel: string;
  interests: string[];
  skillSummaries: Array<{
    label: string;
    score: number | null;
    level: string;
    evidenceCount: number;
  }>;
  completedProjectsCount: number;
}) {
  const ai = getAiClient();
  const prompt = `Create a personalized, progressive 5-step learning roadmap for this student.
Student: ${input.studentName}
Education Level: ${input.educationLevel}
Interests: ${input.interests.join(', ') || 'Technology, Problem Solving'}
Completed Projects: ${input.completedProjectsCount}
Current Skill Snapshot:
${JSON.stringify(input.skillSummaries, null, 2)}

Requirements:
- Link every recommendation directly to an identified skill gap, unassessed skill, or student interest.
- Sequence steps progressively from foundational to applied mini-projects.
- Keep descriptions concrete, practical, and realistic for a ${input.educationLevel} student.`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  skillTarget: {
                    type: Type.STRING,
                    enum: [
                      'Logical Thinking',
                      'Problem Solving',
                      'Creativity',
                      'Technical Skills',
                      'Communication',
                      'Analytical Thinking',
                    ],
                  },
                  difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
                  estimatedHours: { type: Type.NUMBER },
                  projectIdea: { type: Type.STRING },
                  linkedGap: { type: Type.STRING },
                },
                required: [
                  'id',
                  'title',
                  'description',
                  'skillTarget',
                  'difficulty',
                  'estimatedHours',
                  'projectIdea',
                  'linkedGap',
                ],
              },
            },
          },
          required: ['summary', 'recommendations'],
        },
      },
    })
  );

  const parsed = JSON.parse((result.text || '{}').trim()) as {
    summary?: string;
    recommendations?: Array<Record<string, unknown>>;
  };

  return {
    summary: String(parsed.summary || 'Personalized progression roadmap based on your current evidence.'),
    recommendations: (parsed.recommendations || []).slice(0, 6).map((item, idx) => ({
      id: `rm_${Date.now()}_${idx}`,
      title: String(item.title || `Milestone ${idx + 1}`).slice(0, 140),
      description: String(item.description || '').slice(0, 600),
      skillTarget: String(item.skillTarget || 'Problem Solving'),
      difficulty: (item.difficulty === 'Intermediate' || item.difficulty === 'Advanced' ? item.difficulty : 'Beginner') as
        | 'Beginner'
        | 'Intermediate'
        | 'Advanced',
      estimatedHours: typeof item.estimatedHours === 'number' ? Math.max(1, Math.min(40, item.estimatedHours)) : 4,
      projectIdea: String(item.projectIdea || '').slice(0, 300),
      linkedGap: String(item.linkedGap || 'Skill practice').slice(0, 200),
      status: 'Not Started' as const,
    })),
  };
}

export async function recommendChallenges(input: {
  educationLevel: string;
  interests: string[];
  weakestSkills: string[];
  availableChallenges: Array<{ id: string; title: string; category: string; difficulty: string; primarySkill: string }>;
}) {
  const ai = getAiClient();
  const prompt = `Select the top 3 most helpful challenges from the available list for this student.
Education Level: ${input.educationLevel}
Interests: ${input.interests.join(', ')}
Skills needing evidence or practice: ${input.weakestSkills.join(', ')}
Available Challenges:
${JSON.stringify(input.availableChallenges)}`;

  const result = await runWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: FAIRNESS_SYSTEM_RULES,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  challengeId: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['challengeId', 'reason'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    })
  );

  return JSON.parse((result.text || '{}').trim()) as {
    recommendations: Array<{ challengeId: string; reason: string }>;
  };
}
