import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';
import { callAiApi } from '../lib/api';
import type { AIEvaluationResult, Assessment, AssessmentAttempt, AssessmentCategory, DifficultyLevel } from '../types';

const CATEGORIES: Array<'All' | AssessmentCategory> = [
  'All',
  'Logical Thinking',
  'Mathematics',
  'Science',
  'Technology',
  'Critical Thinking',
  'Analytical Thinking',
];

const DIFFICULTIES: Array<'All' | DifficultyLevel> = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export function AssessmentsPage() {
  const { assessments, attempts, userAccount, submitAssessmentAttempt, isDemoMode } = useApp();
  const { showToast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<'All' | AssessmentCategory>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [calibrateToLevel, setCalibrateToLevel] = useState(true);

  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [completedResult, setCompletedResult] = useState<{
    assessment: Assessment;
    attempt: AssessmentAttempt;
  } | null>(null);

  // Optional open-ended critical reasoning prompt after objective check
  const [openEndedText, setOpenEndedText] = useState('');
  const [openEndedEval, setOpenEndedEval] = useState<AIEvaluationResult | null>(null);
  const [evaluatingOpen, setEvaluatingOpen] = useState(false);

  const filteredAssessments = useMemo(() => {
    const userLevel = userAccount?.educationLevel || 'Undergraduate';
    return assessments
      .filter((a) => (categoryFilter === 'All' ? true : a.category === categoryFilter))
      .filter((a) => (difficultyFilter === 'All' ? true : a.difficulty === difficultyFilter))
      .map((a) => {
        const tailoredQuestions = calibrateToLevel
          ? a.questions.filter((q) => !q.educationLevels?.length || q.educationLevels.includes(userLevel))
          : a.questions;
        return {
          ...a,
          questions: tailoredQuestions.length > 0 ? tailoredQuestions : a.questions,
        };
      });
  }, [assessments, categoryFilter, difficultyFilter, calibrateToLevel, userAccount?.educationLevel]);

  useEffect(() => {
    if (!activeAssessment || completedResult) return;
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, completedResult, secondsLeft]);

  const startAssessment = (assessment: Assessment) => {
    setActiveAssessment(assessment);
    setCompletedResult(null);
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(assessment.durationMinutes * 60);
    setStartedAt(Date.now());
    setOpenEndedText('');
    setOpenEndedEval(null);
  };

  const handleSubmit = async () => {
    if (!activeAssessment) return;
    setSubmitting(true);
    try {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const attempt = await submitAssessmentAttempt({
        assessment: activeAssessment,
        answers,
        durationSeconds: elapsed,
      });
      setCompletedResult({ assessment: activeAssessment, attempt });
      setActiveAssessment(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit assessment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEndedEvaluate = async () => {
    if (!completedResult) return;
    if (isDemoMode) {
      showToast('Sign in with your account to run live Gemini open-ended evaluation.', 'info');
      return;
    }
    setEvaluatingOpen(true);
    try {
      const prompt = `Explain a real-world scenario where applying ${completedResult.assessment.category} prevents a costly mistake, and walk through your reasoning.`;
      const { evaluation } = await callAiApi<{ evaluation: AIEvaluationResult }>('/api/evaluate/open-ended', {
        questionPrompt: prompt,
        category: completedResult.assessment.category,
        educationLevel: userAccount?.educationLevel || 'Undergraduate',
        studentAnswer: openEndedText,
      });
      setOpenEndedEval(evaluation);
      showToast('Open-ended explanation evaluated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI evaluation failed.', 'error');
    } finally {
      setEvaluatingOpen(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (activeAssessment) {
    const q = activeAssessment.questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const total = activeAssessment.questions.length;

    return (
      <DashboardLayout
        title={activeAssessment.title}
        breadcrumb={`Assessments / ${activeAssessment.category}`}
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-800 tabular-nums">
              <Clock className="w-4 h-4 text-indigo-600" />
              {formatTime(secondsLeft)}
            </span>
            <button
              onClick={() => setActiveAssessment(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg"
            >
              Exit
            </button>
          </div>
        }
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Progress */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Question {currentIdx + 1} of {total} · {q.difficulty}
              </span>
              <span className="font-mono tabular-nums">
                {answeredCount}/{total} answered
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${Math.round(((currentIdx + 1) / total) * 100)}%` }}
              />
            </div>
            {/* Question Navigator */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeAssessment.questions.map((item, idx) => {
                const isDone = answers[item.id] !== undefined;
                const isCurr = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-8 h-8 rounded-lg font-mono text-xs font-semibold transition-colors ${
                      isCurr
                        ? 'bg-indigo-600 text-white'
                        : isDone
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-lg font-semibold text-slate-900 leading-snug">{q.prompt}</h2>
            <div className="space-y-3">
              {q.options.map((option, optIdx) => {
                const selected = answers[q.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                    className={`w-full text-left p-4 rounded-xl border text-sm transition-colors flex items-start gap-3 ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50/70 text-slate-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md font-mono text-xs flex items-center justify-center shrink-0 border ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="leading-relaxed">{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                >
                  <span>{submitting ? 'Scoring...' : 'Submit Assessment'}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (completedResult) {
    const { assessment, attempt } = completedResult;
    return (
      <DashboardLayout
        title="Assessment Results & Explanations"
        breadcrumb={`Assessments / ${assessment.category}`}
        action={
          <button
            onClick={() => setCompletedResult(null)}
            className="px-4 py-2 bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-800"
          >
            Back to Assessments
          </button>
        }
      >
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-indigo-700">
                Programmatic Objective Score · {assessment.category}
              </p>
              <h2 className="text-2xl font-bold text-slate-900">{assessment.title}</h2>
              <p className="text-sm text-slate-600">
                Completed in {attempt.durationSeconds}s · {attempt.correctCount} of {attempt.totalQuestions} correct
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-4xl font-bold text-indigo-600 tabular-nums">{attempt.score}%</p>
              <p className="text-xs text-slate-500 mt-1">Updates {attempt.skillDimension}</p>
            </div>
          </div>

          {/* Question-by-Question Review */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Answer Review & Explanations</h3>
            {assessment.questions.map((q, idx) => {
              const userAns = attempt.answers[q.id];
              const isCorrect = userAns === q.correctIndex;
              return (
                <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {q.prompt}
                    </p>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                        <XCircle className="w-4 h-4" /> Review
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      Your answer:{' '}
                      <span className="font-medium text-slate-900">
                        {userAns !== undefined ? q.options[userAns] : 'Skipped'}
                      </span>
                    </p>
                    <p>
                      Correct answer:{' '}
                      <span className="font-medium text-emerald-800">{q.options[q.correctIndex]}</span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Optional Open-Ended Synthesis */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="text-base font-semibold text-slate-900">
                Optional Open-Ended Reasoning Check (Gemini Evaluation)
              </h3>
            </div>
            <p className="text-sm text-slate-600">
              Explain a real-world scenario where applying {assessment.category} prevents a costly mistake, and walk
              through your reasoning step-by-step.
            </p>
            <textarea
              rows={4}
              value={openEndedText}
              onChange={(e) => setOpenEndedText(e.target.value)}
              placeholder="Write your practical reasoning example here..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            <button
              type="button"
              disabled={evaluatingOpen || openEndedText.trim().length < 5}
              onClick={handleOpenEndedEvaluate}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {evaluatingOpen ? 'Evaluating with Gemini...' : 'Evaluate Reasoning Response'}
            </button>

            {openEndedEval && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">AI Evaluation Result</span>
                  <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums">
                    {openEndedEval.score}/100 · {openEndedEval.confidence} confidence
                  </span>
                </div>
                <p className="text-sm text-slate-700">{openEndedEval.evidenceSummary}</p>
                {openEndedEval.improvements.length > 0 && (
                  <p className="text-xs text-slate-600">
                    Next improvement: {openEndedEval.improvements.join(' · ')}
                  </p>
                )}
                <p className="text-xs text-slate-400">{openEndedEval.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Knowledge Assessments"
      breadcrumb="Dashboard / Assessments"
      action={
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={calibrateToLevel}
            onChange={(e) => setCalibrateToLevel(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          <span>Calibrate for {userAccount?.educationLevel || 'My Level'}</span>
        </label>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  categoryFilter === cat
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
                onClick={() => setDifficultyFilter(diff)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  difficultyFilter === diff
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Assessment Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAssessments.map((assess) => {
            const pastAttempts = attempts.filter((a) => a.assessmentId === assess.id);
            const bestScore = pastAttempts.length > 0 ? Math.max(...pastAttempts.map((a) => a.score)) : null;

            return (
              <div
                key={assess.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-500">
                    {assess.category} · {assess.difficulty} · {assess.questions.length} Qs · {assess.durationMinutes} mins
                  </p>
                  <h2 className="text-base font-semibold text-slate-900 leading-snug">{assess.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{assess.description}</p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {bestScore !== null ? `Best: ${bestScore}%` : 'Not attempted'}
                  </span>
                  <button
                    onClick={() => startAssessment(assess)}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    {bestScore !== null ? 'Retake Check' : 'Start Assessment'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Attempt History Table */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Assessment History</h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-slate-500">
              No assessment attempts recorded yet. Select any topic above to begin.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Assessment</th>
                    <th className="py-2.5 px-4 font-medium">Category</th>
                    <th className="py-2.5 px-4 font-medium text-right">Correct</th>
                    <th className="py-2.5 px-4 font-medium text-right">Score</th>
                    <th className="py-2.5 pl-4 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900">{att.assessmentTitle}</td>
                      <td className="py-3 px-4 text-slate-600">{att.category}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {att.correctCount}/{att.totalQuestions}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-indigo-700">
                        {att.score}%
                      </td>
                      <td className="py-3 pl-4 text-right text-xs text-slate-500 tabular-nums">
                        {new Date(att.completedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
