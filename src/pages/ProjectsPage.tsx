import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, FileUp, FolderGit2, Save, Send, X } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { GUIDED_PROJECTS } from '../data/challengesData';
import { useApp } from '../contexts/AppContext';
import type { GuidedProjectTemplate, ProjectSubmission } from '../types';

export function ProjectsPage() {
  const { projects, saveProjectDraft, submitProjectForEvaluation } = useApp();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'my-projects' | 'guided' | 'submit-existing'>('my-projects');
  const [selectedGuided, setSelectedGuided] = useState<GuidedProjectTemplate | null>(null);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // Submission Form State
  const [mode, setMode] = useState<'existing' | 'guided'>('existing');
  const [title, setTitle] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [description, setDescription] = useState('');
  const [techInput, setTechInput] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [contribution, setContribution] = useState('');
  const [challengesFaced, setChallengesFaced] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [viewingProject, setViewingProject] = useState<ProjectSubmission | null>(null);

  const startGuidedProject = (template: GuidedProjectTemplate) => {
    setMode('guided');
    setSelectedGuided(template);
    setEditingId(undefined);
    setTitle(template.title);
    setProblemStatement(template.problemStatement);
    setDescription('');
    setTechInput('');
    setGithubUrl('');
    setContribution('');
    setChallengesFaced('');
    setFiles([]);
    setTab('submit-existing');
  };

  const resumeDraft = (proj: ProjectSubmission) => {
    setMode(proj.mode);
    setEditingId(proj.id);
    setSelectedGuided(
      proj.guidedProjectId ? GUIDED_PROJECTS.find((g) => g.id === proj.guidedProjectId) || null : null
    );
    setTitle(proj.title);
    setProblemStatement(proj.problemStatement || '');
    setDescription(proj.description);
    setTechInput(proj.technologies.join(', '));
    setGithubUrl(proj.githubUrl || '');
    setContribution(proj.contribution || '');
    setChallengesFaced(proj.challengesFaced || '');
    setTab('submit-existing');
  };

  const parseTechs = () =>
    techInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 20);

  const handleSaveDraft = async () => {
    if (!title.trim()) return showToast('Enter a project title before saving.', 'error');
    setSubmitting(true);
    try {
      await saveProjectDraft({
        id: editingId,
        mode,
        guidedProjectId: selectedGuided?.id,
        title,
        description: description || 'Draft in progress',
        problemStatement,
        technologies: parseTechs(),
        githubUrl,
        contribution,
        challengesFaced,
      });
      setTab('my-projects');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save draft.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      return showToast('Project title and description are required.', 'error');
    }
    setSubmitting(true);
    try {
      const saved = await submitProjectForEvaluation({
        id: editingId,
        mode,
        guidedProjectId: selectedGuided?.id,
        title,
        description,
        problemStatement,
        technologies: parseTechs(),
        githubUrl,
        contribution,
        challengesFaced,
        files,
      });
      setViewingProject(saved);
      setTab('my-projects');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Project evaluation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Projects & Mini-Builds"
      breadcrumb="Dashboard / My Projects"
      action={
        <button
          onClick={() => {
            setMode('existing');
            setSelectedGuided(null);
            setEditingId(undefined);
            setTitle('');
            setProblemStatement('');
            setDescription('');
            setTechInput('');
            setGithubUrl('');
            setContribution('');
            setChallengesFaced('');
            setFiles([]);
            setTab('submit-existing');
          }}
          className="px-4 py-2 bg-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-indigo-700 whitespace-nowrap"
        >
          Submit Existing Project
        </button>
      }
    >
      <div className="space-y-6">
        {/* Segmented Navigation */}
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button
            onClick={() => setTab('my-projects')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'my-projects' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Submissions ({projects.length})
          </button>
          <button
            onClick={() => setTab('guided')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'guided' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Guided Mini-Projects ({GUIDED_PROJECTS.length})
          </button>
          <button
            onClick={() => setTab('submit-existing')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'submit-existing' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Project Submission Form
          </button>
        </div>

        {/* Tab 1: My Submissions */}
        {tab === 'my-projects' && (
          <div className="space-y-4">
            {projects.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <FolderGit2 className="w-8 h-8 text-indigo-600 mx-auto" />
                <h2 className="text-base font-semibold text-slate-900">No projects submitted yet</h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Upload an existing project or pick a beginner-to-advanced Guided Mini-Project to receive structured
                  rubric feedback.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    onClick={() => setTab('guided')}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                  >
                    Browse Guided Projects
                  </button>
                  <button
                    onClick={() => setTab('submit-existing')}
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                  >
                    Submit Existing Repo
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500">
                        {proj.mode === 'guided' ? 'Guided Mini-Project' : 'Existing Project'} · Status: {proj.status}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900">{proj.title}</h3>
                      <p className="text-sm text-slate-600 line-clamp-3">{proj.description}</p>
                      {proj.technologies.length > 0 && (
                        <p className="text-xs font-mono text-slate-500">{proj.technologies.join(' · ')}</p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                        {proj.evaluation ? `Score: ${proj.evaluation.score}/100` : proj.status}
                      </span>
                      {proj.status === 'Draft' ? (
                        <button
                          onClick={() => resumeDraft(proj)}
                          className="px-3.5 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                        >
                          Resume Draft
                        </button>
                      ) : (
                        <button
                          onClick={() => setViewingProject(proj)}
                          className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
                        >
                          View Evaluation
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Guided Mini-Projects */}
        {tab === 'guided' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {GUIDED_PROJECTS.map((gp) => (
              <div
                key={gp.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                {gp.coverImage && (
                  <img
                    src={gp.coverImage}
                    alt={gp.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-40 object-cover border-b border-slate-200"
                  />
                )}
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      {gp.difficulty} · {gp.primarySkills.join(' · ')}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">{gp.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{gp.objective}</p>
                    <ul className="text-xs text-slate-600 list-disc pl-4 space-y-1 pt-1">
                      {gp.requirements.map((req) => (
                        <li key={req}>{req}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => startGuidedProject(gp)}
                    className="w-full py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    Start Guided Build
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Submission Form */}
        {tab === 'submit-existing' && (
          <form
            onSubmit={handleSubmitEvaluation}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <div className="border-b border-slate-100 pb-4">
              <p className="text-xs font-medium text-indigo-700">
                {mode === 'guided' ? 'Option B · Guided Mini-Project Submission' : 'Option A · Existing Project Upload'}
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {selectedGuided ? selectedGuided.title : 'Submit Project Evidence'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Note: SkillSight AI evaluates your documented architecture, problem framing, and supporting files. External GitHub repositories are never executed on our servers.
              </p>
            </div>

            {selectedGuided && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">Guided Build Checklist</p>
                <ul className="list-disc pl-4 space-y-1">
                  {selectedGuided.instructions.map((inst) => (
                    <li key={inst}>{inst}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Campus Water Monitor"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">GitHub Repository URL</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Problem Being Solved</label>
              <input
                type="text"
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What concrete user or community problem does this address?"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Description & Technical Architecture *
              </label>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain how your project works, core features, data flow, and design decisions..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Technologies Used (comma-separated)
                </label>
                <input
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  placeholder="React, TypeScript, Firebase, Python"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Supporting Screenshots / Docs</label>
                <label className="flex items-center gap-2 px-3 py-2 text-xs text-slate-600 border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                  <FileUp className="w-4 h-4 text-slate-400" />
                  <span className="truncate">
                    {files.length > 0 ? `${files.length} file(s) selected` : 'Upload images or PDF (max 5 MB each)'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.pdf,.md,.txt"
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 4))}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Your Individual Contribution</label>
              <textarea
                rows={2}
                value={contribution}
                onChange={(e) => setContribution(e.target.value)}
                placeholder="Which parts did you personally design, build, or test?"
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Challenges Faced & Lessons Learned</label>
              <textarea
                rows={2}
                value={challengesFaced}
                onChange={(e) => setChallengesFaced(e.target.value)}
                placeholder="What bugs, constraints, or trade-offs did you overcome?"
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Evaluating with Gemini...' : 'Submit for AI Evaluation'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Project Evaluation Modal */}
      {viewingProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {viewingProject.mode === 'guided' ? 'Guided Mini-Project' : 'Existing Project'} · {viewingProject.status}
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-1">{viewingProject.title}</h2>
                {viewingProject.githubUrl && (
                  <a
                    href={viewingProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-1"
                  >
                    <span>{viewingProject.githubUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <button
                onClick={() => setViewingProject(null)}
                aria-label="Close project evaluation"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewingProject.evaluation && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>AI Evaluation ({viewingProject.evaluation.confidence} Confidence)</span>
                  </div>
                  <span className="font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                    {viewingProject.evaluation.score}/100
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{viewingProject.evaluation.evidenceSummary}</p>

                <div className="grid sm:grid-cols-2 gap-3">
                  {viewingProject.evaluation.criteriaBreakdown.map((cb) => (
                    <div key={cb.criterion} className="border border-slate-200 rounded-lg p-3 space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{cb.criterion}</span>
                        <span className="font-mono text-indigo-700 tabular-nums">
                          {cb.score}/{cb.maxPoints}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{cb.comment}</p>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 space-y-1">
                    <p className="font-semibold text-emerald-900">Strengths</p>
                    <ul className="list-disc pl-4 text-emerald-900 space-y-1">
                      {viewingProject.evaluation.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5 space-y-1">
                    <p className="font-semibold text-amber-900">Next Improvements</p>
                    <ul className="list-disc pl-4 text-amber-900 space-y-1">
                      {viewingProject.evaluation.improvements.map((imp, i) => (
                        <li key={i}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="text-xs text-slate-400">{viewingProject.evaluation.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
