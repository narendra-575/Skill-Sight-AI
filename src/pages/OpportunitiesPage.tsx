import { useMemo, useState } from 'react';
import { ExternalLink, ShieldCheck, Users } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../contexts/AppContext';
import type { Opportunity } from '../types';

const OPP_CATEGORIES: Array<'All' | Opportunity['category']> = [
  'All',
  'Hackathon',
  'Competition',
  'Learning Program',
  'Internship',
  'Team Collaboration',
];

export function OpportunitiesPage() {
  const { opportunities, skillProfile, userAccount, studentProfile, teamOptIns, updateProfileInfo, isDemoMode } =
    useApp();
  const [catFilter, setCatFilter] = useState<'All' | Opportunity['category']>('All');
  const [lookingFor, setLookingFor] = useState('Open to hackathon & sustainability project collaborators');
  const [togglingOptIn, setTogglingOptIn] = useState(false);

  const rankedOpportunities = useMemo(() => {
    const userLevel = userAccount?.educationLevel || 'Undergraduate';
    const userSkills = skillProfile ? Object.values(skillProfile.skills) : [];

    return opportunities
      .filter((o) => (catFilter === 'All' ? true : o.category === catFilter))
      .map((opp) => {
        let matchPoints = 0;
        if (opp.educationLevels.includes(userLevel)) matchPoints += 35;

        const matchingSkillScores = opp.requiredSkills.map((req) => {
          const found = userSkills.find((s) => s.label === req);
          return found?.score ?? null;
        });

        const assessedMatches = matchingSkillScores.filter((x): x is number => x !== null);
        if (assessedMatches.length > 0) {
          const avg = assessedMatches.reduce((a, b) => a + b, 0) / assessedMatches.length;
          matchPoints += Math.round((avg / 100) * 65);
        } else {
          matchPoints += 25; // Baseline interest/eligibility alignment when not yet assessed
        }

        return { opp, matchPct: Math.min(98, matchPoints) };
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [opportunities, catFilter, userAccount?.educationLevel, skillProfile]);

  const handleToggleTeamMatch = async () => {
    setTogglingOptIn(true);
    try {
      await updateProfileInfo({
        openToTeamMatch: !(studentProfile?.openToTeamMatch ?? false),
        lookingFor,
      });
    } finally {
      setTogglingOptIn(false);
    }
  };

  return (
    <DashboardLayout
      title="Opportunities & Team Matching"
      breadcrumb="Dashboard / Opportunities"
    >
      <div className="space-y-8">
        {/* Transparency Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Sample vs. Verified Opportunities</h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Listings marked <span className="font-mono font-semibold">Sample</span> are illustrative templates showing
              how SkillSight AI matches your profile. Verified live programs added by platform administrators are labeled{' '}
              <span className="font-mono font-semibold">Verified</span>.
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {OPP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                catFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Opportunities Grid */}
        <div className="grid md:grid-cols-2 gap-5">
          {rankedOpportunities.map(({ opp, matchPct }) => (
            <div key={opp.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">
                    {opp.category} · {opp.verifiedStatus} Opportunity
                  </span>
                  <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                    {matchPct}% Profile Fit
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{opp.title}</h3>
                <p className="text-xs text-slate-500">{opp.organization}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{opp.description}</p>
                <div className="pt-1 text-xs text-slate-600 space-y-1">
                  <p>
                    <span className="font-semibold text-slate-800">Eligibility: </span>
                    {opp.eligibility}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Relevant Skills: </span>
                    {opp.requiredSkills.join(', ')}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500">{opp.deadlineLabel || 'Open Listing'}</span>
                <a
                  href={opp.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <span>View Details</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Opt-In Team Matching */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
                <Users className="w-5 h-5 text-indigo-600" />
                <h2>Complementary Team Matching (Opt-In Only)</h2>
              </div>
              <p className="text-xs text-slate-600 max-w-2xl">
                Private student profiles remain strictly private. Only if you explicitly opt in below will an anonymized
                collaboration card (no email or personal contact info) appear to peers looking for complementary skills.
              </p>
            </div>
            {!isDemoMode && (
              <button
                onClick={handleToggleTeamMatch}
                disabled={togglingOptIn}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  studentProfile?.openToTeamMatch
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {togglingOptIn
                  ? 'Updating...'
                  : studentProfile?.openToTeamMatch
                    ? 'Opted In (Click to Leave)'
                    : 'Opt In to Team Matching'}
              </button>
            )}
          </div>

          {!isDemoMode && (
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="text-xs font-medium text-slate-700 shrink-0">Collaboration Goal:</label>
              <input
                type="text"
                value={lookingFor}
                onChange={(e) => setLookingFor(e.target.value)}
                className="flex-1 w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          )}

          {teamOptIns.length === 0 ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                No peers have opted into public collaboration cards yet. Opt in above to publish your skill summary card.
              </span>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamOptIns.map((peer) => (
                <div key={peer.studentId} className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-slate-900">{peer.displayLabel}</p>
                  <p className="text-xs text-indigo-700 font-medium">Top Skills: {peer.topSkills.join(', ')}</p>
                  <p className="text-xs text-slate-600">{peer.lookingFor}</p>
                  <p className="text-xs text-slate-400">Interests: {peer.interests.slice(0, 4).join(' · ')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
