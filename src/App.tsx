import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { BookmarkProvider } from './contexts/BookmarkContext';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { OpportunitiesPage } from './pages/public/OpportunitiesPage';
import { OpportunityDetailPage } from './pages/public/OpportunityDetailPage';
import { SavedOpportunitiesPage } from './pages/public/SavedOpportunitiesPage';
import { ScamRadarPage } from './pages/public/ScamRadarPage';
import {
  AboutPage,
  HowItWorksPage,
  PrivacyPage,
} from './pages/public/InfoPages';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOpportunitiesPage } from './pages/admin/AdminOpportunitiesPage';
import { AdminOpportunityFormPage } from './pages/admin/AdminOpportunityFormPage';
import { AdminVerificationPage } from './pages/admin/AdminVerificationPage';
import { AdminArchivedPage } from './pages/admin/AdminArchivedPage';

export default function App() {
  return (
    <AuthProvider>
      <BookmarkProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/opportunities"
              element={
                <PublicLayout>
                  <OpportunitiesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/opportunities/:slug"
              element={
                <PublicLayout>
                  <OpportunityDetailPage />
                </PublicLayout>
              }
            />
            <Route
              path="/categories/:slug"
              element={
                <PublicLayout>
                  <OpportunitiesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/saved"
              element={
                <PublicLayout>
                  <SavedOpportunitiesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/scam-radar"
              element={
                <PublicLayout>
                  <ScamRadarPage />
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
              path="/privacy"
              element={
                <PublicLayout>
                  <PrivacyPage />
                </PublicLayout>
              }
            />
            <Route
              path="/how-it-works"
              element={
                <PublicLayout>
                  <HowItWorksPage />
                </PublicLayout>
              }
            />

            {/* Admin / Editor Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/opportunities" element={<AdminOpportunitiesPage />} />
            <Route
              path="/admin/opportunities/new"
              element={<AdminOpportunityFormPage />}
            />
            <Route
              path="/admin/opportunities/:id/edit"
              element={<AdminOpportunityFormPage />}
            />
            <Route path="/admin/verification" element={<AdminVerificationPage />} />
            <Route path="/admin/archived" element={<AdminArchivedPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </BookmarkProvider>
    </AuthProvider>
  );
}
