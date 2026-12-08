import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StudioAppProvider } from './context/StudioAppContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { DivisionDetailPage, ServicesHubPage } from './pages/public/ServicesPages';
import { PortfolioDetailPage, PortfolioPage } from './pages/public/PortfolioPages';
import { TalentDirectoryPage, TalentProfilePage } from './pages/public/TalentPages';
import { EquipmentCataloguePage, EquipmentDetailPage } from './pages/public/EquipmentPages';
import { CareersPage, ContactPage } from './pages/public/ContactAndCareersPages';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  StudioOnboardingPage,
} from './pages/auth/AuthPages';
import { DashboardWorkspace } from './pages/dashboard/DashboardPages';
import { AdminConsole } from './pages/admin/AdminPages';

export default function App() {
  return (
    <AuthProvider>
      <StudioAppProvider>
        <BrowserRouter>
          <Routes>
          {/* Public Website Routes */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            }
          />
          <Route
            path="/about"
            element={
              <PublicLayout>
                <AboutPage />
              </PublicLayout>
            }
          />
          <Route
            path="/services"
            element={
              <PublicLayout>
                <ServicesHubPage />
              </PublicLayout>
            }
          />
          <Route
            path="/services/:slug"
            element={
              <PublicLayout>
                <DivisionDetailPage />
              </PublicLayout>
            }
          />
          <Route
            path="/portfolio"
            element={
              <PublicLayout>
                <PortfolioPage />
              </PublicLayout>
            }
          />
          <Route
            path="/portfolio/:slug"
            element={
              <PublicLayout>
                <PortfolioDetailPage />
              </PublicLayout>
            }
          />
          <Route
            path="/talent"
            element={
              <PublicLayout>
                <TalentDirectoryPage />
              </PublicLayout>
            }
          />
          <Route
            path="/talent/:slug"
            element={
              <PublicLayout>
                <TalentProfilePage />
              </PublicLayout>
            }
          />
          <Route
            path="/equipment"
            element={
              <PublicLayout>
                <EquipmentCataloguePage />
              </PublicLayout>
            }
          />
          <Route
            path="/equipment/:slug"
            element={
              <PublicLayout>
                <EquipmentDetailPage />
              </PublicLayout>
            }
          />
          <Route
            path="/contact"
            element={
              <PublicLayout>
                <ContactPage />
              </PublicLayout>
            }
          />
          <Route
            path="/careers"
            element={
              <PublicLayout>
                <CareersPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/login"
            element={
              <PublicLayout>
                <LoginPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/register"
            element={
              <PublicLayout>
                <RegisterPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/forgot-password"
            element={
              <PublicLayout>
                <ForgotPasswordPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/reset-password"
            element={
              <PublicLayout>
                <ResetPasswordPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/callback"
            element={
              <PublicLayout>
                <AuthCallbackPage />
              </PublicLayout>
            }
          />
          <Route
            path="/auth/onboarding"
            element={
              <PublicLayout>
                <StudioOnboardingPage />
              </PublicLayout>
            }
          />

          {/* Private Operations Platform Routes */}
          <Route
            path="/dashboard/*"
            element={
              <ProtectedRoute requiredPermission="dashboard:access">
                <DashboardWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Administration Console Routes (Strictly Guarded) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredPermission="admin:console">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/clients"
            element={
              <ProtectedRoute requiredPermission="admin:crm">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/talents"
            element={
              <ProtectedRoute requiredPermission="admin:talents">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/projects"
            element={
              <ProtectedRoute requiredPermission="admin:projects">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/production"
            element={
              <ProtectedRoute requiredPermission="admin:production">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/equipment"
            element={
              <ProtectedRoute requiredPermission="admin:equipment">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rentals"
            element={
              <ProtectedRoute requiredPermission="admin:rentals">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute requiredPermission="admin:rentals">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/opportunities"
            element={
              <ProtectedRoute requiredPermission="admin:opportunities">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/content"
            element={
              <ProtectedRoute requiredPermission="admin:content">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/finance"
            element={
              <ProtectedRoute requiredPermission="admin:finance">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contracts"
            element={
              <ProtectedRoute requiredPermission="admin:finance">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute requiredPermission="admin:console">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredPermission="admin:users">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute requiredPermission="admin:audit">
                <AdminConsole />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute requiredPermission="admin:console">
                <AdminConsole />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </StudioAppProvider>
    </AuthProvider>
  );
}
