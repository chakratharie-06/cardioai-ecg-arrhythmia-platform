import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, ArrowRight, Activity } from 'lucide-react';
import { Card, CardHeader, Button, RiskBadge, Badge, EmptyState } from '@/components/ui';
import { patientsApi } from '@/services/api';
import type { Patient } from '@/types';
import { formatDate } from '@/utils';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    patientsApi.getAll().then(setPatients).finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="card-label mb-1">Patients</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">Patient Management</h1>
        </div>
        <Button variant="primary" size="sm" icon={<Plus size={14} />}>New Patient</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-5 space-y-3">
                {Array.from({ length: 4 }).map((_, j) => (
                  <div key={j} className="skeleton h-4 rounded" />
                ))}
              </div>
            ))
          : patients.map((p) => (
              <div
                key={p.id}
                className="card p-5 flex flex-col gap-3 hover:shadow-card-hover cursor-pointer transition-all"
                onClick={() => navigate(`/patients/${p.id}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center text-white text-sm font-bold">
                      {p.patient_id.split('-')[1]?.slice(0, 2)}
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
                    <Activity size={12} />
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
          action={<Button variant="primary" icon={<Plus size={16} />}>Add Patient</Button>}
        />
      )}
    </div>
  );
}
