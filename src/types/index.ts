export type EducationLevel = 'School' | 'Undergraduate' | 'Postgraduate' | 'Other';

export type AgeGroup = 'Under 13' | '13-17' | '18-22' | '23+';

export type UserRole = 'student' | 'admin';

export type SkillDimensionKey =
  | 'logicalThinking'
  | 'problemSolving'
  | 'creativity'
  | 'technicalSkills'
  | 'communication'
  | 'analyticalThinking';

export type SkillDimensionLabel =
  | 'Logical Thinking'
  | 'Problem Solving'
  | 'Creativity'
  | 'Technical Skills'
  | 'Communication'
  | 'Analytical Thinking';

export type SkillLevel = 'Not Assessed' | 'Emerging' | 'Developing' | 'Proficient' | 'Advanced';

export type AssessmentCategory =
  | 'Logical Thinking'
  | 'Mathematics'
  | 'Science'
  | 'Technology'
  | 'Critical Thinking'
  | 'Analytical Thinking';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ChallengeCategory =
  | 'Logical Problem Solving'
  | 'Creative Thinking'
  | 'Technical Skills'
  | 'Communication'
  | 'Real-World Problem Solving';

export type SubmissionStatus = 'Draft' | 'Submitted' | 'Under Evaluation' | 'Evaluated';

export type RoadmapItemStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  educationLevel: EducationLevel;
  interests: string[];
  role: UserRole;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  uid: string;
  ageGroup: AgeGroup;
  classOrYear: string;
  branch: string;
  country: string;
  minorConsentAccepted: boolean;
  guardianEmail?: string;
  openToTeamMatch: boolean;
  bio?: string;
  updatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  category: AssessmentCategory;
  difficulty: DifficultyLevel;
  educationLevels: EducationLevel[];
  isOpenEndedFollowUp?: boolean;
}

export interface Assessment {
  id: string;
  title: string;
  category: AssessmentCategory;
  difficulty: DifficultyLevel;
  educationLevels: EducationLevel[];
  description: string;
  durationMinutes: number;
  questions: AssessmentQuestion[];
  source?: 'curated' | 'firestore';
}

export interface AssessmentAttempt {
  id: string;
  studentId: string;
  assessmentId: string;
  assessmentTitle: string;
  category: AssessmentCategory;
  difficulty: DifficultyLevel;
  skillDimension: SkillDimensionLabel;
  answers: Record<string, number>;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
}

export interface RubricCriterion {
  criterion: string;
  maxPoints: number;
  description: string;
}

export interface PracticalChallenge {
  id: string;
  title: string;
  category: ChallengeCategory;
  difficulty: DifficultyLevel;
  description: string;
  instructions: string;
  expectedOutput: string;
  timeEstimate: string;
  primarySkill: SkillDimensionLabel;
  rubric: RubricCriterion[];
  source?: 'curated' | 'firestore';
}

export interface EvaluationCriteriaBreakdown {
  criterion: string;
  score: number;
  maxPoints: number;
  comment: string;
}

export interface AIEvaluationResult {
  score: number;
  confidence: 'Low' | 'Moderate' | 'High';
  insufficientEvidence: boolean;
  evidenceSummary: string;
  criteriaBreakdown: EvaluationCriteriaBreakdown[];
  strengths: string[];
  improvements: string[];
  secondarySkillImpacts?: Partial<Record<SkillDimensionKey, number>>;
  disclaimer: string;
  evaluatedAt: string;
}

export interface ChallengeSubmission {
  id: string;
  studentId: string;
  challengeId: string;
  challengeTitle: string;
  category: ChallengeCategory;
  primarySkill: SkillDimensionLabel;
  answer: string;
  attachmentName?: string;
  attachmentUrl?: string;
  status: SubmissionStatus;
  evaluation?: AIEvaluationResult;
  submittedAt: string;
  updatedAt: string;
}

export interface GuidedProjectTemplate {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  objective: string;
  problemStatement: string;
  instructions: string[];
  requirements: string[];
  submissionFormat: string;
  rubric: RubricCriterion[];
  primarySkills: SkillDimensionLabel[];
  coverImage?: string;
}

export interface ProjectSubmission {
  id: string;
  studentId: string;
  mode: 'existing' | 'guided';
  guidedProjectId?: string;
  title: string;
  description: string;
  problemStatement?: string;
  technologies: string[];
  githubUrl?: string;
  contribution?: string;
  challengesFaced?: string;
  fileUrls?: string[];
  status: SubmissionStatus;
  evaluation?: AIEvaluationResult;
  createdAt: string;
  updatedAt: string;
}

export interface SkillDimensionSummary {
  key: SkillDimensionKey;
  label: SkillDimensionLabel;
  score: number | null;
  level: SkillLevel;
  evidenceCount: number;
  breakdown: {
    assessments: number | null;
    challenges: number | null;
    projects: number | null;
  };
  evidenceItems: string[];
  strengths: string[];
  improvements: string[];
  recommendedNextActivity: string;
}

export interface SkillProfile {
  studentId: string;
  skills: Record<SkillDimensionKey, SkillDimensionSummary>;
  overallSummary: string;
  evidenceCount: number;
  updatedAt: string;
}

export interface RoadmapRecommendation {
  id: string;
  title: string;
  description: string;
  skillTarget: SkillDimensionLabel;
  difficulty: DifficultyLevel;
  estimatedHours: number;
  projectIdea: string;
  status: RoadmapItemStatus;
  linkedGap: string;
}

export interface LearningRoadmap {
  studentId: string;
  recommendations: RoadmapRecommendation[];
  summary: string;
  updatedAt: string;
}

export interface Opportunity {
  id: string;
  title: string;
  category: 'Hackathon' | 'Competition' | 'Learning Program' | 'Internship' | 'Team Collaboration';
  organization: string;
  description: string;
  eligibility: string;
  requiredSkills: SkillDimensionLabel[];
  educationLevels: EducationLevel[];
  sourceUrl: string;
  verifiedStatus: 'Sample' | 'Verified';
  deadlineLabel?: string;
  source?: 'curated' | 'firestore';
}

export interface TeamOptIn {
  studentId: string;
  displayLabel: string;
  educationLevel: EducationLevel;
  topSkills: SkillDimensionLabel[];
  interests: string[];
  lookingFor: string;
  updatedAt: string;
}
