import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import { BarChart2, Activity, TrendingUp, Target } from 'lucide-react';
import { Card, CardHeader, StatCard, Badge } from '@/components/ui';
import { analyticsApi } from '@/services/api';
import { MOCK_MODEL_INFO } from '@/services/mockData';
import type { AnalyticsSummary } from '@/types';
import { formatPercent, getClassColor } from '@/utils';

function Tooltip2({ active, payload, label }: any) {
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

const RISK_COLORS: Record<string, string> = {
  low: '#10b981', moderate: '#f59e0b', high: '#ef4444', critical: '#991b1b',
};

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    analyticsApi.getSummary().then(setData).finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card p-5 h-28 skeleton" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div>
        <p className="card-label mb-1">Analytics</p>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Research Analytics</h1>
        <p className="text-sm text-surface-500 mt-1">Overview of all ECG analyses and model performance.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Analyses"  value={data.total_analyses}      icon={<BarChart2 size={18} />} />
        <StatCard label="Normal"          value={data.normal_count}         icon={<Activity size={18} />}
          iconColor="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600" />
        <StatCard label="Abnormal"        value={data.abnormal_count}       icon={<TrendingUp size={18} />}
          iconColor="bg-red-100 dark:bg-red-900/30 text-red-600" />
        <StatCard label="Avg Confidence"  value={formatPercent(data.avg_confidence)} icon={<Target size={18} />}
          iconColor="bg-violet-100 dark:bg-violet-900/30 text-violet-600" />
      </div>

      {/* Trend chart */}
      <Card>
        <CardHeader label="Trend" title="Daily ECG Analyses (last 30 days)" icon={<BarChart2 size={16} />} />
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data.daily_trend} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="gNormal"   x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="gAbnormal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10 }}
              tickFormatter={(v: string) => (v && v.length > 6 ? v.slice(5) : v)}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip content={<Tooltip2 />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="normal"   stroke="#10b981" fill="url(#gNormal)"   name="Normal" strokeWidth={2} />
            <Area type="monotone" dataKey="abnormal" stroke="#ef4444" fill="url(#gAbnormal)" name="Abnormal" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Arrhythmia distribution bar */}
        <Card>
          <CardHeader label="Distribution" title="Arrhythmia Classification" icon={<Activity size={16} />} />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.arrhythmia_distribution} margin={{ top: 5, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip content={<Tooltip2 />} />
              <Bar dataKey="count" name="Count" radius={[4, 4, 0, 0]}>
                {data.arrhythmia_distribution.map((entry) => (
                  <Cell key={entry.label} fill={getClassColor(entry.label as any)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Risk pie */}
        <Card>
          <CardHeader label="Risk" title="Risk Level Distribution" icon={<Target size={16} />} />
          <div className="flex flex-col items-center gap-4">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={data.risk_distribution}
                  cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                  dataKey="count" nameKey="level" paddingAngle={3}
                >
                  {data.risk_distribution.map((e) => (
                    <Cell key={e.level} fill={RISK_COLORS[e.level] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip content={<Tooltip2 />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 justify-center">
              {data.risk_distribution.map((e) => (
                <div key={e.level} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2 h-2 rounded-full" style={{ background: RISK_COLORS[e.level] }} />
                  <span className="capitalize text-surface-600 dark:text-surface-400">{e.level}</span>
                  <strong className="text-surface-800 dark:text-surface-200">{e.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Model metrics */}
      <Card>
        <CardHeader label="Model Performance" title="CNN + LSTM Evaluation Metrics" icon={<Target size={16} />} />
        <div className="flex flex-wrap gap-8">
          {Object.entries(MOCK_MODEL_INFO.metrics).map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-surface-400 capitalize">{k.replace('_', ' ')}</p>
              <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{formatPercent(v)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-3 flex-wrap text-xs text-surface-400">
          <Badge variant="info">MIT-BIH Arrhythmia Database</Badge>
          <Badge variant="muted">Training: 33 records</Badge>
          <Badge variant="muted">Validation: 7 records</Badge>
          <Badge variant="muted">Test: 8 records</Badge>
          <Badge variant="muted">Patient-aware split</Badge>
        </div>
      </Card>
    </div>
  );
}
