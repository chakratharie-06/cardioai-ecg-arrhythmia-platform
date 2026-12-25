/**
 * Centralized API client
 * Set VITE_MOCK_MODE=true to use mock data instead of real API calls
 */

import axios from 'axios';
import type {
  AnalysisResult, ECGRecord, ECGSignalData, Patient,
  ModelInfo, AnalyticsSummary, AuthTokens, User,
  LoginRequest, RegisterRequest, PaginatedResponse,
  AnalyzeResponse,
} from '@/types';
import {
  MOCK_ANALYSIS_RESULTS, MOCK_ECG_RECORDS, MOCK_PATIENTS,
  MOCK_MODEL_INFO, MOCK_ANALYTICS, mockECGSignalData,
} from './mockData';

// ── Config ─────────────────────────────────────────────────────

export const IS_MOCK = import.meta.env.VITE_MOCK_MODE === 'true';
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// ── Axios instance ─────────────────────────────────────────────

export const apiClient = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('cardioai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global error handler
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl: string = error.config?.url || '';
    const isAuthRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/guest');
    const onAuthPage =
      window.location.pathname === '/login' ||
      window.location.pathname === '/register';

    if (error.response?.status === 401 && !isAuthRequest && !onAuthPage) {
      localStorage.removeItem('cardioai_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

// ── Mock delay helper ────────────────────────────────────────

const mockDelay = (ms = 600) => new Promise((r) => setTimeout(r, ms));

// ── Auth ─────────────────────────────────────────────────────

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthTokens> => {
    if (IS_MOCK) {
      await mockDelay(800);
      const token = 'mock_jwt_token_cardioai_' + Date.now();
      localStorage.setItem('cardioai_token', token);
      return { access_token: token, token_type: 'bearer' };
    }
    const r = await apiClient.post<AuthTokens>('/auth/login', data);
    localStorage.setItem('cardioai_token', r.data.access_token);
    return r.data;
  },

  register: async (data: RegisterRequest): Promise<AuthTokens> => {
    if (IS_MOCK) {
      await mockDelay(900);
      const token = 'mock_jwt_token_cardioai_' + Date.now();
      localStorage.setItem('cardioai_token', token);
      return { access_token: token, token_type: 'bearer' };
    }
    const r = await apiClient.post<AuthTokens>('/auth/register', data);
    localStorage.setItem('cardioai_token', r.data.access_token);
    return r.data;
  },

  guest: async (): Promise<AuthTokens> => {
    if (IS_MOCK) {
      await mockDelay(400);
      const token = 'mock_jwt_token_guest_' + Date.now();
      localStorage.setItem('cardioai_token', token);
      return { access_token: token, token_type: 'bearer' };
    }
    const r = await apiClient.post<AuthTokens>('/auth/guest');
    localStorage.setItem('cardioai_token', r.data.access_token);
    return r.data;
  },

  me: async (): Promise<User> => {
    if (IS_MOCK) {
      await mockDelay(200);
      return {
        id: 'user-001', email: 'visitor@cardioai.app',
        full_name: 'Guest Visitor', role: 'guest',
        created_at: '2024-12-01T00:00:00Z',
      };
    }
    const r = await apiClient.get<User>('/auth/me');
    return r.data;
  },

  logout: () => {
    localStorage.removeItem('cardioai_token');
  },
};

// ── ECG Records ───────────────────────────────────────────────

export const ecgApi = {
  upload: async (file: File, patientId?: string): Promise<ECGRecord> => {
    if (IS_MOCK) {
      await mockDelay(1500);
      return {
        id: 'ecg-' + Date.now(),
        patient_id: patientId,
        filename: file.name,
        file_size_bytes: file.size,
        sampling_rate: 360,
        duration_seconds: 30,
        n_channels: 2,
        signal_quality: 'good',
        uploaded_at: new Date().toISOString(),
        status: 'uploaded',
      };
    }
    const form = new FormData();
    form.append('file', file);
    if (patientId) form.append('patient_id', patientId);
    const r = await apiClient.post<ECGRecord>('/ecg/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return r.data;
  },

  analyze: async (ecgRecordId: string, patientId?: string): Promise<AnalyzeResponse> => {
    if (IS_MOCK) {
      await mockDelay(3000);
      const result = MOCK_ANALYSIS_RESULTS[0];
      return {
        analysis_id: result.id,
        status: 'complete',
        result: { ...result, ecg_record_id: ecgRecordId, patient_id: patientId },
      };
    }
    const r = await apiClient.post<AnalyzeResponse>('/ecg/analyze', {
      ecg_record_id: ecgRecordId, patient_id: patientId,
    });
    return r.data;
  },

  getSignalData: async (ecgRecordId: string): Promise<ECGSignalData> => {
    if (IS_MOCK) {
      await mockDelay(300);
      return mockECGSignalData(72, 10);
    }
    const r = await apiClient.get<ECGSignalData>(`/ecg/${ecgRecordId}/signal`);
    return r.data;
  },

  getRecord: async (id: string): Promise<ECGRecord> => {
    if (IS_MOCK) {
      await mockDelay(200);
      return MOCK_ECG_RECORDS.find((r) => r.id === id) ?? MOCK_ECG_RECORDS[0];
    }
    const r = await apiClient.get<ECGRecord>(`/ecg/${id}`);
    return r.data;
  },

  delete: async (id: string): Promise<void> => {
    if (IS_MOCK) { await mockDelay(500); return; }
    await apiClient.delete(`/ecg/${id}`);
  },
};

// ── Analysis ─────────────────────────────────────────────────

export const analysisApi = {
  getAll: async (page = 1, pageSize = 20): Promise<PaginatedResponse<AnalysisResult>> => {
    if (IS_MOCK) {
      await mockDelay(400);
      return {
        items: MOCK_ANALYSIS_RESULTS,
        total: MOCK_ANALYSIS_RESULTS.length,
        page, page_size: pageSize,
        total_pages: 1,
      };
    }
    const r = await apiClient.get<PaginatedResponse<AnalysisResult>>(
      `/analysis?page=${page}&page_size=${pageSize}`,
    );
    return r.data;
  },

  getById: async (id: string): Promise<AnalysisResult> => {
    if (IS_MOCK) {
      await mockDelay(300);
      return MOCK_ANALYSIS_RESULTS.find((a) => a.id === id) ?? MOCK_ANALYSIS_RESULTS[0];
    }
    const r = await apiClient.get<AnalysisResult>(`/analysis/${id}`);
    return r.data;
  },
};

// ── Patients ──────────────────────────────────────────────────

export const patientsApi = {
  getAll: async (): Promise<Patient[]> => {
    if (IS_MOCK) { await mockDelay(400); return MOCK_PATIENTS; }
    const r = await apiClient.get<Patient[]>('/patients');
    return r.data;
  },
  getById: async (id: string): Promise<Patient> => {
    if (IS_MOCK) {
      await mockDelay(200);
      return MOCK_PATIENTS.find((p) => p.id === id) ?? MOCK_PATIENTS[0];
    }
    const r = await apiClient.get<Patient>(`/patients/${id}`);
    return r.data;
  },
  create: async (data: Partial<Patient>): Promise<Patient> => {
    if (IS_MOCK) {
      await mockDelay(600);
      return {
        id: 'p-' + Date.now(),
        patient_id: `PT-${String(MOCK_PATIENTS.length + 1).padStart(4, '0')}`,
        created_at: new Date().toISOString(),
        analysis_count: 0,
        ...data,
      } as Patient;
    }
    const r = await apiClient.post<Patient>('/patients', data);
    return r.data;
  },
  getHistory: async (id: string): Promise<ECGRecord[]> => {
    if (IS_MOCK) {
      await mockDelay(200);
      return MOCK_ECG_RECORDS.filter((r) => r.patient_id === id);
    }
    const r = await apiClient.get<ECGRecord[]>(`/patients/${id}/history`);
    return r.data;
  },
  getAnalyses: async (id: string): Promise<AnalysisResult[]> => {
    if (IS_MOCK) {
      await mockDelay(300);
      return MOCK_ANALYSIS_RESULTS.filter((a) => a.patient_id === id);
    }
    const r = await apiClient.get<AnalysisResult[]>(`/patients/${id}/analyses`);
    return r.data;
  },
};

// ── Reports ───────────────────────────────────────────────────

/**
 * Builds a minimal but fully-valid PDF binary in memory.
 * Used in mock mode so the browser can actually open/download the file
 * without showing "Failed to load PDF document."
 */
function _buildMockPdf(analysisId: string, analysis: any): Uint8Array {
  const title   = 'CardioAI ECG Analysis Report (Mock)';
  const lines   = [
    `Analysis ID : ${analysisId}`,
    `Prediction  : ${analysis?.predicted_class ?? 'N/A'}`,
    `Confidence  : ${analysis?.confidence != null ? (analysis.confidence * 100).toFixed(1) + '%' : 'N/A'}`,
    `Risk Level  : ${analysis?.risk_level ?? 'N/A'}`,
    `Model       : ${analysis?.model_version ?? 'v1.0'}`,
    ``,
    `NOTE: This is a MOCK report generated in demo mode.`,
    `Connect the backend to receive a full clinical PDF.`,
  ];

  // Build BT...ET content stream
  let streamBody = `BT\n/F1 13 Tf\n50 780 Td\n(${title}) Tj\n`;
  streamBody    += `/F1 9 Tf\n0 -30 Td\n`;
  lines.forEach((l) => {
    streamBody += `(${l.replace(/[()\\]/g, '\\$&')}) Tj\n0 -16 Td\n`;
  });
  streamBody += `ET\n`;

  const streamBytes  = new TextEncoder().encode(streamBody);
  const streamLen    = streamBytes.length;

  // Build PDF objects
  const obj1  = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  const obj2  = `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`;
  const obj3  = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842]\n   /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n`;
  const obj4h = `4 0 obj\n<< /Length ${streamLen} >>\nstream\n`;
  const obj4f = `\nendstream\nendobj\n`;
  const obj5  = `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;

  const enc = new TextEncoder();
  const header  = enc.encode('%PDF-1.4\n');
  const b1      = enc.encode(obj1);
  const b2      = enc.encode(obj2);
  const b3      = enc.encode(obj3);
  const b4h     = enc.encode(obj4h);
  const b4f     = enc.encode(obj4f);
  const b5      = enc.encode(obj5);

  // Compute byte offsets for xref
  const off1 = header.length;
  const off2 = off1 + b1.length;
  const off3 = off2 + b2.length;
  const off4 = off3 + b3.length;
  const off5 = off4 + b4h.length + streamBytes.length + b4f.length;

  const pad = (n: number) => String(n).padStart(10, '0');
  const xref =
    `xref\n0 6\n` +
    `0000000000 65535 f \n` +
    `${pad(off1)} 00000 n \n` +
    `${pad(off2)} 00000 n \n` +
    `${pad(off3)} 00000 n \n` +
    `${pad(off4)} 00000 n \n` +
    `${pad(off5)} 00000 n \n`;
  const startxref = off1 + b1.length + b2.length + b3.length + b4h.length + streamBytes.length + b4f.length + b5.length;
  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${startxref}\n%%EOF`;

  const bxref    = enc.encode(xref);
  const btrailer = enc.encode(trailer);

  // Concatenate all parts
  const total = header.length + b1.length + b2.length + b3.length + b4h.length + streamBytes.length + b4f.length + b5.length + bxref.length + btrailer.length;
  const out   = new Uint8Array(total);
  let pos = 0;
  for (const chunk of [header, b1, b2, b3, b4h, streamBytes, b4f, b5, bxref, btrailer]) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

export const reportsApi = {
  /**
   * Downloads the PDF for the given analysis ID.
   * Returns a blob URL that can be used for <a href> download or window.open.
   * The caller is responsible for calling URL.revokeObjectURL() after use.
   */
  downloadPdf: async (analysisId: string, analysis?: any): Promise<string> => {
    if (IS_MOCK) {
      await mockDelay(1500);
      // Build a real valid PDF binary so the browser doesn't show
      // "Failed to load PDF document" when it tries to open the file.
      const pdfBytes = _buildMockPdf(analysisId, analysis);
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      return URL.createObjectURL(blob);
    }

    const response = await apiClient.get(`/reports/${analysisId}/pdf`, {
      responseType: 'blob',
      timeout: 30000,
    });

    // Guard: if the backend returned a JSON error instead of a PDF,
    // parse it and throw a proper error message instead of a corrupt blob.
    const contentType = String(response.headers['content-type'] ?? '');
    if (!contentType.includes('application/pdf')) {
      const errorText = await (response.data as Blob).text();
      let message = 'PDF generation failed on the server.';
      try { message = JSON.parse(errorText)?.detail ?? message; } catch { /* ignore */ }
      throw new Error(message);
    }

    const blob = new Blob([response.data], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  },

  /** Fetch lightweight metadata for a report card (no PDF generated). */
  getMeta: async (analysisId: string): Promise<{
    analysis_id: string;
    patient_label: string;
    predicted_class: string;
    confidence: number;
    risk_level: string;
    analyzed_at: string | null;
    model_version: string;
    download_url: string;
  }> => {
    if (IS_MOCK) {
      await mockDelay(300);
      const a = MOCK_ANALYSIS_RESULTS.find((x) => x.id === analysisId) ?? MOCK_ANALYSIS_RESULTS[0];
      return {
        analysis_id: a.id,
        patient_label: 'PT-0001',
        predicted_class: a.predicted_class,
        confidence: a.confidence,
        risk_level: a.risk_level,
        analyzed_at: a.analyzed_at,
        model_version: a.model_version,
        download_url: `#mock`,
      };
    }
    const r = await apiClient.get(`/reports/${analysisId}/meta`);
    return r.data;
  },
};

// ── System ────────────────────────────────────────────────────

export const systemApi = {
  health: async (): Promise<{ status: string; model_loaded: boolean }> => {
    if (IS_MOCK) {
      await mockDelay(100);
      return { status: 'ok', model_loaded: true };
    }
    const r = await apiClient.get('/health');
    return r.data;
  },

  modelInfo: async (): Promise<ModelInfo> => {
    if (IS_MOCK) { await mockDelay(200); return MOCK_MODEL_INFO; }
    const r = await apiClient.get<ModelInfo>('/model/info');
    return r.data;
  },
};

// ── Analytics ────────────────────────────────────────────────

export const analyticsApi = {
  getSummary: async (): Promise<AnalyticsSummary> => {
    if (IS_MOCK) { await mockDelay(400); return MOCK_ANALYTICS; }
    const r = await apiClient.get<any>('/analytics/summary');
    const data = r.data;
    
    const total = data.total_analyses ?? 0;
    const normal = data.class_distribution?.["Normal"] ?? 0;
    const abnormal = total - normal;
    
    const daily_trend = (data.monthly_trends ?? []).map((t: any) => ({
      date: t.month,
      total: t.analyses,
      normal: Math.max(0, t.analyses - t.abnormalities),
      abnormal: t.abnormalities
    }));

    const arrhythmia_distribution = Object.entries(data.class_distribution ?? {}).map(([label, count]) => ({
      label: label as any,
      count: count as number,
      percentage: total > 0 ? Math.round(((count as number) / total) * 100) : 0
    }));

    const risk_distribution = [
      { level: 'low' as any, count: data.risk_distribution?.low ?? 0 },
      { level: 'moderate' as any, count: data.risk_distribution?.moderate ?? 0 },
      { level: 'high' as any, count: data.risk_distribution?.high ?? 0 },
      { level: 'critical' as any, count: 0 }
    ];

    return {
      total_analyses: total,
      normal_count: normal,
      abnormal_count: abnormal,
      avg_confidence: typeof data.avg_confidence === 'number' ? data.avg_confidence : 0,
      daily_trend,
      arrhythmia_distribution,
      risk_distribution
    };
  },
};
