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
    if (error.response?.status === 401) {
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

  me: async (): Promise<User> => {
    if (IS_MOCK) {
      await mockDelay(200);
      return {
        id: 'user-001', email: 'demo@cardioai.dev',
        full_name: 'Dr. Demo User', role: 'clinician',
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
};

// ── Reports ───────────────────────────────────────────────────

export const reportsApi = {
  generate: async (analysisId: string): Promise<{ download_url: string }> => {
    if (IS_MOCK) {
      await mockDelay(2000);
      return { download_url: '#' };
    }
    const r = await apiClient.post<{ download_url: string }>(
      `/reports/${analysisId}/generate`,
    );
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
    const r = await apiClient.get<AnalyticsSummary>('/analytics/summary');
    return r.data;
  },
};
