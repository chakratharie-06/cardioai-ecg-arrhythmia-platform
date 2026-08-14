import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Filter, ArrowRight, Download } from 'lucide-react';
import { Card, CardHeader, Button, RiskBadge, Badge } from '@/components/ui';
import { analysisApi } from '@/services/api';
import type { AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor } from '@/utils';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    analysisApi.getAll(1, 50).then((r) => setAnalyses(r.items)).finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="card-label mb-1">Analysis History</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">ECG Analysis History</h1>
        </div>
        <Button variant="secondary" size="sm" icon={<Filter size={14} />}>Filter</Button>
      </div>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-100 dark:border-surface-800">
                {['Analysis ID', 'Patient', 'Prediction', 'Confidence', 'Risk', 'Heart Rate', 'Date', 'Model', 'Actions'].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50 dark:divide-surface-800/50">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j} className="px-5 py-3">
                          <div className="skeleton h-4 rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : analyses.map((a) => (
                    <tr key={a.id} className="hover:bg-surface-50/50 dark:hover:bg-surface-800/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-surface-500">#{a.id.slice(-8)}</td>
                      <td className="px-5 py-3 text-xs text-surface-600 dark:text-surface-400">
                        {a.patient_id ? `PT-${a.patient_id.slice(-4).toUpperCase()}` : '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-semibold" style={{ color: getClassColor(a.predicted_class) }}>
                          {a.predicted_class}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-surface-700 dark:text-surface-300">
                        {formatPercent(a.confidence)}
                      </td>
                      <td className="px-5 py-3"><RiskBadge risk={a.risk_level} /></td>
                      <td className="px-5 py-3 text-surface-600 dark:text-surface-400">
                        {a.signal_characteristics.heart_rate_bpm ?? '—'} BPM
                      </td>
                      <td className="px-5 py-3 text-xs text-surface-400 whitespace-nowrap">
                        {formatDateTime(a.analyzed_at)}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="info">{a.model_version}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/analysis/${a.id}`)}
                            iconRight={<ArrowRight size={12} />}
                          >
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!isLoading && analyses.length === 0 && (
            <div className="py-16 text-center">
              <Clock size={32} className="text-surface-300 mx-auto mb-3" />
              <p className="text-surface-400">No analyses yet. Upload an ECG to get started.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
