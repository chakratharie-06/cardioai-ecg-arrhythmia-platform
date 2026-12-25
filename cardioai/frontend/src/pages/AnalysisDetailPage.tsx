import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Share2 } from 'lucide-react';
import { Card, Button, RiskBadge, Badge } from '@/components/ui';
import { ECGWaveformCard, PreprocessingComparison } from '@/components/ecg/ECGViewer';
import {
  AIAnalysisCard, SignalCharacteristicsCard,
  ArrhythmiaClassificationCard, AISummaryCard,
} from '@/components/analysis/AnalysisCards';
import { analysisApi, ecgApi, reportsApi } from '@/services/api';
import { mockECGSignalData, MOCK_MODEL_INFO } from '@/services/mockData';
import type { AnalysisResult, ECGSignalData } from '@/types';
import { formatDateTime, formatPercent } from '@/utils';

export default function AnalysisDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [signalData, setSignalData] = useState<ECGSignalData>(() => mockECGSignalData(72, 10));

  useEffect(() => {
    if (!id) return;
    analysisApi
      .getById(id)
      .then(async (res) => {
        setResult(res);
        if (res.ecg_record_id) {
          try {
            const sig = await ecgApi.getSignalData(res.ecg_record_id);
            if (sig?.signal?.length) setSignalData(sig);
          } catch {
            // Keep synthetic fallback if original signal file is absent
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleDownloadReport = async () => {
    if (!id || !result) return;
    setReportLoading(true);
    try {
      const blobUrl = await reportsApi.downloadPdf(id, result);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `cardioai_report_${id.slice(-8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Failed to download report:', err);
    } finally {
      setReportLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <p className="text-sm text-surface-400">Loading analysis…</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-4">
        <p className="text-surface-500">Analysis not found.</p>
        <Button variant="secondary" onClick={() => navigate('/history')} icon={<ArrowLeft size={16} />}>
          Back to History
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} icon={<ArrowLeft size={16} />}>
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <p className="card-label">Analysis Report</p>
              <Badge variant="muted">#{result.id.slice(-8)}</Badge>
            </div>
            <h1 className="text-xl font-bold text-surface-900 dark:text-surface-100">
              ECG Analysis — {result.predicted_class}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge risk={result.risk_level} />
          <Button
            variant="secondary"
            size="sm"
            icon={<FileText size={14} />}
            loading={reportLoading}
            onClick={handleDownloadReport}
          >
            Download Report
          </Button>
        </div>
      </div>

      {/* ECG Waveform */}
      <ECGWaveformCard
        rawSignal={signalData}
        filteredSignal={signalData}
        heartRate={result.signal_characteristics.heart_rate_bpm}
        samplingRate={result.ecg_record?.sampling_rate ?? 360}
        duration={result.ecg_record?.duration_seconds ?? 30}
        signalQuality={result.signal_characteristics.signal_quality}
      />

      {/* Before / After */}
      <div>
        <p className="section-title">Signal Preprocessing</p>
        <PreprocessingComparison
          rawSignal={signalData}
          filteredSignal={signalData}
          steps={result.preprocessing_steps}
        />
      </div>

      {/* AI Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <AIAnalysisCard result={result} />
        <SignalCharacteristicsCard characteristics={result.signal_characteristics} />
        <ArrhythmiaClassificationCard result={result} />
      </div>

      {/* AI Summary */}
      <AISummaryCard result={result} />

      {/* Model Info */}
      <Card>
        <div className="flex flex-wrap gap-6 items-center justify-between">
          <div>
            <p className="card-label mb-1">Model Information</p>
            <p className="text-sm font-bold text-surface-800 dark:text-surface-200">
              {result.model_name} · {result.model_version}
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            {[
              { l: 'Architecture', v: MOCK_MODEL_INFO.architecture },
              { l: 'Framework',    v: MOCK_MODEL_INFO.framework },
              { l: 'Dataset',      v: 'MIT-BIH Arrhythmia DB' },
              { l: 'Classes',      v: `${MOCK_MODEL_INFO.n_classes} classes` },
              { l: 'Accuracy',     v: formatPercent(MOCK_MODEL_INFO.metrics.accuracy) },
              { l: 'ROC-AUC',      v: formatPercent(MOCK_MODEL_INFO.metrics.roc_auc) },
            ].map(({ l, v }) => (
              <div key={l}>
                <p className="text-xs text-surface-400">{l}</p>
                <p className="font-semibold text-surface-700 dark:text-surface-300">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
