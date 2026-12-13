import type {
  AssessmentAttempt,
  ChallengeSubmission,
  ProjectSubmission,
  SkillDimensionKey,
  SkillDimensionLabel,
  SkillDimensionSummary,
  SkillLevel,
  SkillProfile,
} from '../types';

export const SKILL_DIMENSIONS: Array<{ key: SkillDimensionKey; label: SkillDimensionLabel; nextActivity: string }> = [
  {
    key: 'logicalThinking',
    label: 'Logical Thinking',
    nextActivity: 'Complete a Logical Thinking assessment or solve a sequence reasoning challenge.',
  },
  {
    key: 'problemSolving',
    label: 'Problem Solving',
    nextActivity: 'Tackle a Real-World Problem Solving challenge with constraints and trade-offs.',
  },
  {
    key: 'creativity',
    label: 'Creativity',
    nextActivity: 'Submit an original sustainability or campus design proposal in Practical Challenges.',
  },
  {
    key: 'technicalSkills',
    label: 'Technical Skills',
    nextActivity: 'Complete a coding challenge or submit a guided mini-project with technical documentation.',
  },
  {
    key: 'communication',
    label: 'Communication',
    nextActivity: 'Explain a complex concept clearly in a Communication practical challenge.',
  },
  {
    key: 'analyticalThinking',
    label: 'Analytical Thinking',
    nextActivity: 'Take an Analytical Thinking or Mathematics assessment and review the evidence breakdown.',
  },
];

export function scoreToLevel(score: number | null): SkillLevel {
  if (score === null) return 'Not Assessed';
  if (score < 50) return 'Emerging';
  if (score < 70) return 'Developing';
  if (score < 85) return 'Proficient';
  return 'Advanced';
}

function categoryToDimension(category: string): SkillDimensionKey {
  switch (category) {
    case 'Logical Thinking':
    case 'Logical Problem Solving':
      return 'logicalThinking';
    case 'Mathematics':
    case 'Science':
    case 'Analytical Thinking':
    case 'Critical Thinking':
      return 'analyticalThinking';
    case 'Technology':
    case 'Technical Skills':
      return 'technicalSkills';
    case 'Creative Thinking':
      return 'creativity';
    case 'Communication':
      return 'communication';
    case 'Real-World Problem Solving':
      return 'problemSolving';
    default:
      return 'problemSolving';
  }
}

export function computeSkillProfileFromEvidence(
  studentId: string,
  attempts: AssessmentAttempt[],
  challengeSubmissions: ChallengeSubmission[],
  projects: ProjectSubmission[]
): SkillProfile {
  const evaluatedChallenges = challengeSubmissions.filter((s) => s.status === 'Evaluated' && s.evaluation);
  const evaluatedProjects = projects.filter((p) => p.status === 'Evaluated' && p.evaluation);

  const skills = {} as Record<SkillDimensionKey, SkillDimensionSummary>;
  let totalEvidence = 0;

  for (const dim of SKILL_DIMENSIONS) {
    const dimAttempts = attempts.filter(
      (a) => a.skillDimension === dim.label || categoryToDimension(a.category) === dim.key
    );
    const dimChallenges = evaluatedChallenges.filter(
      (c) => c.primarySkill === dim.label || categoryToDimension(c.category) === dim.key
    );

    // Projects contribute across Problem Solving, Technical Skills, Creativity, Analytical Thinking, and Communication
    const dimProjects = evaluatedProjects.filter((p) => {
      if (dim.key === 'problemSolving' || dim.key === 'technicalSkills') return true;
      if (dim.key === 'creativity' && (p.evaluation?.criteriaBreakdown.some((c) => c.criterion.toLowerCase().includes('creativ')) || p.mode === 'existing')) {
        return true;
      }
      if (dim.key === 'analyticalThinking' && p.technologies.length > 0) return true;
      if (dim.key === 'communication' && (p.description.length > 150 || Boolean(p.contribution))) return true;
      return false;
    });

    const assessmentAvg =
      dimAttempts.length > 0
        ? Math.round(dimAttempts.reduce((sum, a) => sum + a.score, 0) / dimAttempts.length)
        : null;

    const challengeAvg =
      dimChallenges.length > 0
        ? Math.round(
            dimChallenges.reduce((sum, c) => sum + (c.evaluation?.score || 0), 0) / dimChallenges.length
          )
        : null;

    const projectAvg =
      dimProjects.length > 0
        ? Math.round(
            dimProjects.reduce((sum, p) => sum + (p.evaluation?.score || 0), 0) / dimProjects.length
          )
        : null;

    // Weighted scoring rule: 25% Assessments, 35% Challenges, 40% Projects (only over assessed portions!)
    let weightedSum = 0;
    let weightTotal = 0;
    if (assessmentAvg !== null) {
      weightedSum += assessmentAvg * 0.25;
      weightTotal += 0.25;
    }
    if (challengeAvg !== null) {
      weightedSum += challengeAvg * 0.35;
      weightTotal += 0.35;
    }
    if (projectAvg !== null) {
      weightedSum += projectAvg * 0.4;
      weightTotal += 0.4;
    }

    const combinedScore = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : null;
    const evidenceCount = dimAttempts.length + dimChallenges.length + dimProjects.length;
    totalEvidence += evidenceCount;

    const evidenceItems: string[] = [
      ...dimAttempts.map((a) => `Assessment: ${a.assessmentTitle} (${a.score}%)`),
      ...dimChallenges.map((c) => `Challenge: ${c.challengeTitle} (${c.evaluation?.score ?? 0}/100)`),
      ...dimProjects.map((p) => `Project: ${p.title} (${p.evaluation?.score ?? 0}/100)`),
    ];

    const strengths = Array.from(
      new Set([
        ...dimChallenges.flatMap((c) => c.evaluation?.strengths || []),
        ...dimProjects.flatMap((p) => p.evaluation?.strengths || []),
      ])
    ).slice(0, 3);

    const improvements = Array.from(
      new Set([
        ...dimChallenges.flatMap((c) => c.evaluation?.improvements || []),
        ...dimProjects.flatMap((p) => p.evaluation?.improvements || []),
      ])
    ).slice(0, 3);

    skills[dim.key] = {
      key: dim.key,
      label: dim.label,
      score: combinedScore,
      level: scoreToLevel(combinedScore),
      evidenceCount,
      breakdown: {
        assessments: assessmentAvg,
        challenges: challengeAvg,
        projects: projectAvg,
      },
      evidenceItems: evidenceItems.slice(0, 6),
      strengths:
        strengths.length > 0
          ? strengths
          : assessmentAvg !== null
            ? [`Completed ${dimAttempts.length} objective knowledge check(s) in this dimension.`]
            : [],
      improvements:
        improvements.length > 0
          ? improvements
          : combinedScore === null
            ? ['No evidence recorded yet. Complete an assessment or practical task to build reliability.']
            : ['Add a practical challenge or project artifact to strengthen multi-source evidence.'],
      recommendedNextActivity: dim.nextActivity,
    };
  }

  const assessedSkills = Object.values(skills).filter((s) => s.score !== null);
  const overallSummary =
    assessedSkills.length === 0
      ? 'No evaluations recorded yet. Complete your first knowledge assessment or practical challenge to establish your baseline skill profile.'
      : `Profile built from ${attempts.length} assessment(s), ${evaluatedChallenges.length} practical challenge(s), and ${evaluatedProjects.length} evaluated project(s). Demonstrated strengths can continue growing through targeted practice.`;

  return {
    studentId,
    skills,
    overallSummary,
    evidenceCount: totalEvidence,
    updatedAt: new Date().toISOString(),
  };
}
