import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/routes/ProtectedRoute';
import { RoleGuard } from './components/routes/RoleGuard';

// Public Pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { OnboardingPage } from './pages/public/OnboardingPage';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ProfilePage } from './pages/student/ProfilePage';
import { PlacementDrivesPage } from './pages/student/PlacementDrivesPage';
import { PlacementDriveDetailPage } from './pages/student/PlacementDriveDetailPage';
import { SkillGapAnalysisPage } from './pages/student/SkillGapAnalysisPage';
import { DiagnosticOverviewPage } from './pages/student/DiagnosticOverviewPage';
import { AssessmentTakingPage } from './pages/student/AssessmentTakingPage';
import { AssessmentResultPage } from './pages/student/AssessmentResultPage';
import { StudyPlanPage } from './pages/student/StudyPlanPage';
import { QuestionBankPage } from './pages/student/QuestionBankPage';
import { MockInterviewSetupPage } from './pages/student/MockInterviewSetupPage';
import { MockInterviewSessionPage } from './pages/student/MockInterviewSessionPage';
import { MockInterviewFeedbackPage } from './pages/student/MockInterviewFeedbackPage';
import { ProgressAnalyticsPage } from './pages/student/ProgressAnalyticsPage';
import { NotificationsPage } from './pages/student/NotificationsPage';
import { SettingsPage } from './pages/student/SettingsPage';

// Officer Pages
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { OfficerDrivesPage } from './pages/officer/OfficerDrivesPage';
import { DriveFormPage } from './pages/officer/DriveFormPage';
import { DriveDetailConfigPage } from './pages/officer/DriveDetailConfigPage';
import { DriveApplicantsPage } from './pages/officer/DriveApplicantsPage';
import { OfficerProfilePage } from './pages/officer/OfficerProfilePage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { UserManagementPage } from './pages/admin/UserManagementPage';
import { QuestionManagementPage } from './pages/admin/QuestionManagementPage';
import { ResourceManagementPage } from './pages/admin/ResourceManagementPage';
import { MlStatusPage } from './pages/admin/MlStatusPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Authenticated Application Layout */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                {/* Student Portal Routes */}
                <Route element={<RoleGuard allowedRoles={['student']} />}>
                  <Route path="/student/dashboard" element={<StudentDashboard />} />
                  <Route path="/student/profile" element={<ProfilePage />} />
                  <Route path="/student/drives" element={<PlacementDrivesPage />} />
                  <Route path="/student/drives/:id" element={<PlacementDriveDetailPage />} />
                  <Route path="/student/drives/:id/skill-gap" element={<SkillGapAnalysisPage />} />
                  <Route path="/student/assessments/diagnostic" element={<DiagnosticOverviewPage />} />
                  <Route path="/student/assessments/taking/:id" element={<AssessmentTakingPage />} />
                  <Route path="/student/assessments/results/:id" element={<AssessmentResultPage />} />
                  <Route path="/student/study-plan" element={<StudyPlanPage />} />
                  <Route path="/student/question-bank" element={<QuestionBankPage />} />
                  <Route path="/student/interviews/setup" element={<MockInterviewSetupPage />} />
                  <Route path="/student/interviews/session/:id" element={<MockInterviewSessionPage />} />
                  <Route path="/student/interviews/feedback/:id" element={<MockInterviewFeedbackPage />} />
                  <Route path="/student/analytics" element={<ProgressAnalyticsPage />} />
                  <Route path="/student/notifications" element={<NotificationsPage />} />
                  <Route path="/student/settings" element={<SettingsPage />} />
                </Route>

                {/* Placement Officer Routes */}
                <Route element={<RoleGuard allowedRoles={['officer']} />}>
                  <Route path="/officer/dashboard" element={<OfficerDashboard />} />
                  <Route path="/officer/drives" element={<OfficerDrivesPage />} />
                  <Route path="/officer/drives/new" element={<DriveFormPage />} />
                  <Route path="/officer/drives/:id/config" element={<DriveDetailConfigPage />} />
                  <Route path="/officer/drives/:id/applicants" element={<DriveApplicantsPage />} />
                  <Route path="/officer/profile" element={<OfficerProfilePage />} />
                </Route>

                {/* Admin Routes */}
                <Route element={<RoleGuard allowedRoles={['admin']} />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/users" element={<UserManagementPage />} />
                  <Route path="/admin/questions" element={<QuestionManagementPage />} />
                  <Route path="/admin/resources" element={<ResourceManagementPage />} />
                  <Route path="/admin/ml-status" element={<MlStatusPage />} />
                  <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
                </Route>
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
