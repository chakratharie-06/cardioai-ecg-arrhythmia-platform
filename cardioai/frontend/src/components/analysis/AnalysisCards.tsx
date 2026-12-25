import React from 'react';
import { Heart, Activity, AlertTriangle, CheckCircle2, Zap, TrendingUp } from 'lucide-react';
import type { AnalysisResult } from '@/types';
import { Card, CardHeader, Badge, RiskBadge, ProgressBar } from '@/components/ui';
import { cn, formatPercent, getClassColor, getClassDescription } from '@/utils';

// ── Confidence Gauge ──────────────────────────────────────────

interface ConfidenceGaugeProps {
  confidence: number;  // 0–1
  size?: number;
  showLabel?: boolean;
  className?: string;
}

export function ConfidenceGauge({ confidence, size = 140, showLabel = true, className }: ConfidenceGaugeProps) {
  const clamped = Math.max(0, Math.min(1, confidence));
  const pct = clamped * 100;
  // SVG arc calculation
  const r = 52;
  const cx = 70;
  const cy = 70;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - clamped);

  const color = clamped >= 0.9
    ? '#10b981'
    : clamped >= 0.75
    ? '#f59e0b'
    : '#ef4444';

  const valueFontSize = Math.max(12, Math.round(size * 0.2));

  return (
    <div className={cn('flex flex-col items-center gap-1.5', className)}>
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 140 140" className="-rotate-90">
          {/* Background ring */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="currentColor"
            className="text-surface-100 dark:text-surface-800"
            strokeWidth={size < 90 ? 12 : 10}
          />
          {/* Progress ring */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={color}
            strokeWidth={size < 90 ? 12 : 10}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.3s' }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-bold tabular-nums leading-none"
            style={{ color, fontSize: `${valueFontSize}px` }}
          >
            {pct.toFixed(1)}%
          </span>
        </div>
      </div>
      {showLabel && <p className="text-xs font-medium text-surface-500">Model Confidence</p>}
    </div>
  );
}

// ── AI Analysis Card ──────────────────────────────────────────

interface AIAnalysisCardProps {
  result: AnalysisResult;
  compact?: boolean;
  className?: string;
}

export function AIAnalysisCard({ result, compact, className }: AIAnalysisCardProps) {
  const iconMap: Record<string, React.ReactNode> = {
    Normal:  <CheckCircle2 size={18} />,
    PVC:     <Zap size={18} />,
    APC:     <Activity size={18} />,
    LBBB:    <AlertTriangle size={18} />,
    RBBB:    <AlertTriangle size={18} />,
    Fusion:  <TrendingUp size={18} />,
    Unknown: <Activity size={18} />,
  };

  const classColor = getClassColor(result.predicted_class);

  return (
    <Card className={cn('', className)}>
      <CardHeader
        label="AI Analysis"
        icon={<Activity size={18} />}
        action={<RiskBadge risk={result.risk_level} />}
      />

      <div className="flex flex-col gap-4">
        {/* Primary prediction */}
        <div className="flex items-center gap-4 p-4 rounded-xl"
          style={{ background: `${classColor}10`, border: `1px solid ${classColor}25` }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: `${classColor}20`, color: classColor }}
          >
            {iconMap[result.predicted_class] ?? <Activity size={20} />}
          </div>
          <div className="flex-1">
            <p className="text-xs text-surface-500 font-medium mb-0.5">Predicted Class</p>
            <p className="text-lg font-bold" style={{ color: classColor }}>
              {result.predicted_class}
            </p>
            <p className="text-xs text-surface-400">{getClassDescription(result.predicted_class)}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold" style={{ color: classColor }}>
              {formatPercent(result.confidence)}
            </p>
            <p className="text-xs text-surface-400">confidence</p>
          </div>
        </div>

        {/* Key metrics */}
        {!compact && (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Heart size={14} className="text-red-500" />
                <p className="text-xs text-surface-500">Heart Rate</p>
              </div>
              <p className="text-lg font-bold text-surface-800 dark:text-surface-200">
                {result.signal_characteristics.heart_rate_bpm ?? '—'}{' '}
                <span className="text-sm font-normal text-surface-400">BPM</span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Activity size={14} className="text-indigo-500" />
                <p className="text-xs text-surface-500">Risk Level</p>
              </div>
              <p className={cn('text-lg font-bold', {
                'text-emerald-600': result.risk_level === 'low',
                'text-amber-600':   result.risk_level === 'moderate',
                'text-red-600':     result.risk_level === 'high' || result.risk_level === 'critical',
              })}>
                {result.risk_level.charAt(0).toUpperCase() + result.risk_level.slice(1)}
              </p>
            </div>
          </div>
        )}

        {/* Confidence gauge */}
        <div className="flex justify-center">
          <ConfidenceGauge confidence={result.confidence} size={120} />
        </div>

        {/* Probability distribution */}
        <div>
          <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
            Class Probabilities
          </p>
          <div className="flex flex-col gap-2.5">
            {result.probabilities.slice(0, 5).map((entry) => (
              <ProgressBar
                key={entry.label}
                value={entry.probability * 100}
                color={entry.color}
                label={entry.label}
                showValue
                size="sm"
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ── Signal Characteristics ────────────────────────────────────

import { Clock, Radio, Gauge, Waves } from 'lucide-react';

interface SignalCharacteristicsCardProps {
  characteristics: AnalysisResult['signal_characteristics'];
  className?: string;
}

export function SignalCharacteristicsCard({ characteristics, className }: SignalCharacteristicsCardProps) {
  const metrics = [
    { label: 'Heart Rate',    value: characteristics.heart_rate_bpm, unit: 'BPM',  icon: <Heart size={14} />,    color: '#ef4444' },
    { label: 'RR Interval',   value: characteristics.rr_interval_ms,  unit: 'ms',   icon: <Clock size={14} />,    color: '#6366f1' },
    { label: 'PR Interval',   value: characteristics.pr_interval_ms,  unit: 'ms',   icon: <Waves size={14} />,    color: '#8b5cf6' },
    { label: 'QRS Duration',  value: characteristics.qrs_duration_ms, unit: 'ms',   icon: <Gauge size={14} />,    color: '#f59e0b' },
    { label: 'QT Interval',   value: characteristics.qt_interval_ms,  unit: 'ms',   icon: <Radio size={14} />,    color: '#10b981' },
    { label: 'QTc Interval',  value: characteristics.qtc_interval_ms, unit: 'ms',   icon: <Activity size={14} />, color: '#06b6d4' },
  ];

  return (
    <Card className={className}>
      <CardHeader label="Signal Characteristics" icon={<Activity size={18} />} />
      <div className="grid grid-cols-2 gap-3">
        {metrics.map(({ label, value, unit, icon, color }) => (
          <div
            key={label}
            className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 flex items-start gap-2.5"
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: `${color}18`, color }}
            >
              {icon}
            </div>
            <div>
              <p className="text-xs text-surface-400">{label}</p>
              <p className="text-sm font-bold text-surface-800 dark:text-surface-200">
                {value != null ? `${value} ${unit}` : 'N/A'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Arrhythmia Classification Card ────────────────────────────

export function ArrhythmiaClassificationCard({
  result, className,
}: { result: AnalysisResult; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader label="Arrhythmia Classification" icon={<Zap size={18} />} />
      <div className="flex flex-col gap-2">
        {result.probabilities.map((entry) => {
          const isDetected = entry.label === result.predicted_class;
          return (
            <div
              key={entry.label}
              className={cn(
                'flex items-center justify-between p-3 rounded-xl transition-all',
                isDetected
                  ? ''
                  : 'bg-surface-50 dark:bg-surface-800/50',
              )}
              style={isDetected ? {
                background: `${entry.color}10`,
                outline: `1px solid ${entry.color}30`,
              } : {}}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ background: entry.color }}
                />
                <div>
                  <p className="text-sm font-medium text-surface-800 dark:text-surface-200">
                    {getClassDescription(entry.label)}
                  </p>
                  <p className="text-xs text-surface-400">{entry.label}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold" style={{ color: entry.color }}>
                  {formatPercent(entry.probability)}
                </span>
                {isDetected && (
                  <Badge variant="info" dot>Detected</Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ── AI Summary Card ───────────────────────────────────────────

export function AISummaryCard({ result, className }: { result: AnalysisResult; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader label="AI Analysis Summary" icon={<Activity size={18} />} />
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/30">
          <p className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed">
            {result.ai_summary}
          </p>
        </div>
        {/* Clinical disclaimer */}
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 flex gap-2">
          <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            <strong>Clinical Review Required.</strong> CardioAI is an AI-assisted decision support tool.
            Results must be reviewed by a qualified healthcare professional before any clinical action.
          </p>
        </div>
        {/* Preprocessing steps */}
        <div>
          <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-2">
            Preprocessing Applied
          </p>
          <div className="flex flex-col gap-1">
            {result.preprocessing_steps.map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-surface-500">
                <CheckCircle2 size={12} className="text-emerald-500 flex-shrink-0" />
                {step}
              </div>
            ))}
          </div>
        </div>
        {/* Model info row */}
        <div className="flex items-center justify-between text-xs text-surface-400 pt-2 border-t border-surface-100 dark:border-surface-800">
          <span>{result.model_name} {result.model_version}</span>
          <span>{new Date(result.analyzed_at).toLocaleString()}</span>
        </div>
      </div>
    </Card>
  );
}
