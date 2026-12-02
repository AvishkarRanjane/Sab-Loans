import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';

const LoanComparisonPage = lazy(() => import('./pages/LoanComparisonPage').then((m) => ({ default: m.LoanComparisonPage })));
const LoanApplicationWizard = lazy(() => import('./pages/LoanApplicationWizard').then((m) => ({ default: m.LoanApplicationWizard })));
const CareersPage = lazy(() => import('./pages/CareersPage').then((m) => ({ default: m.CareersPage })));
const BlogPage = lazy(() => import('./pages/BlogPage').then((m) => ({ default: m.BlogPage })));
const BlogDetailPage = lazy(() => import('./pages/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const ChannelPartnerPage = lazy(() => import('./pages/ChannelPartnerPage').then((m) => ({ default: m.ChannelPartnerPage })));
const CustomerLoginPage = lazy(() => import('./pages/CustomerLoginPage').then((m) => ({ default: m.CustomerLoginPage })));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage })));
const AgentRegistrationPage = lazy(() => import('./pages/AgentRegistrationPage').then((m) => ({ default: m.AgentRegistrationPage })));
const AgentLoginPage = lazy(() => import('./pages/AgentLoginPage').then((m) => ({ default: m.AgentLoginPage })));
const AgentDashboardPage = lazy(() => import('./pages/AgentDashboardPage').then((m) => ({ default: m.AgentDashboardPage })));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AgentAdminDashboard = lazy(() => import('./pages/AgentAdminDashboard').then((m) => ({ default: m.AgentAdminDashboard })));
const ContentAdminDashboard = lazy(() => import('./pages/ContentAdminDashboard').then((m) => ({ default: m.ContentAdminDashboard })));

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }

    const targetId = hash.slice(1);
    let attempts = 0;
    let timerId = null;

    const tryScroll = () => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (attempts < 12) {
        attempts += 1;
        timerId = setTimeout(tryScroll, 80);
      }
    };

    tryScroll();
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [pathname, hash]);

  return null;
}

function PageFallback() {
  return (
    <div className="container" style={{ padding: '48px 0' }}>
      <div className="card-panel">Loading page...</div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <>
      <ScrollManager />
      <Navbar />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/loans/:slug" element={<LoanComparisonPage />} />
          <Route path="/apply/:slug" element={<LoanApplicationWizard />} />
          <Route path="/career" element={<CareersPage />} />
          <Route path="/about" element={<Navigate to="/career" replace />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogDetailPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/agent-channel-partner" element={<ChannelPartnerPage />} />

          {/* Customer Auth & Dashboard */}
          <Route path="/login" element={<CustomerLoginPage />} />
          <Route path="/dashboard" element={<UserDashboardPage />} />
          <Route path="/user-dashboard" element={<Navigate to="/dashboard" replace />} />

          {/* Channel Partner (Agent) Portal */}
          <Route path="/agent-registration" element={<AgentRegistrationPage />} />
          <Route path="/agent-login" element={<AgentLoginPage />} />
          <Route path="/agent-dashboard" element={<AgentDashboardPage />} />

          {/* Role-Based Admin Portals */}
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route path="/agent-admin" element={<AgentAdminDashboard />} />
          <Route path="/content-admin" element={<ContentAdminDashboard />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
