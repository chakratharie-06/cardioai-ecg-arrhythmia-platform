import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart2, ChevronRight, Clock, FileText,
  Heart, LayoutDashboard, LogOut, Menu, Moon, Settings,
  Sun, Upload, User, Users, X, Bell, Zap,
} from 'lucide-react';
import { cn } from '@/utils';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useTheme';

const NAV = [
  { to: '/dashboard',    icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
  { to: '/ecg-analysis', icon: <Upload size={18} />,          label: 'ECG Analysis' },
  { to: '/patients',     icon: <Users size={18} />,           label: 'Patients' },
  { to: '/history',      icon: <Clock size={18} />,           label: 'History' },
  { to: '/reports',      icon: <FileText size={18} />,        label: 'Reports' },
  { to: '/analytics',    icon: <BarChart2 size={18} />,       label: 'Analytics' },
  { to: '/settings',     icon: <Settings size={18} />,        label: 'Settings' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 flex flex-col',
          'bg-white dark:bg-surface-900',
          'border-r border-surface-100 dark:border-surface-800',
          'transition-transform duration-300 ease-in-out',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:relative lg:translate-x-0 lg:z-auto',
        )}>
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-5 border-b border-surface-100 dark:border-surface-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center">
                <Heart size={16} className="text-white" fill="white" />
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
          <div className="border-t border-surface-100 dark:border-surface-800 p-3 flex-shrink-0">
            {/* Theme toggle */}
            <button
              onClick={toggle}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                'text-surface-500 dark:text-surface-400',
                'hover:bg-surface-100 dark:hover:bg-surface-800',
              )}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            {/* User info */}
            <div className="flex items-center gap-3 mt-1 px-3 py-2.5">
              <div className="w-8 h-8 rounded-full bg-brand-gradient flex items-center justify-center flex-shrink-0">
                <User size={14} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-surface-800 dark:text-surface-200 truncate">
                  {user?.full_name ?? 'Demo User'}
                </p>
                <p className="text-xs text-surface-400 truncate">{user?.email ?? 'demo@cardioai.dev'}</p>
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

      {/* ── Main area ──────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top navigation bar */}
        <header className="h-16 flex items-center justify-between px-4 lg:px-6 border-b border-surface-100 dark:border-surface-800 bg-white dark:bg-surface-900 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 dark:hover:bg-surface-800 transition-all"
            >
              <Menu size={20} />
            </button>
            {/* Breadcrumb / page title filled by each page */}
            <div id="page-title" />
          </div>

          <div className="flex items-center gap-2">
            {/* System status */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">System OK</span>
            </div>

            {/* Notifications */}
            <button className="w-9 h-9 rounded-xl flex items-center justify-center text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-700 dark:hover:text-surface-200 transition-all relative">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-500 rounded-full" />
            </button>

            {/* Theme toggle (desktop) */}
            <button
              onClick={toggle}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-700 dark:hover:text-surface-200 transition-all"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Avatar */}
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center ml-1">
              <User size={16} className="text-white" />
            </div>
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface-50 via-indigo-50/30 to-violet-50/30 dark:from-surface-950 dark:via-indigo-950/20 dark:to-violet-950/20 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-glow">
            <Heart size={24} className="text-white" fill="white" />
          </div>
          <div>
            <p className="text-2xl font-bold text-surface-900 dark:text-surface-100">CardioAI</p>
            <p className="text-xs text-surface-400">AI ECG Intelligence Platform</p>
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
