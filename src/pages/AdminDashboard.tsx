import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from '../lib/firebase';
import type {
  Assessment,
  AssessmentCategory,
  ChallengeCategory,
  ChallengeSubmission,
  DifficultyLevel,
  Opportunity,
  PracticalChallenge,
  ProjectSubmission,
  SkillDimensionLabel,
  UserAccount,
} from '../types';

export function AdminDashboard({ section }: { section: 'overview' | 'assessments' | 'challenges' | 'submissions' | 'opportunities' }) {
  const {
    isAdmin,
    firebaseUser,
    assessments,
    challenges,
    opportunities,
    saveAdminAssessment,
    deleteAdminAssessment,
    saveAdminChallenge,
    deleteAdminChallenge,
    saveAdminOpportunity,
    deleteAdminOpportunity,
  } = useApp();
  const { showToast } = useToast();

  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);
  const [allSubs, setAllSubs] = useState<ChallengeSubmission[]>([]);
  const [allProjects, setAllProjects] = useState<ProjectSubmission[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // New Assessment Form
  const [assessTitle, setAssessTitle] = useState('');
  const [assessCategory, setAssessCategory] = useState<AssessmentCategory>('Logical Thinking');
  const [assessDiff, setAssessDiff] = useState<DifficultyLevel>('Beginner');
  const [assessDesc, setAssessDesc] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExp, setQExp] = useState('');

  // New Challenge Form
  const [chTitle, setChTitle] = useState('');
  const [chCategory, setChCategory] = useState<ChallengeCategory>('Real-World Problem Solving');
  const [chDiff, setChDiff] = useState<DifficultyLevel>('Intermediate');
  const [chSkill, setChSkill] = useState<SkillDimensionLabel>('Problem Solving');
  const [chDesc, setChDesc] = useState('');
  const [chInst, setChInst] = useState('');
  const [chExpected, setChExpected] = useState('');

  // New Opportunity Form
  const [oppTitle, setOppTitle] = useState('');
  const [oppCat, setOppCat] = useState<Opportunity['category']>('Hackathon');
  const [oppOrg, setOppOrg] = useState('');
  const [oppDesc, setOppDesc] = useState('');
  const [oppElig, setOppElig] = useState('');
  const [oppUrl, setOppUrl] = useState('https://example.org');
  const [oppVerified, setOppVerified] = useState<'Sample' | 'Verified'>('Sample');

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const load = async () => {
      setLoadingAdminData(true);
      try {
        const [uSnap, sSnap, pSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), limit(50))),
          getDocs(query(collection(db, 'challengeSubmissions'), limit(50))),
          getDocs(query(collection(db, 'projects'), limit(50))),
        ]);
        if (!active) return;
        setAllUsers(uSnap.docs.map((d) => d.data() as UserAccount));
        setAllSubs(sSnap.docs.map((d) => d.data() as ChallengeSubmission));
        setAllProjects(pSnap.docs.map((d) => d.data() as ProjectSubmission));
      } catch (err) {
        console.error('Admin load error:', err);
      } finally {
        if (active) setLoadingAdminData(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isAdmin, section]);

  if (!isAdmin) {
    return (
      <DashboardLayout title="Admin Console Access" breadcrumb="Admin">
        <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <div className="flex items-center gap-3 text-amber-700">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h2 className="text-lg font-semibold text-slate-900">Administrator Authorization Required</h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Admin routes are protected by Firestore security rules. Client-side role fields are never trusted to grant
            admin access.
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-2">
            <p className="font-semibold text-slate-900">How to assign or use an Admin role:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                Sign in with Google using the configured bootstrapped admin email ({BOOTSTRAPPED_ADMIN_EMAIL}) with a
                verified email token.
              </li>
              <li>
                Or add a document in Firestore under <span className="font-mono">admins/{'{userUid}'}</span> from the
                Firebase Console (or via an existing admin) containing{' '}
                <span className="font-mono">{'{ uid, email, grantedBy, createdAt }'}</span>.
              </li>
            </ol>
            {firebaseUser && (
              <p className="pt-2 font-mono text-slate-500">
                Your current UID: {firebaseUser.uid}
              </p>
            )}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessTitle.trim() || !qPrompt.trim() || qOpts.some((o) => !o.trim())) {
      return showToast('Fill out assessment title, question prompt, and all 4 options.', 'error');
    }
    const newAssess: Assessment = {
      id: `assess_${Date.now()}`,
      title: assessTitle.trim(),
      category: assessCategory,
      difficulty: assessDiff,
      educationLevels: ['School', 'Undergraduate', 'Postgraduate', 'Other'],
      description: assessDesc.trim() || 'Admin-created diagnostic check.',
      durationMinutes: 10,
      questions: [
        {
          id: `q_${Date.now()}`,
          prompt: qPrompt.trim(),
          options: [qOpts[0].trim(), qOpts[1].trim(), qOpts[2].trim(), qOpts[3].trim()],
          correctIndex: qCorrect,
          explanation: qExp.trim() || 'Verified by administrator.',
          category: assessCategory,
          difficulty: assessDiff,
          educationLevels: ['School', 'Undergraduate', 'Postgraduate', 'Other'],
        },
      ],
    };
    await saveAdminAssessment(newAssess);
    setAssessTitle('');
    setAssessDesc('');
    setQPrompt('');
    setQOpts(['', '', '', '']);
    setQExp('');
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chTitle.trim() || !chDesc.trim() || !chInst.trim()) {
      return showToast('Title, description, and instructions are required.', 'error');
    }
    const newChal: PracticalChallenge = {
      id: `chal_${Date.now()}`,
      title: chTitle.trim(),
      category: chCategory,
      difficulty: chDiff,
      description: chDesc.trim(),
      instructions: chInst.trim(),
      expectedOutput: chExpected.trim() || 'Structured solution addressing core criteria.',
      timeEstimate: '20 mins',
      primarySkill: chSkill,
      rubric: [
        { criterion: 'Problem Understanding', maxPoints: 35, description: 'Addresses core constraints.' },
        { criterion: 'Practical Quality', maxPoints: 40, description: 'Clear, feasible execution.' },
        { criterion: 'Clarity', maxPoints: 25, description: 'Well-structured explanation.' },
      ],
    };
    await saveAdminChallenge(newChal);
    setChTitle('');
    setChDesc('');
    setChInst('');
    setChExpected('');
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim() || !oppOrg.trim() || !oppDesc.trim()) {
      return showToast('Title, organization, and description are required.', 'error');
    }
    await saveAdminOpportunity({
      id: `opp_${Date.now()}`,
      title: oppTitle.trim(),
      category: oppCat,
      organization: oppOrg.trim(),
      description: oppDesc.trim(),
      eligibility: oppElig.trim() || 'Open to eligible students.',
      requiredSkills: ['Problem Solving', 'Technical Skills'],
      educationLevels: ['School', 'Undergraduate', 'Postgraduate', 'Other'],
      sourceUrl: oppUrl.trim() || 'https://example.org',
      verifiedStatus: oppVerified,
      deadlineLabel: oppVerified === 'Sample' ? 'Sample Listing' : 'Verified Program',
    });
    setOppTitle('');
    setOppOrg('');
    setOppDesc('');
    setOppElig('');
  };

  return (
    <DashboardLayout
      title={
        section === 'overview'
          ? 'Admin Overview'
          : section === 'assessments'
            ? 'Manage Assessments'
            : section === 'challenges'
              ? 'Manage Practical Challenges'
              : section === 'submissions'
                ? 'Student Submissions & AI Reviews'
                : 'Manage Opportunities'
      }
      breadcrumb={`Admin / ${section}`}
    >
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Registered Students</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {loadingAdminData ? '...' : allUsers.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Active Assessments</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">{assessments.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Challenge Submissions</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {loadingAdminData ? '...' : allSubs.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">Project Submissions</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {loadingAdminData ? '...' : allProjects.length}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Recent Student Accounts</h2>
            {allUsers.length === 0 ? (
              <p className="text-sm text-slate-500">No student accounts loaded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 px-4">Email</th>
                      <th className="py-2 px-4">Education Level</th>
                      <th className="py-2 pl-4">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                        <td className="py-2.5 px-4 text-slate-600">{u.email}</td>
                        <td className="py-2.5 px-4 text-slate-600">{u.educationLevel}</td>
                        <td className="py-2.5 pl-4 font-mono text-xs text-indigo-700">{u.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'assessments' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateAssessment} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Create Custom Assessment</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Assessment Title *"
                value={assessTitle}
                onChange={(e) => setAssessTitle(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={assessCategory}
                onChange={(e) => setAssessCategory(e.target.value as AssessmentCategory)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Logical Thinking">Logical Thinking</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="Technology">Technology</option>
                <option value="Critical Thinking">Critical Thinking</option>
                <option value="Analytical Thinking">Analytical Thinking</option>
              </select>
              <select
                value={assessDiff}
                onChange={(e) => setAssessDiff(e.target.value as DifficultyLevel)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Short description"
              value={assessDesc}
              onChange={(e) => setAssessDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Initial Question</p>
              <input
                type="text"
                placeholder="Question prompt *"
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                {qOpts.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    placeholder={`Option ${String.fromCharCode(65 + idx)} *`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...qOpts];
                      next[idx] = e.target.value;
                      setQOpts(next);
                    }}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={qCorrect}
                  onChange={(e) => setQCorrect(Number(e.target.value))}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>Correct: Option A</option>
                  <option value={1}>Correct: Option B</option>
                  <option value={2}>Correct: Option C</option>
                  <option value={3}>Correct: Option D</option>
                </select>
                <input
                  type="text"
                  placeholder="Answer explanation"
                  value={qExp}
                  onChange={(e) => setQExp(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              <span>Save Assessment</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">All Assessments ({assessments.length})</h2>
            <div className="divide-y divide-slate-100">
              {assessments.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {a.category} · {a.difficulty} · {a.questions.length} Qs · {a.source === 'firestore' ? 'Custom (Firestore)' : 'Built-in'}
                    </p>
                  </div>
                  {a.source === 'firestore' && (
                    <button
                      onClick={() => deleteAdminAssessment(a.id)}
                      aria-label="Delete assessment"
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'challenges' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateChallenge} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Create Practical Challenge</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Challenge Title *"
                value={chTitle}
                onChange={(e) => setChTitle(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={chCategory}
                onChange={(e) => setChCategory(e.target.value as ChallengeCategory)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Logical Problem Solving">Logical Problem Solving</option>
                <option value="Creative Thinking">Creative Thinking</option>
                <option value="Technical Skills">Technical Skills</option>
                <option value="Communication">Communication</option>
                <option value="Real-World Problem Solving">Real-World Problem Solving</option>
              </select>
              <select
                value={chDiff}
                onChange={(e) => setChDiff(e.target.value as DifficultyLevel)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <select
              value={chSkill}
              onChange={(e) => setChSkill(e.target.value as SkillDimensionLabel)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Logical Thinking">Logical Thinking</option>
              <option value="Problem Solving">Problem Solving</option>
              <option value="Creativity">Creativity</option>
              <option value="Technical Skills">Technical Skills</option>
              <option value="Communication">Communication</option>
              <option value="Analytical Thinking">Analytical Thinking</option>
            </select>
            <input
              type="text"
              placeholder="Short description *"
              value={chDesc}
              onChange={(e) => setChDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              placeholder="Detailed student instructions *"
              value={chInst}
              onChange={(e) => setChInst(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Expected output format"
              value={chExpected}
              onChange={(e) => setChExpected(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              <span>Save Challenge</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Challenge Library ({challenges.length})</h2>
            <div className="divide-y divide-slate-100">
              {challenges.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500">
                      {c.category} · {c.difficulty} · {c.primarySkill} · {c.source === 'firestore' ? 'Custom' : 'Built-in'}
                    </p>
                  </div>
                  {c.source === 'firestore' && (
                    <button
                      onClick={() => deleteAdminChallenge(c.id)}
                      aria-label="Delete challenge"
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'submissions' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Challenge Submissions ({allSubs.length})</h2>
            {allSubs.length === 0 ? (
              <p className="text-sm text-slate-500">No challenge submissions recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {allSubs.map((s) => (
                  <div key={s.id} className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900">{s.challengeTitle}</span>
                      <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                        {s.status} {s.evaluation ? `· ${s.evaluation.score}/100` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">Student UID: {s.studentId}</p>
                    {s.evaluation && <p className="text-xs text-slate-600">{s.evaluation.evidenceSummary}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Project Submissions ({allProjects.length})</h2>
            {allProjects.length === 0 ? (
              <p className="text-sm text-slate-500">No project submissions recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {allProjects.map((p) => (
                  <div key={p.id} className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900">{p.title}</span>
                      <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                        {p.status} {p.evaluation ? `· ${p.evaluation.score}/100` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">Student UID: {p.studentId}</p>
                    {p.evaluation && <p className="text-xs text-slate-600">{p.evaluation.evidenceSummary}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'opportunities' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateOpportunity} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Add Opportunity Listing</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Opportunity Title *"
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={oppCat}
                onChange={(e) => setOppCat(e.target.value as Opportunity['category'])}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Hackathon">Hackathon</option>
                <option value="Competition">Competition</option>
                <option value="Learning Program">Learning Program</option>
                <option value="Internship">Internship</option>
                <option value="Team Collaboration">Team Collaboration</option>
              </select>
              <select
                value={oppVerified}
                onChange={(e) => setOppVerified(e.target.value as 'Sample' | 'Verified')}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Sample">Sample Listing</option>
                <option value="Verified">Verified Live Listing</option>
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Organization *"
                value={oppOrg}
                onChange={(e) => setOppOrg(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                placeholder="Source URL"
                value={oppUrl}
                onChange={(e) => setOppUrl(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <input
              type="text"
              placeholder="Eligibility"
              value={oppElig}
              onChange={(e) => setOppElig(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Description *"
              value={oppDesc}
              onChange={(e) => setOppDesc(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              <span>Save Opportunity</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Listings ({opportunities.length})</h2>
            <div className="divide-y divide-slate-100">
              {opportunities.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{o.title}</p>
                    <p className="text-xs text-slate-500">
                      {o.category} · {o.organization} · {o.verifiedStatus}
                    </p>
                  </div>
                  {o.source === 'firestore' && (
                    <button
                      onClick={() => deleteAdminOpportunity(o.id)}
                      aria-label="Delete opportunity"
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
