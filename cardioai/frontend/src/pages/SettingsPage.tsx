import React from 'react';
import { User, Shield, Bell, Palette, Cpu, Database, Sun, Moon } from 'lucide-react';
import { Card, CardHeader, Button, Badge } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { MOCK_MODEL_INFO } from '@/services/mockData';
import { formatPercent } from '@/utils';

export default function SettingsPage() {
  const { user } = useAuth();
  const { isDark, toggle } = useTheme();

  const sections = [
    { icon: <User size={16} />,    label: 'Profile' },
    { icon: <Shield size={16} />,  label: 'Security' },
    { icon: <Bell size={16} />,    label: 'Notifications' },
    { icon: <Palette size={16} />, label: 'Appearance' },
    { icon: <Cpu size={16} />,     label: 'Model' },
  ];

  return (
    <div className="flex flex-col gap-6 animate-fade-in max-w-3xl">
      <div>
        <p className="card-label mb-1">Settings</p>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Settings</h1>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader label="Profile" icon={<User size={16} />} />
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-gradient flex items-center justify-center text-white text-xl font-bold">
            {user?.full_name?.[0] ?? 'D'}
          </div>
          <div>
            <p className="font-semibold text-surface-800 dark:text-surface-200">{user?.full_name ?? 'Demo User'}</p>
            <p className="text-sm text-surface-400">{user?.email ?? 'demo@cardioai.dev'}</p>
            <Badge variant="info" className="mt-1">{user?.role ?? 'clinician'}</Badge>
          </div>
        </div>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader label="Appearance" icon={<Palette size={16} />} />
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-surface-800 dark:text-surface-200">
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </p>
            <p className="text-xs text-surface-400 mt-0.5">
              {isDark ? 'Using dark theme — better for low-light environments.' : 'Using light theme.'}
            </p>
          </div>
          <button
            onClick={toggle}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 text-sm font-medium text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-all"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            Switch to {isDark ? 'Light' : 'Dark'}
          </button>
        </div>
      </Card>

      {/* Model info */}
      <Card>
        <CardHeader label="Active ML Model" icon={<Cpu size={16} />} />
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[
              { l: 'Model Name',     v: MOCK_MODEL_INFO.name },
              { l: 'Version',        v: MOCK_MODEL_INFO.version },
              { l: 'Architecture',   v: MOCK_MODEL_INFO.architecture },
              { l: 'Framework',      v: MOCK_MODEL_INFO.framework },
              { l: 'Training Date',  v: MOCK_MODEL_INFO.training_date },
              { l: 'Model Size',     v: `${MOCK_MODEL_INFO.model_size_mb} MB` },
              { l: 'Input Shape',    v: `[1, ${MOCK_MODEL_INFO.input_shape[1]}]` },
              { l: 'Output Classes', v: `${MOCK_MODEL_INFO.n_classes} classes` },
            ].map(({ l, v }) => (
              <div key={l}>
                <p className="text-xs text-surface-400">{l}</p>
                <p className="text-sm font-medium text-surface-800 dark:text-surface-200">{v}</p>
              </div>
            ))}
          </div>
          <div className="divider" />
          <div>
            <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
              Evaluation Metrics
            </p>
            <div className="flex flex-wrap gap-4">
              {Object.entries(MOCK_MODEL_INFO.metrics).map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-surface-400 capitalize">{k.replace('_', ' ')}</p>
                  <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{formatPercent(v)}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-2">
              Class Mapping
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(MOCK_MODEL_INFO.class_mapping).map(([k, v]) => (
                <span key={k} className="badge badge-muted">
                  {k}: {v}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Dataset */}
      <Card>
        <CardHeader label="Dataset" icon={<Database size={16} />} />
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
              <Database size={16} className="text-indigo-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-surface-800 dark:text-surface-200">MIT-BIH Arrhythmia Database</p>
              <p className="text-xs text-surface-400">PhysioNet · 48 30-minute recordings at 360 Hz · 2-lead ambulatory ECG</p>
              <div className="flex gap-2 mt-2">
                <Badge variant="muted">48 Records</Badge>
                <Badge variant="muted">360 Hz</Badge>
                <Badge variant="muted">~109,000 beats</Badge>
                <Badge variant="info">Open Access</Badge>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30">
        <p className="text-xs text-amber-700 dark:text-amber-300">
          <strong>Medical Disclaimer:</strong> CardioAI is an AI-assisted clinical decision-support and research prototype.
          It does not replace diagnosis by a qualified healthcare professional.
          All AI predictions must be reviewed by a clinician before any clinical action.
        </p>
      </div>
    </div>
  );
}
