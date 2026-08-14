/**
 * MOCK DATA SERVICE
 * Used when VITE_MOCK_MODE=true
 * All data is synthetically generated — clearly marked as mock
 */

import type {
  AnalysisResult, ECGRecord, ECGSignalData, Patient,
  ModelInfo, AnalyticsSummary, ProbabilityEntry, ArrhythmiaClass,
} from '@/types';
import { generateMockECGData, getClassColor } from '@/utils';

// ── Mock Patients ──────────────────────────────────────────────

export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'p-001', patient_id: 'PT-0001', age: 67, sex: 'M',
    notes: 'History of hypertension',
    created_at: '2024-12-01T09:00:00Z',
    analysis_count: 3,
    latest_analysis_at: '2025-01-15T10:30:00Z',
    latest_risk_level: 'moderate',
  },
  {
    id: 'p-002', patient_id: 'PT-0002', age: 54, sex: 'F',
    notes: '',
    created_at: '2024-12-05T14:20:00Z',
    analysis_count: 1,
    latest_analysis_at: '2024-12-20T11:00:00Z',
    latest_risk_level: 'low',
  },
  {
    id: 'p-003', patient_id: 'PT-0003', age: 78, sex: 'M',
    notes: 'Post-MI follow-up',
    created_at: '2024-11-15T08:00:00Z',
    analysis_count: 5,
    latest_analysis_at: '2025-01-18T09:15:00Z',
    latest_risk_level: 'high',
  },
  {
    id: 'p-004', patient_id: 'PT-0004', age: 45, sex: 'F',
    notes: '',
    created_at: '2025-01-02T13:00:00Z',
    analysis_count: 2,
    latest_analysis_at: '2025-01-20T15:45:00Z',
    latest_risk_level: 'low',
  },
];

// ── Mock ECG Records ──────────────────────────────────────────

export const MOCK_ECG_RECORDS: ECGRecord[] = [
  {
    id: 'ecg-001', patient_id: 'p-001',
    filename: 'patient_100.csv',
    file_size_bytes: 245760,
    sampling_rate: 360, duration_seconds: 30,
    n_channels: 2, signal_quality: 'good',
    uploaded_at: '2025-01-15T10:00:00Z',
    status: 'analyzed',
  },
  {
    id: 'ecg-002', patient_id: 'p-002',
    filename: 'mit_bih_119.csv',
    file_size_bytes: 189440,
    sampling_rate: 360, duration_seconds: 30,
    n_channels: 2, signal_quality: 'excellent',
    uploaded_at: '2024-12-20T10:50:00Z',
    status: 'analyzed',
  },
  {
    id: 'ecg-003', patient_id: 'p-003',
    filename: 'ecg_record_208.csv',
    file_size_bytes: 312200,
    sampling_rate: 360, duration_seconds: 30,
    n_channels: 2, signal_quality: 'fair',
    uploaded_at: '2025-01-18T09:00:00Z',
    status: 'analyzed',
  },
];

// ── Mock ECG Signal Data ────────────────────────────────────

export function mockECGSignalData(
  heartRate = 72,
  duration = 10,
): { time: number[]; signal: number[] } {
  const { signal } = generateMockECGData(duration, 360, heartRate, false);
  const { time } = generateMockECGData(duration, 360, heartRate, false);
  return { time, signal };
}

export function mockECGRawData(
  heartRate = 72,
  duration = 10,
): { time: number[]; signal: number[] } {
  const { time, signal } = generateMockECGData(duration, 360, heartRate, true, 0.08);
  return { time, signal };
}

// ── Mock Probabilities ────────────────────────────────────────

function makeProbabilities(dominantClass: ArrhythmiaClass, dominantProb: number): ProbabilityEntry[] {
  const classes: ArrhythmiaClass[] = ['Normal', 'LBBB', 'RBBB', 'APC', 'PVC', 'Fusion'];
  const remaining = 1 - dominantProb;
  const others = classes.filter(c => c !== dominantClass);
  const probs: ProbabilityEntry[] = [];
  let leftover = remaining;

  for (let i = 0; i < others.length; i++) {
    const p = i === others.length - 1
      ? leftover
      : parseFloat((Math.random() * leftover * 0.5).toFixed(4));
    leftover -= p;
    probs.push({ label: others[i], probability: parseFloat(p.toFixed(4)), color: getClassColor(others[i]) });
  }

  probs.push({ label: dominantClass, probability: dominantProb, color: getClassColor(dominantClass) });
  return probs.sort((a, b) => b.probability - a.probability);
}

// ── Mock Analysis Results ─────────────────────────────────────

export const MOCK_ANALYSIS_RESULTS: AnalysisResult[] = [
  {
    id: 'ana-001', ecg_record_id: 'ecg-001', patient_id: 'p-001',
    predicted_class: 'PVC',
    confidence: 0.968,
    probabilities: makeProbabilities('PVC', 0.968),
    risk_level: 'moderate',
    signal_characteristics: {
      heart_rate_bpm: 72, rr_interval_ms: 833, pr_interval_ms: 152,
      qrs_duration_ms: 98, qt_interval_ms: 380, qtc_interval_ms: 415,
      signal_quality: 'good', snr_db: 24.5,
    },
    ai_summary: 'The model detected ECG patterns consistent with Premature Ventricular Contractions (PVC) with a confidence of 96.8%. PVCs are characterized by premature, wide QRS complexes originating from the ventricular myocardium. Clinical review is recommended to assess frequency, hemodynamic significance, and potential underlying cause.',
    model_version: 'v1.0',
    model_name: 'CardioAI CNN-LSTM',
    preprocessing_steps: [
      'Bandpass filter (0.5–40 Hz)',
      'Baseline wander removal',
      'Z-score normalization',
      'Beat segmentation (window: 90+144 samples)',
    ],
    analyzed_at: '2025-01-15T10:32:00Z',
    ecg_record: MOCK_ECG_RECORDS[0],
  },
  {
    id: 'ana-002', ecg_record_id: 'ecg-002', patient_id: 'p-002',
    predicted_class: 'Normal',
    confidence: 0.991,
    probabilities: makeProbabilities('Normal', 0.991),
    risk_level: 'low',
    signal_characteristics: {
      heart_rate_bpm: 68, rr_interval_ms: 882, pr_interval_ms: 148,
      qrs_duration_ms: 86, qt_interval_ms: 368, qtc_interval_ms: 392,
      signal_quality: 'excellent', snr_db: 31.2,
    },
    ai_summary: 'The model detected ECG patterns consistent with Normal Sinus Rhythm with a confidence of 99.1%. The ECG shows regular P-QRS-T morphology with appropriate intervals. No significant arrhythmia patterns detected. Routine follow-up is recommended.',
    model_version: 'v1.0',
    model_name: 'CardioAI CNN-LSTM',
    preprocessing_steps: [
      'Bandpass filter (0.5–40 Hz)',
      'Baseline wander removal',
      'Z-score normalization',
      'Beat segmentation (window: 90+144 samples)',
    ],
    analyzed_at: '2024-12-20T11:05:00Z',
    ecg_record: MOCK_ECG_RECORDS[1],
  },
  {
    id: 'ana-003', ecg_record_id: 'ecg-003', patient_id: 'p-003',
    predicted_class: 'LBBB',
    confidence: 0.942,
    probabilities: makeProbabilities('LBBB', 0.942),
    risk_level: 'high',
    signal_characteristics: {
      heart_rate_bpm: 58, rr_interval_ms: 1034, pr_interval_ms: 180,
      qrs_duration_ms: 148, qt_interval_ms: 460, qtc_interval_ms: 452,
      signal_quality: 'fair', snr_db: 18.1,
    },
    ai_summary: 'The model detected ECG patterns consistent with Left Bundle Branch Block (LBBB) with a confidence of 94.2%. LBBB is characterized by a prolonged QRS duration (≥120ms) with abnormal ventricular depolarization. This finding warrants prompt clinical evaluation to assess for underlying structural heart disease or ischemia.',
    model_version: 'v1.0',
    model_name: 'CardioAI CNN-LSTM',
    preprocessing_steps: [
      'Bandpass filter (0.5–40 Hz)',
      'Baseline wander removal',
      'Z-score normalization',
      'Beat segmentation (window: 90+144 samples)',
    ],
    analyzed_at: '2025-01-18T09:20:00Z',
    ecg_record: MOCK_ECG_RECORDS[2],
  },
];

// ── Mock Model Info ──────────────────────────────────────────

export const MOCK_MODEL_INFO: ModelInfo = {
  name: 'CardioAI CNN-LSTM',
  version: 'v1.0',
  architecture: 'CNN + Bidirectional LSTM',
  framework: 'PyTorch 2.3',
  dataset: 'MIT-BIH Arrhythmia Database (PhysioNet)',
  n_classes: 6,
  class_mapping: {
    0: 'Normal', 1: 'LBBB', 2: 'RBBB', 3: 'APC', 4: 'PVC', 5: 'Fusion',
  },
  training_date: '2025-01-10',
  metrics: {
    accuracy:  0.952,
    precision: 0.944,
    recall:    0.938,
    f1_score:  0.941,
    roc_auc:   0.987,
  },
  input_shape: [1, 234],
  model_size_mb: 12.4,
};

// ── Mock Analytics ─────────────────────────────────────────────

export const MOCK_ANALYTICS: AnalyticsSummary = {
  total_analyses: 247,
  normal_count: 162,
  abnormal_count: 85,
  avg_confidence: 0.924,
  daily_trend: Array.from({ length: 30 }, (_, i) => {
    const date = new Date('2025-01-01');
    date.setDate(date.getDate() + i);
    const total = Math.floor(Math.random() * 15) + 2;
    const normal = Math.floor(total * (0.55 + Math.random() * 0.2));
    return {
      date: date.toISOString().split('T')[0],
      total,
      normal,
      abnormal: total - normal,
    };
  }),
  arrhythmia_distribution: [
    { label: 'Normal', count: 162, percentage: 65.6 },
    { label: 'PVC',    count: 42,  percentage: 17.0 },
    { label: 'APC',    count: 18,  percentage: 7.3 },
    { label: 'LBBB',   count: 12,  percentage: 4.9 },
    { label: 'RBBB',   count: 8,   percentage: 3.2 },
    { label: 'Fusion', count: 5,   percentage: 2.0 },
  ],
  risk_distribution: [
    { level: 'low',      count: 162 },
    { level: 'moderate', count: 57 },
    { level: 'high',     count: 22 },
    { level: 'critical', count: 6 },
  ],
};
