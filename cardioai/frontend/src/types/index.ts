// ── Core Domain Types ───────────────────────────────────────────

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';
export type SignalQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'invalid';
export type ArrhythmiaClass =
  | 'Normal'
  | 'LBBB'
  | 'RBBB'
  | 'APC'
  | 'PVC'
  | 'Fusion'
  | 'Unknown';

// ── User & Auth ──────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'clinician' | 'researcher' | 'admin';
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  token_type: 'bearer';
}

export interface LoginRequest  { email: string; password: string; }
export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
}

// ── Patient ──────────────────────────────────────────────────────

export interface Patient {
  id: string;
  patient_id: string;           // PT-0001, etc.
  age?: number;
  sex?: 'M' | 'F' | 'Other';
  notes?: string;
  created_at: string;
  analysis_count: number;
  latest_analysis_at?: string;
  latest_risk_level?: RiskLevel;
}

// ── ECG Record ───────────────────────────────────────────────────

export interface ECGRecord {
  id: string;
  patient_id?: string;
  filename: string;
  file_size_bytes: number;
  sampling_rate: number;         // Hz
  duration_seconds: number;
  n_channels: number;
  signal_quality: SignalQuality;
  uploaded_at: string;
  status: 'uploaded' | 'processing' | 'analyzed' | 'failed';
}

// ── ECG Signal Data (for visualization) ──────────────────────────

export interface ECGSignalData {
  time: number[];       // seconds
  raw: number[];        // mV — original signal
  filtered: number[];   // mV — after preprocessing
  segmented?: number[]; // normalized beat segments
  sampling_rate: number;
}

// ── Analysis Result ──────────────────────────────────────────────

export interface ProbabilityEntry {
  label: ArrhythmiaClass;
  probability: number;   // 0–1
  color: string;
}

export interface SignalCharacteristics {
  heart_rate_bpm?: number;
  rr_interval_ms?: number;
  pr_interval_ms?: number;
  qrs_duration_ms?: number;
  qt_interval_ms?: number;
  qtc_interval_ms?: number;
  signal_quality: SignalQuality;
  snr_db?: number;
}

export interface AnalysisResult {
  id: string;
  ecg_record_id: string;
  patient_id?: string;
  predicted_class: ArrhythmiaClass;
  confidence: number;            // 0–1
  probabilities: ProbabilityEntry[];
  risk_level: RiskLevel;
  signal_characteristics: SignalCharacteristics;
  ai_summary: string;
  model_version: string;
  model_name: string;
  preprocessing_steps: string[];
  analyzed_at: string;
  ecg_record?: ECGRecord;
}

// ── Analysis Request/Response ────────────────────────────────────

export interface AnalyzeRequest {
  ecg_record_id: string;
  patient_id?: string;
}

export interface AnalyzeResponse {
  analysis_id: string;
  status: 'queued' | 'processing' | 'complete' | 'failed';
  result?: AnalysisResult;
  error?: string;
}

// ── Report ───────────────────────────────────────────────────────

export interface Report {
  id: string;
  analysis_id: string;
  generated_at: string;
  download_url: string;
}

// ── Model Info ───────────────────────────────────────────────────

export interface ModelInfo {
  name: string;
  version: string;
  architecture: string;
  framework: string;
  dataset: string;
  n_classes: number;
  class_mapping: Record<number, ArrhythmiaClass>;
  training_date: string;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    roc_auc: number;
  };
  input_shape: number[];
  model_size_mb: number;
}

// ── Analytics ────────────────────────────────────────────────────

export interface DailyAnalyticsEntry {
  date: string;
  total: number;
  normal: number;
  abnormal: number;
}

export interface ArrhythmiaDistribution {
  label: ArrhythmiaClass;
  count: number;
  percentage: number;
}

export interface AnalyticsSummary {
  total_analyses: number;
  normal_count: number;
  abnormal_count: number;
  avg_confidence: number;
  daily_trend: DailyAnalyticsEntry[];
  arrhythmia_distribution: ArrhythmiaDistribution[];
  risk_distribution: { level: RiskLevel; count: number }[];
}

// ── API Response wrappers ─────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiError {
  detail: string;
  code?: string;
}

// ── Upload ───────────────────────────────────────────────────────

export type UploadStatus =
  | 'idle'
  | 'uploading'
  | 'validating'
  | 'preprocessing'
  | 'segmenting'
  | 'running_model'
  | 'generating_results'
  | 'complete'
  | 'error';

export interface UploadProgress {
  status: UploadStatus;
  progress: number;  // 0–100
  message: string;
  error?: string;
}
