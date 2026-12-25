import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, Upload, BarChart2, Cpu, ShieldCheck,
  TrendingUp, Heart, Zap, AlertTriangle, Clock, ArrowRight, CheckCircle2,
} from 'lucide-react';
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Card, CardHeader, Button, RiskBadge, Badge } from '@/components/ui';
import { ScrollReveal, CountUp } from '@/components/ui/Motion';
import { ECGViewer } from '@/components/ecg/ECGViewer';
import { LiveECGMonitor } from '@/components/ecg/LiveECGMonitor';
import { ConfidenceGauge } from '@/components/analysis/AnalysisCards';
import { analyticsApi, analysisApi, systemApi } from '@/services/api';
import { mockECGSignalData, MOCK_ANALYSIS_RESULTS, MOCK_MODEL_INFO } from '@/services/mockData';
import type { AnalyticsSummary, AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor, getClassDescription } from '@/utils';

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#6366f1', '#8b5cf6', '#06b6d4'];

const PIPELINE_STEPS = [
  { step: '1', title: 'ECG Upload', desc: 'CSV / WFDB Record', color: '#6366f1' },
  { step: '2', title: 'Preprocessing', desc: 'Bandpass Filter', color: '#8b5cf6' },
  { step: '3', title: 'Beat Detection', desc: 'R-Peak Finder', color: '#06b6d4' },
  { step: '4', title: 'CNN Model', desc: 'Spatial Features', color: '#10b981' },
  { step: '5', title: 'LSTM Model', desc: 'Temporal Dynamics', color: '#f59e0b' },
  { step: '6', title: 'Classification', desc: 'Arrhythmia Type', color: '#ef4444' },
];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 text-xs shadow-card-hover bg-white/95 dark:bg-surface-900/95 backdrop-blur border border-surface-200 dark:border-surface-800">
      <p className="font-semibold text-surface-700 dark:text-surface-300 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color ?? p.fill }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

function getCertaintyLabel(confidence: number): string {
  if (confidence >= 0.9) return 'High certainty prediction';
  if (confidence >= 0.75) return 'Moderate certainty prediction';
  return 'Low certainty — review advised';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisResult[]>([]);
  const [modelMeta, setModelMeta] = useState<{
    name: string;
    version: string;
    type: string;
    accuracy: number;
    classes: string[];
  } | null>(null);
  const [ecgData] = useState(mockECGSignalData(72, 8));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      analyticsApi.getSummary(),
      analysisApi.getAll(1, 5),
      systemApi.modelInfo(),
    ])
      .then(([aRes, rRes, mRes]) => {
        if (aRes.status === 'fulfilled') setAnalytics(aRes.value);
        if (rRes.status === 'fulfilled') setRecentAnalyses(rRes.value.items);
        if (mRes.status === 'fulfilled') {
          const m = mRes.value as any;
          setModelMeta({
            name: m.name ?? MOCK_MODEL_INFO.name,
            version: m.version ?? MOCK_MODEL_INFO.version,
            type: m.type ?? m.architecture ?? MOCK_MODEL_INFO.architecture,
            accuracy: m.accuracy ?? m.metrics?.accuracy ?? MOCK_MODEL_INFO.metrics.accuracy,
            classes: Array.isArray(m.classes)
              ? m.classes
              : Object.values(MOCK_MODEL_INFO.class_mapping),
          });
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const featuredAnalysis = recentAnalyses[0] ?? MOCK_ANALYSIS_RESULTS[0];
  const featuredColor = getClassColor(featuredAnalysis.predicted_class);
  const activeModel = modelMeta ?? {
    name: MOCK_MODEL_INFO.name,
    version: MOCK_MODEL_INFO.version,
    type: MOCK_MODEL_INFO.architecture,
    accuracy: MOCK_MODEL_INFO.metrics.accuracy,
    classes: Object.values(MOCK_MODEL_INFO.class_mapping),
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in max-w-[1440px] mx-auto">
      {/* ── Hero Banner (Light Clinical Surface) ─────────────── */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 lg:p-9 text-slate-900"
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f8faff 55%, #eef2ff 100%)',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 24px rgba(15,23,42,0.05)',
        }}
      >
        {/* Subtle hairline grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(rgba(99,102,241,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.045) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
            maskImage: 'radial-gradient(ellipse 80% 80% at 75% 45%, black 15%, transparent 75%)',
          }}
        />
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-40 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(199,210,254,0.6) 0%, transparent 70%)' }}
        />

        {/* Live running ECG monitor wave backdrop */}
        <div
          className="hidden md:block absolute inset-y-0 right-0 w-3/4 pointer-events-none"
          style={{
            maskImage: 'radial-gradient(ellipse 85% 85% at 68% 52%, black 25%, transparent 82%)',
            WebkitMaskImage: 'radial-gradient(ellipse 85% 85% at 68% 52%, black 25%, transparent 82%)',
          }}
        >
          <LiveECGMonitor
            showGrid={false}
            baselineRatio={0.56}
            amplitudeRatio={0.34}
            traceOpacity={0.42}
            lineWidth={2}
            sweepDuration={6}
          />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 bg-indigo-50 border border-indigo-100 text-indigo-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>
                {activeModel.name} · v{activeModel.version}
              </span>
            </div>

            <h1 className="font-display text-3xl lg:text-[2.6rem] font-extrabold mb-3 leading-[1.1] tracking-tight text-slate-900">
              Clinical ECG Rhythm
              <br />
              <span className="font-editorial text-[1.12em] text-gradient pr-1">Intelligence</span>{' '}
              <span className="text-gradient">&amp; Screening</span>
            </h1>

            <p className="text-sm lg:text-[15px] leading-relaxed max-w-lg text-slate-600">
              Automated multi-beat arrhythmia classification powered by a {activeModel.type} pipeline trained on the
              MIT-BIH database, with real-time waveform calipers and clinical PDF reporting.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                onClick={() => navigate('/ecg-analysis')}
                className="btn btn-primary px-5 py-3 text-sm"
              >
                <Upload size={16} />
                Analyze New ECG
              </button>
              <button
                onClick={() => navigate('/history')}
                className="btn btn-secondary px-5 py-3 text-sm"
              >
                View History <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Structured Model Telemetry Panel */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl p-5 bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-600" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Model Telemetry
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">MIT-BIH · 360 Hz</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { v: `${(activeModel.accuracy * 100).toFixed(1)}%`, l: 'Validation Acc.' },
                  { v: '< 0.5s', l: 'Latency' },
                  { v: String(activeModel.classes.length), l: 'Rhythm Classes' },
                ].map((s) => (
                  <div
                    key={s.l}
                    className="px-3 py-3 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <p className="text-lg font-bold text-slate-900 tabular-nums leading-tight">{s.v}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{s.l}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Architecture</span>
                <span className="font-semibold text-slate-800">{activeModel.type}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Row ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Analyses',
            value: isLoading ? '—' : <CountUp end={analytics?.total_analyses ?? 0} />,
            hint: 'Recorded ECG evaluations',
            icon: <Activity size={17} />,
            accent: '#6366f1',
          },
          {
            label: 'Normal Rhythm',
            value: isLoading ? (
              '—'
            ) : (
              <CountUp
                end={
                  analytics && analytics.total_analyses > 0
                    ? Math.round((analytics.normal_count / analytics.total_analyses) * 100)
                    : 0
                }
                suffix="%"
              />
            ),
            hint: 'Sinus baseline proportion',
            icon: <Heart size={17} />,
            accent: '#10b981',
          },
          {
            label: 'Abnormal Detected',
            value: isLoading ? '—' : <CountUp end={analytics?.abnormal_count ?? 0} />,
            hint: 'Flagged for clinical review',
            icon: <AlertTriangle size={17} />,
            accent: '#f59e0b',
          },
          {
            label: 'Avg Confidence',
            value: isLoading
              ? '—'
              : analytics && analytics.total_analyses > 0
              ? <CountUp end={analytics.avg_confidence * 100} decimals={1} suffix="%" />
              : '—',
            hint: 'Mean model certainty',
            icon: <TrendingUp size={17} />,
            accent: '#0ea5e9',
          },
        ].map(({ label, value, hint, icon, accent }, idx) => (
          <div
            key={label}
            className="stagger-fade-up stat-card border border-surface-200/80 group"
            style={{ animationDelay: `${idx * 70}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="stat-label">{label}</p>
                <p className="stat-value mt-1.5 tabular-nums">{value}</p>
                <p className="text-xs text-surface-400 mt-1">{hint}</p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300"
                style={{ background: `${accent}15`, color: accent }}
              >
                {icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* ECG Waveform preview */}
        <Card
          padding="none"
          className="lg:col-span-2 overflow-hidden flex flex-col justify-between border border-surface-200/80 dark:border-surface-800/70"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4 border-b border-surface-100 dark:border-surface-800">
            <div>
              <p className="card-label">Live ECG Preview</p>
              <h3 className="text-base font-semibold text-surface-900 dark:text-surface-100 mt-0.5">
                Reference Waveform — Lead II
              </h3>
            </div>
            <Button size="sm" variant="primary" onClick={() => navigate('/ecg-analysis')} icon={<Upload size={14} />}>
              Upload & Analyze
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3 border-b border-surface-100 dark:border-surface-800 text-xs text-surface-500">
            {[
              { l: 'HR', v: '72 BPM' },
              { l: 'Sampling Rate', v: '360 Hz' },
              { l: 'Duration', v: '8s' },
            ].map(({ l, v }) => (
              <span key={l}>
                {l}: <strong className="text-surface-800 dark:text-surface-200">{v}</strong>
              </span>
            ))}
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-surface-400">Signal Quality:</span>
              <Badge variant="normal" dot>Good</Badge>
            </div>
          </div>
          <div className="ecg-grid flex-1 min-h-[220px]">
            <ECGViewer time={ecgData.time} signal={ecgData.signal} height={220} color="#6366f1" />
          </div>
        </Card>

        {/* Featured AI result */}
        <Card padding="lg" className="flex flex-col justify-between gap-5 border border-surface-200/80 dark:border-surface-800/70">
          <CardHeader
            label="Latest AI Result"
            icon={<Zap size={16} />}
            className="mb-0"
            action={
              <span className="text-[11px] font-mono text-surface-500 bg-surface-100 dark:bg-surface-800 px-2.5 py-1 rounded-lg">
                #{featuredAnalysis.id.slice(-6).toUpperCase()}
              </span>
            }
          />

          {/* Predicted Rhythm */}
          <div
            className="flex items-center justify-between gap-3 p-4 rounded-2xl"
            style={{
              background: `${featuredColor}0d`,
              border: `1px solid ${featuredColor}28`,
            }}
          >
            <div className="min-w-0">
              <p className="text-[10px] text-surface-500 dark:text-surface-400 uppercase tracking-wider font-semibold">
                Predicted Rhythm
              </p>
              <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                <h4 className="text-xl font-bold tracking-tight" style={{ color: featuredColor }}>
                  {featuredAnalysis.predicted_class}
                </h4>
                <span className="text-xs text-surface-500 dark:text-surface-400 truncate">
                  {getClassDescription(featuredAnalysis.predicted_class)}
                </span>
              </div>
            </div>
            <RiskBadge risk={featuredAnalysis.risk_level} />
          </div>

          {/* Model Confidence + Key Vitals */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-surface-50 dark:bg-surface-800/40 border border-surface-200/70 dark:border-surface-800">
            <div className="min-w-0 space-y-2">
              <div>
                <p className="text-[10px] text-surface-400 uppercase tracking-wider font-semibold">
                  Model Confidence
                </p>
                <p className="text-xs font-medium text-surface-700 dark:text-surface-300 mt-0.5">
                  {getCertaintyLabel(featuredAnalysis.confidence)}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-surface-500">
                <span>
                  HR:{' '}
                  <strong className="text-surface-800 dark:text-surface-200 tabular-nums">
                    {featuredAnalysis.signal_characteristics.heart_rate_bpm ?? '—'} BPM
                  </strong>
                </span>
                <span>
                  QRS:{' '}
                  <strong className="text-surface-800 dark:text-surface-200 tabular-nums">
                    {featuredAnalysis.signal_characteristics.qrs_duration_ms ?? '—'} ms
                  </strong>
                </span>
              </div>
            </div>
            <ConfidenceGauge confidence={featuredAnalysis.confidence} size={78} showLabel={false} />
          </div>

          {/* Clinical Indication */}
          <div className="p-3.5 rounded-xl bg-surface-50/80 dark:bg-surface-800/30 border border-surface-200/60 dark:border-surface-800/70">
            <p className="text-[10px] text-surface-400 uppercase tracking-wider font-semibold mb-1.5">
              Clinical Indication
            </p>
            <p className="text-xs text-surface-600 dark:text-surface-300 leading-relaxed line-clamp-3">
              {featuredAnalysis.ai_summary ||
                'Neural network rhythm classification complete. Review full waveform intervals and class probabilities for clinical verification.'}
            </p>
          </div>

          <Button
            variant="secondary"
            size="md"
            className="w-full justify-center group hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400"
            onClick={() => navigate(`/analysis/${featuredAnalysis.id}`)}
            iconRight={<ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />}
          >
            View Full Analysis
          </Button>
        </Card>
      </div>

      {/* ── Analysis Pipeline ───────────────────────────────── */}
      <ScrollReveal>
        <Card padding="lg" className="border border-surface-200/80 dark:border-surface-800/70">
          <CardHeader label="Analysis Pipeline" title="AI Inference Sequence" icon={<Activity size={16} />} />
          <div className="flex flex-col lg:flex-row items-center justify-between gap-3 mt-1">
            {PIPELINE_STEPS.map(({ step, title, desc, color }, idx) => (
              <React.Fragment key={step}>
                <div
                  className="flex items-center gap-3 p-3 flex-1 w-full lg:w-auto rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm"
                  style={{ background: `${color}0a`, border: `1px solid ${color}24` }}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs text-white shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${color}, ${color}cc)`,
                      boxShadow: `0 2px 8px ${color}30`,
                    }}
                  >
                    {step}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-surface-800 dark:text-surface-200 truncate">{title}</p>
                    <p className="text-[11px] text-surface-400 truncate">{desc}</p>
                  </div>
                </div>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <div className="hidden lg:block text-surface-300 dark:text-surface-600 font-light select-none text-lg">
                    ›
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </Card>
      </ScrollReveal>

      {/* ── Charts Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily trend */}
        <Card padding="lg" className="lg:col-span-2 border border-surface-200/80 dark:border-surface-800/70">
          <CardHeader label="Analysis Trend" title="ECG Analyses Over Time" icon={<BarChart2 size={16} />} />
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={analytics?.daily_trend.slice(-14) ?? []} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorAbnormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                tickFormatter={(v: string) => (v && v.length > 6 ? v.slice(5) : v)}
              />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="normal" stroke="#10b981" fill="url(#colorNormal)" name="Normal" strokeWidth={2} />
              <Area type="monotone" dataKey="abnormal" stroke="#ef4444" fill="url(#colorAbnormal)" name="Abnormal" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Distribution pie */}
        <Card padding="lg" className="border border-surface-200/80 dark:border-surface-800/70">
          <CardHeader label="Distribution" title="Arrhythmia Types" icon={<Activity size={16} />} />
          <div className="flex flex-col items-center gap-3">
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie
                  data={analytics?.arrhythmia_distribution ?? []}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={66}
                  dataKey="count"
                  nameKey="label"
                  paddingAngle={2}
                >
                  {(analytics?.arrhythmia_distribution ?? []).map((entry, i) => (
                    <Cell key={entry.label} fill={getClassColor(entry.label as any) || COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-full space-y-1.5">
              {(analytics?.arrhythmia_distribution ?? []).map((entry) => (
                <div key={entry.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: getClassColor(entry.label as any) }} />
                    <span className="text-surface-600 dark:text-surface-400">{entry.label}</span>
                  </div>
                  <span className="font-semibold text-surface-700 dark:text-surface-300 tabular-nums">
                    {entry.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* ── Recent analyses table ──────────────────────────── */}
      <Card padding="lg" className="border border-surface-200/80 dark:border-surface-800/70">
        <CardHeader
          label="Recent Analyses"
          icon={<Clock size={16} />}
          action={
            <Button size="sm" variant="ghost" onClick={() => navigate('/history')} iconRight={<ArrowRight size={14} />}>
              View All
            </Button>
          }
        />
        {recentAnalyses.length === 0 ? (
          <div className="py-10 text-center text-sm text-surface-400">
            No ECG analyses yet. Upload an ECG recording to see results here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-100 dark:border-surface-800">
                  {['Analysis ID', 'Date', 'Rhythm', 'Confidence', 'Status', 'Action'].map((h) => (
                    <th
                      key={h}
                      className="pb-3 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider pr-4 last:pr-0"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800/60">
                {recentAnalyses.map((a) => (
                  <tr key={a.id} className="hover:bg-surface-50/70 dark:hover:bg-surface-800/30 transition-colors">
                    <td className="py-3.5 pr-4 font-mono text-xs text-surface-500">
                      #{a.id.slice(-6).toUpperCase()}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-surface-500 dark:text-surface-400">
                      {formatDateTime(a.analyzed_at)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className="font-semibold text-xs px-2.5 py-1 rounded-full"
                        style={{
                          color: getClassColor(a.predicted_class),
                          background: `${getClassColor(a.predicted_class)}15`,
                        }}
                      >
                        {a.predicted_class}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      <span className="font-semibold text-surface-800 dark:text-surface-200">
                        {formatPercent(a.confidence)}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge variant="normal" dot>Complete</Badge>
                    </td>
                    <td className="py-3.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/analysis/${a.id}`)}
                        className="hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Active Model Card ──────────────────────────────── */}
      <Card padding="lg" className="border border-surface-200/80 dark:border-surface-800/70">
        <CardHeader
          label="Active Inference Engine"
          title={activeModel.name}
          icon={<Cpu size={16} />}
          action={
            <Badge variant="normal" dot>
              v{activeModel.version} · Ready
            </Badge>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-surface-50 dark:bg-surface-800/40 border border-surface-200/60 dark:border-surface-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-surface-400">Architecture</p>
            <p className="text-sm font-semibold text-surface-800 dark:text-surface-200 mt-1">{activeModel.type}</p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-50 dark:bg-surface-800/40 border border-surface-200/60 dark:border-surface-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-surface-400">Benchmark Accuracy</p>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {formatPercent(activeModel.accuracy)} (MIT-BIH)
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-50 dark:bg-surface-800/40 border border-surface-200/60 dark:border-surface-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-surface-400">Supported Classes</p>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {activeModel.classes.map((cls) => (
                <span
                  key={cls}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300"
                >
                  <CheckCircle2 size={10} className="text-indigo-500" />
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Clinical Notice Footer */}
      <p className="text-xs text-center text-surface-400 pb-2">
        CardioAI is a clinical decision-support and research prototype. All automated predictions should be reviewed by a
        qualified healthcare professional.
      </p>
    </div>
  );
}
