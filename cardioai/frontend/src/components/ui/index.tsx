import React from 'react';
import { cn } from '@/utils';

// ── Card ─────────────────────────────────────────────────────

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'accent' | 'glass';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ className, variant = 'default', padding = 'md', children, ...props }: CardProps) {
  const paddingMap = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' };
  return (
    <div
      className={cn(
        'card',
        variant === 'accent' && 'card-accent',
        variant === 'glass' && 'glassmorphism',
        paddingMap[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ── Card Header ──────────────────────────────────────────────

interface CardHeaderProps {
  label?: string;
  title?: React.ReactNode;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function CardHeader({ label, title, subtitle, action, icon, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between mb-4', className)}>
      <div className="flex items-center gap-3">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 flex-shrink-0">
            {icon}
          </div>
        )}
        <div>
          {label && <p className="card-label mb-0.5">{label}</p>}
          {title && <h3 className="text-base font-semibold text-surface-900 dark:text-surface-100">{title}</h3>}
          {subtitle && <p className="text-xs text-surface-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

// ── Badge ────────────────────────────────────────────────────

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'normal' | 'warning' | 'danger' | 'info' | 'muted';
  className?: string;
  dot?: boolean;
}

export function Badge({ children, variant = 'muted', className, dot }: BadgeProps) {
  const varMap = {
    normal:  'badge-normal',
    warning: 'badge-warning',
    danger:  'badge-danger',
    info:    'badge-info',
    muted:   'badge-muted',
  };
  const dotColorMap = {
    normal:  'bg-emerald-500',
    warning: 'bg-amber-500',
    danger:  'bg-red-500',
    info:    'bg-indigo-500',
    muted:   'bg-surface-400',
  };
  return (
    <span className={cn('badge', varMap[variant], className)}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', dotColorMap[variant])} />}
      {children}
    </span>
  );
}

// ── Button ───────────────────────────────────────────────────

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export function Button({
  variant = 'secondary', size = 'md', loading = false,
  icon, iconRight, children, className, disabled, ...props
}: ButtonProps) {
  const varMap = {
    primary:   'btn-primary',
    secondary: 'btn-secondary',
    ghost:     'btn-ghost',
    danger:    'btn-danger',
  };
  const sizeMap = {
    sm:  'px-3 py-1.5 text-xs rounded-lg',
    md:  'px-4 py-2 text-sm rounded-xl',
    lg:  'px-6 py-3 text-sm rounded-xl',
  };
  return (
    <button
      className={cn('btn', varMap[variant], sizeMap[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
      ) : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
}

// ── Input ────────────────────────────────────────────────────

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export function Input({ label, error, icon, className, id, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-surface-700 dark:text-surface-300">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={cn('input', icon && 'pl-9', error && 'ring-2 ring-red-400', className)}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  delta?: { value: string; positive?: boolean };
  icon?: React.ReactNode;
  iconColor?: string;
  className?: string;
}

export function StatCard({ label, value, delta, icon, iconColor, className }: StatCardProps) {
  return (
    <div className={cn('stat-card', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="stat-label">{label}</p>
          <p className="stat-value mt-1">{value}</p>
          {delta && (
            <p className={cn('stat-delta mt-1', delta.positive ? 'stat-delta-up' : 'stat-delta-down')}>
              {delta.positive ? '↑' : '↓'} {delta.value}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
            iconColor ?? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
          )}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Progress Bar ─────────────────────────────────────────────

interface ProgressBarProps {
  value: number;  // 0–100
  color?: string;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function ProgressBar({ value, color = '#6366f1', label, showValue, size = 'md', className }: ProgressBarProps) {
  const height = size === 'sm' ? 'h-1.5' : 'h-2';
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {(label || showValue) && (
        <div className="flex justify-between items-center">
          {label && <span className="text-xs text-surface-500">{label}</span>}
          {showValue && <span className="text-xs font-medium" style={{ color }}>{value.toFixed(1)}%</span>}
        </div>
      )}
      <div className={cn('w-full rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden', height)}>
        <div
          className={cn('h-full rounded-full transition-all duration-700 ease-out')}
          style={{ width: `${Math.min(100, value)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton min-h-4', className)} />;
}

// ── Divider ───────────────────────────────────────────────────

export function Divider({ className }: { className?: string }) {
  return <div className={cn('divider', className)} />;
}

// ── Section Title ──────────────────────────────────────────────

export function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn('section-title', className)}>{children}</h2>;
}

// ── Empty State ────────────────────────────────────────────────

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-400 mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-surface-800 dark:text-surface-200 mb-1">{title}</h3>
      {description && <p className="text-sm text-surface-500 mb-4 max-w-xs">{description}</p>}
      {action}
    </div>
  );
}

// ── Risk Badge ────────────────────────────────────────────────

import type { RiskLevel } from '@/types';

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const config: Record<RiskLevel, { variant: BadgeProps['variant']; label: string }> = {
    low:      { variant: 'normal',  label: 'Low Risk' },
    moderate: { variant: 'warning', label: 'Moderate' },
    high:     { variant: 'danger',  label: 'High Risk' },
    critical: { variant: 'danger',  label: 'Critical' },
  };
  const c = config[risk];
  return <Badge variant={c.variant} dot>{c.label}</Badge>;
}

// ── Step Indicator ─────────────────────────────────────────────

interface StepIndicatorProps {
  steps: { label: string; icon: React.ReactNode; active?: boolean; done?: boolean }[];
}

export function StepIndicator({ steps }: StepIndicatorProps) {
  return (
    <div className="flex flex-col gap-1">
      {steps.map((step, i) => (
        <div key={i} className={cn(
          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all',
          step.done  && 'text-emerald-600 dark:text-emerald-400',
          step.active && 'text-indigo-600 dark:text-indigo-400 font-medium bg-indigo-50 dark:bg-indigo-900/20',
          !step.done && !step.active && 'text-surface-400',
        )}>
          <span className="w-5 h-5 flex-shrink-0">{step.icon}</span>
          {step.label}
          {step.active && (
            <svg className="w-4 h-4 ml-auto animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          )}
          {step.done && (
            <svg className="w-4 h-4 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}
