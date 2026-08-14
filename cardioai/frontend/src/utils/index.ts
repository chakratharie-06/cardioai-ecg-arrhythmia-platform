import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel, SignalQuality, ArrhythmiaClass } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60)  return `${seconds.toFixed(1)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function getRiskColor(risk: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low:      'text-emerald-600 dark:text-emerald-400',
    moderate: 'text-amber-600   dark:text-amber-400',
    high:     'text-red-600     dark:text-red-400',
    critical: 'text-red-800     dark:text-red-300',
  };
  return map[risk] ?? 'text-surface-500';
}

export function getRiskBadgeClass(risk: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    low:      'badge-normal',
    moderate: 'badge-warning',
    high:     'badge-danger',
    critical: 'badge-danger',
  };
  return map[risk] ?? 'badge-muted';
}

export function getRiskLabel(risk: RiskLevel): string {
  return risk.charAt(0).toUpperCase() + risk.slice(1);
}

export function getQualityColor(quality: SignalQuality): string {
  const map: Record<SignalQuality, string> = {
    excellent: 'text-emerald-600',
    good:      'text-emerald-500',
    fair:      'text-amber-500',
    poor:      'text-red-500',
    invalid:   'text-red-700',
  };
  return map[quality] ?? 'text-surface-500';
}

export function getClassColor(cls: ArrhythmiaClass): string {
  const map: Record<ArrhythmiaClass, string> = {
    Normal:  '#10b981',
    LBBB:    '#6366f1',
    RBBB:    '#8b5cf6',
    APC:     '#f59e0b',
    PVC:     '#ef4444',
    Fusion:  '#06b6d4',
    Unknown: '#94a3b8',
  };
  return map[cls] ?? '#94a3b8';
}

export function getClassDescription(cls: ArrhythmiaClass): string {
  const map: Record<ArrhythmiaClass, string> = {
    Normal:  'Normal Sinus Rhythm',
    LBBB:    'Left Bundle Branch Block',
    RBBB:    'Right Bundle Branch Block',
    APC:     'Atrial Premature Complex',
    PVC:     'Premature Ventricular Contraction',
    Fusion:  'Fusion Beat',
    Unknown: 'Unknown / Other',
  };
  return map[cls] ?? 'Unknown';
}

/** Generate a realistic-looking ECG waveform for mock display */
export function generateMockECGData(
  duration_s = 10,
  fs = 360,
  heart_rate = 72,
  add_noise = false,
  noise_level = 0.05,
): { time: number[]; signal: number[] } {
  const n = duration_s * fs;
  const time: number[] = [];
  const signal: number[] = [];

  const rr_samples = Math.round((60 / heart_rate) * fs);

  function ecgTemplate(t: number): number {
    // P wave
    const p = 0.15 * Math.exp(-0.5 * Math.pow((t - 0.1) / 0.04, 2));
    // Q wave
    const q = -0.1 * Math.exp(-0.5 * Math.pow((t - 0.19) / 0.015, 2));
    // R wave
    const r =  1.0 * Math.exp(-0.5 * Math.pow((t - 0.22) / 0.018, 2));
    // S wave
    const s = -0.25 * Math.exp(-0.5 * Math.pow((t - 0.27) / 0.02, 2));
    // T wave
    const tw = 0.35 * Math.exp(-0.5 * Math.pow((t - 0.38) / 0.06, 2));
    return p + q + r + s + tw;
  }

  const beat_duration = rr_samples / fs;

  for (let i = 0; i < n; i++) {
    const t_total = i / fs;
    const t_in_beat = (t_total % beat_duration);
    const val = ecgTemplate(t_in_beat / beat_duration * 0.65);
    const noise = add_noise ? (Math.random() - 0.5) * 2 * noise_level : 0;
    time.push(parseFloat(t_total.toFixed(4)));
    signal.push(parseFloat((val + noise).toFixed(6)));
  }

  return { time, signal };
}
