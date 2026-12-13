import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../components/Toast';
import { useApp } from '../contexts/AppContext';

export function SettingsPage() {
  const { userAccount, resetPassword, logout, isDemoMode, isAdmin } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sendingReset, setSendingReset] = useState(false);

  const handlePasswordReset = async () => {
    if (!userAccount?.email || isDemoMode) {
      showToast('Sign in with an email account to request a password reset.', 'info');
      return;
    }
    setSendingReset(true);
    try {
      await resetPassword(userAccount.email);
      showToast(`Password reset link sent to ${userAccount.email}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reset link.', 'error');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <DashboardLayout title="Account & Privacy Settings" breadcrumb="Dashboard / Settings">
      <div className="max-w-2xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-slate-900 font-semibold text-base">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h2>Account Security & Privacy</h2>
          </div>
          <div className="text-sm text-slate-600 space-y-1">
            <p>
              Signed in as: <span className="font-medium text-slate-900">{userAccount?.email || 'Guest'}</span>
            </p>
            <p>
              Role: <span className="font-mono text-xs text-indigo-700">{isAdmin ? 'Admin' : 'Student'}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handlePasswordReset}
              disabled={sendingReset || isDemoMode}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{sendingReset ? 'Sending...' : 'Send Password Reset Email'}</span>
            </button>

            <button
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700"
            >
              <LogOut className="w-4 h-4" />
              <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">Data Isolation & AI Transparency</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            All assessment attempts, challenge drafts, and project evaluations are stored in Firestore under rules scoped
            strictly to your authenticated user ID. Gemini evaluations run server-side and never expose credentials in
            browser code.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
