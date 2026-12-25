import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Activity, BarChart2, ChevronRight, Clock, FileText,
  LayoutDashboard, LogOut, Menu, Settings,
  Upload, User, Users, X, Bell, CheckCircle2,
} from 'lucide-react';
import { cn } from '@/utils';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { systemApi } from '@/services/api';
import { LiveECGMonitor } from '@/components/ecg/LiveECGMonitor';

const PAGE_TITLES: Record<string, { section: string; title: string }> = {
  '/dashboard':    { section: 'Workspace', title: 'Clinical Overview' },
  '/ecg-analysis': { section: 'Diagnostics', title: 'ECG Upload & Inference' },
  '/patients':     { section: 'Records', title: 'ECG Records & Patients' },
  '/history':      { section: 'Archive', title: 'Analysis History' },
  '/reports':      { section: 'Documents', title: 'Clinical PDF Reports' },
  '/analytics':    { section: 'Insights', title: 'Research Analytics' },
  '/settings':     { section: 'System', title: 'Account & Model Settings' },
};

const NAV = [
  { to: '/dashboard',    icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
  { to: '/ecg-analysis', icon: <Upload size={18} />,          label: 'ECG Analysis' },
  { to: '/patients',     icon: <Users size={18} />,           label: 'ECG Records' },
  { to: '/history',      icon: <Clock size={18} />,           label: 'History' },
  { to: '/reports',      icon: <FileText size={18} />,        label: 'Reports' },
  { to: '/analytics',    icon: <BarChart2 size={18} />,       label: 'Analytics' },
  { to: '/settings',     icon: <Settings size={18} />,        label: 'Settings' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [systemStatus, setSystemStatus] = useState<{ ok: boolean; modelLoaded: boolean }>({
    ok: true,
    modelLoaded: true,
  });
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    systemApi.health()
      .then((h) => setSystemStatus({ ok: h.status === 'ok', modelLoaded: h.model_loaded }))
      .catch(() => setSystemStatus({ ok: false, modelLoaded: false }));
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentRouteMeta =
    PAGE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/analysis/')
      ? { section: 'Diagnostics', title: 'Analysis Report' }
      : location.pathname.startsWith('/patients/')
      ? { section: 'Records', title: 'Patient Profile' }
      : { section: 'CardioAI', title: 'Clinical Workspace' });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
      {/* ── Sidebar ─────────────────────────────────────── */}
      <>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 flex flex-col',
          'bg-white dark:bg-surface-900',
          'border-r border-surface-100 dark:border-surface-800/60',
          'shadow-[1px_0_20px_rgba(0,0,0,.04)] dark:shadow-[1px_0_24px_rgba(0,0,0,.3)]',
          'transition-transform duration-300 ease-in-out',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:relative lg:translate-x-0 lg:z-auto',
        )}>
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-5 border-b border-surface-100 dark:border-surface-800/60 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow-sm">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M3 12h3l3-9 4 18 3-9h5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold text-surface-900 dark:text-surface-100 leading-none">CardioAI</p>
                <p className="text-xs text-surface-400 leading-none mt-0.5">ECG Intelligence</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 dark:hover:bg-surface-800"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
            <div className="mb-2 px-3 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-surface-400">Main</span>
            </div>
            {NAV.map(({ to, icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn('nav-item', isActive && 'active')
                }
              >
                {icon}
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Bottom user panel */}
          <div className="border-t border-surface-100 p-3 flex-shrink-0">
            {/* User info */}
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-50">
              <div className="w-8 h-8 rounded-full bg-brand-gradient flex items-center justify-center flex-shrink-0 shadow-glow-sm">
                <User size={13} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-surface-800 dark:text-surface-200 truncate">
                  {user?.full_name ?? 'CardioAI User'}
                </p>
                <p className="text-xs text-surface-400 truncate">
                  {user?.role === 'guest' ? 'Guest session' : (user?.email ?? 'Signed-in account')}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                title="Logout"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </aside>
      </>

      {/* ── Main area ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top navigation bar */}
        <header className="h-16 flex items-center justify-between px-4 lg:px-6 border-b border-surface-200/70 dark:border-surface-800/70 bg-white/85 dark:bg-surface-900/85 backdrop-blur-md flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 dark:hover:bg-surface-800 transition-all"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden sm:inline font-medium text-surface-400">{currentRouteMeta.section}</span>
              <ChevronRight size={13} className="hidden sm:inline text-surface-300 dark:text-surface-600" />
              <span className="text-sm font-semibold text-surface-800 dark:text-surface-100">
                {currentRouteMeta.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* System status */}
            <div
              className={cn(
                'hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium',
                systemStatus.ok
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/40 text-amber-700 dark:text-amber-300',
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  systemStatus.ok ? 'bg-emerald-500' : 'bg-amber-500',
                )}
              />
              <span>{systemStatus.ok ? (systemStatus.modelLoaded ? 'Engine Online' : 'API Online') : 'Reconnecting'}</span>
            </div>

            {/* Notifications / Engine Status Popover */}
            <div className="relative" ref={alertsRef}>
              <button
                onClick={() => setAlertsOpen((v) => !v)}
                aria-label="System notifications"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-800 dark:hover:text-surface-200 transition-all relative"
              >
                <Bell size={17} />
                {systemStatus.ok && (
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 shadow-lg p-3.5 z-50">
                  <p className="text-xs font-semibold text-surface-800 dark:text-surface-100 mb-2">
                    Platform Status
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-50 dark:bg-surface-800/60">
                      <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-surface-800 dark:text-surface-200">
                          {systemStatus.modelLoaded ? 'CNN-LSTM Inference Ready' : 'Fallback Classifier Active'}
                        </p>
                        <p className="text-surface-400 mt-0.5">
                          360 Hz MIT-BIH preprocessing pipeline operational.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => { setAlertsOpen(false); navigate('/ecg-analysis'); }}
                      className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-medium transition-colors flex items-center justify-between"
                    >
                      <span>Run new ECG analysis</span>
                      <Activity size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile shortcut */}
            <button
              onClick={() => navigate('/settings')}
              title="Account & Settings"
              className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center ml-1 shadow-glow-sm hover:opacity-90 transition-opacity"
            >
              <User size={15} className="text-white" />
            </button>
          </div>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}


// ── Auth Layout ─────────────────────────────────────────────────

export function AuthLayout() {
  return (
    <div className="auth-page">
      {/* Subtle light background accents */}
      <div
        className="absolute top-[-180px] left-[-180px] w-[520px] h-[520px] rounded-full opacity-35 pointer-events-none animate-float"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-[-160px] left-[28%] w-[460px] h-[460px] rounded-full opacity-25 pointer-events-none animate-float"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.16) 0%, transparent 70%)', animationDelay: '1.6s' }}
      />

      {/* ── Left panel ─────────────────────────────────────── */}
      <div className="auth-panel-left z-10">
        {/* Logo */}
        <div className="stagger-fade-up flex items-center gap-3 mb-14" style={{ animationDelay: '0ms' }}>
          <div className="w-10 h-10 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-glow-sm">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M3 12h3l3-9 4 18 3-9h5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <p className="font-display text-slate-900 font-bold text-lg leading-none">CardioAI</p>
            <p className="text-xs leading-none mt-1 text-slate-500">ECG Intelligence Platform</p>
          </div>
        </div>

        {/* Headline */}
        <div className="stagger-fade-up mb-10" style={{ animationDelay: '90ms' }}>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600 mb-3">
            Clinical Rhythm Screening
          </p>
          <h1 className="font-display text-4xl xl:text-[3.1rem] font-extrabold text-slate-900 leading-[1.08] tracking-tight mb-4">
            AI-Powered ECG
            <br />
            <span className="font-editorial text-[1.12em] text-gradient pr-1">
              Arrhythmia Detection
            </span>
          </h1>
          <p className="text-[15px] leading-relaxed max-w-md text-slate-500">
            Clinical-grade AI analysis of ECG signals to detect arrhythmias with high confidence — built for fast, structured cardiac review.
          </p>
        </div>

        {/* Live ECG Waveform */}
        <div
          className="stagger-fade-up relative mb-8 rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-sm pt-4 pb-3"
          style={{ animationDelay: '180ms' }}
        >
          <div className="px-5 pb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-emerald-700">Live ECG Monitor</span>
            </div>
            <span className="text-xs font-mono text-slate-400">360 Hz · Lead II</span>
          </div>
          <div className="h-32 w-full">
            <LiveECGMonitor baselineRatio={0.6} amplitudeRatio={0.42} sweepDuration={5} />
          </div>
          {/* Overlay stats */}
          <div className="px-5 pt-2.5 flex items-center gap-8 border-t border-slate-100 mt-1">
            <div>
              <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Heart Rate</p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">72 <span className="text-xs font-normal text-slate-500">bpm</span></p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Rhythm</p>
              <p className="text-sm font-bold text-emerald-600">Normal Sinus</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Confidence</p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">98.4%</p>
            </div>
          </div>
        </div>

        {/* Feature pills */}
        <div className="stagger-fade-up flex flex-wrap gap-2" style={{ animationDelay: '260ms' }}>
          {[
            'Real-time detection',
            'Clinical PDF reports',
            'Sub-second inference',
            'CNN-LSTM model',
          ].map((text) => (
            <div
              key={text}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-50 border border-indigo-100 text-indigo-700"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              {text}
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel (form slot) ─────────────────────────── */}
      <div className="auth-panel-right z-10">
        <div className="w-full max-w-sm animate-slide-up">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

