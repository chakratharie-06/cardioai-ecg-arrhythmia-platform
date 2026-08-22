import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AppLayout, AuthLayout } from '@/layouts/AppLayout';

// Pages
import LandingPage       from '@/pages/LandingPage';
import LoginPage         from '@/pages/LoginPage';
import RegisterPage      from '@/pages/RegisterPage';
import DashboardPage     from '@/pages/DashboardPage';
import ECGAnalysisPage   from '@/pages/ECGAnalysisPage';
import AnalysisDetailPage from '@/pages/AnalysisDetailPage';
import HistoryPage       from '@/pages/HistoryPage';
import PatientsPage      from '@/pages/PatientsPage';
import PatientDetailPage from '@/pages/PatientDetailPage';
import ReportsPage       from '@/pages/ReportsPage';
import AnalyticsPage     from '@/pages/AnalyticsPage';
import SettingsPage      from '@/pages/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <p className="text-sm text-surface-400">Loading CardioAI…</p>
        </div>
      </div>
    );
  }
  // In mock mode allow access without login for demo
  const isMock = import.meta.env.VITE_MOCK_MODE === 'true';
  if (!isMock && !isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />

            {/* Auth */}
            <Route element={<AuthLayout />}>
              <Route path="/login"    element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* App (protected) */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard"        element={<DashboardPage />} />
              <Route path="/ecg-analysis"     element={<ECGAnalysisPage />} />
              <Route path="/analysis/:id"     element={<AnalysisDetailPage />} />
              <Route path="/history"          element={<HistoryPage />} />
              <Route path="/patients"         element={<PatientsPage />} />
              <Route path="/patients/:id"     element={<PatientDetailPage />} />
              <Route path="/reports"          element={<ReportsPage />} />
              <Route path="/analytics"        element={<AnalyticsPage />} />
              <Route path="/settings"         element={<SettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
