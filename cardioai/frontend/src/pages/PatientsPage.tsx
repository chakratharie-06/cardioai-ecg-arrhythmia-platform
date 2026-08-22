import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, ArrowRight, Activity, X, Info, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button, RiskBadge, EmptyState } from '@/components/ui';
import { patientsApi } from '@/services/api';
import type { Patient } from '@/types';
import { formatDate } from '@/utils';

// Toast Notification System
type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form states
  const [patientId, setPatientId] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<'M' | 'F' | 'Other'>('M');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Toast states
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastIdRef = useRef(0);

  const addToast = (type: ToastType, message: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const fetchPatients = () => {
    setIsLoading(true);
    patientsApi.getAll()
      .then(setPatients)
      .catch(() => addToast('error', 'Failed to load patients list.'))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (!patientId.trim()) {
      setFormError('Patient ID is required.');
      return;
    }
    if (!/^PT-\d{4}$/.test(patientId.trim())) {
      setFormError('Patient ID must follow the format PT-XXXX (e.g., PT-0005).');
      return;
    }
    const ageNum = parseInt(age);
    if (isNaN(ageNum) || ageNum <= 0 || ageNum > 120) {
      setFormError('Please enter a valid age between 1 and 120.');
      return;
    }

    setIsSubmitting(true);
    try {
      await patientsApi.create({
        patient_id: patientId.trim().toUpperCase(),
        age: ageNum,
        sex,
        notes: notes.trim() || undefined,
      });
      addToast('success', `Patient ${patientId.trim().toUpperCase()} added successfully!`);
      setShowModal(false);
      
      // Reset form
      setPatientId('');
      setAge('');
      setSex('M');
      setNotes('');

      // Refresh list
      fetchPatients();
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to create patient. Make sure the ID is unique.';
      setFormError(msg);
      addToast('error', 'Could not create patient.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in relative min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <p className="card-label mb-1">Patients</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Patient Management</h1>
        </div>
        <Button 
          variant="primary" 
          size="sm" 
          icon={<Plus size={14} />}
          onClick={() => setShowModal(true)}
        >
          New Patient
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="skeleton w-10 h-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-24 rounded" />
                    <div className="skeleton h-3 w-16 rounded" />
                  </div>
                </div>
                <div className="skeleton h-px my-1" />
                <div className="skeleton h-3 w-32 rounded" />
                <div className="skeleton h-3 w-3/4 rounded" />
              </div>
            ))
          : patients.map((p) => (
              <div
                key={p.id}
                className="card p-5 flex flex-col gap-3 hover:shadow-card-hover cursor-pointer transition-all border border-surface-100 dark:border-surface-800"
                onClick={() => navigate(`/patients/${p.id}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center text-white text-sm font-bold shadow-sm">
                      {p.patient_id.split('-')[1]?.slice(0, 2) || 'PT'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-surface-800 dark:text-surface-200">{p.patient_id}</p>
                      <p className="text-xs text-surface-400">
                        {p.age ? `${p.age}yr` : 'Age N/A'} · {p.sex ?? '—'}
                      </p>
                    </div>
                  </div>
                  {p.latest_risk_level && <RiskBadge risk={p.latest_risk_level} />}
                </div>
                <div className="divider my-0" />
                <div className="flex items-center justify-between text-xs text-surface-500">
                  <span className="flex items-center gap-1">
                    <Activity size={12} className="text-indigo-500" />
                    {p.analysis_count} analyses
                  </span>
                  <span>
                    {p.latest_analysis_at ? `Last: ${formatDate(p.latest_analysis_at)}` : 'No analyses'}
                  </span>
                </div>
                {p.notes && (
                  <p className="text-xs text-surface-400 italic truncate">{p.notes}</p>
                )}
              </div>
            ))}
      </div>

      {!isLoading && patients.length === 0 && (
        <EmptyState
          icon={<Users size={28} />}
          title="No patients yet"
          description="Add your first patient to start tracking ECG analyses."
          action={
            <Button 
              variant="primary" 
              icon={<Plus size={16} />}
              onClick={() => setShowModal(true)}
            >
              Add Patient
            </Button>
          }
        />
      )}

      {/* ── Add Patient Modal ─────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-surface-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="card max-w-md w-full p-6 animate-scale-up shadow-xl border border-surface-200 dark:border-surface-800 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-indigo-500" />
                <h3 className="text-lg font-bold text-surface-900 dark:text-surface-100">Add New Patient</h3>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="text-surface-400 hover:text-surface-600 dark:hover:text-surface-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleCreatePatient} className="flex flex-col gap-4">
              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-xs">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-surface-500">Patient ID</label>
                <input 
                  type="text" 
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="e.g. PT-0005"
                  className="input font-mono uppercase"
                  disabled={isSubmitting}
                />
                <p className="text-[10px] text-surface-400 flex items-center gap-1">
                  <Info size={10} /> Must start with PT- followed by 4 digits.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-surface-500">Age</label>
                  <input 
                    type="number" 
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 45"
                    className="input"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-surface-500">Sex</label>
                  <select 
                    value={sex}
                    onChange={(e) => setSex(e.target.value as any)}
                    className="input"
                    disabled={isSubmitting}
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-surface-500">Notes (Optional)</label>
                <textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Medical history, medications, or specific symptoms..."
                  className="input min-h-[80px] resize-y py-2"
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <Button 
                  variant="secondary" 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="btn btn-primary min-w-[120px] justify-center"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin mr-1" />
                      Creating...
                    </>
                  ) : (
                    'Add Patient'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-white text-sm font-medium shadow-lg pointer-events-auto animate-slide-up
              ${t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-red-500' : 'bg-indigo-500'}`}
          >
            {t.type === 'success' ? <CheckCircle2 size={16} /> : t.type === 'error' ? <AlertCircle size={16} /> : <Info size={16} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
