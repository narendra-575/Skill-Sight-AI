import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../contexts/AppContext';
import type { AgeGroup, EducationLevel } from '../types';
import { INTEREST_OPTIONS } from './RegisterPage';

export function OnboardingPage() {
  const { userAccount, studentProfile, saveOnboarding } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(userAccount?.name || '');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(userAccount?.educationLevel || 'Undergraduate');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(studentProfile?.ageGroup || '18-22');
  const [classOrYear, setClassOrYear] = useState(studentProfile?.classOrYear || '');
  const [branch, setBranch] = useState(studentProfile?.branch || '');
  const [country, setCountry] = useState(studentProfile?.country || 'India');
  const [interests, setInterests] = useState<string[]>(
    userAccount?.interests && userAccount.interests.length > 0 ? userAccount.interests : ['Technology', 'Creativity']
  );
  const [minorConsentAccepted, setMinorConsentAccepted] = useState(studentProfile?.minorConsentAccepted || false);
  const [guardianEmail, setGuardianEmail] = useState(studentProfile?.guardianEmail || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (userAccount) {
      setName(userAccount.name);
      setEducationLevel(userAccount.educationLevel);
      if (userAccount.interests.length > 0) setInterests(userAccount.interests);
    }
  }, [userAccount]);

  const isMinor = ageGroup === 'Under 13' || ageGroup === '13-17';

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : prev.length < 15 ? [...prev, item] : prev
    );
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) return setErrorMsg('Please enter your display name.');
    if (interests.length === 0) return setErrorMsg('Select at least one interest.');
    if (isMinor && !minorConsentAccepted) {
      return setErrorMsg('Guardian consent confirmation is required for learners under 18.');
    }

    setSaving(true);
    try {
      await saveOnboarding({
        name,
        educationLevel,
        ageGroup,
        classOrYear,
        branch,
        country,
        interests,
        minorConsentAccepted: isMinor ? minorConsentAccepted : true,
        guardianEmail: isMinor ? guardianEmail : undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save onboarding profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="flex-1 py-12 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-medium text-indigo-700">Guided Onboarding · Step {step} of 3</p>
              <h1 className="font-display text-xl font-bold text-slate-900 mt-1">
                {step === 1
                  ? 'Tell us about your academic stage'
                  : step === 2
                    ? 'Choose topics you want to explore'
                    : 'Privacy & ready to start'}
              </h1>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{Math.round((step / 3) * 100)}%</span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">{errorMsg}</div>
          )}

          <form onSubmit={handleFinish} className="space-y-5">
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Education Level</label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="School">School</option>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Postgraduate">Postgraduate</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Age Group</label>
                    <select
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Under 13">Under 13</option>
                      <option value="13-17">13-17</option>
                      <option value="18-22">18-22</option>
                      <option value="23+">23+</option>
                    </select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Class / College Year</label>
                    <input
                      type="text"
                      value={classOrYear}
                      onChange={(e) => setClassOrYear(e.target.value)}
                      placeholder="e.g., Class 12 or 1st Year"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Branch / Stream</label>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="e.g., Computer Science"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  We use your interests to recommend relevant practical challenges, guided projects, and roadmap milestones.
                </p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const selected = interests.includes(item);
                    return (
                      <button
                        type="button"
                        key={item}
                        onClick={() => toggleInterest(item)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Your Setup Summary</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {name} · {educationLevel} · {interests.slice(0, 4).join(', ')}
                  </p>
                </div>

                {isMinor && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                      <ShieldCheck className="w-4 h-4 text-amber-700" />
                      <span>Guardian Consent Required (Under 18)</span>
                    </div>
                    <input
                      type="email"
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      placeholder="Parent / guardian email (optional)"
                      className="w-full px-3 py-2 text-sm border border-amber-300 rounded-lg bg-white"
                    />
                    <label className="flex items-start gap-2.5 text-xs text-amber-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={minorConsentAccepted}
                        onChange={(e) => setMinorConsentAccepted(e.target.checked)}
                        className="mt-0.5 rounded border-amber-400"
                      />
                      <span>I confirm a parent or guardian approves my participation in SkillSight AI.</span>
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Back
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  <span>{saving ? 'Saving Profile...' : 'Enter Student Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
