import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, Upload, Users, BarChart2,
  TrendingUp, Heart, Zap, AlertTriangle, Clock, ArrowRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Card, CardHeader, StatCard, Button, RiskBadge, Badge } from '@/components/ui';
import { ECGViewer } from '@/components/ecg/ECGViewer';
import { ConfidenceGauge } from '@/components/analysis/AnalysisCards';
import { analyticsApi, analysisApi } from '@/services/api';
import { mockECGSignalData, MOCK_ANALYSIS_RESULTS, MOCK_MODEL_INFO } from '@/services/mockData';
import type { AnalyticsSummary, AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor } from '@/utils';

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#6366f1', '#8b5cf6', '#06b6d4'];

// Custom tooltip for charts
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 text-xs shadow-card-hover">
      <p className="font-semibold text-surface-700 dark:text-surface-300 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color ?? p.fill }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [recentAnalyses, setRecentAnalyses] = useState<AnalysisResult[]>([]);
  const [ecgData] = useState(mockECGSignalData(72, 8));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.getSummary(),
      analysisApi.getAll(1, 5),
    ]).then(([a, r]) => {
      setAnalytics(a);
      setRecentAnalyses(r.items);
    }).finally(() => setIsLoading(false));
  }, []);

  const featuredAnalysis = MOCK_ANALYSIS_RESULTS[0];

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* ── Hero Banner ─────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-6 lg:p-8 text-white">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-20 -translate-y-20" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-400/20 rounded-full blur-2xl transform -translate-x-10 translate-y-10" />
        </div>
        {/* ECG background line */}
        <div className="absolute bottom-0 left-0 right-0 h-24 opacity-20">
          <ECGViewer time={ecgData.time} signal={ecgData.signal} height={96} color="#fff" showGrid={false} compact />

        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-medium mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI Model Online · {MOCK_MODEL_INFO.version}
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">AI ECG Arrhythmia Detection</h1>
          <p className="text-indigo-100 text-sm lg:text-base max-w-lg">
            Deep-learning-based cardiac rhythm analysis powered by CNN + LSTM architecture.
          </p>
          <div className="flex gap-3 mt-6">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/ecg-analysis')}
              icon={<Upload size={16} />}
              className="!bg-white !text-indigo-700 hover:!bg-indigo-50"
            >
              Analyze New ECG
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => navigate('/history')}
              className="!text-white hover:!bg-white/20"
              iconRight={<ArrowRight size={16} />}
            >
              View History
            </Button>
          </div>
        </div>
      </div>

      {/* ── Stats Row ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Analyses"
          value={analytics?.total_analyses ?? '—'}
          icon={<Activity size={18} />}
          delta={{ value: '+12 this week', positive: true }}
        />
        <StatCard
          label="Normal Rhythm"
          value={analytics ? `${((analytics.normal_count / analytics.total_analyses) * 100).toFixed(0)}%` : '—'}
          icon={<Heart size={18} />}
          iconColor="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Abnormal Detected"
          value={analytics?.abnormal_count ?? '—'}
          icon={<AlertTriangle size={18} />}
          iconColor="bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="Avg Confidence"
          value={analytics ? formatPercent(analytics.avg_confidence) : '—'}
          icon={<TrendingUp size={18} />}
          iconColor="bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400"
        />
      </div>

      {/* ── Main grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ECG Waveform preview */}
        <div className="lg:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-surface-100 dark:border-surface-800">
            <div>
              <p className="card-label">Live ECG Preview</p>
              <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200 mt-0.5">Sample Waveform — Lead II</h3>
            </div>
            <Button size="sm" variant="primary" onClick={() => navigate('/ecg-analysis')} icon={<Upload size={14} />}>
              Upload & Analyze
            </Button>
          </div>
          <div className="flex items-center gap-6 px-5 py-2 border-b border-surface-100 dark:border-surface-800 text-xs text-surface-500">
            {[
              { l: 'HR', v: '72 BPM' },
              { l: 'Fs', v: '360 Hz' },
              { l: 'Duration', v: '8s' },
              { l: 'Quality', v: 'Good' },
            ].map(({ l, v }) => (
              <span key={l}>{l}: <strong className="text-surface-700 dark:text-surface-300">{v}</strong></span>
            ))}
          </div>
          <div className="ecg-grid">
            <ECGViewer time={ecgData.time} signal={ecgData.signal} height={160} color="#6366f1" />
          </div>
        </div>

        {/* Featured AI result */}
        <div className="card flex flex-col gap-4">
          <CardHeader label="Latest AI Result" icon={<Zap size={16} />} />
          <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
              <Zap size={18} className="text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-surface-800 dark:text-surface-200">{featuredAnalysis.predicted_class}</p>
              <p className="text-xs text-surface-400">Detected with {formatPercent(featuredAnalysis.confidence)} confidence</p>
            </div>
          </div>
          <div className="flex justify-center">
            <ConfidenceGauge confidence={featuredAnalysis.confidence} size={110} />
          </div>
          <div className="flex flex-col gap-1.5">
            {featuredAnalysis.probabilities.slice(0, 4).map((p) => (
              <div key={p.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                  <span className="text-surface-600 dark:text-surface-400">{p.label}</span>
                </div>
                <span className="font-semibold" style={{ color: p.color }}>{formatPercent(p.probability)}</span>
              </div>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="w-full justify-center"
            onClick={() => navigate(`/analysis/${featuredAnalysis.id}`)}
            iconRight={<ArrowRight size={14} />}
          >
            View Full Analysis
          </Button>
        </div>
      </div>

      {/* ── Charts Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily trend */}
        <div className="lg:col-span-2 card p-5">
          <CardHeader label="Analysis Trend" title="Daily ECG Analyses" icon={<BarChart2 size={16} />} />
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={analytics?.daily_trend.slice(-14) ?? []} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorAbnormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="normal"   stroke="#10b981" fill="url(#colorNormal)"   name="Normal" strokeWidth={2} />
              <Area type="monotone" dataKey="abnormal" stroke="#ef4444" fill="url(#colorAbnormal)" name="Abnormal" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Distribution pie */}
        <div className="card p-5">
          <CardHeader label="Distribution" title="Arrhythmia Types" icon={<Activity size={16} />} />
          <div className="flex flex-col items-center gap-3">
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie
                  data={analytics?.arrhythmia_distribution ?? []}
                  cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                  dataKey="count" nameKey="label"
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
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: getClassColor(entry.label as any) }} />
                    <span className="text-surface-600 dark:text-surface-400">{entry.label}</span>
                  </div>
                  <span className="font-semibold text-surface-700 dark:text-surface-300">{entry.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Recent analyses table ──────────────────────────── */}
      <Card>
        <CardHeader
          label="Recent Analyses"
          icon={<Clock size={16} />}
          action={<Button size="sm" variant="ghost" onClick={() => navigate('/history')} iconRight={<ArrowRight size={14} />}>View All</Button>}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-100 dark:border-surface-800">
                {['Analysis ID', 'Prediction', 'Confidence', 'Risk', 'Heart Rate', 'Date', 'Action'].map((h) => (
                  <th key={h} className="pb-3 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider pr-4 last:pr-0">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50 dark:divide-surface-800/50">
              {recentAnalyses.map((a) => (
                <tr key={a.id} className="hover:bg-surface-50/50 dark:hover:bg-surface-800/30 transition-colors">
                  <td className="py-3 pr-4 font-mono text-xs text-surface-500">#{a.id.slice(-6)}</td>
                  <td className="py-3 pr-4">
                    <span className="font-semibold" style={{ color: getClassColor(a.predicted_class) }}>
                      {a.predicted_class}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-surface-700 dark:text-surface-300">{formatPercent(a.confidence)}</span>
                  </td>
                  <td className="py-3 pr-4"><RiskBadge risk={a.risk_level} /></td>
                  <td className="py-3 pr-4 text-surface-600 dark:text-surface-400">
                    {a.signal_characteristics.heart_rate_bpm ?? '—'} BPM
                  </td>
                  <td className="py-3 pr-4 text-xs text-surface-400">{formatDateTime(a.analyzed_at)}</td>
                  <td className="py-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => navigate(`/analysis/${a.id}`)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Model Info strip ─────────────────────────────────── */}
      <Card>
        <div className="flex flex-wrap gap-6 items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center">
              <Activity size={18} className="text-white" />
            </div>
            <div>
              <p className="text-xs text-surface-400">Active Model</p>
              <p className="text-sm font-bold text-surface-800 dark:text-surface-200">
                {MOCK_MODEL_INFO.name} · {MOCK_MODEL_INFO.version}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            {[
              { label: 'Accuracy',  value: formatPercent(MOCK_MODEL_INFO.metrics.accuracy) },
              { label: 'Precision', value: formatPercent(MOCK_MODEL_INFO.metrics.precision) },
              { label: 'Recall',    value: formatPercent(MOCK_MODEL_INFO.metrics.recall) },
              { label: 'F1 Score',  value: formatPercent(MOCK_MODEL_INFO.metrics.f1_score) },
              { label: 'ROC-AUC',   value: formatPercent(MOCK_MODEL_INFO.metrics.roc_auc) },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs text-surface-400">{label}</p>
                <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{value}</p>
              </div>
            ))}
          </div>
          <Badge variant="info" dot>MIT-BIH Dataset</Badge>
        </div>
      </Card>
    </div>
  );
}
