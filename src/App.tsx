/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { AppProvider, useApp } from './contexts/AppContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { ChallengesPage } from './pages/ChallengesPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RegisterPage } from './pages/RegisterPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillsPage } from './pages/SkillsPage';

function ProtectedStudentRoute({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, isAuthenticated, isDemoMode, userAccount } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Loading workspace...
      </div>
    );
  }

  if (!isAuthenticated && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }

  if (firebaseUser && !isDemoMode && userAccount && !userAccount.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

function ProtectedAuthOnlyRoute({ children }: { children: React.ReactNode }) {
  const { authReady, isAuthenticated, isDemoMode } = useApp();
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Verifying session...
      </div>
    );
  }
  if (!isAuthenticated && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route
                path="/onboarding"
                element={
                  <ProtectedAuthOnlyRoute>
                    <OnboardingPage />
                  </ProtectedAuthOnlyRoute>
                }
              />

              {/* Student Dashboard Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedStudentRoute>
                    <DashboardOverview />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/assessments"
                element={
                  <ProtectedStudentRoute>
                    <AssessmentsPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/challenges"
                element={
                  <ProtectedStudentRoute>
                    <ChallengesPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/projects"
                element={
                  <ProtectedStudentRoute>
                    <ProjectsPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/skills"
                element={
                  <ProtectedStudentRoute>
                    <SkillsPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/roadmap"
                element={
                  <ProtectedStudentRoute>
                    <RoadmapPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/opportunities"
                element={
                  <ProtectedStudentRoute>
                    <OpportunitiesPage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/profile"
                element={
                  <ProtectedStudentRoute>
                    <ProfilePage />
                  </ProtectedStudentRoute>
                }
              />
              <Route
                path="/dashboard/settings"
                element={
                  <ProtectedStudentRoute>
                    <SettingsPage />
                  </ProtectedStudentRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedAuthOnlyRoute>
                    <AdminDashboard section="overview" />
                  </ProtectedAuthOnlyRoute>
                }
              />
              <Route
                path="/admin/assessments"
                element={
                  <ProtectedAuthOnlyRoute>
                    <AdminDashboard section="assessments" />
                  </ProtectedAuthOnlyRoute>
                }
              />
              <Route
                path="/admin/challenges"
                element={
                  <ProtectedAuthOnlyRoute>
                    <AdminDashboard section="challenges" />
                  </ProtectedAuthOnlyRoute>
                }
              />
              <Route
                path="/admin/submissions"
                element={
                  <ProtectedAuthOnlyRoute>
                    <AdminDashboard section="submissions" />
                  </ProtectedAuthOnlyRoute>
                }
              />
              <Route
                path="/admin/opportunities"
                element={
                  <ProtectedAuthOnlyRoute>
                    <AdminDashboard section="opportunities" />
                  </ProtectedAuthOnlyRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
