import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  aiRateLimiter,
  signLocalJwt,
  verifyFirebaseToken,
  type AuthenticatedRequest,
} from './server/authMiddleware.ts';
import {
  createUserWithProfile,
  findUserByEmail,
  findUserByUid,
  getStorageStatus,
  getUserWorkspaceData,
  hashPassword,
  initMongo,
  saveBoundedRecord,
  updateUserAndProfile,
  upsertSingletonDoc,
  verifyPassword,
} from './server/mongoService.ts';
import {
  evaluateOpenEndedAnswer,
  evaluatePracticalChallenge,
  evaluateProjectSubmission,
  generateLearningRoadmap,
  generateSkillProfile,
  recommendChallenges,
} from './server/geminiService.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  await initMongo();
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    storage: getStorageStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      educationLevel,
      ageGroup,
      classOrYear,
      branch,
      country,
      interests,
      minorConsentAccepted,
      guardianEmail,
    } = req.body || {};

    if (typeof fullName !== 'string' || !fullName.trim() || typeof email !== 'string' || !email.trim()) {
      res.status(400).json({ error: 'Full name and email are required.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const now = new Date().toISOString();
    const uid = `usr_${crypto.randomUUID()}`;
    const userRecord = {
      uid,
      name: fullName.trim().slice(0, 120),
      email: normalizedEmail.slice(0, 180),
      passwordHash: hashPassword(password),
      educationLevel: String(educationLevel || 'Undergraduate'),
      interests: Array.isArray(interests) ? interests.map(String).slice(0, 15) : [],
      role: 'student' as const,
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    };
    const profileRecord = {
      uid,
      ageGroup: String(ageGroup || '18-22'),
      classOrYear: String(classOrYear || '').trim().slice(0, 80),
      branch: String(branch || '').trim().slice(0, 120),
      country: String(country || '').trim().slice(0, 80),
      minorConsentAccepted: Boolean(minorConsentAccepted ?? true),
      guardianEmail: typeof guardianEmail === 'string' && guardianEmail.trim() ? guardianEmail.trim().slice(0, 180) : undefined,
      openToTeamMatch: false,
      updatedAt: now,
    };

    await createUserWithProfile(userRecord, profileRecord);
    const token = signLocalJwt({ uid, email: normalizedEmail, role: 'student' });
    const { passwordHash: _ignored, ...safeUser } = userRecord;
    res.status(201).json({ token, user: safeUser, studentProfile: profileRecord });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signLocalJwt({ uid: user.uid, email: user.email, role: user.role });
    const workspace = await getUserWorkspaceData(user.uid);
    res.json({ token, ...workspace });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.get('/api/auth/me', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const workspace = await getUserWorkspaceData(uid);
    if (!workspace.user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    res.json(workspace);
  } catch (error) {
    console.error('Fetch workspace error:', error);
    res.status(500).json({ error: 'Unable to load workspace data.' });
  }
});

app.put('/api/data/profile', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const existing = await findUserByUid(uid);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const {
      name,
      educationLevel,
      interests,
      ageGroup,
      classOrYear,
      branch,
      country,
      minorConsentAccepted,
      guardianEmail,
      bio,
      openToTeamMatch,
      lookingFor,
    } = req.body || {};

    const now = new Date().toISOString();
    await updateUserAndProfile(
      uid,
      {
        name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : existing.name,
        educationLevel: typeof educationLevel === 'string' ? educationLevel : existing.educationLevel,
        interests: Array.isArray(interests) ? interests.map(String).slice(0, 15) : existing.interests,
        onboardingCompleted: true,
        updatedAt: now,
      },
      {
        uid,
        ageGroup: String(ageGroup || '18-22'),
        classOrYear: String(classOrYear || '').trim().slice(0, 80),
        branch: String(branch || '').trim().slice(0, 120),
        country: String(country || '').trim().slice(0, 80),
        minorConsentAccepted: Boolean(minorConsentAccepted ?? true),
        guardianEmail: typeof guardianEmail === 'string' && guardianEmail.trim() ? guardianEmail.trim().slice(0, 180) : undefined,
        bio: typeof bio === 'string' ? bio.trim().slice(0, 800) : '',
        openToTeamMatch: Boolean(openToTeamMatch),
        lookingFor: typeof lookingFor === 'string' ? lookingFor.trim().slice(0, 300) : '',
        updatedAt: now,
      }
    );
    const workspace = await getUserWorkspaceData(uid);
    res.json(workspace);
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Unable to save profile.' });
  }
});

app.post('/api/data/attempts', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const record = req.body;
    if (!record || typeof record.id !== 'string') {
      res.status(400).json({ error: 'Invalid attempt payload.' });
      return;
    }
    await saveBoundedRecord('assessmentAttempts', { ...record, studentId: uid });
    res.json({ ok: true });
  } catch (error) {
    console.error('Save attempt error:', error);
    res.status(500).json({ error: 'Unable to save assessment attempt.' });
  }
});

app.post('/api/data/challenges', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const record = req.body;
    if (!record || typeof record.id !== 'string') {
      res.status(400).json({ error: 'Invalid challenge submission payload.' });
      return;
    }
    await saveBoundedRecord('challengeSubmissions', { ...record, studentId: uid });
    res.json({ ok: true });
  } catch (error) {
    console.error('Save challenge error:', error);
    res.status(500).json({ error: 'Unable to save challenge submission.' });
  }
});

app.post('/api/data/projects', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    const record = req.body;
    if (!record || typeof record.id !== 'string') {
      res.status(400).json({ error: 'Invalid project payload.' });
      return;
    }
    await saveBoundedRecord('projects', { ...record, studentId: uid });
    res.json({ ok: true });
  } catch (error) {
    console.error('Save project error:', error);
    res.status(500).json({ error: 'Unable to save project.' });
  }
});

app.put('/api/data/skill-profile', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    await upsertSingletonDoc('skillProfiles', uid, { ...(req.body || {}), studentId: uid });
    res.json({ ok: true });
  } catch (error) {
    console.error('Save skill profile error:', error);
    res.status(500).json({ error: 'Unable to save skill profile.' });
  }
});

app.put('/api/data/roadmap', verifyFirebaseToken, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.user!.uid;
    await upsertSingletonDoc('learningRoadmaps', uid, { ...(req.body || {}), studentId: uid });
    res.json({ ok: true });
  } catch (error) {
    console.error('Save roadmap error:', error);
    res.status(500).json({ error: 'Unable to save roadmap.' });
  }
});

app.post('/api/evaluate/open-ended', verifyFirebaseToken, aiRateLimiter(20, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const { questionPrompt, category, educationLevel, studentAnswer } = req.body || {};
    if (typeof questionPrompt !== 'string' || typeof studentAnswer !== 'string') {
      res.status(400).json({ error: 'Invalid open-ended evaluation request payload.' });
      return;
    }
    const evaluation = await evaluateOpenEndedAnswer({
      questionPrompt,
      category: String(category || 'Critical Thinking'),
      educationLevel: String(educationLevel || 'Undergraduate'),
      studentAnswer,
    });
    res.json({ evaluation });
  } catch (error) {
    console.error('Open-ended evaluation error:', error);
    const message = error instanceof Error ? error.message : 'Evaluation failed.';
    res.status(502).json({ error: `AI evaluation unavailable: ${message}` });
  }
});

app.post('/api/evaluate/challenge', verifyFirebaseToken, aiRateLimiter(15, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const { title, category, difficulty, instructions, expectedOutput, rubric, educationLevel, answer, attachmentName } =
      req.body || {};
    if (typeof title !== 'string' || typeof answer !== 'string' || !Array.isArray(rubric)) {
      res.status(400).json({ error: 'Invalid challenge submission payload.' });
      return;
    }
    const evaluation = await evaluatePracticalChallenge({
      title,
      category: String(category || 'Logical Problem Solving'),
      difficulty: String(difficulty || 'Beginner'),
      instructions: String(instructions || ''),
      expectedOutput: String(expectedOutput || ''),
      rubric,
      educationLevel: String(educationLevel || 'Undergraduate'),
      answer,
      attachmentName: typeof attachmentName === 'string' ? attachmentName : undefined,
    });
    res.json({ evaluation });
  } catch (error) {
    console.error('Challenge evaluation error:', error);
    const message = error instanceof Error ? error.message : 'Challenge evaluation failed.';
    res.status(502).json({ error: `AI evaluation unavailable: ${message}` });
  }
});

app.post('/api/evaluate/project', verifyFirebaseToken, aiRateLimiter(10, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const {
      mode,
      title,
      description,
      problemStatement,
      technologies,
      githubUrl,
      contribution,
      challengesFaced,
      fileUrls,
      educationLevel,
    } = req.body || {};

    if (typeof title !== 'string' || typeof description !== 'string') {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }

    if (githubUrl && typeof githubUrl === 'string' && githubUrl.trim()) {
      try {
        const parsed = new URL(githubUrl.trim());
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          res.status(400).json({ error: 'GitHub URL must use http or https.' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Please enter a valid repository URL.' });
        return;
      }
    }

    const evaluation = await evaluateProjectSubmission({
      mode: mode === 'guided' ? 'guided' : 'existing',
      title,
      description,
      problemStatement: typeof problemStatement === 'string' ? problemStatement : '',
      technologies: Array.isArray(technologies) ? technologies.map(String) : [],
      githubUrl: typeof githubUrl === 'string' ? githubUrl : '',
      contribution: typeof contribution === 'string' ? contribution : '',
      challengesFaced: typeof challengesFaced === 'string' ? challengesFaced : '',
      fileUrls: Array.isArray(fileUrls) ? fileUrls.map(String) : [],
      educationLevel: String(educationLevel || 'Undergraduate'),
    });
    res.json({ evaluation });
  } catch (error) {
    console.error('Project evaluation error:', error);
    const message = error instanceof Error ? error.message : 'Project evaluation failed.';
    res.status(502).json({ error: `AI evaluation unavailable: ${message}` });
  }
});

app.post('/api/skills/synthesize', verifyFirebaseToken, aiRateLimiter(12, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const { studentName, educationLevel, interests, skillSummaries } = req.body || {};
    if (!Array.isArray(skillSummaries)) {
      res.status(400).json({ error: 'skillSummaries array is required.' });
      return;
    }
    const synthesis = await generateSkillProfile({
      studentName: String(studentName || 'Student'),
      educationLevel: String(educationLevel || 'Undergraduate'),
      interests: Array.isArray(interests) ? interests.map(String) : [],
      skillSummaries,
    });
    res.json({ synthesis });
  } catch (error) {
    console.error('Skill synthesis error:', error);
    const message = error instanceof Error ? error.message : 'Skill synthesis failed.';
    res.status(502).json({ error: `AI skill synthesis unavailable: ${message}` });
  }
});

app.post('/api/roadmap/generate', verifyFirebaseToken, aiRateLimiter(10, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const { studentName, educationLevel, interests, skillSummaries, completedProjectsCount } = req.body || {};
    if (!Array.isArray(skillSummaries)) {
      res.status(400).json({ error: 'skillSummaries array is required.' });
      return;
    }
    const roadmap = await generateLearningRoadmap({
      studentName: String(studentName || 'Student'),
      educationLevel: String(educationLevel || 'Undergraduate'),
      interests: Array.isArray(interests) ? interests.map(String) : [],
      skillSummaries,
      completedProjectsCount: Number(completedProjectsCount || 0),
    });
    res.json({ roadmap });
  } catch (error) {
    console.error('Roadmap generation error:', error);
    const message = error instanceof Error ? error.message : 'Roadmap generation failed.';
    res.status(502).json({ error: `AI roadmap generator unavailable: ${message}` });
  }
});

app.post('/api/challenges/recommend', verifyFirebaseToken, aiRateLimiter(15, 60_000), async (req: AuthenticatedRequest, res) => {
  try {
    const { educationLevel, interests, weakestSkills, availableChallenges } = req.body || {};
    if (!Array.isArray(availableChallenges)) {
      res.status(400).json({ error: 'availableChallenges array is required.' });
      return;
    }
    const recommendations = await recommendChallenges({
      educationLevel: String(educationLevel || 'Undergraduate'),
      interests: Array.isArray(interests) ? interests.map(String) : [],
      weakestSkills: Array.isArray(weakestSkills) ? weakestSkills.map(String) : [],
      availableChallenges,
    });
    res.json(recommendations);
  } catch (error) {
    console.error('Challenge recommendation error:', error);
    const message = error instanceof Error ? error.message : 'Challenge recommendation failed.';
    res.status(502).json({ error: `AI recommender unavailable: ${message}` });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillSight AI server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
