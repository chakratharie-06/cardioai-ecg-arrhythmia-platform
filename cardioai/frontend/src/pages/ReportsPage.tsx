import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  FileText, Download, CheckCircle2, AlertCircle, Loader2,
  Activity, Heart, Clock, Shield, BarChart2, ChevronRight,
} from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';
import { analysisApi, reportsApi } from '@/services/api';
import type { AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor } from '@/utils';

// ── Toast notification types ─────────────────────────────────────────────────

type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

// ── Per-card download state ──────────────────────────────────────────────────

type DownloadState = 'idle' | 'loading' | 'done' | 'error';

// ── Toast Component ──────────────────────────────────────────────────────────

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onRemove(toast.id), 4000);
    return () => clearTimeout(t);
  }, [toast.id, onRemove]);

  const bg = toast.type === 'success'
    ? 'bg-emerald-500'
    : toast.type === 'error'
    ? 'bg-red-500'
    : 'bg-indigo-500';

  const Icon = toast.type === 'success' ? CheckCircle2
    : toast.type === 'error' ? AlertCircle
    : FileText;

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-white text-sm font-medium shadow-lg ${bg} animate-slide-up`}
    >
      <Icon size={16} />
      <span>{toast.message}</span>
    </div>
  );
}

// ── Risk colour helpers ──────────────────────────────────────────────────────

function getRiskStyle(risk: string) {
  switch (risk?.toLowerCase()) {
    case 'low':      return { dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400', badge: 'badge-normal' };
    case 'moderate': return { dot: 'bg-amber-500',   text: 'text-amber-600 dark:text-amber-400',     badge: 'badge-warning' };
    case 'high':     return { dot: 'bg-red-500',     text: 'text-red-600 dark:text-red-400',         badge: 'badge-danger' };
    case 'critical': return { dot: 'bg-red-800',     text: 'text-red-800 dark:text-red-300',         badge: 'badge-danger' };
    default:         return { dot: 'bg-surface-400', text: 'text-surface-500',                        badge: 'badge-muted' };
  }
}

// ── Report Card ──────────────────────────────────────────────────────────────

interface ReportCardProps {
  analysis: AnalysisResult;
  onToast: (type: ToastType, msg: string) => void;
}

function ReportCard({ analysis: a, onToast }: ReportCardProps) {
  const [dlState, setDlState] = useState<DownloadState>('idle');
  const risk = getRiskStyle(a.risk_level);

  const handleDownload = useCallback(async () => {
    if (dlState === 'loading') return;
    setDlState('loading');
    onToast('info', `Generating PDF for report #${a.id.slice(-8).toUpperCase()}…`);
    try {
      const blobUrl = await reportsApi.downloadPdf(a.id, a);
      // Trigger browser download
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `cardioai_report_${a.id.slice(-8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);

      setDlState('done');
      onToast('success', `Report #${a.id.slice(-8).toUpperCase()} downloaded successfully!`);
      // Reset to idle after 3 s
      setTimeout(() => setDlState('idle'), 3000);
    } catch (err) {
      setDlState('error');
      onToast('error', `Failed to download report #${a.id.slice(-8).toUpperCase()}`);
      setTimeout(() => setDlState('idle'), 3000);
    }
  }, [a.id, dlState, onToast]);

  return (
    <div className="card p-5 flex flex-col gap-4 hover:shadow-card-hover transition-all">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
            <FileText size={18} className="text-white" />
          </div>
          <div>
            <p className="card-label">Analysis Report</p>
            <p className="text-sm font-bold text-surface-800 dark:text-surface-200 font-mono">
              #{a.id.slice(-8).toUpperCase()}
            </p>
          </div>
        </div>
        <span className="badge badge-info text-xs">{a.model_version}</span>
      </div>

      {/* Prediction + risk */}
      <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-surface-50 dark:bg-surface-900/50 border border-surface-100 dark:border-surface-800">
        <div>
          <p className="text-xs text-surface-400 mb-0.5">Prediction</p>
          <p className="text-base font-bold" style={{ color: getClassColor(a.predicted_class) }}>
            {a.predicted_class}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-surface-400 mb-0.5">Confidence</p>
          <p className="text-sm font-semibold text-surface-800 dark:text-surface-200">
            {formatPercent(a.confidence)}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${risk.dot}`} />
          <span className={`text-xs font-semibold capitalize ${risk.text}`}>
            {a.risk_level} risk
          </span>
        </div>
      </div>

      {/* Signal metrics row */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: <Heart size={12} />,    label: 'Heart Rate', value: a.signal_characteristics?.heart_rate_bpm ? `${a.signal_characteristics.heart_rate_bpm} BPM` : '—' },
          { icon: <Activity size={12} />, label: 'QRS Duration', value: a.signal_characteristics?.qrs_duration_ms ? `${a.signal_characteristics.qrs_duration_ms} ms` : '—' },
          { icon: <Shield size={12} />,   label: 'SNR', value: a.signal_characteristics?.snr_db ? `${a.signal_characteristics.snr_db.toFixed(1)} dB` : '—' },
        ].map((m) => (
          <div key={m.label} className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg bg-surface-50 dark:bg-surface-900/30">
            <span className="text-surface-400">{m.icon}</span>
            <p className="text-xs font-semibold text-surface-700 dark:text-surface-300">{m.value}</p>
            <p className="text-[10px] text-surface-400">{m.label}</p>
          </div>
        ))}
      </div>

      {/* AI summary */}
      {a.ai_summary && (
        <p className="text-xs text-surface-400 line-clamp-2 leading-relaxed">{a.ai_summary}</p>
      )}

      {/* Date */}
      <div className="flex items-center gap-1.5 text-xs text-surface-400">
        <Clock size={11} />
        <span>{formatDateTime(a.analyzed_at)}</span>
      </div>

      <div className="divider my-0" />

      {/* Download button */}
      <button
        id={`download-report-${a.id.slice(-8)}`}
        onClick={handleDownload}
        disabled={dlState === 'loading'}
        className={`btn w-full justify-center gap-2 text-sm transition-all
          ${dlState === 'done'
            ? 'bg-emerald-500 text-white'
            : dlState === 'error'
            ? 'bg-red-500 text-white'
            : dlState === 'loading'
            ? 'btn-secondary opacity-80 cursor-wait'
            : 'btn-primary'
          }`}
      >
        {dlState === 'loading' && <Loader2 size={14} className="animate-spin" />}
        {dlState === 'done'    && <CheckCircle2 size={14} />}
        {dlState === 'error'   && <AlertCircle size={14} />}
        {dlState === 'idle'    && <Download size={14} />}
        {dlState === 'loading' ? 'Generating PDF…'
          : dlState === 'done'  ? 'Downloaded!'
          : dlState === 'error' ? 'Try Again'
          : 'Download PDF Report'}
      </button>
    </div>
  );
}

// ── Stats bar ────────────────────────────────────────────────────────────────

function StatsBar({ analyses }: { analyses: AnalysisResult[] }) {
  const total    = analyses.length;
  const normal   = analyses.filter((a) => a.predicted_class === 'Normal').length;
  const abnormal = total - normal;
  const avgConf  = total ? analyses.reduce((s, a) => s + a.confidence, 0) / total : 0;
  const highRisk = analyses.filter((a) => ['high', 'critical'].includes(a.risk_level)).length;

  const stats = [
    { label: 'Total Reports',   value: total,                   icon: <BarChart2 size={16} />, color: 'text-indigo-500' },
    { label: 'Normal ECGs',     value: normal,                  icon: <Activity size={16} />,  color: 'text-emerald-500' },
    { label: 'Abnormal ECGs',   value: abnormal,                icon: <Heart size={16} />,     color: 'text-red-500' },
    { label: 'High Risk',       value: highRisk,                icon: <Shield size={16} />,    color: 'text-amber-500' },
    { label: 'Avg Confidence',  value: formatPercent(avgConf),  icon: <ChevronRight size={16} />, color: 'text-violet-500' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="card p-4 flex flex-col gap-1">
          <div className={`${s.color} mb-1`}>{s.icon}</div>
          <p className="text-xl font-bold text-surface-900 dark:text-surface-100">{s.value}</p>
          <p className="text-xs text-surface-400">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const [analyses,  setAnalyses]  = useState<AnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error,     setError]     = useState('');
  const [toasts,    setToasts]    = useState<Toast[]>([]);
  const toastIdRef = useRef(0);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    analysisApi.getAll(1, 50)
      .then((res) => setAnalyses(res.items))
      .catch(() => setError('Failed to load analysis records.'))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* ── Page header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="card-label mb-1">Reports</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
            Clinical ECG Reports
          </h1>
          <p className="text-sm text-surface-500 mt-1">
            Download AI-generated clinical PDF reports for each ECG analysis.
          </p>
        </div>
        {!isLoading && analyses.length > 0 && (
          <span className="badge badge-info">{analyses.length} reports available</span>
        )}
      </div>

      {/* ── Error state ──────────────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* ── Stats bar ────────────────────────────────────────────── */}
      {!isLoading && analyses.length > 0 && <StatsBar analyses={analyses} />}

      {/* ── Info banner ──────────────────────────────────────────── */}
      {!isLoading && analyses.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-sm">
          <FileText size={16} className="mt-0.5 shrink-0" />
          <p>
            Each report includes AI diagnosis, signal characteristics, preprocessing pipeline,
            and a clinical disclaimer. Reports are generated on-demand — click{' '}
            <strong>Download PDF Report</strong> on any card below.
          </p>
        </div>
      )}

      {/* ── Skeleton loaders ─────────────────────────────────────── */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="flex gap-3">
                <div className="skeleton w-10 h-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3 w-24 rounded" />
                  <div className="skeleton h-4 w-32 rounded" />
                </div>
              </div>
              <div className="skeleton h-16 rounded-xl" />
              <div className="grid grid-cols-3 gap-2">
                {[0,1,2].map((j) => <div key={j} className="skeleton h-14 rounded-lg" />)}
              </div>
              <div className="skeleton h-4 rounded" />
              <div className="skeleton h-4 w-3/4 rounded" />
              <div className="skeleton h-9 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* ── Report cards ─────────────────────────────────────────── */}
      {!isLoading && analyses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {analyses.map((a) => (
            <ReportCard key={a.id} analysis={a} onToast={addToast} />
          ))}
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────── */}
      {!isLoading && analyses.length === 0 && !error && (
        <EmptyState
          icon={<FileText size={28} />}
          title="No analyses yet"
          description="Run your first ECG analysis to generate a downloadable clinical report."
        />
      )}

      {/* ── Toast container ──────────────────────────────────────── */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={removeToast} />
          </div>
        ))}
      </div>
    </div>
  );
}
