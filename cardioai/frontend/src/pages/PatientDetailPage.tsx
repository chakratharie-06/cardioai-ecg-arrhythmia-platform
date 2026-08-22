import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Users, Calendar, Heart, FileText, Upload, Plus, 
  Activity, Clock, ChevronRight, ShieldAlert, FileDown, Loader2 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid 
} from 'recharts';
import { Button, RiskBadge, Badge, EmptyState } from '@/components/ui';
import { patientsApi, reportsApi } from '@/services/api';
import type { Patient, ECGRecord, AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor, formatDate } from '@/utils';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [history, setHistory] = useState<ECGRecord[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pdfLoadingMap, setPdfLoadingMap] = useState<Record<string, boolean>>({});

  const fetchPatientData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [patData, histData, analData] = await Promise.all([
        patientsApi.getById(id),
        patientsApi.getHistory(id),
        patientsApi.getAnalyses(id),
      ]);
      setPatient(patData);
      setHistory(histData);
      setAnalyses(analData);
    } catch (err) {
      console.error('Failed to load patient detail data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  const handleDownloadPdf = async (analysisId: string, analysisObj: any) => {
    setPdfLoadingMap((prev) => ({ ...prev, [analysisId]: true }));
    try {
      const blobUrl = await reportsApi.downloadPdf(analysisId, analysisObj);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `cardioai_report_${analysisId.slice(-8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Failed to download PDF:', err);
    } finally {
      setPdfLoadingMap((prev) => ({ ...prev, [analysisId]: false }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="skeleton w-8 h-8 rounded-lg" />
          <div className="skeleton h-6 w-48 rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="skeleton h-80 rounded-xl" />
          <div className="lg:col-span-2 skeleton h-80 rounded-xl" />
        </div>
        <div className="skeleton h-64 rounded-xl" />
      </div>
    );
  }

  if (!patient) {
    return (
      <EmptyState
        icon={<Users size={32} />}
        title="Patient not found"
        description="The patient you are looking for does not exist or has been removed."
        action={
          <Button variant="primary" onClick={() => navigate('/patients')}>
            Back to Patients
          </Button>
        }
      />
    );
  }

  // Map risk levels to numbers for Recharts timeline
  const riskMap: Record<string, number> = {
    'low': 1,
    'moderate': 2,
    'high': 3,
    'critical': 4
  };

  const chartData = analyses.map((a) => ({
    date: formatDateTime(a.analyzed_at),
    val: riskMap[a.risk_level] || 1,
    risk: a.risk_level,
    class: a.predicted_class,
    confidence: a.confidence
  }));

  const formatYAxis = (val: number) => {
    switch (val) {
      case 1: return 'Low';
      case 2: return 'Mod';
      case 3: return 'High';
      case 4: return 'Crit';
      default: return '';
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in pb-12">
      {/* Header breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/patients')}
            className="w-8 h-8 rounded-lg bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 flex items-center justify-center text-surface-600 dark:text-surface-300 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <p className="card-label mb-0.5">Patient Details</p>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100 flex items-center gap-2">
              {patient.patient_id}
              {patient.latest_risk_level && <RiskBadge risk={patient.latest_risk_level} />}
            </h1>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="primary" 
            icon={<Upload size={14} />}
            onClick={() => navigate('/ecg-analysis', { 
              state: { patientId: patient.id, patientLabel: patient.patient_id } 
            })}
          >
            Upload ECG
          </Button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Demographics */}
        <div className="card p-6 flex flex-col gap-4 border border-surface-100 dark:border-surface-800">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-indigo-500" />
            <h3 className="text-sm font-bold text-surface-800 dark:text-surface-200">Patient Demographics</h3>
          </div>
          <div className="divider my-0" />
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider mb-0.5">Age</p>
              <p className="font-semibold text-surface-800 dark:text-surface-200">{patient.age} years</p>
            </div>
            <div>
              <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider mb-0.5">Sex</p>
              <p className="font-semibold text-surface-800 dark:text-surface-200">{patient.sex}</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider mb-0.5">Created At</p>
              <p className="text-surface-600 dark:text-surface-400 flex items-center gap-1.5">
                <Calendar size={13} className="text-surface-400" />
                {formatDate(patient.created_at)}
              </p>
            </div>
          </div>
          
          <div className="flex flex-col gap-2 mt-2">
            <p className="text-xs text-surface-400 font-semibold uppercase tracking-wider">Clinical Notes</p>
            <div className="bg-surface-50 dark:bg-surface-900/40 border border-surface-100 dark:border-surface-800 p-3 rounded-lg text-xs text-surface-600 dark:text-surface-400 leading-relaxed italic min-h-[80px]">
              {patient.notes || 'No clinical history or notes recorded.'}
            </div>
          </div>
        </div>

        {/* Right Column: Risk Level Timeline */}
        <div className="lg:col-span-2 card p-6 flex flex-col gap-4 border border-surface-100 dark:border-surface-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-indigo-500" />
              <h3 className="text-sm font-bold text-surface-800 dark:text-surface-200">Patient Risk Timeline</h3>
            </div>
            <span className="text-xs text-surface-400 font-semibold">
              {analyses.length} analysis points
            </span>
          </div>
          <div className="divider my-0" />
          <div className="h-60 w-full mt-2">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" className="dark:stroke-surface-800" />
                  <XAxis 
                    dataKey="date" 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 10 }}
                  />
                  <YAxis 
                    domain={[1, 4]} 
                    tickCount={4} 
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatYAxis}
                    tick={{ fill: '#9ca3af', fontSize: 10 }}
                  />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="card p-3 shadow-lg border border-surface-150 dark:border-surface-800 text-xs flex flex-col gap-1.5 min-w-[150px] bg-white/95 dark:bg-surface-900/95 backdrop-blur-md">
                            <p className="text-surface-400 font-semibold">{data.date}</p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-surface-500">Diagnosis:</span>
                              <span className="font-bold" style={{ color: getClassColor(data.class) }}>{data.class}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-surface-500">Confidence:</span>
                              <span className="font-bold text-surface-800 dark:text-surface-200">{formatPercent(data.confidence)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-surface-500">Risk Level:</span>
                              <span className="uppercase text-[10px] font-bold"><RiskBadge risk={data.risk} /></span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="val" 
                    stroke="#6366f1" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#riskGrad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-surface-50 dark:bg-surface-900/10 rounded-xl border border-dashed border-surface-200 dark:border-surface-800">
                <Clock size={24} className="text-surface-300 mb-2" />
                <p className="text-xs text-surface-400">No timeline data available. Upload and analyze ECG records to construct risk trends.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ECG Records & Analyses History */}
      <div className="card p-6 flex flex-col gap-4 border border-surface-100 dark:border-surface-800">
        <div className="flex items-center gap-2">
          <Heart size={16} className="text-indigo-500" />
          <h3 className="text-sm font-bold text-surface-800 dark:text-surface-200">ECG Analysis History</h3>
        </div>
        <div className="divider my-0" />
        
        {history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-100 dark:border-surface-800 text-surface-400 font-semibold text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">Record ID</th>
                  <th className="px-4 py-3 text-left">Filename</th>
                  <th className="px-4 py-3 text-left">Duration</th>
                  <th className="px-4 py-3 text-left">Quality</th>
                  <th className="px-4 py-3 text-left">Diagnosis</th>
                  <th className="px-4 py-3 text-left">Risk</th>
                  <th className="px-4 py-3 text-left">Upload Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-50 dark:divide-surface-800/50">
                {history.map((rec) => {
                  const matchingAnalysis = analyses.find((a) => a.ecg_record_id === rec.id);
                  const isPdfLoading = pdfLoadingMap[matchingAnalysis?.id || ''] || false;

                  return (
                    <tr key={rec.id} className="hover:bg-surface-50/50 dark:hover:bg-surface-800/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-surface-400">#{rec.id.slice(-8)}</td>
                      <td className="px-4 py-3 text-xs font-medium text-surface-700 dark:text-surface-300 truncate max-w-[150px]">
                        {rec.filename}
                      </td>
                      <td className="px-4 py-3 text-xs text-surface-600 dark:text-surface-400">
                        {rec.duration_seconds.toFixed(1)}s
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase
                          ${rec.signal_quality === 'excellent' || rec.signal_quality === 'good'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'}`}
                        >
                          {rec.signal_quality}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {matchingAnalysis ? (
                          <span className="font-bold" style={{ color: getClassColor(matchingAnalysis.predicted_class) }}>
                            {matchingAnalysis.predicted_class} ({formatPercent(matchingAnalysis.confidence)})
                          </span>
                        ) : (
                          <span className="text-surface-400 italic">Not Analyzed</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {matchingAnalysis ? (
                          <RiskBadge risk={matchingAnalysis.risk_level} />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-surface-400 whitespace-nowrap">
                        {formatDateTime(rec.uploaded_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {matchingAnalysis ? (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate(`/analysis/${matchingAnalysis.id}`)}
                                iconRight={<ChevronRight size={12} />}
                              >
                                View
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDownloadPdf(matchingAnalysis.id, matchingAnalysis)}
                                icon={isPdfLoading ? <Loader2 size={12} className="animate-spin" /> : <FileDown size={12} />}
                                disabled={isPdfLoading}
                                title="Download Clinical Report PDF"
                              />
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<Activity size={12} />}
                              onClick={() => navigate('/ecg-analysis', {
                                state: { patientId: patient.id, patientLabel: patient.patient_id }
                              })}
                            >
                              Analyze
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center">
            <FileText size={32} className="text-surface-300 mx-auto mb-3" />
            <p className="text-surface-400 text-sm">No ECG records uploaded for this patient yet.</p>
            <div className="mt-4">
              <Button 
                variant="secondary" 
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => navigate('/ecg-analysis', { 
                  state: { patientId: patient.id, patientLabel: patient.patient_id } 
                })}
              >
                Upload First ECG
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
