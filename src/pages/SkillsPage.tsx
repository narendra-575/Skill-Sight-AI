import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';
import { SKILL_DIMENSIONS } from '../utils/skillScoring';

export function SkillsPage() {
  const { skillProfile, attempts, challengeSubmissions, projects, refreshSkillSynthesis, isDemoMode } = useApp();
  const { showToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const handleSynthesize = async () => {
    setRefreshing(true);
    try {
      await refreshSkillSynthesis();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to refresh AI synthesis.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const radarData = SKILL_DIMENSIONS.map((dim) => {
    const s = skillProfile?.skills[dim.key];
    return {
      skill: dim.label.replace(' Thinking', ''),
      score: s?.score ?? 0,
    };
  });

  const barData = SKILL_DIMENSIONS.map((dim) => {
    const s = skillProfile?.skills[dim.key];
    return {
      name: dim.label.split(' ')[0],
      Assessments: s?.breakdown.assessments ?? 0,
      Challenges: s?.breakdown.challenges ?? 0,
      Projects: s?.breakdown.projects ?? 0,
    };
  });

  return (
    <DashboardLayout
      title="My 6-Dimensional Skill Profile"
      breadcrumb="Dashboard / My Skills"
      action={
        <button
          onClick={handleSynthesize}
          disabled={refreshing || !skillProfile || skillProfile.evidenceCount === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Synthesizing...' : 'Refresh AI Insights'}</span>
        </button>
      }
    >
      <div className="space-y-8">
        {/* Overall Summary Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Evidence-Based Skill Summary {isDemoMode ? '(Illustrative Demo Sample)' : ''}
            </h2>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              Total Evidence Items: {skillProfile?.evidenceCount ?? 0}
            </span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {skillProfile?.overallSummary ||
              'Complete assessments, practical challenges, or projects to populate your capability profile.'}
          </p>
          <p className="text-xs text-slate-500">
            Weighting formula: Knowledge Assessments (25%) · Practical Challenges (35%) · Projects (40%), normalized over
            assessed sources only. Skills show current demonstrated performance that grows with practice.
          </p>
        </div>

        {/* Visual Charts Row */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Capability Radar</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: '#334155', fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar name="Score" dataKey="score" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.22} strokeWidth={2} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Evidence Source Breakdown</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="Assessments" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Challenges" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Projects" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Six Skill Dimension Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {SKILL_DIMENSIONS.map((dim) => {
            const s = skillProfile?.skills[dim.key];
            const score = s?.score ?? null;
            return (
              <div key={dim.key} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{dim.label}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Level: {s?.level || 'Not Assessed'} · {s?.evidenceCount ?? 0} evidence item(s)
                    </p>
                  </div>
                  <span className="font-mono text-xl font-bold text-indigo-700 tabular-nums">
                    {score !== null ? `${score}/100` : 'Not Assessed'}
                  </span>
                </div>

                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${score !== null ? 'bg-indigo-600' : 'bg-slate-200'}`}
                    style={{ width: `${score ?? 0}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div>
                    <p className="text-slate-500">Assessments</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {s?.breakdown.assessments !== null && s?.breakdown.assessments !== undefined
                        ? `${s.breakdown.assessments}%`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Challenges</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {s?.breakdown.challenges !== null && s?.breakdown.challenges !== undefined
                        ? `${s.breakdown.challenges}/100`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Projects</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {s?.breakdown.projects !== null && s?.breakdown.projects !== undefined
                        ? `${s.breakdown.projects}/100`
                        : '—'}
                    </p>
                  </div>
                </div>

                {s && s.evidenceItems.length > 0 && (
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-slate-700">Supporting Evidence</p>
                    <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                      {s.evidenceItems.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-emerald-800 mb-1">Demonstrated Strengths</p>
                    {s && s.strengths.length > 0 ? (
                      <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                        {s.strengths.map((str, i) => (
                          <li key={i}>{str}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-500">Pending first task evidence.</p>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-amber-800 mb-1">Areas to Strengthen</p>
                    <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                      {(s?.improvements || ['Complete an activity to identify growth areas.']).map((imp, i) => (
                        <li key={i}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-600">{s?.recommendedNextActivity || dim.nextActivity}</span>
                  <Link
                    to="/dashboard/challenges"
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 shrink-0"
                  >
                    <span>Practice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Combined Assessment History */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Evaluated Evidence Log</h3>
          <p className="text-xs text-slate-500">
            {attempts.length} objective check(s) · {challengeSubmissions.filter((c) => c.status === 'Evaluated').length}{' '}
            evaluated challenge(s) · {projects.filter((p) => p.status === 'Evaluated').length} evaluated project(s)
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
