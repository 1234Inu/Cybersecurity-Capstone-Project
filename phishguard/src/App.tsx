import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CampaignAnalyticsPage } from './pages/admin/CampaignAnalyticsPage';
import { CampaignsPage } from './pages/admin/CampaignsPage';
import { CreateCampaignWizard } from './pages/admin/CreateCampaignWizard';
import { TemplateLibraryPage } from './pages/admin/TemplateLibraryPage';
import { UsersPage } from './pages/admin/UsersPage';
import { LearnerCampaignsPage } from './pages/learner/LearnerCampaignsPage';
import { LearnerDashboard } from './pages/learner/LearnerDashboard';
import { LearnerProgressPage } from './pages/learner/LearnerProgressPage';
import { ReportedSuccessPage } from './pages/learner/ReportedSuccessPage';
import { SimulatedInboxPage } from './pages/learner/SimulatedInboxPage';
import { TeachableMomentPage } from './pages/learner/TeachableMomentPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ErrorBoundary>
            <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Admin routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/campaigns"
              element={
                <ProtectedRoute allowedRole="admin">
                  <CampaignsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/campaigns/new"
              element={
                <ProtectedRoute allowedRole="admin">
                  <CreateCampaignWizard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/campaigns/:id"
              element={
                <ProtectedRoute allowedRole="admin">
                  <CampaignAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/templates"
              element={
                <ProtectedRoute allowedRole="admin">
                  <TemplateLibraryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRole="admin">
                  <UsersPage />
                </ProtectedRoute>
              }
            />

            {/* Learner routes */}
            <Route
              path="/learner/dashboard"
              element={
                <ProtectedRoute allowedRole="learner">
                  <LearnerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learner/campaigns"
              element={
                <ProtectedRoute allowedRole="learner">
                  <LearnerCampaignsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/inbox"
              element={
                <ProtectedRoute allowedRole="learner">
                  <SimulatedInboxPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/simulation/teachable/:recipientId"
              element={
                <ProtectedRoute allowedRole="learner">
                  <TeachableMomentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/simulation/reported/:recipientId"
              element={
                <ProtectedRoute allowedRole="learner">
                  <ReportedSuccessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/progress"
              element={
                <ProtectedRoute allowedRole="learner">
                  <LearnerProgressPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
