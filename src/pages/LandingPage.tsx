import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Compass,
  FolderGit2,
  Lightbulb,
  Map,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { Navbar } from '../components/Navbar';
import { useApp } from '../contexts/AppContext';

const SAMPLE_RADAR_DATA = [
  { skill: 'Logical', score: 88 },
  { skill: 'Problem Solving', score: 81 },
  { skill: 'Creativity', score: 84 },
  { skill: 'Technical', score: 78 },
  { skill: 'Communication', score: 74 },
  { skill: 'Analytical', score: 71 },
];

const SIX_DIMENSIONS = [
  {
    num: '01',
    title: 'Knowledge & Concept Foundations',
    desc: 'Diagnostic multiple-choice checks calibrated across School, Undergraduate, and Postgraduate tiers.',
  },
  {
    num: '02',
    title: 'Practical Problem Solving',
    desc: 'Hands-on scenario challenges testing constraint reasoning, triage, and real-world trade-offs.',
  },
  {
    num: '03',
    title: 'Creative & Original Thinking',
    desc: 'Open-ended sustainability and campus redesign prompts graded on originality and feasibility.',
  },
  {
    num: '04',
    title: 'Technical Execution',
    desc: 'Debugging, schema architecture, and guided mini-projects evaluated against transparent rubrics.',
  },
  {
    num: '05',
    title: 'Clear Communication',
    desc: 'Translating technical concepts into everyday analogies and concise stakeholder outreach.',
  },
  {
    num: '06',
    title: 'Analytical Rigor',
    desc: 'Data diagnosis, bottleneck detection, and statistical reasoning applied to realistic cases.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Create your account', desc: 'Register with Google or email and set your academic context.' },
  { step: '02', title: 'Select your interests', desc: 'Choose from technology, science, design, agriculture, or entrepreneurship.' },
  { step: '03', title: 'Complete assessments', desc: 'Take timed objective checks tailored to your education level.' },
  { step: '04', title: 'Solve practical challenges', desc: 'Draft and submit responses evaluated against structured rubrics.' },
  { step: '05', title: 'Upload or build projects', desc: 'Share existing GitHub work or follow guided beginner-to-advanced builds.' },
  { step: '06', title: 'Receive your AI skill profile', desc: 'Inspect evidence-weighted scores across six core capability dimensions.' },
  { step: '07', title: 'Follow your personalized roadmap', desc: 'Track targeted milestones and match with relevant opportunities.' },
];

const PLATFORM_FEATURES = [
  {
    icon: BookOpenCheck,
    title: 'Smart Skill Assessment',
    desc: 'Programmatically scored MCQ banks with step-by-step explanations and zero AI guesswork on objective answers.',
  },
  {
    icon: Lightbulb,
    title: 'Practical Challenges',
    desc: '15 real-world tasks spanning debugging, civic sustainability, creative redesign, and clear communication.',
  },
  {
    icon: FolderGit2,
    title: 'Project Evaluation',
    desc: 'Submit existing repositories or follow guided mini-projects evaluated transparently on design, problem fit, and contribution.',
  },
  {
    icon: Award,
    title: 'AI Skill Discovery',
    desc: 'Weighted evidence profile combining assessments (25%), challenges (35%), and projects (40%) without penalizing unattempted areas.',
  },
  {
    icon: Map,
    title: 'Personalized Roadmaps',
    desc: 'Actionable 5-step learning sequences tied directly to demonstrated gaps and chosen student interests.',
  },
  {
    icon: Compass,
    title: 'Opportunity Matching',
    desc: 'Discover hackathons, competitions, and opt-in teammate matching aligned with your verified skill profile.',
  },
];

export function LandingPage() {
  const { enterDemoMode, isAuthenticated } = useApp();
  const navigate = useNavigate();
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'contact' | null>(null);

  const handleDemoLaunch = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-white bg-hero-mesh border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-xs font-semibold text-indigo-700">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
              Evidence-Based Student Capability Discovery
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Discover What You&apos;re Truly Capable Of.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Go beyond marks and certificates. Discover your hidden strengths through AI-powered assessments,
              real-world challenges, and project-based learning.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-all whitespace-nowrap"
              >
                <span>Discover Your Skills</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/how-it-works"
                className="inline-flex items-center px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Explore How It Works
              </Link>
              <button
                onClick={handleDemoLaunch}
                className="inline-flex items-center px-4 py-3 text-sm font-semibold text-indigo-700 hover:text-indigo-900 transition-colors whitespace-nowrap"
              >
                Launch Judge Demo
              </button>
            </div>
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span>6 Core Skill Dimensions</span>
              <span aria-hidden="true">·</span>
              <span>45+ Level-Calibrated Questions</span>
              <span aria-hidden="true">·</span>
              <span>15 Practical Challenges</span>
              <span aria-hidden="true">·</span>
              <span>9 Guided Projects</span>
            </div>
          </div>

          {/* Interactive Skill Dashboard Visual Preview */}
          <div className="lg:col-span-6">
            <div className="bg-white/90 backdrop-blur border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xl shadow-slate-200/60">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Illustrative Sample Skill Profile</p>
                  <p className="text-base font-semibold text-slate-900">Aarav Sharma · Undergraduate</p>
                </div>
                <span className="text-xs font-mono text-indigo-700 font-medium">Sample Data</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 items-center">
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="72%" data={SAMPLE_RADAR_DATA}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="skill" tick={{ fill: '#334155', fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar
                        name="Demo Score"
                        dataKey="score"
                        stroke="#4f46e5"
                        fill="#4f46e5"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {SAMPLE_RADAR_DATA.map((item) => (
                    <div key={item.skill} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{item.skill}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {item.score}/100
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>Weighted: 25% Knowledge · 35% Challenges · 40% Projects</span>
                <button
                  onClick={handleDemoLaunch}
                  className="font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
                >
                  Inspect Full Demo →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
              <img
                src="/src/assets/images/hero_student_innovation_1797098836376.jpg"
                alt="Students collaborating around laptops and notebooks in a sunlit innovation lab"
                referrerPolicy="no-referrer"
                className="w-full h-72 object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Why marks alone leave hidden potential unseen
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Traditional transcripts measure recall under exam pressure, leaving creative builders, analytical
              thinkers, and community problem solvers without clear feedback on what they can actually do.
            </p>
            <div className="grid sm:grid-cols-2 gap-6 pt-2">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Unclear personal strengths</h3>
                <p className="text-sm text-slate-600">
                  Students often struggle to identify whether their edge lies in logic, design, technical execution, or communication.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Marks miss practical ability</h3>
                <p className="text-sm text-slate-600">
                  Written exam percentages rarely capture debugging resilience, creativity, or real-world prioritization.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Limited proof opportunities</h3>
                <p className="text-sm text-slate-600">
                  Beginners and non-metro students lack structured ways to demonstrate hands-on skills before internships.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Uncertain next steps</h3>
                <p className="text-sm text-slate-600">
                  Without evidence-based guidance, learners guess which courses or mini-projects will close real skill gaps.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="bg-white border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Six dimensions of demonstrated student capability
            </h2>
            <p className="text-slate-600">
              SkillSight AI separates objective concept checks from rubric-guided practical evaluations and never penalizes
              unattempted categories with artificial zero scores.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SIX_DIMENSIONS.map((dim) => (
              <div key={dim.num} className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-indigo-700">{dim.num}.</span>
                <h3 className="text-base font-semibold text-slate-900">{dim.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{dim.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              From curiosity to a verified skill roadmap in seven steps
            </h2>
            <p className="text-slate-600">
              Built for school students, undergraduates, postgraduates, and self-taught learners alike.
            </p>
          </div>
          <Link
            to="/how-it-works"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
          >
            View Detailed Scoring Methodology →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="font-mono text-xs font-semibold text-slate-400">Step {item.step}</p>
              <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Complete platform modules built for real student growth
            </h2>
            <p className="text-slate-600">
              Every evaluation is grounded in explicit rubrics, structured JSON validation, and transparent student evidence.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLATFORM_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="border border-slate-200 rounded-xl p-6 space-y-3 bg-white">
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section id="impact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center bg-slate-900 text-white rounded-2xl p-8 sm:p-12">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance]">
              Empowering students and institutions to recognize practical capability fairly
            </h2>
            <p className="text-slate-300 leading-relaxed">
              SkillSight AI does not confuse English fluency with intelligence or treat any assessment as a permanent
              label. Every score links back to concrete work and a clear next milestone students can act on today.
            </p>
            <div className="grid sm:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
              <div>
                <p className="font-mono text-2xl font-bold text-white tabular-nums">25%</p>
                <p className="text-xs text-slate-400 mt-1">Objective Knowledge Weight</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-white tabular-nums">35%</p>
                <p className="text-xs text-slate-400 mt-1">Practical Challenge Weight</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-white tabular-nums">40%</p>
                <p className="text-xs text-slate-400 mt-1">Applied Project Weight</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-800/70 border border-slate-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-indigo-300 text-sm font-medium">
              <ShieldCheck className="w-5 h-5" />
              <span>Fairness & Privacy Guarantees</span>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>1. Unattempted skills show &ldquo;Not Assessed&rdquo; rather than zero.</li>
              <li>2. External GitHub links are never misrepresented as executed code.</li>
              <li>3. Student records stay private unless explicitly opted into team matching.</li>
            </ul>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="px-4 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-colors"
              >
                Create Student Account
              </Link>
              <button
                onClick={handleDemoLaunch}
                className="px-4 py-2.5 bg-slate-700 text-white text-sm font-medium rounded-lg hover:bg-slate-600 transition-colors"
              >
                Try Demo Mode
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-slate-900">SkillSight AI</p>
            <p className="text-xs text-slate-500 mt-1">
              Discover Your Hidden Potential · Evidence-based student skill discovery.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <Link to="/how-it-works" className="hover:text-slate-900">
              About
            </Link>
            <button onClick={() => setLegalModal('contact')} className="hover:text-slate-900">
              Contact
            </button>
            <button onClick={() => setLegalModal('privacy')} className="hover:text-slate-900">
              Privacy Policy
            </button>
            <button onClick={() => setLegalModal('terms')} className="hover:text-slate-900">
              Terms
            </button>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                {legalModal === 'privacy'
                  ? 'Privacy Policy & Minor Safeguards'
                  : legalModal === 'terms'
                    ? 'Terms of Use & Evaluation Transparency'
                    : 'Contact SkillSight AI'}
              </h3>
              <button
                onClick={() => setLegalModal(null)}
                aria-label="Close dialog"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {legalModal === 'privacy' && (
              <div className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
                <p>
                  SkillSight AI collects only essential educational context (education level, stream, interests, and
                  submitted responses) strictly scoped to your authenticated Firebase user ID.
                </p>
                <p>
                  Private student profiles are never exposed to other students. For learners under 18, guardian consent
                  acknowledgment is collected during onboarding and team-matching opt-in remains disabled by default.
                </p>
              </div>
            )}
            {legalModal === 'terms' && (
              <div className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
                <p>
                  AI-powered evaluations analyze only the text, metadata, and files you explicitly submit. They provide
                  structured formative feedback and never serve as a permanent judgment of human potential.
                </p>
              </div>
            )}
            {legalModal === 'contact' && (
              <div className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
                <p>
                  For institutional pilots, rubric feedback, or hackathon inquiries, reach the SkillSight AI team at{' '}
                  <span className="font-mono text-slate-900">support@skillsight.example</span>.
                </p>
              </div>
            )}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
