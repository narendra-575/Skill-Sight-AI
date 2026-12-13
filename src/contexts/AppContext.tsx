import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useToast } from '../components/Toast';
import { CURATED_ASSESSMENTS } from '../data/assessmentsData';
import { CURATED_CHALLENGES, CURATED_OPPORTUNITIES } from '../data/challengesData';
import {
  DEMO_ATTEMPTS,
  DEMO_CHALLENGE_SUBMISSIONS,
  DEMO_PROFILE,
  DEMO_PROJECTS,
  DEMO_ROADMAP,
  DEMO_SKILL_PROFILE,
  DEMO_USER,
} from '../data/demoData';
import { callAiApi, callBackendApi, getLocalAuthToken, setLocalAuthToken } from '../lib/api';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
  testConnection,
} from '../lib/firebase';
import type {
  AIEvaluationResult,
  AgeGroup,
  Assessment,
  AssessmentAttempt,
  ChallengeSubmission,
  EducationLevel,
  LearningRoadmap,
  Opportunity,
  PracticalChallenge,
  ProjectSubmission,
  RoadmapItemStatus,
  SkillProfile,
  StudentProfile,
  TeamOptIn,
  UserAccount,
} from '../types';
import { computeSkillProfileFromEvidence, SKILL_DIMENSIONS } from '../utils/skillScoring';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  educationLevel: EducationLevel;
  ageGroup: AgeGroup;
  classOrYear: string;
  branch: string;
  country: string;
  interests: string[];
  minorConsentAccepted: boolean;
  guardianEmail?: string;
}

export interface OnboardingInput {
  name: string;
  educationLevel: EducationLevel;
  ageGroup: AgeGroup;
  classOrYear: string;
  branch: string;
  country: string;
  interests: string[];
  minorConsentAccepted: boolean;
  guardianEmail?: string;
  bio?: string;
}

interface AppContextValue {
  authReady: boolean;
  dataLoading: boolean;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isAdmin: boolean;
  userAccount: UserAccount | null;
  studentProfile: StudentProfile | null;
  assessments: Assessment[];
  attempts: AssessmentAttempt[];
  challenges: PracticalChallenge[];
  challengeSubmissions: ChallengeSubmission[];
  projects: ProjectSubmission[];
  skillProfile: SkillProfile | null;
  roadmap: LearningRoadmap | null;
  opportunities: Opportunity[];
  teamOptIns: TeamOptIn[];
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (input: RegisterInput) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  saveOnboarding: (input: OnboardingInput) => Promise<void>;
  updateProfileInfo: (input: Partial<OnboardingInput> & { openToTeamMatch?: boolean; lookingFor?: string }) => Promise<void>;
  submitAssessmentAttempt: (payload: {
    assessment: Assessment;
    answers: Record<string, number>;
    durationSeconds: number;
  }) => Promise<AssessmentAttempt>;
  saveChallengeDraft: (challenge: PracticalChallenge, answer: string, existingId?: string) => Promise<void>;
  submitChallengeForEvaluation: (payload: {
    challenge: PracticalChallenge;
    answer: string;
    file?: File | null;
    existingId?: string;
  }) => Promise<ChallengeSubmission>;
  saveProjectDraft: (payload: {
    id?: string;
    mode: 'existing' | 'guided';
    guidedProjectId?: string;
    title: string;
    description: string;
    problemStatement: string;
    technologies: string[];
    githubUrl: string;
    contribution: string;
    challengesFaced: string;
  }) => Promise<void>;
  submitProjectForEvaluation: (payload: {
    id?: string;
    mode: 'existing' | 'guided';
    guidedProjectId?: string;
    title: string;
    description: string;
    problemStatement: string;
    technologies: string[];
    githubUrl: string;
    contribution: string;
    challengesFaced: string;
    files?: File[];
  }) => Promise<ProjectSubmission>;
  refreshSkillSynthesis: () => Promise<void>;
  generateRoadmap: () => Promise<void>;
  updateRoadmapItemStatus: (itemId: string, status: RoadmapItemStatus) => Promise<void>;
  saveAdminAssessment: (assessment: Assessment) => Promise<void>;
  deleteAdminAssessment: (id: string) => Promise<void>;
  saveAdminChallenge: (challenge: PracticalChallenge) => Promise<void>;
  deleteAdminChallenge: (id: string) => Promise<void>;
  saveAdminOpportunity: (opportunity: Opportunity) => Promise<void>;
  deleteAdminOpportunity: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>(CURATED_ASSESSMENTS);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [challenges, setChallenges] = useState<PracticalChallenge[]>(CURATED_CHALLENGES);
  const [challengeSubmissions, setChallengeSubmissions] = useState<ChallengeSubmission[]>([]);
  const [projects, setProjects] = useState<ProjectSubmission[]>([]);
  const [skillProfile, setSkillProfile] = useState<SkillProfile | null>(null);
  const [roadmap, setRoadmap] = useState<LearningRoadmap | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>(CURATED_OPPORTUNITIES);
  const [teamOptIns, setTeamOptIns] = useState<TeamOptIn[]>([]);

  useEffect(() => {
    testConnection();
  }, []);

  const syncSkillProfileToFirestore = useCallback(
    async (
      uid: string,
      nextAttempts: AssessmentAttempt[],
      nextSubs: ChallengeSubmission[],
      nextProjects: ProjectSubmission[],
      existingSynthesisSummary?: string
    ) => {
      const computed = computeSkillProfileFromEvidence(uid, nextAttempts, nextSubs, nextProjects);
      if (existingSynthesisSummary) {
        computed.overallSummary = existingSynthesisSummary;
      }
      setSkillProfile(computed);
      try {
        await setDoc(doc(db, 'skillProfiles', uid), {
          studentId: uid,
          skills: computed.skills,
          overallSummary: computed.overallSummary.slice(0, 2000),
          evidenceCount: computed.evidenceCount,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `skillProfiles/${uid}`);
      }
      return computed;
    },
    []
  );

  const loadAuthenticatedUserData = useCallback(
    async (user: FirebaseUser) => {
      setDataLoading(true);
      try {
        // 1. Check user & admin status
        let adminFlag =
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && user.emailVerified;
        if (!adminFlag) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            if (adminDoc.exists()) adminFlag = true;
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);

        // 2. Load or initialize userAccount
        const userRef = doc(db, 'users', user.uid);
        let loadedUser: UserAccount | null = null;
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const d = userSnap.data();
            loadedUser = {
              uid: d.uid,
              name: d.name,
              email: d.email,
              educationLevel: d.educationLevel,
              interests: Array.isArray(d.interests) ? d.interests : [],
              role: adminFlag ? 'admin' : d.role || 'student',
              onboardingCompleted: Boolean(d.onboardingCompleted),
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            };
          } else {
            const newAccount = {
              uid: user.uid,
              name: (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 120),
              email: (user.email || 'student@skillsight.app').slice(0, 180),
              educationLevel: 'Undergraduate' as EducationLevel,
              interests: [] as string[],
              role: adminFlag ? 'admin' : 'student',
              onboardingCompleted: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, newAccount);
            loadedUser = {
              ...newAccount,
              role: adminFlag ? 'admin' : 'student',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }
        setUserAccount(loadedUser);

        // 3. Load studentProfile
        try {
          const profSnap = await getDoc(doc(db, 'studentProfiles', user.uid));
          if (profSnap.exists()) {
            const p = profSnap.data();
            setStudentProfile({
              uid: p.uid,
              ageGroup: p.ageGroup,
              classOrYear: p.classOrYear || '',
              branch: p.branch || '',
              country: p.country || '',
              minorConsentAccepted: Boolean(p.minorConsentAccepted),
              guardianEmail: p.guardianEmail,
              openToTeamMatch: Boolean(p.openToTeamMatch),
              bio: p.bio,
              updatedAt: toIsoString(p.updatedAt),
            });
          } else {
            setStudentProfile(null);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `studentProfiles/${user.uid}`);
        }

        // 4. Load admin-managed assessments, challenges, opportunities merged with curated bank
        try {
          const [customAssessSnap, customChalSnap, customOppSnap] = await Promise.all([
            getDocs(query(collection(db, 'assessments'), limit(50))),
            getDocs(query(collection(db, 'challenges'), limit(50))),
            getDocs(query(collection(db, 'opportunities'), limit(50))),
          ]);

          const customAssessments: Assessment[] = customAssessSnap.docs.map((d) => ({
            ...(d.data() as Assessment),
            id: d.id,
            source: 'firestore',
          }));
          const customChallenges: PracticalChallenge[] = customChalSnap.docs.map((d) => ({
            ...(d.data() as PracticalChallenge),
            id: d.id,
            source: 'firestore',
          }));
          const customOpps: Opportunity[] = customOppSnap.docs.map((d) => ({
            ...(d.data() as Opportunity),
            id: d.id,
            source: 'firestore',
          }));

          setAssessments([
            ...customAssessments,
            ...CURATED_ASSESSMENTS.filter((ca) => !customAssessments.some((x) => x.id === ca.id)),
          ]);
          setChallenges([
            ...customChallenges,
            ...CURATED_CHALLENGES.filter((cc) => !customChallenges.some((x) => x.id === cc.id)),
          ]);
          setOpportunities([
            ...customOpps,
            ...CURATED_OPPORTUNITIES.filter((co) => !customOpps.some((x) => x.id === co.id)),
          ]);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'assessments|challenges|opportunities');
        }

        // 5. Load student attempts, challengeSubmissions, projects
        let loadedAttempts: AssessmentAttempt[] = [];
        let loadedSubs: ChallengeSubmission[] = [];
        let loadedProjects: ProjectSubmission[] = [];

        try {
          const attSnap = await getDocs(
            query(
              collection(db, 'assessmentAttempts'),
              where('studentId', '==', user.uid),
              orderBy('completedAt', 'desc'),
              limit(50)
            )
          );
          loadedAttempts = attSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              studentId: x.studentId,
              assessmentId: x.assessmentId,
              assessmentTitle: x.assessmentTitle,
              category: x.category,
              difficulty: x.difficulty,
              skillDimension: x.skillDimension,
              answers: x.answers || {},
              score: Number(x.score || 0),
              correctCount: Number(x.correctCount || 0),
              totalQuestions: Number(x.totalQuestions || 1),
              durationSeconds: Number(x.durationSeconds || 0),
              completedAt: toIsoString(x.completedAt),
            };
          });
        } catch {
          // Fallback without composite index if index not yet created
          const attSnap = await getDocs(
            query(collection(db, 'assessmentAttempts'), where('studentId', '==', user.uid), limit(50))
          );
          loadedAttempts = attSnap.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                studentId: x.studentId,
                assessmentId: x.assessmentId,
                assessmentTitle: x.assessmentTitle,
                category: x.category,
                difficulty: x.difficulty,
                skillDimension: x.skillDimension,
                answers: x.answers || {},
                score: Number(x.score || 0),
                correctCount: Number(x.correctCount || 0),
                totalQuestions: Number(x.totalQuestions || 1),
                durationSeconds: Number(x.durationSeconds || 0),
                completedAt: toIsoString(x.completedAt),
              };
            })
            .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
        }
        setAttempts(loadedAttempts);

        try {
          const subSnap = await getDocs(
            query(collection(db, 'challengeSubmissions'), where('studentId', '==', user.uid), limit(50))
          );
          loadedSubs = subSnap.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                studentId: x.studentId,
                challengeId: x.challengeId,
                challengeTitle: x.challengeTitle,
                category: x.category,
                primarySkill: x.primarySkill,
                answer: x.answer || '',
                attachmentName: x.attachmentName,
                attachmentUrl: x.attachmentUrl,
                status: x.status,
                evaluation: x.evaluation,
                submittedAt: toIsoString(x.submittedAt),
                updatedAt: toIsoString(x.updatedAt),
              } as ChallengeSubmission;
            })
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'challengeSubmissions');
        }
        setChallengeSubmissions(loadedSubs);

        try {
          const projSnap = await getDocs(
            query(collection(db, 'projects'), where('studentId', '==', user.uid), limit(50))
          );
          loadedProjects = projSnap.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                studentId: x.studentId,
                mode: x.mode,
                guidedProjectId: x.guidedProjectId,
                title: x.title,
                description: x.description,
                problemStatement: x.problemStatement,
                technologies: Array.isArray(x.technologies) ? x.technologies : [],
                githubUrl: x.githubUrl,
                contribution: x.contribution,
                challengesFaced: x.challengesFaced,
                fileUrls: Array.isArray(x.fileUrls) ? x.fileUrls : [],
                status: x.status,
                evaluation: x.evaluation,
                createdAt: toIsoString(x.createdAt),
                updatedAt: toIsoString(x.updatedAt),
              } as ProjectSubmission;
            })
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'projects');
        }
        setProjects(loadedProjects);

        // 6. Load skillProfile & roadmap
        try {
          const spSnap = await getDoc(doc(db, 'skillProfiles', user.uid));
          if (spSnap.exists()) {
            const sp = spSnap.data();
            const computed = computeSkillProfileFromEvidence(
              user.uid,
              loadedAttempts,
              loadedSubs,
              loadedProjects
            );
            if (sp.overallSummary && computed.evidenceCount > 0) {
              computed.overallSummary = sp.overallSummary;
            }
            setSkillProfile(computed);
          } else {
            setSkillProfile(
              computeSkillProfileFromEvidence(user.uid, loadedAttempts, loadedSubs, loadedProjects)
            );
          }
        } catch {
          setSkillProfile(
            computeSkillProfileFromEvidence(user.uid, loadedAttempts, loadedSubs, loadedProjects)
          );
        }

        try {
          const rmSnap = await getDoc(doc(db, 'learningRoadmaps', user.uid));
          if (rmSnap.exists()) {
            const rm = rmSnap.data();
            setRoadmap({
              studentId: rm.studentId,
              recommendations: Array.isArray(rm.recommendations) ? rm.recommendations : [],
              summary: rm.summary || '',
              updatedAt: toIsoString(rm.updatedAt),
            });
          } else {
            setRoadmap(null);
          }
        } catch {
          setRoadmap(null);
        }

        try {
          const optSnap = await getDocs(query(collection(db, 'teamOptIns'), limit(25)));
          setTeamOptIns(
            optSnap.docs.map((d) => {
              const t = d.data();
              return {
                studentId: t.studentId,
                displayLabel: t.displayLabel,
                educationLevel: t.educationLevel,
                topSkills: Array.isArray(t.topSkills) ? t.topSkills : [],
                interests: Array.isArray(t.interests) ? t.interests : [],
                lookingFor: t.lookingFor || '',
                updatedAt: toIsoString(t.updatedAt),
              };
            })
          );
        } catch {
          setTeamOptIns([]);
        }
      } finally {
        setDataLoading(false);
      }
    },
    []
  );

  const applyLocalWorkspace = useCallback(
    (data: {
      user?: UserAccount | null;
      studentProfile?: StudentProfile | null;
      attempts?: AssessmentAttempt[];
      challengeSubmissions?: ChallengeSubmission[];
      projects?: ProjectSubmission[];
      skillProfile?: SkillProfile | null;
      roadmap?: LearningRoadmap | null;
    }) => {
      const nextUser = data.user || null;
      setUserAccount(nextUser);
      setStudentProfile(data.studentProfile || null);
      const nextAttempts = Array.isArray(data.attempts) ? data.attempts : [];
      const nextSubs = Array.isArray(data.challengeSubmissions) ? data.challengeSubmissions : [];
      const nextProjects = Array.isArray(data.projects) ? data.projects : [];
      setAttempts(nextAttempts);
      setChallengeSubmissions(nextSubs);
      setProjects(nextProjects);
      if (data.skillProfile && nextUser) {
        const computed = computeSkillProfileFromEvidence(nextUser.uid, nextAttempts, nextSubs, nextProjects);
        if (data.skillProfile.overallSummary) {
          computed.overallSummary = data.skillProfile.overallSummary;
        }
        setSkillProfile(computed);
      } else if (nextUser) {
        setSkillProfile(computeSkillProfileFromEvidence(nextUser.uid, nextAttempts, nextSubs, nextProjects));
      } else {
        setSkillProfile(null);
      }
      setRoadmap(data.roadmap || null);
      setAssessments(CURATED_ASSESSMENTS);
      setChallenges(CURATED_CHALLENGES);
      setOpportunities(CURATED_OPPORTUNITIES);
      setIsAdmin(nextUser?.role === 'admin');
    },
    []
  );

  useEffect(() => {
    let active = true;
    const restoreLocalSession = async () => {
      const token = getLocalAuthToken();
      if (!token) return false;
      try {
        const data = await callBackendApi<{
          user: UserAccount;
          studentProfile: StudentProfile | null;
          attempts: AssessmentAttempt[];
          challengeSubmissions: ChallengeSubmission[];
          projects: ProjectSubmission[];
          skillProfile: SkillProfile | null;
          roadmap: LearningRoadmap | null;
        }>('/api/auth/me');
        if (active && data.user) {
          setIsDemoMode(false);
          applyLocalWorkspace(data);
          return true;
        }
      } catch {
        setLocalAuthToken(null);
      }
      return false;
    };

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setLocalAuthToken(null);
        setIsDemoMode(false);
        await loadAuthenticatedUserData(user);
      } else {
        const restored = await restoreLocalSession();
        if (!restored && !isDemoMode) {
          setUserAccount(null);
          setStudentProfile(null);
          setAttempts([]);
          setChallengeSubmissions([]);
          setProjects([]);
          setSkillProfile(null);
          setRoadmap(null);
          setIsAdmin(false);
        }
      }
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyLocalWorkspace, isDemoMode, loadAuthenticatedUserData]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setUserAccount(DEMO_USER);
    setStudentProfile(DEMO_PROFILE);
    setAttempts(DEMO_ATTEMPTS);
    setChallengeSubmissions(DEMO_CHALLENGE_SUBMISSIONS);
    setProjects(DEMO_PROJECTS);
    setSkillProfile(DEMO_SKILL_PROFILE);
    setRoadmap(DEMO_ROADMAP);
    setAssessments(CURATED_ASSESSMENTS);
    setChallenges(CURATED_CHALLENGES);
    setOpportunities(CURATED_OPPORTUNITIES);
    setIsAdmin(false);
    showToast('Demo Mode active — viewing illustrative sample student profile.', 'info');
  }, [showToast]);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    if (!firebaseUser) {
      setUserAccount(null);
      setStudentProfile(null);
      setAttempts([]);
      setChallengeSubmissions([]);
      setProjects([]);
      setSkillProfile(null);
      setRoadmap(null);
    }
  }, [firebaseUser]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
    setIsDemoMode(false);
  };

  const registerWithEmail = async (input: RegisterInput) => {
    const data = await callBackendApi<{
      token: string;
      user: UserAccount;
      studentProfile: StudentProfile;
    }>('/api/auth/register', {
      method: 'POST',
      authRequired: false,
      body: input,
    });
    setLocalAuthToken(data.token);
    setIsDemoMode(false);
    applyLocalWorkspace({
      user: data.user,
      studentProfile: data.studentProfile,
      attempts: [],
      challengeSubmissions: [],
      projects: [],
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    const data = await callBackendApi<{
      token: string;
      user: UserAccount;
      studentProfile: StudentProfile | null;
      attempts: AssessmentAttempt[];
      challengeSubmissions: ChallengeSubmission[];
      projects: ProjectSubmission[];
      skillProfile: SkillProfile | null;
      roadmap: LearningRoadmap | null;
    }>('/api/auth/login', {
      method: 'POST',
      authRequired: false,
      body: { email: email.trim(), password },
    });
    setLocalAuthToken(data.token);
    setIsDemoMode(false);
    applyLocalWorkspace(data);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    setLocalAuthToken(null);
    if (isDemoMode) {
      exitDemoMode();
      return;
    }
    setUserAccount(null);
    setStudentProfile(null);
    setAttempts([]);
    setChallengeSubmissions([]);
    setProjects([]);
    setSkillProfile(null);
    setRoadmap(null);
    setIsAdmin(false);
    if (firebaseUser) {
      await signOut(auth);
    }
  };

  const saveOnboarding = async (input: OnboardingInput) => {
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) return;
    if (!firebaseUser) {
      const updated = await callBackendApi<{ user: UserAccount; studentProfile: StudentProfile }>(
        '/api/data/profile',
        { method: 'PUT', body: input }
      );
      setUserAccount(updated.user);
      setStudentProfile(updated.studentProfile);
      showToast('Profile and interests saved.', 'success');
      return;
    }
    const uid = firebaseUser.uid;
    await updateDoc(doc(db, 'users', uid), {
      name: input.name.trim().slice(0, 120),
      educationLevel: input.educationLevel,
      interests: input.interests.slice(0, 15),
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
    const profPayload: Record<string, unknown> = {
      uid,
      ageGroup: input.ageGroup,
      classOrYear: input.classOrYear.trim().slice(0, 80),
      branch: input.branch.trim().slice(0, 120),
      country: input.country.trim().slice(0, 80),
      minorConsentAccepted: input.minorConsentAccepted,
      openToTeamMatch: false,
      bio: (input.bio || '').trim().slice(0, 800),
      updatedAt: serverTimestamp(),
    };
    if (input.guardianEmail?.trim()) {
      profPayload.guardianEmail = input.guardianEmail.trim().slice(0, 180);
    }
    await setDoc(doc(db, 'studentProfiles', uid), profPayload);
    await loadAuthenticatedUserData(firebaseUser);
    showToast('Profile and interests saved.', 'success');
  };

  const updateProfileInfo = async (
    input: Partial<OnboardingInput> & { openToTeamMatch?: boolean; lookingFor?: string }
  ) => {
    if (isDemoMode) {
      showToast('Demo Mode is read-only for profile edits. Sign in with your account to save changes.', 'info');
      return;
    }
    if (!userAccount) return;
    if (!firebaseUser) {
      const updated = await callBackendApi<{ user: UserAccount; studentProfile: StudentProfile }>(
        '/api/data/profile',
        {
          method: 'PUT',
          body: {
            ...studentProfile,
            ...userAccount,
            ...input,
          },
        }
      );
      setUserAccount(updated.user);
      setStudentProfile(updated.studentProfile);
      showToast('Profile settings updated.', 'success');
      return;
    }
    const uid = firebaseUser.uid;
    await updateDoc(doc(db, 'users', uid), {
      name: (input.name ?? userAccount.name).trim().slice(0, 120),
      educationLevel: input.educationLevel ?? userAccount.educationLevel,
      interests: (input.interests ?? userAccount.interests).slice(0, 15),
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });

    const nextOpenToTeam = input.openToTeamMatch ?? studentProfile?.openToTeamMatch ?? false;
    const profPayload: Record<string, unknown> = {
      uid,
      ageGroup: input.ageGroup ?? studentProfile?.ageGroup ?? '18-22',
      classOrYear: (input.classOrYear ?? studentProfile?.classOrYear ?? '').trim().slice(0, 80),
      branch: (input.branch ?? studentProfile?.branch ?? '').trim().slice(0, 120),
      country: (input.country ?? studentProfile?.country ?? '').trim().slice(0, 80),
      minorConsentAccepted: input.minorConsentAccepted ?? studentProfile?.minorConsentAccepted ?? true,
      openToTeamMatch: nextOpenToTeam,
      bio: (input.bio ?? studentProfile?.bio ?? '').trim().slice(0, 800),
      updatedAt: serverTimestamp(),
    };
    if ((input.guardianEmail ?? studentProfile?.guardianEmail)?.trim()) {
      profPayload.guardianEmail = (input.guardianEmail ?? studentProfile?.guardianEmail)!.trim().slice(0, 180);
    }
    await setDoc(doc(db, 'studentProfiles', uid), profPayload);

    if (nextOpenToTeam && skillProfile) {
      const topSkills = Object.values(skillProfile.skills)
        .filter((s) => s.score !== null)
        .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
        .slice(0, 3)
        .map((s) => s.label);
      const firstPart = (input.name ?? userAccount.name).split(' ')[0] || 'Student';
      await setDoc(doc(db, 'teamOptIns', uid), {
        studentId: uid,
        displayLabel: `${firstPart} (${(input.educationLevel ?? userAccount.educationLevel).slice(0, 12)})`.slice(0, 60),
        educationLevel: input.educationLevel ?? userAccount.educationLevel,
        topSkills: topSkills.length > 0 ? topSkills : ['Problem Solving'],
        interests: (input.interests ?? userAccount.interests).slice(0, 8),
        lookingFor: (input.lookingFor || 'Open to hackathon or mini-project teammates').slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } else if (!nextOpenToTeam) {
      try {
        await deleteDoc(doc(db, 'teamOptIns', uid));
      } catch {
        // Ignore if not present
      }
    }

    await loadAuthenticatedUserData(firebaseUser);
    showToast('Profile settings updated.', 'success');
  };

  const categoryToSkillLabel = (cat: Assessment['category']) => {
    switch (cat) {
      case 'Logical Thinking':
        return 'Logical Thinking' as const;
      case 'Technology':
        return 'Technical Skills' as const;
      case 'Mathematics':
      case 'Science':
      case 'Analytical Thinking':
      case 'Critical Thinking':
        return 'Analytical Thinking' as const;
      default:
        return 'Problem Solving' as const;
    }
  };

  const submitAssessmentAttempt = async (payload: {
    assessment: Assessment;
    answers: Record<string, number>;
    durationSeconds: number;
  }): Promise<AssessmentAttempt> => {
    const { assessment, answers, durationSeconds } = payload;
    let correctCount = 0;
    for (const q of assessment.questions) {
      if (answers[q.id] === q.correctIndex) correctCount++;
    }
    const totalQuestions = Math.max(1, assessment.questions.length);
    const score = Math.round((correctCount / totalQuestions) * 100);
    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const skillDimension = categoryToSkillLabel(assessment.category);

    const newAttempt: AssessmentAttempt = {
      id,
      studentId: isDemoMode ? DEMO_USER.uid : firebaseUser?.uid || 'anon',
      assessmentId: assessment.id,
      assessmentTitle: assessment.title,
      category: assessment.category,
      difficulty: assessment.difficulty,
      skillDimension,
      answers,
      score,
      correctCount,
      totalQuestions,
      durationSeconds,
      completedAt: new Date().toISOString(),
    };

    if (isDemoMode) {
      const nextAttempts = [newAttempt, ...attempts];
      setAttempts(nextAttempts);
      setSkillProfile(computeSkillProfileFromEvidence(DEMO_USER.uid, nextAttempts, challengeSubmissions, projects));
      showToast(`Demo check scored ${score}% (${correctCount}/${totalQuestions}).`, 'success');
      return newAttempt;
    }

    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) throw new Error('Sign in required to save assessment.');

    const nextAttempts = [newAttempt, ...attempts];
    if (!firebaseUser) {
      await callBackendApi('/api/data/attempts', { method: 'POST', body: { ...newAttempt, studentId: activeUid } });
      setAttempts(nextAttempts);
      const computed = computeSkillProfileFromEvidence(activeUid, nextAttempts, challengeSubmissions, projects);
      setSkillProfile(computed);
      await callBackendApi('/api/data/skill-profile', { method: 'PUT', body: computed });
      showToast(`Assessment saved! Score: ${score}%`, 'success');
      return newAttempt;
    }

    await setDoc(doc(db, 'assessmentAttempts', id), {
      ...newAttempt,
      studentId: firebaseUser.uid,
      completedAt: serverTimestamp(),
    });

    setAttempts(nextAttempts);
    await syncSkillProfileToFirestore(firebaseUser.uid, nextAttempts, challengeSubmissions, projects);
    showToast(`Assessment saved! Score: ${score}%`, 'success');
    return newAttempt;
  };

  const saveChallengeDraft = async (challenge: PracticalChallenge, answer: string, existingId?: string) => {
    if (isDemoMode) {
      showToast('Sign in with an account to save drafts to Firestore.', 'info');
      return;
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) throw new Error('Sign in required.');
    const id = existingId || `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    const updated: ChallengeSubmission = {
      id,
      studentId: activeUid,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      category: challenge.category,
      primarySkill: challenge.primarySkill,
      answer,
      status: 'Draft',
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    if (!firebaseUser) {
      await callBackendApi('/api/data/challenges', { method: 'POST', body: updated });
      setChallengeSubmissions((prev) => [updated, ...prev.filter((x) => x.id !== id)]);
      showToast('Challenge draft saved.', 'success');
      return;
    }

    if (existingId) {
      await updateDoc(doc(db, 'challengeSubmissions', existingId), {
        answer: answer.slice(0, 15000),
        status: 'Draft',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'challengeSubmissions', id), {
        id,
        studentId: firebaseUser.uid,
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        category: challenge.category,
        primarySkill: challenge.primarySkill,
        answer: answer.slice(0, 15000),
        status: 'Draft',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    setChallengeSubmissions((prev) => [updated, ...prev.filter((x) => x.id !== id)]);
    showToast('Challenge draft saved.', 'success');
  };

  const submitChallengeForEvaluation = async (payload: {
    challenge: PracticalChallenge;
    answer: string;
    file?: File | null;
    existingId?: string;
  }): Promise<ChallengeSubmission> => {
    if (isDemoMode) {
      throw new Error('Demo Mode uses sample evaluations. Sign in with Google or Email to run live Gemini evaluations.');
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) throw new Error('Please sign in to submit for AI evaluation.');

    let attachmentName: string | undefined;
    let attachmentUrl: string | undefined;
    if (payload.file) {
      if (payload.file.size > 5 * 1024 * 1024) {
        throw new Error('Attachment must be smaller than 5 MB.');
      }
      attachmentName = payload.file.name.slice(0, 200);
      if (firebaseUser) {
        try {
          const storageRef = ref(storage, `submissions/${firebaseUser.uid}/${Date.now()}_${attachmentName}`);
          await uploadBytes(storageRef, payload.file);
          attachmentUrl = await getDownloadURL(storageRef);
        } catch {
          // Continue with filename metadata if Storage CORS/bucket is unavailable
        }
      }
    }

    const { evaluation } = await callAiApi<{ evaluation: AIEvaluationResult }>('/api/evaluate/challenge', {
      title: payload.challenge.title,
      category: payload.challenge.category,
      difficulty: payload.challenge.difficulty,
      instructions: payload.challenge.instructions,
      expectedOutput: payload.challenge.expectedOutput,
      rubric: payload.challenge.rubric,
      educationLevel: userAccount?.educationLevel || 'Undergraduate',
      answer: payload.answer,
      attachmentName,
    });

    const id = payload.existingId || `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const saved: ChallengeSubmission = {
      id,
      studentId: activeUid,
      challengeId: payload.challenge.id,
      challengeTitle: payload.challenge.title,
      category: payload.challenge.category,
      primarySkill: payload.challenge.primarySkill,
      answer: payload.answer,
      attachmentName,
      attachmentUrl,
      status: 'Evaluated',
      evaluation,
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    const nextSubs = [saved, ...challengeSubmissions.filter((x) => x.id !== id)];
    if (!firebaseUser) {
      await callBackendApi('/api/data/challenges', { method: 'POST', body: saved });
      setChallengeSubmissions(nextSubs);
      const computed = computeSkillProfileFromEvidence(activeUid, attempts, nextSubs, projects);
      setSkillProfile(computed);
      await callBackendApi('/api/data/skill-profile', { method: 'PUT', body: computed });
      showToast(`Challenge evaluated! Score: ${evaluation.score}/100`, 'success');
      return saved;
    }

    const docPayload: Record<string, unknown> = {
      id,
      studentId: firebaseUser.uid,
      challengeId: payload.challenge.id,
      challengeTitle: payload.challenge.title,
      category: payload.challenge.category,
      primarySkill: payload.challenge.primarySkill,
      answer: payload.answer.slice(0, 15000),
      status: 'Evaluated',
      evaluation,
      updatedAt: serverTimestamp(),
    };
    if (attachmentName) docPayload.attachmentName = attachmentName;
    if (attachmentUrl) docPayload.attachmentUrl = attachmentUrl;

    if (payload.existingId) {
      await updateDoc(doc(db, 'challengeSubmissions', payload.existingId), {
        answer: docPayload.answer,
        ...(attachmentName ? { attachmentName } : {}),
        ...(attachmentUrl ? { attachmentUrl } : {}),
        status: 'Evaluated',
        evaluation,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'challengeSubmissions', id), {
        ...docPayload,
        submittedAt: serverTimestamp(),
      });
    }

    setChallengeSubmissions(nextSubs);
    await syncSkillProfileToFirestore(firebaseUser.uid, attempts, nextSubs, projects);
    showToast(`Challenge evaluated! Score: ${evaluation.score}/100`, 'success');
    return saved;
  };

  const saveProjectDraft: AppContextValue['saveProjectDraft'] = async (payload) => {
    if (isDemoMode) {
      showToast('Sign in to save project drafts.', 'info');
      return;
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) throw new Error('Sign in required.');
    const id = payload.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const nextProj: ProjectSubmission = {
      id,
      studentId: activeUid,
      mode: payload.mode,
      guidedProjectId: payload.guidedProjectId,
      title: payload.title,
      description: payload.description,
      problemStatement: payload.problemStatement,
      technologies: payload.technologies,
      githubUrl: payload.githubUrl,
      contribution: payload.contribution,
      challengesFaced: payload.challengesFaced,
      status: 'Draft',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (!firebaseUser) {
      await callBackendApi('/api/data/projects', { method: 'POST', body: nextProj });
      setProjects((prev) => [nextProj, ...prev.filter((p) => p.id !== id)]);
      showToast('Project draft saved.', 'success');
      return;
    }

    const baseData: Record<string, unknown> = {
      id,
      studentId: firebaseUser.uid,
      mode: payload.mode,
      title: payload.title.slice(0, 180),
      description: payload.description.slice(0, 8000),
      problemStatement: payload.problemStatement.slice(0, 4000),
      technologies: payload.technologies.slice(0, 20),
      githubUrl: payload.githubUrl.slice(0, 500),
      contribution: payload.contribution.slice(0, 3000),
      challengesFaced: payload.challengesFaced.slice(0, 3000),
      status: 'Draft',
      updatedAt: serverTimestamp(),
    };
    if (payload.guidedProjectId) baseData.guidedProjectId = payload.guidedProjectId;

    if (payload.id) {
      await updateDoc(doc(db, 'projects', payload.id), baseData);
    } else {
      await setDoc(doc(db, 'projects', id), { ...baseData, createdAt: serverTimestamp() });
    }

    setProjects((prev) => [nextProj, ...prev.filter((p) => p.id !== id)]);
    showToast('Project draft saved.', 'success');
  };

  const submitProjectForEvaluation: AppContextValue['submitProjectForEvaluation'] = async (payload) => {
    if (isDemoMode) {
      throw new Error('Demo Mode uses sample evaluations. Sign in to run live Gemini project evaluations.');
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid) throw new Error('Please sign in to submit your project.');

    const fileUrls: string[] = [];
    if (payload.files && payload.files.length > 0) {
      for (const file of payload.files.slice(0, 4)) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`File ${file.name} exceeds the 5 MB limit.`);
        }
        if (firebaseUser) {
          try {
            const sRef = ref(storage, `projects/${firebaseUser.uid}/${Date.now()}_${file.name}`);
            await uploadBytes(sRef, file);
            const url = await getDownloadURL(sRef);
            fileUrls.push(url);
          } catch {
            fileUrls.push(`uploaded-metadata:${file.name}`);
          }
        } else {
          fileUrls.push(`uploaded-metadata:${file.name}`);
        }
      }
    }

    const { evaluation } = await callAiApi<{ evaluation: AIEvaluationResult }>('/api/evaluate/project', {
      mode: payload.mode,
      title: payload.title,
      description: payload.description,
      problemStatement: payload.problemStatement,
      technologies: payload.technologies,
      githubUrl: payload.githubUrl,
      contribution: payload.contribution,
      challengesFaced: payload.challengesFaced,
      fileUrls,
      educationLevel: userAccount?.educationLevel || 'Undergraduate',
    });

    const id = payload.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const saved: ProjectSubmission = {
      id,
      studentId: activeUid,
      mode: payload.mode,
      guidedProjectId: payload.guidedProjectId,
      title: payload.title,
      description: payload.description,
      problemStatement: payload.problemStatement,
      technologies: payload.technologies,
      githubUrl: payload.githubUrl,
      contribution: payload.contribution,
      challengesFaced: payload.challengesFaced,
      fileUrls,
      status: 'Evaluated',
      evaluation,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const nextProjects = [saved, ...projects.filter((p) => p.id !== id)];
    if (!firebaseUser) {
      await callBackendApi('/api/data/projects', { method: 'POST', body: saved });
      setProjects(nextProjects);
      const computed = computeSkillProfileFromEvidence(activeUid, attempts, challengeSubmissions, nextProjects);
      setSkillProfile(computed);
      await callBackendApi('/api/data/skill-profile', { method: 'PUT', body: computed });
      showToast(`Project evaluated! Score: ${evaluation.score}/100`, 'success');
      return saved;
    }

    const docData: Record<string, unknown> = {
      id,
      studentId: firebaseUser.uid,
      mode: payload.mode,
      title: payload.title.slice(0, 180),
      description: payload.description.slice(0, 8000),
      problemStatement: payload.problemStatement.slice(0, 4000),
      technologies: payload.technologies.slice(0, 20),
      githubUrl: payload.githubUrl.slice(0, 500),
      contribution: payload.contribution.slice(0, 3000),
      challengesFaced: payload.challengesFaced.slice(0, 3000),
      fileUrls,
      status: 'Evaluated',
      evaluation,
      updatedAt: serverTimestamp(),
    };
    if (payload.guidedProjectId) docData.guidedProjectId = payload.guidedProjectId;

    if (payload.id) {
      await updateDoc(doc(db, 'projects', payload.id), docData);
    } else {
      await setDoc(doc(db, 'projects', id), { ...docData, createdAt: serverTimestamp() });
    }

    setProjects(nextProjects);
    await syncSkillProfileToFirestore(firebaseUser.uid, attempts, challengeSubmissions, nextProjects);
    showToast(`Project evaluated! Score: ${evaluation.score}/100`, 'success');
    return saved;
  };

  const refreshSkillSynthesis = async () => {
    if (isDemoMode) {
      showToast('Demo Mode displays illustrative pre-built synthesis.', 'info');
      return;
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid || !skillProfile) return;
    const skillSummaries = SKILL_DIMENSIONS.map((d) => {
      const s = skillProfile.skills[d.key];
      return {
        label: s.label,
        score: s.score,
        level: s.level,
        evidenceCount: s.evidenceCount,
        evidenceItems: s.evidenceItems,
      };
    });

    const { synthesis } = await callAiApi<{
      synthesis: {
        overallSummary: string;
        skillGuidance: Array<{
          label: string;
          strengths: string[];
          improvements: string[];
          recommendedNextActivity: string;
        }>;
      };
    }>('/api/skills/synthesize', {
      studentName: userAccount?.name || 'Student',
      educationLevel: userAccount?.educationLevel || 'Undergraduate',
      interests: userAccount?.interests || [],
      skillSummaries,
    });

    const nextProfile: SkillProfile = {
      ...skillProfile,
      overallSummary: synthesis.overallSummary,
      skills: { ...skillProfile.skills },
      updatedAt: new Date().toISOString(),
    };
    for (const g of synthesis.skillGuidance) {
      const matchKey = SKILL_DIMENSIONS.find((d) => d.label === g.label)?.key;
      if (matchKey) {
        nextProfile.skills[matchKey] = {
          ...nextProfile.skills[matchKey],
          strengths: g.strengths.slice(0, 3),
          improvements: g.improvements.slice(0, 3),
          recommendedNextActivity: g.recommendedNextActivity,
        };
      }
    }

    setSkillProfile(nextProfile);
    if (!firebaseUser) {
      await callBackendApi('/api/data/skill-profile', { method: 'PUT', body: nextProfile });
    } else {
      await setDoc(doc(db, 'skillProfiles', firebaseUser.uid), {
        studentId: firebaseUser.uid,
        skills: nextProfile.skills,
        overallSummary: nextProfile.overallSummary.slice(0, 2000),
        evidenceCount: nextProfile.evidenceCount,
        updatedAt: serverTimestamp(),
      });
    }
    showToast('AI Skill Profile synthesis updated.', 'success');
  };

  const generateRoadmap = async () => {
    if (isDemoMode) {
      showToast('Demo Mode displays illustrative sample roadmap. Sign in to generate your own.', 'info');
      return;
    }
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (!activeUid || !skillProfile) return;
    const skillSummaries = SKILL_DIMENSIONS.map((d) => {
      const s = skillProfile.skills[d.key];
      return {
        label: s.label,
        score: s.score,
        level: s.level,
        evidenceCount: s.evidenceCount,
      };
    });

    const { roadmap: generated } = await callAiApi<{ roadmap: Omit<LearningRoadmap, 'studentId' | 'updatedAt'> }>(
      '/api/roadmap/generate',
      {
        studentName: userAccount?.name || 'Student',
        educationLevel: userAccount?.educationLevel || 'Undergraduate',
        interests: userAccount?.interests || [],
        skillSummaries,
        completedProjectsCount: projects.filter((p) => p.status === 'Evaluated').length,
      }
    );

    const nextRoadmap: LearningRoadmap = {
      studentId: activeUid,
      summary: generated.summary,
      recommendations: generated.recommendations,
      updatedAt: new Date().toISOString(),
    };

    if (!firebaseUser) {
      await callBackendApi('/api/data/roadmap', { method: 'PUT', body: nextRoadmap });
    } else {
      await setDoc(doc(db, 'learningRoadmaps', firebaseUser.uid), {
        studentId: firebaseUser.uid,
        summary: nextRoadmap.summary.slice(0, 2000),
        recommendations: nextRoadmap.recommendations,
        updatedAt: serverTimestamp(),
      });
    }
    setRoadmap(nextRoadmap);
    showToast('Personalized learning roadmap generated.', 'success');
  };

  const updateRoadmapItemStatus = async (itemId: string, status: RoadmapItemStatus) => {
    if (!roadmap) return;
    const nextRecs = roadmap.recommendations.map((r) => (r.id === itemId ? { ...r, status } : r));
    const nextRoadmap = { ...roadmap, recommendations: nextRecs, updatedAt: new Date().toISOString() };
    setRoadmap(nextRoadmap);
    const activeUid = firebaseUser?.uid || userAccount?.uid;
    if (isDemoMode || !activeUid) {
      showToast(`Milestone updated to ${status}.`, 'info');
      return;
    }
    if (!firebaseUser) {
      await callBackendApi('/api/data/roadmap', { method: 'PUT', body: nextRoadmap });
    } else {
      await updateDoc(doc(db, 'learningRoadmaps', firebaseUser.uid), {
        recommendations: nextRecs,
        updatedAt: serverTimestamp(),
      });
    }
    showToast(`Milestone marked "${status}".`, 'success');
  };

  // --- Admin CRUD ---
  const saveAdminAssessment = async (assessment: Assessment) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const id = assessment.id || `assess_${Date.now()}`;
    const existing = assessments.some((a) => a.id === id && a.source === 'firestore');
    const payload = {
      id,
      title: assessment.title.slice(0, 180),
      category: assessment.category,
      difficulty: assessment.difficulty,
      educationLevels: assessment.educationLevels,
      description: assessment.description.slice(0, 1000),
      durationMinutes: Number(assessment.durationMinutes),
      questions: assessment.questions.slice(0, 40),
      updatedAt: serverTimestamp(),
    };
    if (existing) {
      await updateDoc(doc(db, 'assessments', id), payload);
    } else {
      await setDoc(doc(db, 'assessments', id), { ...payload, createdAt: serverTimestamp() });
    }
    if (firebaseUser) await loadAuthenticatedUserData(firebaseUser);
    showToast('Assessment saved to Firestore.', 'success');
  };

  const deleteAdminAssessment = async (id: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    await deleteDoc(doc(db, 'assessments', id));
    setAssessments((prev) => prev.filter((a) => a.id !== id));
    showToast('Assessment removed.', 'success');
  };

  const saveAdminChallenge = async (challenge: PracticalChallenge) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const id = challenge.id || `chal_${Date.now()}`;
    const existing = challenges.some((c) => c.id === id && c.source === 'firestore');
    const payload = {
      id,
      title: challenge.title.slice(0, 180),
      category: challenge.category,
      difficulty: challenge.difficulty,
      description: challenge.description.slice(0, 1500),
      instructions: challenge.instructions.slice(0, 3000),
      expectedOutput: challenge.expectedOutput.slice(0, 1000),
      timeEstimate: challenge.timeEstimate.slice(0, 60),
      primarySkill: challenge.primarySkill,
      rubric: challenge.rubric.slice(0, 10),
      updatedAt: serverTimestamp(),
    };
    if (existing) {
      await updateDoc(doc(db, 'challenges', id), payload);
    } else {
      await setDoc(doc(db, 'challenges', id), { ...payload, createdAt: serverTimestamp() });
    }
    if (firebaseUser) await loadAuthenticatedUserData(firebaseUser);
    showToast('Challenge saved to Firestore.', 'success');
  };

  const deleteAdminChallenge = async (id: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    await deleteDoc(doc(db, 'challenges', id));
    setChallenges((prev) => prev.filter((c) => c.id !== id));
    showToast('Challenge removed.', 'success');
  };

  const saveAdminOpportunity = async (opportunity: Opportunity) => {
    if (!isAdmin) throw new Error('Admin access required.');
    const id = opportunity.id || `opp_${Date.now()}`;
    const existing = opportunities.some((o) => o.id === id && o.source === 'firestore');
    const payload = {
      id,
      title: opportunity.title.slice(0, 180),
      category: opportunity.category,
      organization: opportunity.organization.slice(0, 120),
      description: opportunity.description.slice(0, 1500),
      eligibility: opportunity.eligibility.slice(0, 500),
      requiredSkills: opportunity.requiredSkills.slice(0, 10),
      educationLevels: opportunity.educationLevels.slice(0, 6),
      sourceUrl: opportunity.sourceUrl.slice(0, 500),
      verifiedStatus: opportunity.verifiedStatus,
      deadlineLabel: (opportunity.deadlineLabel || '').slice(0, 100),
      updatedAt: serverTimestamp(),
    };
    if (existing) {
      await updateDoc(doc(db, 'opportunities', id), payload);
    } else {
      await setDoc(doc(db, 'opportunities', id), { ...payload, createdAt: serverTimestamp() });
    }
    if (firebaseUser) await loadAuthenticatedUserData(firebaseUser);
    showToast('Opportunity saved to Firestore.', 'success');
  };

  const deleteAdminOpportunity = async (id: string) => {
    if (!isAdmin) throw new Error('Admin access required.');
    await deleteDoc(doc(db, 'opportunities', id));
    setOpportunities((prev) => prev.filter((o) => o.id !== id));
    showToast('Opportunity removed.', 'success');
  };

  const refreshData = async () => {
    if (firebaseUser) {
      await loadAuthenticatedUserData(firebaseUser);
    } else if (getLocalAuthToken()) {
      const data = await callBackendApi<{
        user: UserAccount;
        studentProfile: StudentProfile | null;
        attempts: AssessmentAttempt[];
        challengeSubmissions: ChallengeSubmission[];
        projects: ProjectSubmission[];
        skillProfile: SkillProfile | null;
        roadmap: LearningRoadmap | null;
      }>('/api/auth/me');
      applyLocalWorkspace(data);
    }
  };

  return (
    <AppContext.Provider
      value={{
        authReady,
        dataLoading,
        firebaseUser,
        isAuthenticated: Boolean(firebaseUser || (userAccount && !isDemoMode)),
        isDemoMode,
        isAdmin,
        userAccount,
        studentProfile,
        assessments,
        attempts,
        challenges,
        challengeSubmissions,
        projects,
        skillProfile,
        roadmap,
        opportunities,
        teamOptIns,
        enterDemoMode,
        exitDemoMode,
        signInWithGoogle,
        registerWithEmail,
        signInWithEmail,
        resetPassword,
        logout,
        saveOnboarding,
        updateProfileInfo,
        submitAssessmentAttempt,
        saveChallengeDraft,
        submitChallengeForEvaluation,
        saveProjectDraft,
        submitProjectForEvaluation,
        refreshSkillSynthesis,
        generateRoadmap,
        updateRoadmapItemStatus,
        saveAdminAssessment,
        deleteAdminAssessment,
        saveAdminChallenge,
        deleteAdminChallenge,
        saveAdminOpportunity,
        deleteAdminOpportunity,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
