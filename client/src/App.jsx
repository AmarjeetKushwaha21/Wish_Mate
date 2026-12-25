import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { LandingPage } from './pages/public/LandingPage.jsx';
import {
  FeaturesPage,
  HowItWorksPage,
  AboutPage,
  ContactPage,
  PrivacyPage,
  TermsPage,
} from './pages/public/InfoPages.jsx';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { BirthdaysListPage } from './pages/BirthdaysListPage.jsx';
import { BirthdayFormPage } from './pages/BirthdayFormPage.jsx';
import { BirthdayDetailPage } from './pages/BirthdayDetailPage.jsx';
import { CsvImportPage } from './pages/CsvImportPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { TemplatesPage } from './pages/TemplatesPage.jsx';
import { NotificationHistoryPage } from './pages/NotificationHistoryPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { EmailSettingsPage } from './pages/EmailSettingsPage.jsx';
import { WhatsAppSettingsPage } from './pages/WhatsAppSettingsPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public marketing & legal pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
      </Route>

      {/* Auth pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* Authenticated App Workspace */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/birthdays" element={<BirthdaysListPage />} />
        <Route path="/birthdays/new" element={<BirthdayFormPage />} />
        <Route path="/birthdays/import" element={<CsvImportPage />} />
        <Route path="/birthdays/:id" element={<BirthdayDetailPage />} />
        <Route path="/birthdays/:id/edit" element={<BirthdayFormPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/notifications" element={<NotificationHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/email" element={<EmailSettingsPage />} />
        <Route path="/settings/whatsapp" element={<WhatsAppSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
