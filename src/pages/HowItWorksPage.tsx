import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Scale, ShieldAlert } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../contexts/AppContext';

export function HowItWorksPage() {
  const { enterDemoMode } = useApp();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-14">
        <div className="space-y-4 max-w-3xl">
          <p className="text-sm font-medium text-indigo-700">Evaluation Methodology</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 [text-wrap:balance]">
            How SkillSight AI turns evidence into an actionable skill profile
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Instead of grading solely on memorized answers or polished prose, SkillSight AI combines programmatic
            scoring with rubric-bound Gemini analysis.
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <Scale className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-semibold text-slate-900">Transparent Evidence Weighting</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">25%</p>
              <h3 className="text-sm font-semibold text-slate-900">Knowledge Assessments</h3>
              <p className="text-sm text-slate-600">
                Multiple-choice questions graded deterministically in code with immediate explanations.
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">35%</p>
              <h3 className="text-sm font-semibold text-slate-900">Practical Challenges</h3>
              <p className="text-sm text-slate-600">
                Real-world tasks evaluated by Gemini against explicit per-category rubrics.
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">40%</p>
              <h3 className="text-sm font-semibold text-slate-900">Applied Projects</h3>
              <p className="text-sm text-slate-600">
                Existing repositories or guided mini-projects evaluated on problem understanding and architecture.
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            If you have not attempted a category yet, SkillSight AI does not assign a zero. It marks the missing
            component as &ldquo;Not Assessed&rdquo; and normalizes your current score strictly across available evidence.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-semibold text-slate-900">Fairness & Anti-Bias Safeguards</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-700">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Length never inflates scores — concise, high-reasoning answers beat verbose filler.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Spelling or grammar in non-communication tasks never lowers technical or logic scores.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Insufficient or placeholder answers are flagged explicitly with actionable guidance.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Evaluations measure current demonstrated work, never permanent or fixed ability.</span>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-5 py-3 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
          >
            <span>Start Your Skill Profile</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            onClick={() => {
              enterDemoMode();
              navigate('/dashboard');
            }}
            className="px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50"
          >
            Explore Sample Demo
          </button>
        </div>
      </main>
    </div>
  );
}
