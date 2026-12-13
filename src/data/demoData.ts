import type {
  AssessmentAttempt,
  ChallengeSubmission,
  LearningRoadmap,
  ProjectSubmission,
  StudentProfile,
  UserAccount,
} from '../types';
import { computeSkillProfileFromEvidence } from '../utils/skillScoring';

export const DEMO_USER: UserAccount = {
  uid: 'demo-student-aarav',
  name: 'Aarav Sharma (Demo Sample)',
  email: 'demo.student@skillsight.example',
  educationLevel: 'Undergraduate',
  interests: ['Technology', 'Artificial Intelligence', 'Environment', 'Social Innovation'],
  role: 'student',
  onboardingCompleted: true,
  createdAt: '2026-10-01T09:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

export const DEMO_PROFILE: StudentProfile = {
  uid: 'demo-student-aarav',
  ageGroup: '18-22',
  classOrYear: '2nd Year B.Tech',
  branch: 'Computer Science & Engineering',
  country: 'India',
  minorConsentAccepted: true,
  openToTeamMatch: true,
  bio: 'Illustrative demo profile showing how SkillSight AI combines objective quizzes, practical challenges, and project evidence.',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

export const DEMO_ATTEMPTS: AssessmentAttempt[] = [
  {
    id: 'demo-att-1',
    studentId: 'demo-student-aarav',
    assessmentId: 'assess-logical-core',
    assessmentTitle: 'Logical Reasoning & Pattern Discovery',
    category: 'Logical Thinking',
    difficulty: 'Beginner',
    skillDimension: 'Logical Thinking',
    answers: { 'lt-1': 2, 'lt-2': 1, 'lt-3': 1, 'lt-4': 3, 'lt-5': 1, 'lt-6': 1, 'lt-7': 3, 'lt-8': 2 },
    score: 88,
    correctCount: 7,
    totalQuestions: 8,
    durationSeconds: 310,
    completedAt: '2026-11-28T11:20:00.000Z',
  },
  {
    id: 'demo-att-2',
    studentId: 'demo-student-aarav',
    assessmentId: 'assess-tech-foundations',
    assessmentTitle: 'Modern Technology & Engineering Foundations',
    category: 'Technology',
    difficulty: 'Intermediate',
    skillDimension: 'Technical Skills',
    answers: { 'tech-1': 1, 'tech-2': 1, 'tech-3': 1, 'tech-4': 2, 'tech-5': 1, 'tech-6': 1 },
    score: 75,
    correctCount: 6,
    totalQuestions: 8,
    durationSeconds: 420,
    completedAt: '2026-11-30T15:45:00.000Z',
  },
  {
    id: 'demo-att-3',
    studentId: 'demo-student-aarav',
    assessmentId: 'assess-analytical-metrics',
    assessmentTitle: 'Analytical Thinking & Data Diagnosis',
    category: 'Analytical Thinking',
    difficulty: 'Advanced',
    skillDimension: 'Analytical Thinking',
    answers: { 'at-1': 1, 'at-2': 1, 'at-4': 1, 'at-5': 1, 'at-6': 1 },
    score: 71,
    correctCount: 5,
    totalQuestions: 7,
    durationSeconds: 480,
    completedAt: '2026-12-03T16:10:00.000Z',
  },
];

export const DEMO_CHALLENGE_SUBMISSIONS: ChallengeSubmission[] = [
  {
    id: 'demo-sub-1',
    studentId: 'demo-student-aarav',
    challengeId: 'ch-creative-1',
    challengeTitle: 'Zero-Plastic Campus Canteen Redesign',
    category: 'Creative Thinking',
    primarySkill: 'Creativity',
    answer:
      'Replace disposable boxes with QR-tagged stainless steel containers using a ₹30 refundable student ID wallet deposit. Return bins at hostel exits trigger instant deposit refunds after automated dishwashing.',
    status: 'Evaluated',
    evaluation: {
      score: 84,
      confidence: 'High',
      insufficientEvidence: false,
      evidenceSummary:
        'Sample evaluation: Proposes a practical closed-loop container deposit tied to student IDs with strategically placed return points.',
      criteriaBreakdown: [
        { criterion: 'Originality', score: 21, maxPoints: 25, comment: 'ID-linked instant refund removes queue friction.' },
        { criterion: 'Practical Feasibility', score: 22, maxPoints: 25, comment: 'Low-cost QR stickers and existing canteen dishwashing.' },
        { criterion: 'Problem Understanding', score: 21, maxPoints: 25, comment: 'Addresses queue delays and convenience barriers.' },
        { criterion: 'Explanation', score: 20, maxPoints: 25, comment: 'Concise end-to-end flow.' },
      ],
      strengths: ['Strong behavioral incentive loop', 'Addresses return-station placement'],
      improvements: ['Estimate sanitation throughput during peak 1 PM lunch rush'],
      disclaimer: 'Illustrative demo dataset — not an active live evaluation.',
      evaluatedAt: '2026-12-02T09:30:00.000Z',
    },
    submittedAt: '2026-12-02T09:25:00.000Z',
    updatedAt: '2026-12-02T09:30:00.000Z',
  },
  {
    id: 'demo-sub-2',
    studentId: 'demo-student-aarav',
    challengeId: 'ch-comm-1',
    challengeTitle: 'Explain How HTTPS Protects Passwords to a Non-Technical Parent',
    category: 'Communication',
    primarySkill: 'Communication',
    answer:
      'Imagine sending a postcard versus a locked metal box where only the school office holds the matching key. HTTP is a postcard anyone along the route can read; HTTPS locks your password inside that box and checks the school’s verified stamp before sending.',
    status: 'Evaluated',
    evaluation: {
      score: 74,
      confidence: 'Moderate',
      insufficientEvidence: false,
      evidenceSummary: 'Sample evaluation: Effective postcard vs locked-box analogy avoiding technical jargon.',
      criteriaBreakdown: [
        { criterion: 'Clarity & Accessibility', score: 28, maxPoints: 35, comment: 'Friendly, plain-language analogy.' },
        { criterion: 'Accuracy of Analogy', score: 22, maxPoints: 30, comment: 'Covers encryption and verification clearly.' },
        { criterion: 'Audience Empathy', score: 14, maxPoints: 20, comment: 'Warm everyday framing.' },
        { criterion: 'Conciseness', score: 10, maxPoints: 15, comment: 'Could add one sentence on spotting fake URLs.' },
      ],
      strengths: ['Memorable everyday analogy', 'Zero jargon overload'],
      improvements: ['Mention checking the exact website domain name alongside the padlock'],
      disclaimer: 'Illustrative demo dataset — not an active live evaluation.',
      evaluatedAt: '2026-12-04T14:00:00.000Z',
    },
    submittedAt: '2026-12-04T13:55:00.000Z',
    updatedAt: '2026-12-04T14:00:00.000Z',
  },
];

export const DEMO_PROJECTS: ProjectSubmission[] = [
  {
    id: 'demo-proj-1',
    studentId: 'demo-student-aarav',
    mode: 'guided',
    guidedProjectId: 'gp-dataviz',
    title: 'Campus Borewell & Rainwater Telemetry Dashboard',
    description:
      'Built an interactive React + Recharts dashboard visualizing simulated daily borewell levels and rooftop rainwater harvesting storage across 4 hostel blocks, highlighting conservation targets before summer.',
    problemStatement: 'Hostel committees lack visibility into daily water consumption spikes until tanks run dry.',
    technologies: ['React', 'TypeScript', 'Recharts', 'Tailwind CSS'],
    githubUrl: 'https://github.com/example-demo/campus-water-dashboard',
    contribution: 'Designed data normalization utilities, built responsive charts, and added threshold alerts.',
    challengesFaced: 'Handling missing sensor days without breaking line-chart continuity.',
    status: 'Evaluated',
    evaluation: {
      score: 81,
      confidence: 'High',
      insufficientEvidence: false,
      evidenceSummary:
        'Sample evaluation: Well-scoped sustainability dashboard linking data visualization directly to hostel water decisions. External repo not executed.',
      criteriaBreakdown: [
        { criterion: 'Problem Understanding', score: 18, maxPoints: 20, comment: 'Clear campus conservation problem.' },
        { criterion: 'Functionality & Design', score: 21, maxPoints: 25, comment: 'Thresholds and multi-block comparison.' },
        { criterion: 'Creativity & Originality', score: 12, maxPoints: 15, comment: 'Practical rooftop capture overlay.' },
        { criterion: 'Technical Implementation & Feasibility', score: 19, maxPoints: 25, comment: 'Clean React + Recharts structure.' },
        { criterion: 'Individual Contribution & Reflection', score: 11, maxPoints: 15, comment: 'Honest note on missing-data handling.' },
      ],
      strengths: ['Strong real-world problem framing', 'Handled missing time-series values thoughtfully'],
      improvements: ['Add unit tests for threshold calculations and CSV export'],
      disclaimer: 'Illustrative demo dataset — external repository was not executed.',
      evaluatedAt: '2026-12-05T18:00:00.000Z',
    },
    createdAt: '2026-12-05T17:30:00.000Z',
    updatedAt: '2026-12-05T18:00:00.000Z',
  },
];

export const DEMO_SKILL_PROFILE = computeSkillProfileFromEvidence(
  DEMO_USER.uid,
  DEMO_ATTEMPTS,
  DEMO_CHALLENGE_SUBMISSIONS,
  DEMO_PROJECTS
);

export const DEMO_ROADMAP: LearningRoadmap = {
  studentId: DEMO_USER.uid,
  summary:
    'Illustrative demo roadmap based on strong Logical Thinking (88) and Creativity (84), while building deeper Communication and Problem Solving evidence.',
  updatedAt: '2026-12-06T09:00:00.000Z',
  recommendations: [
    {
      id: 'demo-rm-1',
      title: 'Practice Backend API Design & Validation',
      description: 'Strengthen Technical Skills by designing authenticated CRUD endpoints with schema validation.',
      skillTarget: 'Technical Skills',
      difficulty: 'Intermediate',
      estimatedHours: 5,
      projectIdea: 'Add persistent Firestore/API storage to the Campus Water Dashboard.',
      linkedGap: 'Move Technical Skills from Proficient toward Advanced through backend persistence.',
      status: 'Completed',
    },
    {
      id: 'demo-rm-2',
      title: 'Solve Hostel Greywater Recycling Challenge',
      description: 'Add direct Problem Solving evidence in practical environmental engineering.',
      skillTarget: 'Problem Solving',
      difficulty: 'Beginner',
      estimatedHours: 2,
      projectIdea: 'Draft a step-by-step filtration and garden reuse budget.',
      linkedGap: 'Increase multi-source evidence in real-world problem solving.',
      status: 'In Progress',
    },
    {
      id: 'demo-rm-3',
      title: 'Write Technical Case Study & Mentor Pitch',
      description: 'Improve Communication clarity by summarizing architecture trade-offs for non-technical stakeholders.',
      skillTarget: 'Communication',
      difficulty: 'Intermediate',
      estimatedHours: 3,
      projectIdea: 'Write a 1-page executive summary for your Campus Water project.',
      linkedGap: 'Raise Communication (74) through concise stakeholder pitches.',
      status: 'Not Started',
    },
    {
      id: 'demo-rm-4',
      title: 'Build Offline-First Field Prototype',
      description: 'Combine Analytical Thinking and Technical Skills in a resilient rural or climate project.',
      skillTarget: 'Analytical Thinking',
      difficulty: 'Advanced',
      estimatedHours: 10,
      projectIdea: 'Smart City Waste Bin Fill-Level & Routing Prototype.',
      linkedGap: 'Apply statistical thresholding and routing algorithms to real constraints.',
      status: 'Not Started',
    },
  ],
};
