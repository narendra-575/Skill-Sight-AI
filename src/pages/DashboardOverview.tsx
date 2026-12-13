import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  FolderGit2,
  Lightbulb,
  Map,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../contexts/AppContext';
import { SKILL_DIMENSIONS } from '../utils/skillScoring';

export function DashboardOverview() {
  const {
    userAccount,
    dataLoading,
    attempts,
    challengeSubmissions,
    projects,
    challenges,
    skillProfile,
    roadmap,
    isDemoMode,
  } = useApp();

  const evaluatedChallenges = challengeSubmissions.filter((s) => s.status === 'Evaluated');
  const evaluatedProjects = projects.filter((p) => p.status === 'Evaluated');
  const assessedSkillCount = skillProfile
    ? Object.values(skillProfile.skills).filter((s) => s.score !== null).length
    : 0;

  const radarData = SKILL_DIMENSIONS.map((dim) => {
    const s = skillProfile?.skills[dim.key];
    return {
      skill: dim.label.replace(' Thinking', ''),
      fullLabel: dim.label,
      score: s?.score ?? 0,
      assessed: s?.score !== null,
    };
  });

  const recommendedChallenges = challenges
    .filter((c) => !challengeSubmissions.some((s) => s.challengeId === c.id && s.status === 'Evaluated'))
    .slice(0, 3);

  const recentAiFeedback = [
    ...evaluatedChallenges.map((c) => ({
      id: c.id,
      title: c.challengeTitle,
      type: 'Practical Challenge',
      score: c.evaluation?.score ?? 0,
      summary: c.evaluation?.evidenceSummary || '',
      date: c.updatedAt,
    })),
    ...evaluatedProjects.map((p) => ({
      id: p.id,
      title: p.title,
      type: 'Project Submission',
      score: p.evaluation?.score ?? 0,
      summary: p.evaluation?.evidenceSummary || '',
      date: p.updatedAt,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const roadmapCompleted = roadmap?.recommendations.filter((r) => r.status === 'Completed').length || 0;
  const roadmapTotal = roadmap?.recommendations.length || 0;

  return (
    <DashboardLayout
      title={`Welcome back, ${userAccount?.name?.split(' ')[0] || 'Student'}!`}
      breadcrumb="Dashboard Overview"
      action={
        <Link
          to="/dashboard/assessments"
          className="px-4 py-2 bg-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap"
        >
          Start Assessment
        </Link>
      }
    >
      {dataLoading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 bg-white border border-slate-200 rounded-xl" />
            ))}
          </div>
          <div className="h-80 bg-white border border-slate-200 rounded-xl" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 card-elevated">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Assessments Completed</span>
                <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <BookOpenCheck className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {attempts.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 card-elevated">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Challenges Evaluated</span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Lightbulb className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {evaluatedChallenges.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 card-elevated">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Projects Submitted</span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <FolderGit2 className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {projects.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 card-elevated">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Skills Evaluated</span>
                <span className="w-7 h-7 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {assessedSkillCount} / 6
              </p>
            </div>
          </div>

          {/* Main Grid: Skill Radar + Overview Breakdown */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Six-Dimensional Skill Radar</h2>
                  <p className="text-xs text-slate-500">
                    {isDemoMode
                      ? 'Sample demo data · Weighted across assessments, challenges, and projects'
                      : 'Based only on completed evidence · Unattempted dimensions remain Not Assessed'}
                  </p>
                </div>
                <Link
                  to="/dashboard/skills"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
                >
                  Full Skill Profile →
                </Link>
              </div>

              {assessedSkillCount === 0 ? (
                <div className="py-12 px-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Your skill radar is waiting for first evidence</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    SkillSight AI never invents baseline scores. Complete a quick knowledge check or solve a practical
                    challenge to plot your initial capabilities.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Link
                      to="/dashboard/assessments"
                      className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                    >
                      Take First Assessment
                    </Link>
                    <Link
                      to="/dashboard/challenges"
                      className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                    >
                      Browse Challenges
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-6 items-center">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis dataKey="skill" tick={{ fill: '#334155', fontSize: 11 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Radar
                          name="Demonstrated Score"
                          dataKey="score"
                          stroke="#4f46e5"
                          fill="#4f46e5"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />
                        <Tooltip />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    {SKILL_DIMENSIONS.map((dim) => {
                      const s = skillProfile?.skills[dim.key];
                      const hasScore = s && s.score !== null;
                      return (
                        <div key={dim.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700">{dim.label}</span>
                            <span className="font-mono tabular-nums text-slate-900 font-semibold">
                              {hasScore ? `${s.score}/100 · ${s.level}` : 'Not Assessed'}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${hasScore ? 'bg-indigo-600' : 'bg-slate-200'}`}
                              style={{ width: `${s?.score ?? 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Suggested Next Actions + Roadmap Progress */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Learning Progress</h2>
                  <Map className="w-4 h-4 text-indigo-600" />
                </div>
                {roadmap && roadmapTotal > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Roadmap Milestones</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {roadmapCompleted} / {roadmapTotal} completed
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.round((roadmapCompleted / roadmapTotal) * 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{roadmap.summary}</p>
                    <Link
                      to="/dashboard/roadmap"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      <span>Open Personalized Roadmap</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      Generate a personalized learning roadmap linked directly to your skill profile and interests.
                    </p>
                    <Link
                      to="/dashboard/roadmap"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                    >
                      <span>Build Learning Roadmap</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Suggested Next Actions</h2>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link
                      to="/dashboard/assessments"
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                    >
                      <span className="text-slate-700 font-medium">Complete a knowledge check</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/dashboard/challenges"
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                    >
                      <span className="text-slate-700 font-medium">Solve a practical skill challenge</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/dashboard/projects"
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                    >
                      <span className="text-slate-700 font-medium">Submit a guided or existing project</span>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Recent Assessments, AI Feedback & Recommended Challenges */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent Assessments</h2>
                <Link to="/dashboard/assessments" className="text-xs font-medium text-indigo-600 hover:underline">
                  View all
                </Link>
              </div>
              {attempts.length === 0 ? (
                <p className="text-sm text-slate-500">No assessments completed yet.</p>
              ) : (
                <div className="space-y-3">
                  {attempts.slice(0, 3).map((att) => (
                    <div key={att.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">{att.assessmentTitle}</p>
                        <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                          {att.score}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {att.category} · {att.correctCount}/{att.totalQuestions} correct
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent AI Feedback</h2>
                <Link to="/dashboard/skills" className="text-xs font-medium text-indigo-600 hover:underline">
                  Details
                </Link>
              </div>
              {recentAiFeedback.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Submit a practical challenge or project to receive rubric-grounded AI feedback.
                </p>
              ) : (
                <div className="space-y-3">
                  {recentAiFeedback.map((fb) => (
                    <div key={fb.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">{fb.title}</p>
                        <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                          {fb.score}/100
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{fb.type}</p>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{fb.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recommended Challenges</h2>
                <Link to="/dashboard/challenges" className="text-xs font-medium text-indigo-600 hover:underline">
                  Explore
                </Link>
              </div>
              <div className="space-y-3">
                {recommendedChallenges.map((ch) => (
                  <Link
                    key={ch.id}
                    to="/dashboard/challenges"
                    className="block p-3 rounded-lg border border-slate-200 hover:border-indigo-300 transition-colors"
                  >
                    <p className="text-sm font-medium text-slate-900">{ch.title}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {ch.category} · {ch.difficulty} · {ch.timeEstimate}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
