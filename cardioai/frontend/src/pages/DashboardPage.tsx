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
    <div className="card p-3 text-xs shadow-card-hover bg-white/95 dark:bg-surface-900/95 backdrop-blur border border-surface-150 dark:border-surface-800">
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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-6 lg:p-8 text-white border border-slate-200/10 dark:border-slate-800 shadow-md">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl transform translate-x-20 -translate-y-20" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/10 rounded-full blur-2xl transform -translate-x-10 translate-y-10" />
        </div>
        {/* ECG background line - shifted right to prevent overlap with left-aligned text */}
        <div className="absolute bottom-0 right-0 w-full md:w-1/2 h-full opacity-15 pointer-events-none z-0">
          <ECGViewer time={ecgData.time} signal={ecgData.signal} height={120} color="#10b981" showGrid={false} compact />
        </div>
        <div className="relative z-10 max-w-xl md:max-w-2xl text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/50 text-indigo-300 text-xs font-medium mb-4 shadow-[0_0_15px_rgba(99,102,241,0.05)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI Model Ready · v1.0
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold mb-2">AI ECG Arrhythmia Detection</h1>
          <p className="text-slate-300 text-sm lg:text-base max-w-lg leading-relaxed">
            Deep-learning-based cardiac rhythm analysis powered by CNN + LSTM architecture.
          </p>
          <div className="flex gap-3 mt-6">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/ecg-analysis')}
              icon={<Upload size={16} />}
              className="!bg-indigo-600 !text-white hover:!bg-indigo-700 border border-indigo-500/20 shadow-glow"
            >
              Analyze New ECG
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/history')}
              className="!text-slate-200 hover:!bg-slate-800/80 border border-slate-800"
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
        <div className="lg:col-span-2 card p-0 overflow-hidden flex flex-col justify-between border border-surface-150 dark:border-surface-800/60">
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-surface-100 dark:border-surface-800">
            <div>
              <p className="card-label">Live ECG Preview</p>
              <h3 className="text-sm font-semibold text-surface-800 dark:text-surface-200 mt-0.5">Sample Waveform — Lead II</h3>
            </div>
            <Button size="sm" variant="primary" onClick={() => navigate('/ecg-analysis')} icon={<Upload size={14} />}>
              Upload & Analyze
            </Button>
          </div>
          <div className="flex items-center gap-6 px-5 py-3 border-b border-surface-100 dark:border-surface-800 text-xs text-surface-500">
            {[
              { l: 'HR', v: '72 BPM' },
              { l: 'Sampling Rate', v: '360 Hz' },
              { l: 'Duration', v: '8s' },
            ].map(({ l, v }) => (
              <span key={l}>{l}: <strong className="text-surface-700 dark:text-surface-300">{v}</strong></span>
            ))}
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-surface-400">Signal Quality:</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px] border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.05)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Good
              </span>
            </div>
          </div>
          <div className="ecg-grid flex-1">
            <ECGViewer time={ecgData.time} signal={ecgData.signal} height={200} color="#6366f1" />
          </div>
        </div>

        {/* Featured AI result */}
        <div className="card flex flex-col gap-4 justify-between border border-surface-150 dark:border-surface-800/60">
          <CardHeader label="Latest AI Result" icon={<Zap size={16} />} />
          
          <div className="space-y-3.5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-surface-400 uppercase tracking-wider font-semibold">Predicted Rhythm</p>
                <h4 className="text-lg font-bold text-surface-900 dark:text-surface-100" style={{ color: getClassColor(featuredAnalysis.predicted_class) }}>
                  {featuredAnalysis.predicted_class}
                </h4>
              </div>
              <RiskBadge risk={featuredAnalysis.risk_level} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-50 dark:bg-surface-800/40 border border-surface-100 dark:border-surface-800">
              <div>
                <p className="text-[10px] text-surface-400 uppercase tracking-wider font-semibold">Confidence</p>
                <p className="text-base font-bold text-surface-800 dark:text-surface-200">
                  {formatPercent(featuredAnalysis.confidence)}
                </p>
              </div>
              <ConfidenceGauge confidence={featuredAnalysis.confidence} size={70} />
            </div>

            <div>
              <p className="text-[10px] text-surface-400 uppercase tracking-wider font-semibold mb-1">Clinical Indication</p>
              <p className="text-xs text-surface-500 leading-relaxed line-clamp-3">
                {featuredAnalysis.ai_summary || "The neural network detected anomalous ectopic waveforms. High confidence matching indicates potential Premature Ventricular Contractions (PVC). Recommendation: cardiologist review."}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-center mt-2 group hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              onClick={() => navigate(`/analysis/${featuredAnalysis.id}`)}
            >
              View Full Analysis <span className="group-hover:translate-x-1 transition-transform inline-block ml-1">→</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ── Analysis Pipeline ───────────────────────────────── */}
      <Card className="border border-surface-150 dark:border-surface-800/60">
        <CardHeader label="Analysis Pipeline" title="AI Inference Sequence" icon={<Activity size={16} />} />
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mt-2 p-2 bg-surface-50/50 dark:bg-surface-900/30 rounded-xl border border-surface-100/50 dark:border-surface-800/40">
          {[
            { step: '1', title: 'ECG Upload', desc: 'CSV / WFDB Record' },
            { step: '2', title: 'Preprocessing', desc: 'Bandpass Filter' },
            { step: '3', title: 'Beat Detection', desc: 'R-Peak Finder' },
            { step: '4', title: 'CNN Model', desc: 'Spatial Features' },
            { step: '5', title: 'LSTM Model', desc: 'Temporal Dynamics' },
            { step: '6', title: 'Classification', desc: 'Arrhythmia Type' }
          ].map(({ step, title, desc }, idx) => (
            <React.Fragment key={step}>
              <div className="flex items-center gap-3 p-2 flex-1 w-full lg:w-auto">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm shrink-0">
                  {step}
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-800 dark:text-surface-200">{title}</p>
                  <p className="text-[10px] text-surface-400">{desc}</p>
                </div>
              </div>
              {idx < 5 && (
                <div className="hidden lg:block text-surface-300 dark:text-surface-850 font-bold px-1 select-none">
                  →
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </Card>

      {/* ── Charts Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily trend */}
        <div className="lg:col-span-2 card p-5 border border-surface-150 dark:border-surface-800/60">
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
        <div className="card p-5 border border-surface-150 dark:border-surface-800/60">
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
      <Card className="border border-surface-150 dark:border-surface-800/60">
        <CardHeader
          label="Recent Analyses"
          icon={<Clock size={16} />}
          action={<Button size="sm" variant="ghost" onClick={() => navigate('/history')} iconRight={<ArrowRight size={14} />}>View All</Button>}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-100 dark:border-surface-800">
                {['Analysis ID', 'Date', 'Rhythm', 'Confidence', 'Status', 'Action'].map((h) => (
                  <th key={h} className="pb-3 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider pr-4 last:pr-0 text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50 dark:divide-surface-800/50">
              {recentAnalyses.map((a) => (
                <tr key={a.id} className="hover:bg-surface-50/50 dark:hover:bg-surface-800/30 transition-colors">
                  <td className="py-3 pr-4 font-mono text-xs text-surface-500">#{a.id.slice(-6).toUpperCase()}</td>
                  <td className="py-3 pr-4 text-xs text-surface-400">{formatDateTime(a.analyzed_at)}</td>
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-xs px-2 py-0.5 rounded" style={{ color: getClassColor(a.predicted_class), background: `${getClassColor(a.predicted_class)}10` }}>
                      {a.predicted_class}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-surface-700 dark:text-surface-300">{formatPercent(a.confidence)}</span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Complete
                    </span>
                  </td>
                  <td className="py-3">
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
      </Card>

      {/* ── Model Performance Card ─────────────────────────── */}
      <Card className="border border-surface-150 dark:border-surface-800/60">
        <CardHeader label="Model Performance" icon={<BarChart2 size={16} />} />
        <div className="py-8 text-center bg-surface-50/50 dark:bg-surface-900/30 rounded-xl border border-dashed border-surface-200 dark:border-surface-800/60">
          <p className="text-sm text-surface-500 dark:text-surface-400 font-medium">
            Model evaluation results will appear after training.
          </p>
          <p className="text-xs text-surface-400 mt-1.5 max-w-md mx-auto leading-relaxed">
            Connect the real machine learning training pipeline to automatically capture validation accuracy, precision, recall, and ROC-AUC curve performance.
          </p>
        </div>
      </Card>
    </div>
  );
}
