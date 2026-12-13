import { useMemo, useState } from 'react';
import { CheckCircle2, FileUp, Save, Send, Sparkles, X } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';
import { callAiApi } from '../lib/api';
import type { ChallengeCategory, DifficultyLevel, PracticalChallenge } from '../types';

const CHALLENGE_CATEGORIES: Array<'All' | ChallengeCategory> = [
  'All',
  'Logical Problem Solving',
  'Creative Thinking',
  'Technical Skills',
  'Communication',
  'Real-World Problem Solving',
];

const DIFFICULTIES: Array<'All' | DifficultyLevel> = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export function ChallengesPage() {
  const {
    challenges,
    challengeSubmissions,
    userAccount,
    skillProfile,
    saveChallengeDraft,
    submitChallengeForEvaluation,
    isDemoMode,
  } = useApp();
  const { showToast } = useToast();

  const [catFilter, setCatFilter] = useState<'All' | ChallengeCategory>('All');
  const [diffFilter, setDiffFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedChallenge, setSelectedChallenge] = useState<PracticalChallenge | null>(null);
  const [answer, setAnswer] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [aiPicks, setAiPicks] = useState<Array<{ challengeId: string; reason: string }>>([]);
  const [loadingPicks, setLoadingPicks] = useState(false);

  const filtered = useMemo(() => {
    return challenges
      .filter((c) => (catFilter === 'All' ? true : c.category === catFilter))
      .filter((c) => (diffFilter === 'All' ? true : c.difficulty === diffFilter));
  }, [challenges, catFilter, diffFilter]);

  const openChallenge = (challenge: PracticalChallenge) => {
    const existingSub = challengeSubmissions.find((s) => s.challengeId === challenge.id);
    setSelectedChallenge(challenge);
    setAnswer(existingSub?.answer || '');
    setAttachment(null);
  };

  const activeSubmission = selectedChallenge
    ? challengeSubmissions.find((s) => s.challengeId === selectedChallenge.id)
    : undefined;

  const handleSaveDraft = async () => {
    if (!selectedChallenge) return;
    setSavingDraft(true);
    try {
      await saveChallengeDraft(
        selectedChallenge,
        answer,
        activeSubmission?.status === 'Draft' ? activeSubmission.id : undefined
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save draft.', 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleEvaluate = async () => {
    if (!selectedChallenge) return;
    if (!answer.trim()) {
      showToast('Please write your solution before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitChallengeForEvaluation({
        challenge: selectedChallenge,
        answer,
        file: attachment,
        existingId: activeSubmission?.status === 'Draft' ? activeSubmission.id : undefined,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecommend = async () => {
    if (isDemoMode) {
      setAiPicks([
        {
          challengeId: 'ch-real-1',
          reason: 'Demo suggestion: Adds direct Problem Solving evidence complementary to your Logical Thinking score.',
        },
        {
          challengeId: 'ch-tech-2',
          reason: 'Demo suggestion: Demonstrates backend schema integrity alongside your frontend dashboard.',
        },
      ]);
      return;
    }
    setLoadingPicks(true);
    try {
      const weakest = skillProfile
        ? Object.values(skillProfile.skills)
            .filter((s) => s.score === null || s.score < 75)
            .map((s) => s.label)
        : ['Problem Solving', 'Creativity'];

      const res = await callAiApi<{ recommendations: Array<{ challengeId: string; reason: string }> }>(
        '/api/challenges/recommend',
        {
          educationLevel: userAccount?.educationLevel || 'Undergraduate',
          interests: userAccount?.interests || [],
          weakestSkills: weakest,
          availableChallenges: challenges.map((c) => ({
            id: c.id,
            title: c.title,
            category: c.category,
            difficulty: c.difficulty,
            primarySkill: c.primarySkill,
          })),
        }
      );
      setAiPicks(res.recommendations || []);
      showToast('Challenge recommendations updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not fetch recommendations.', 'error');
    } finally {
      setLoadingPicks(false);
    }
  };

  return (
    <DashboardLayout
      title="Practical Skill Challenges"
      breadcrumb="Dashboard / Practical Challenges"
      action={
        <button
          onClick={handleRecommend}
          disabled={loadingPicks}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{loadingPicks ? 'Matching...' : 'Recommend Next'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        {aiPicks.length > 0 && (
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-indigo-950">Recommended For Your Skill Gaps</h2>
              <button onClick={() => setAiPicks([])} className="text-xs text-indigo-700 hover:underline">
                Dismiss
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {aiPicks.map((pick) => {
                const match = challenges.find((c) => c.id === pick.challengeId);
                if (!match) return null;
                return (
                  <button
                    key={pick.challengeId}
                    onClick={() => openChallenge(match)}
                    className="text-left bg-white border border-indigo-200 rounded-lg p-3.5 hover:border-indigo-400 transition-colors"
                  >
                    <p className="text-sm font-semibold text-slate-900">{match.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{pick.reason}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CHALLENGE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  catFilter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                onClick={() => setDiffFilter(diff)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  diffFilter === diff
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Challenge Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ch) => {
            const sub = challengeSubmissions.find((s) => s.challengeId === ch.id);
            return (
              <div
                key={ch.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">
                    {ch.category} · {ch.difficulty} · {ch.timeEstimate}
                  </p>
                  <h2 className="text-base font-semibold text-slate-900 leading-snug">{ch.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{ch.description}</p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-600 tabular-nums">
                    {sub?.status === 'Evaluated'
                      ? `Evaluated: ${sub.evaluation?.score ?? 0}/100`
                      : sub?.status === 'Draft'
                        ? 'Draft saved'
                        : ch.primarySkill}
                  </span>
                  <button
                    onClick={() => openChallenge(ch)}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    {sub?.status === 'Evaluated' ? 'View Feedback' : sub ? 'Resume Draft' : 'Start Challenge'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Challenge Workspace Modal */}
      {selectedChallenge && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedChallenge.category} · {selectedChallenge.difficulty} · {selectedChallenge.timeEstimate} · Primary:{' '}
                  {selectedChallenge.primarySkill}
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-1">{selectedChallenge.title}</h2>
              </div>
              <button
                onClick={() => setSelectedChallenge(null)}
                aria-label="Close challenge workspace"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700">Instructions</h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {selectedChallenge.instructions}
                </p>
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                  Expected Output: {selectedChallenge.expectedOutput}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-2">Evaluation Rubric</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {selectedChallenge.rubric.map((r) => (
                    <div key={r.criterion} className="border border-slate-200 rounded-lg p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span>{r.criterion}</span>
                        <span className="font-mono tabular-nums text-indigo-700">{r.maxPoints} pts</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{r.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {activeSubmission?.status === 'Evaluated' && activeSubmission.evaluation ? (
              <div className="space-y-4 border-t border-slate-200 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Evaluated Submission</span>
                  </div>
                  <span className="font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                    {activeSubmission.evaluation.score}/100
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
                  <p className="text-xs font-medium text-slate-500 mb-1">Your Submitted Answer</p>
                  <p className="whitespace-pre-line">{activeSubmission.answer}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">Evidence Summary: </span>
                    {activeSubmission.evaluation.evidenceSummary}
                  </p>
                  <p className="text-xs text-slate-500">
                    Confidence: {activeSubmission.evaluation.confidence}
                    {activeSubmission.evaluation.insufficientEvidence ? ' · Flagged: Insufficient evidence' : ''}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {activeSubmission.evaluation.criteriaBreakdown.map((cb) => (
                      <div key={cb.criterion} className="border border-slate-200 rounded-lg p-3 space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-900">{cb.criterion}</span>
                          <span className="font-mono tabular-nums text-indigo-700">
                            {cb.score}/{cb.maxPoints}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{cb.comment}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 text-xs">
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-emerald-900">Demonstrated Strengths</p>
                      <ul className="list-disc pl-4 text-emerald-900 space-y-1">
                        {activeSubmission.evaluation.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-amber-900">Improvement Suggestions</p>
                      <ul className="list-disc pl-4 text-amber-900 space-y-1">
                        {activeSubmission.evaluation.improvements.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">{activeSubmission.evaluation.disclaimer}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-t border-slate-200 pt-5">
                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">Your Solution</label>
                  <textarea
                    rows={7}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Write your reasoning, design steps, code, or response clearly..."
                    className="w-full p-3.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer hover:text-slate-900">
                    <FileUp className="w-4 h-4 text-slate-500" />
                    <span>{attachment ? `Attached: ${attachment.name}` : 'Optional supporting file (max 5 MB)'}</span>
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.csv,.json"
                      className="hidden"
                      onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                    />
                  </label>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={savingDraft || submitting}
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting || savingDraft}
                      onClick={handleEvaluate}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Evaluating with Gemini...' : 'Submit for AI Evaluation'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
