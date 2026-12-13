import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../contexts/AppContext';
import type { AgeGroup, EducationLevel } from '../types';
import { INTEREST_OPTIONS } from './RegisterPage';

export function ProfilePage() {
  const { userAccount, studentProfile, updateProfileInfo, isDemoMode } = useApp();

  const [name, setName] = useState(userAccount?.name || '');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(userAccount?.educationLevel || 'Undergraduate');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(studentProfile?.ageGroup || '18-22');
  const [classOrYear, setClassOrYear] = useState(studentProfile?.classOrYear || '');
  const [branch, setBranch] = useState(studentProfile?.branch || '');
  const [country, setCountry] = useState(studentProfile?.country || '');
  const [bio, setBio] = useState(studentProfile?.bio || '');
  const [interests, setInterests] = useState<string[]>(userAccount?.interests || []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userAccount) {
      setName(userAccount.name);
      setEducationLevel(userAccount.educationLevel);
      setInterests(userAccount.interests);
    }
    if (studentProfile) {
      setAgeGroup(studentProfile.ageGroup);
      setClassOrYear(studentProfile.classOrYear);
      setBranch(studentProfile.branch);
      setCountry(studentProfile.country);
      setBio(studentProfile.bio || '');
    }
  }, [userAccount, studentProfile]);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : prev.length < 15 ? [...prev, item] : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfileInfo({
        name,
        educationLevel,
        ageGroup,
        classOrYear,
        branch,
        country,
        bio,
        interests,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Student Profile" breadcrumb="Dashboard / Profile">
      <form onSubmit={handleSave} className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">Academic Context & Interests</h2>
          <p className="text-xs text-slate-500 mt-1">
            {isDemoMode
              ? 'Demo Mode profile is read-only. Create an account to save custom profile edits.'
              : 'Your private profile is visible only to your account.'}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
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
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={userAccount?.email || ''}
              className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
            />
          </div>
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
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Class or College Year</label>
            <input
              type="text"
              value={classOrYear}
              onChange={(e) => setClassOrYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Branch or Stream</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Short Learning Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share what topics or real-world problems excite you..."
            className="w-full p-3 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Selected Interests</label>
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

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
