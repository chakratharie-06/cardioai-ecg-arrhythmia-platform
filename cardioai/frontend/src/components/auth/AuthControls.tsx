import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

interface AuthModeHeaderProps {
  mode: 'login' | 'register';
  title: string;
  subtitle: string;
}

/**
 * Shared brand header and clear Sign In / Create Account mode switcher for auth pages.
 */
export function AuthModeHeader({ mode, title, subtitle }: AuthModeHeaderProps) {
  return (
    <div className="mb-6">
      <Link to="/" className="inline-flex items-center gap-2.5 mb-5 group">
        <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-glow-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 12h3l3-9 4 18 3-9h5"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
          CardioAI
        </span>
      </Link>

      {/* Clear Sign In / Create Account method switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-5 bg-slate-100 border border-slate-200/80">
        <Link
          to="/login"
          className="text-center py-2 rounded-lg text-xs font-semibold transition-all"
          style={
            mode === 'login'
              ? {
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  color: '#ffffff',
                  boxShadow: '0 2px 8px rgba(99,102,241,0.28)',
                }
              : { color: '#475569' }
          }
        >
          Sign In
        </Link>
        <Link
          to="/register"
          className="text-center py-2 rounded-lg text-xs font-semibold transition-all"
          style={
            mode === 'register'
              ? {
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  color: '#ffffff',
                  boxShadow: '0 2px 8px rgba(99,102,241,0.28)',
                }
              : { color: '#475569' }
          }
        >
          Create Account
        </Link>
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mb-1">{title}</h2>
      <p className="text-sm text-slate-500">{subtitle}</p>
    </div>
  );
}

export function AuthErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex items-center gap-2.5 p-3.5 rounded-xl mb-5 bg-red-50 border border-red-200">
      <AlertCircle size={15} className="text-red-500 flex-shrink-0" />
      <p className="text-sm text-red-700">{message}</p>
    </div>
  );
}

interface GuestAccessSectionProps {
  loading: boolean;
  onGuestLogin: () => void;
}

export function GuestAccessSection({ loading, onGuestLogin }: GuestAccessSectionProps) {
  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center my-4">
        <div className="w-full h-px bg-slate-200" />
        <span className="px-3 text-[11px] uppercase tracking-wider font-medium whitespace-nowrap text-slate-400">
          or quick access
        </span>
        <div className="w-full h-px bg-slate-200" />
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={onGuestLogin}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all disabled:opacity-60"
      >
        <Sparkles size={15} className="text-indigo-500" />
        <span>{loading ? 'Starting guest session…' : 'Continue as Guest'}</span>
        <ArrowRight size={14} className="text-slate-400" />
      </button>
      <p className="text-[11px] text-center mt-2 text-slate-400">
        Open access — explore and analyze ECGs immediately without registering.
      </p>
    </div>
  );
}

/**
 * Extracts a human-readable error message from Axios/FastAPI error responses.
 */
export function getAuthErrorMessage(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  return fallback;
}
