import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, AlertCircle } from 'lucide-react';
import { Button, Input, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form.email, form.password, form.name);
      navigate('/dashboard');
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="animate-slide-up">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100">Create account</h2>
        <p className="text-sm text-surface-500 mt-1">Join the CardioAI platform</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 mb-4">
          <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="name"
          label="Full Name"
          value={form.name}
          onChange={handleChange('name')}
          placeholder="Dr. Jane Smith"
          icon={<User size={16} />}
          required
        />
        <Input
          id="reg-email"
          label="Email"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          placeholder="you@example.com"
          icon={<Mail size={16} />}
          required
        />
        <Input
          id="reg-password"
          label="Password"
          type="password"
          value={form.password}
          onChange={handleChange('password')}
          placeholder="At least 8 characters"
          icon={<Lock size={16} />}
          required
        />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="mt-2 w-full justify-center">
          {loading ? 'Creating account…' : 'Create Account'}
        </Button>
      </form>

      <p className="text-xs text-surface-400 text-center mt-5">
        Already have an account?{' '}
        <Link to="/login" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
