import React from 'react';
import { FileText, Download, Plus } from 'lucide-react';
import { Card, CardHeader, Button, Badge, EmptyState } from '@/components/ui';
import { MOCK_ANALYSIS_RESULTS } from '@/services/mockData';
import { formatDateTime, formatPercent, getClassColor } from '@/utils';

export default function ReportsPage() {
  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="card-label mb-1">Reports</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Analysis Reports</h1>
          <p className="text-sm text-surface-500 mt-1">Generate and download PDF reports for ECG analyses.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {MOCK_ANALYSIS_RESULTS.map((a) => (
          <Card key={a.id} className="flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="card-label">Analysis Report</p>
                <p className="text-sm font-bold text-surface-800 dark:text-surface-200 mt-0.5">
                  #{a.id.slice(-8)}
                </p>
              </div>
              <Badge variant="info">{a.model_version}</Badge>
            </div>

            <div className="p-3 rounded-xl border border-surface-100 dark:border-surface-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-surface-400">Prediction</span>
                <span className="font-bold" style={{ color: getClassColor(a.predicted_class) }}>
                  {a.predicted_class}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-surface-400">Confidence</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {formatPercent(a.confidence)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-surface-400">Heart Rate</span>
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {a.signal_characteristics.heart_rate_bpm ?? '—'} BPM
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-surface-400">Analyzed</span>
                <span className="text-surface-500">{formatDateTime(a.analyzed_at)}</span>
              </div>
            </div>

            <div className="divider my-0" />

            <p className="text-xs text-surface-400 line-clamp-2">{a.ai_summary}</p>

            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-center"
              icon={<Download size={14} />}
              onClick={() => alert('Connect backend to enable PDF report generation.')}
            >
              Download PDF Report
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
