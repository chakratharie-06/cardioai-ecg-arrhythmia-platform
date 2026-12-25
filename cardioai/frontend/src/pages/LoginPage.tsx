import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  AuthModeHeader,
  AuthErrorBanner,
  GuestAccessSection,
  getAuthErrorMessage,
} from '@/components/auth/AuthControls';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginAsGuest } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setGuestLoading(true);
    try {
      await loginAsGuest();
      navigate('/dashboard');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Unable to start a guest session. Please try again.'));
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-lg">
      <AuthModeHeader
        mode="login"
        title="Sign in to CardioAI"
        subtitle="Use your account email & password, create a new account, or continue as a guest."
      />

      <AuthErrorBanner message={error} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-email"
            className="text-xs font-semibold uppercase tracking-widest text-slate-500"
          >
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            placeholder="you@example.com"
            required
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold uppercase tracking-widest text-slate-500"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Need help signing in?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-11"
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              aria-label={showPw ? 'Hide password' : 'Show password'}
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {showHelp && (
          <div className="flex items-start gap-2 p-3 rounded-xl text-xs bg-indigo-50 border border-indigo-100 text-indigo-900">
            <Info size={14} className="text-indigo-500 flex-shrink-0 mt-0.5" />
            <span>
              Anyone can create a free account in seconds via{' '}
              <Link to="/register" className="underline font-semibold text-indigo-700">
                Create Account
              </Link>{' '}
              or click <strong>Continue as Guest</strong> below.
            </span>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || guestLoading}
          className="btn btn-primary w-full justify-center py-3.5 text-sm mt-1"
          style={{ borderRadius: '14px' }}
        >
          {loading ? (
            <svg className="w-4 h-4 animate-spin mr-2" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M14 12H3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {loading ? 'Signing in…' : 'Sign In with Email'}
        </button>
      </form>

      <GuestAccessSection loading={guestLoading} onGuestLogin={handleGuestLogin} />

      <div className="mt-5 pt-4 border-t border-slate-100">
        <p className="text-xs text-center text-slate-500">
          New to CardioAI?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </div>
  );
}
