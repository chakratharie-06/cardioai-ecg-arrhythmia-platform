import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  AuthModeHeader,
  AuthErrorBanner,
  GuestAccessSection,
  getAuthErrorMessage,
} from '@/components/auth/AuthControls';

const ACCOUNT_ROLES = [
  { value: 'member', label: 'Personal / General User' },
  { value: 'clinician', label: 'Clinician / Healthcare' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'student', label: 'Student' },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, loginAsGuest } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'member',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form.email.trim(), form.password, form.name.trim(), form.role);
      navigate('/dashboard');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Registration failed. Please check your details and try again.'));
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
        mode="register"
        title="Create your account"
        subtitle="Open registration — anyone can sign up and start analyzing ECGs."
      />

      <AuthErrorBanner message={error} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Full name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Full Name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={handleChange('name')}
            className="input"
            placeholder="Your full name"
            required
          />
        </div>

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-email" className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Email Address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange('email')}
            className="input"
            placeholder="you@example.com"
            required
          />
        </div>

        {/* Account type */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-role" className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Account Type
          </label>
          <select
            id="reg-role"
            value={form.role}
            onChange={handleChange('role')}
            className="input"
          >
            {ACCOUNT_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-password" className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange('password')}
              className="input pr-11"
              placeholder="At least 6 characters"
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
                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {loading ? 'Creating account…' : 'Create Free Account'}
        </button>
      </form>

      <GuestAccessSection loading={guestLoading} onGuestLogin={handleGuestLogin} />

      <div className="mt-5 pt-4 border-t border-slate-100">
        <p className="text-xs text-center text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
