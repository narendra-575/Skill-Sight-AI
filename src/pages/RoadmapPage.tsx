import { useState } from 'react';
import { CheckCircle2, Circle, Clock, Map, Sparkles } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';
import type { RoadmapItemStatus } from '../types';

const STATUS_OPTIONS: RoadmapItemStatus[] = ['Not Started', 'In Progress', 'Completed'];

export function RoadmapPage() {
  const { roadmap, generateRoadmap, updateRoadmapItemStatus, isDemoMode } = useApp();
  const { showToast } = useToast();
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateRoadmap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const completedCount = roadmap?.recommendations.filter((r) => r.status === 'Completed').length || 0;
  const totalCount = roadmap?.recommendations.length || 0;

  return (
    <DashboardLayout
      title="Personalized Learning Roadmap"
      breadcrumb="Dashboard / Learning Roadmap"
      action={
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>{generating ? 'Generating Roadmap...' : roadmap ? 'Regenerate Roadmap' : 'Generate AI Roadmap'}</span>
        </button>
      }
    >
      {!roadmap || roadmap.recommendations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <Map className="w-8 h-8 text-indigo-600 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Build your adaptive learning sequence</h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            SkillSight AI maps your current assessment results, practical challenge feedback, and interests into a
            5-step milestone sequence with concrete mini-project ideas.
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Generating...' : 'Generate Personalized Roadmap'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Your Learning Sequence {isDemoMode ? '(Illustrative Sample)' : ''}
                </h2>
                <p className="text-sm text-slate-600 mt-1">{roadmap.summary}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-xl font-bold text-indigo-700 tabular-nums">
                  {completedCount} / {totalCount}
                </p>
                <p className="text-xs text-slate-500">Milestones Completed</p>
              </div>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%` }}
              />
            </div>
          </div>

          {/* Milestone List */}
          <div className="space-y-4">
            {roadmap.recommendations.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-xs font-mono text-slate-500">
                      Step 0{idx + 1} · Target: {item.skillTarget} · {item.difficulty} · ~{item.estimatedHours} hrs
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      {item.status === 'Completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : item.status === 'In Progress' ? (
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>{item.title}</span>
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>

                  {/* Status Controls */}
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                    {STATUS_OPTIONS.map((st) => (
                      <button
                        key={st}
                        onClick={() => updateRoadmapItemStatus(item.id, st)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          item.status === st
                            ? st === 'Completed'
                              ? 'bg-emerald-600 text-white'
                              : st === 'In Progress'
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="font-semibold text-slate-700">Linked Skill Gap / Interest</p>
                    <p className="text-slate-600 mt-0.5">{item.linkedGap}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="font-semibold text-slate-700">Applied Mini-Project Idea</p>
                    <p className="text-slate-600 mt-0.5">{item.projectIdea}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
