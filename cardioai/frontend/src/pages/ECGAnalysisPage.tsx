import React, { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import {
  Upload, FileText, X, CheckCircle2, AlertCircle,
  Activity, Brain, Zap, Shield, ArrowRight, Info,
} from 'lucide-react';
import { Card, CardHeader, Button, Badge, StepIndicator } from '@/components/ui';
import { ECGWaveformCard, PreprocessingComparison } from '@/components/ecg/ECGViewer';
import { AIAnalysisCard, SignalCharacteristicsCard, ArrhythmiaClassificationCard } from '@/components/analysis/AnalysisCards';
import { ecgApi } from '@/services/api';
import { mockECGSignalData } from '@/services/mockData';
import type { ECGRecord, AnalysisResult, UploadStatus, ECGSignalData } from '@/types';
import { formatBytes, formatDuration } from '@/utils';
import { cn } from '@/utils';

const ANALYSIS_STEPS = [
  { key: 'uploading',        label: 'Uploading ECG file',         icon: <Upload size={14} /> },
  { key: 'validating',       label: 'Validating signal',           icon: <CheckCircle2 size={14} /> },
  { key: 'preprocessing',    label: 'Removing noise',              icon: <Activity size={14} /> },
  { key: 'segmenting',       label: 'Segmenting beats',            icon: <Zap size={14} /> },
  { key: 'running_model',    label: 'Running AI model',            icon: <Brain size={14} /> },
  { key: 'generating_results', label: 'Generating results',        icon: <Shield size={14} /> },
];

const STEP_ORDER: UploadStatus[] = [
  'uploading', 'validating', 'preprocessing', 'segmenting', 'running_model', 'generating_results', 'complete',
];

export default function ECGAnalysisPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const patientId = location.state?.patientId || new URLSearchParams(location.search).get('patient_id') || undefined;
  const patientLabel = location.state?.patientLabel || new URLSearchParams(location.search).get('patient_label') || undefined;

  const [file, setFile] = useState<File | null>(null);
  const [record, setRecord] = useState<ECGRecord | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [error, setError] = useState('');
  const [ecgData, setEcgData] = useState<{ raw: ECGSignalData; filtered: ECGSignalData }>(() => ({
    raw:      mockECGSignalData(72, 8),
    filtered: mockECGSignalData(72, 8),
  }));

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    if (rejected.length) {
      setError(`Invalid file: ${rejected[0].errors[0]?.message ?? 'unsupported format'}`);
      return;
    }
    if (accepted.length) {
      setFile(accepted[0]);
      setError('');
      setStatus('idle');
      setResult(null);
      setRecord(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/octet-stream': ['.dat', '.mat'],
      'text/plain': ['.hea'],
    },
    maxSize: 25 * 1024 * 1024,
    multiple: false,
  });

  const stepIndex = (s: UploadStatus) => STEP_ORDER.indexOf(s);
  const currentStepIdx = stepIndex(status);

  const handleAnalyze = async () => {
    if (!file) return;
    setError('');

    try {
      let uploadedRecord: ECGRecord | null = null;
      // Step through stages with visual feedback
      for (const step of STEP_ORDER.slice(0, -1)) {
        setStatus(step);
        if (step === 'uploading') {
          const rec = await ecgApi.upload(file, patientId);
          setRecord(rec);
          uploadedRecord = rec;
          try {
            const sig = await ecgApi.getSignalData(rec.id);
            if (sig?.signal?.length) {
              setEcgData({ raw: sig, filtered: sig });
            }
          } catch {
            // Keep preview waveform if signal extraction fails
          }
        } else {
          // Simulate intermediate steps (real processing happens server-side)
          await new Promise((r) => setTimeout(r, 600));
        }
      }

      // Get analysis result (the last real call)
      const targetRecord = uploadedRecord || record;
      if (targetRecord) {
        const resp = await ecgApi.analyze(targetRecord.id, patientId);
        if (resp.result) setResult(resp.result);
      }
      setStatus('complete');
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? 'Analysis failed. Please try again.');
      setStatus('error');
    }
  };

  const reset = () => {
    setFile(null); setRecord(null); setResult(null);
    setStatus('idle'); setError('');
  };

  const isProcessing = status !== 'idle' && status !== 'complete' && status !== 'error';

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="card-label mb-1">ECG Analysis</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Upload & Analyze ECG</h1>
          <p className="text-sm text-surface-500 mt-1">
            Upload an ECG file to receive an AI-powered arrhythmia classification.
          </p>
        </div>
        {patientLabel && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs border border-indigo-100 dark:border-indigo-900/30 font-semibold self-start md:self-center">
            <Info size={14} className="text-indigo-500" />
            <span>Active Link: <strong className="font-bold text-indigo-600 dark:text-indigo-400">{patientLabel}</strong></span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Upload + Pipeline ──────────────────────── */}
        <div className="flex flex-col gap-5">
          {/* Upload card */}
          <Card>
            <CardHeader label="Upload ECG Signal" icon={<Upload size={16} />} />

            {/* Drop zone */}
            {!file ? (
              <div
                {...getRootProps()}
                className={cn(
                  'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                  isDragActive
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                    : 'border-surface-200 dark:border-surface-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10',
                )}
              >
                <input {...getInputProps()} id="ecg-file-input" />
                <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mx-auto mb-3">
                  <Upload size={22} className="text-indigo-500" />
                </div>
                <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
                  {isDragActive ? 'Drop ECG file here…' : 'Drop ECG file or click to browse'}
                </p>
                <p className="text-xs text-surface-400 mt-1">Supports CSV, DAT, MAT, HEA</p>
                <p className="text-xs text-surface-300 dark:text-surface-600 mt-0.5">Maximum 25 MB</p>
              </div>
            ) : (
              <div className="border border-surface-200 dark:border-surface-700 rounded-xl p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                  <FileText size={18} className="text-indigo-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-surface-800 dark:text-surface-200 truncate">{file.name}</p>
                  <p className="text-xs text-surface-400">{formatBytes(file.size)}</p>
                  {record && (
                    <div className="mt-2 space-y-0.5 text-xs text-surface-500">
                      <p>Sampling: {record.sampling_rate} Hz · Duration: {formatDuration(record.duration_seconds)}</p>
                      <p>Channels: {record.n_channels} · Quality: {record.signal_quality}</p>
                    </div>
                  )}
                </div>
                {status === 'idle' && (
                  <button onClick={reset} className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all flex-shrink-0">
                    <X size={16} />
                  </button>
                )}
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 mt-3">
                <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {status === 'complete' && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 mt-3">
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Analysis complete!</p>
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              className="w-full justify-center mt-4"
              disabled={!file || isProcessing}
              loading={isProcessing}
              onClick={handleAnalyze}
              icon={<Activity size={16} />}
            >
              {isProcessing ? 'Analyzing…' : 'Analyze ECG'}
            </Button>
          </Card>

          {/* Processing steps */}
          {status !== 'idle' && (
            <Card className="animate-slide-up">
              <CardHeader label="Processing Pipeline" icon={<Brain size={16} />} />
              <StepIndicator
                steps={ANALYSIS_STEPS.map((s, i) => ({
                  label: s.label,
                  icon:  s.icon,
                  done:  stepIndex(status) > i || status === 'complete',
                  active: s.key === status,
                }))}
              />
            </Card>
          )}

          {/* How It Works */}
          <Card>
            <CardHeader label="How It Works" icon={<Info size={16} />} />
            <div className="flex flex-col gap-3">
              {[
                { n: '1', t: 'Upload ECG', d: 'WFDB, CSV, or MAT format' },
                { n: '2', t: 'Signal Preprocessing', d: 'Bandpass filter, baseline removal' },
                { n: '3', t: 'Beat Segmentation', d: '234-sample R-peak-centered windows' },
                { n: '4', t: 'CNN + LSTM Inference', d: 'Deep-learning rhythm classification' },
                { n: '5', t: 'Results', d: 'Class, confidence, risk level' },
              ].map(({ n, t, d }) => (
                <div key={n} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5">
                    {n}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-surface-800 dark:text-surface-200">{t}</p>
                    <p className="text-xs text-surface-400">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ── Center: Waveform ──────────────────────────────── */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* ECG Waveform Card */}
          <ECGWaveformCard
            rawSignal={ecgData.raw}
            filteredSignal={ecgData.filtered}
            heartRate={result?.signal_characteristics.heart_rate_bpm ?? 72}
            samplingRate={record?.sampling_rate ?? 360}
            duration={record?.duration_seconds ?? 30}
            signalQuality={result?.signal_characteristics.signal_quality ?? 'Good'}
          />

          {/* Before/After Preprocessing */}
          <div>
            <p className="section-title">Signal Preprocessing</p>
            <PreprocessingComparison
              rawSignal={ecgData.raw}
              filteredSignal={ecgData.filtered}
              steps={result?.preprocessing_steps}
            />
          </div>

          {/* Analysis results (show when complete) */}
          {result && (
            <div className="flex flex-col gap-5 animate-slide-up">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <AIAnalysisCard result={result} />
                <SignalCharacteristicsCard characteristics={result.signal_characteristics} />
              </div>
              <ArrhythmiaClassificationCard result={result} />

              <div className="flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/analysis/${result.id}`)}
                  iconRight={<ArrowRight size={16} />}
                >
                  View Full Analysis Report
                </Button>
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 flex gap-3">
            <AlertCircle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              <strong>CardioAI is an AI-assisted clinical decision-support and research prototype.</strong>{' '}
              It does not replace diagnosis by a qualified healthcare professional.
              All results must be reviewed by a clinician before any clinical action.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
