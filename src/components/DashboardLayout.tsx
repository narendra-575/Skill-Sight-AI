import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpenCheck,
  Compass,
  FolderGit2,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/assessments', label: 'My Assessments', icon: BookOpenCheck },
  { to: '/dashboard/challenges', label: 'Practical Challenges', icon: Lightbulb },
  { to: '/dashboard/projects', label: 'My Projects', icon: FolderGit2 },
  { to: '/dashboard/skills', label: 'My Skills', icon: Award },
  { to: '/dashboard/roadmap', label: 'Learning Roadmap', icon: Map },
  { to: '/dashboard/opportunities', label: 'Opportunities', icon: Compass },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin Overview', icon: ShieldCheck },
  { to: '/admin/assessments', label: 'Manage Assessments', icon: BookOpenCheck },
  { to: '/admin/challenges', label: 'Manage Challenges', icon: Lightbulb },
  { to: '/admin/submissions', label: 'Review Submissions', icon: FolderGit2 },
  { to: '/admin/opportunities', label: 'Manage Opportunities', icon: Compass },
];

export function DashboardLayout({
  title,
  breadcrumb,
  action,
  children,
}: {
  title: string;
  breadcrumb?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { userAccount, isDemoMode, isAdmin, exitDemoMode, logout } = useApp();

  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span>SkillSight AI</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p className="px-3 mb-2 text-xs font-medium text-slate-400">Student Workspace</p>
            <nav aria-label="Student sidebar" className="space-y-1">
              {STUDENT_NAV.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {isAdmin && (
            <div>
              <p className="px-3 mb-2 text-xs font-medium text-slate-400">Admin Console</p>
              <nav aria-label="Admin sidebar" className="space-y-1">
                {ADMIN_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center shrink-0">
              {(userAccount?.name || 'S').trim().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{userAccount?.name || 'Student'}</p>
              <p className="text-xs text-slate-500 truncate">
                {isDemoMode ? 'Sample Demo Dataset' : `${userAccount?.educationLevel || 'Student'} · ${userAccount?.email || ''}`}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {isDemoMode && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-amber-900 font-medium">
              Demo Mode Active — Displaying clearly labeled illustrative sample data for evaluation. Sign in to record your own assessments and live Gemini evaluations.
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/register"
                onClick={exitDemoMode}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline underline-offset-2"
              >
                Create Real Account
              </Link>
              <button
                onClick={() => {
                  exitDemoMode();
                  navigate('/');
                }}
                className="text-xs font-medium text-amber-900 hover:underline"
              >
                Exit Demo
              </button>
            </div>
          </div>
        )}

        <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {breadcrumb || (isAdminRoute ? 'Admin Console' : 'SkillSight Workspace')}
              </p>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">{action}</div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
