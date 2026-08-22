import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Filter, ArrowRight, Search, X, Activity } from 'lucide-react';
import { Card, Button, RiskBadge, Badge } from '@/components/ui';
import { analysisApi } from '@/services/api';
import type { AnalysisResult } from '@/types';
import { formatDateTime, formatPercent, getClassColor } from '@/utils';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedRisk, setSelectedRisk] = useState('all');
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    analysisApi.getAll(1, 100)
      .then((r) => setAnalyses(r.items))
      .finally(() => setIsLoading(false));
  }, []);

  // Class list options ( MIT-BIH Arrhythmia classes )
  const classes = ['Normal', 'LBBB', 'RBBB', 'APC', 'PVC', 'Fusion'];

  // Client-side filtering logic
  const filteredAnalyses = useMemo(() => {
    return analyses.filter((a) => {
      // Search term (Patient ID or Analysis ID)
      const matchesSearch = 
        searchTerm.trim() === '' ||
        a.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.patient_id && a.patient_id.toLowerCase().includes(searchTerm.toLowerCase()));

      // Class Filter
      const matchesClass = 
        selectedClass === 'all' || 
        a.predicted_class === selectedClass;

      // Risk Filter
      const matchesRisk = 
        selectedRisk === 'all' || 
        a.risk_level === selectedRisk;

      return matchesSearch && matchesClass && matchesRisk;
    });
  }, [analyses, searchTerm, selectedClass, selectedRisk]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedClass('all');
    setSelectedRisk('all');
  };

  const isFiltersActive = searchTerm !== '' || selectedClass !== 'all' || selectedRisk !== 'all';

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="card-label mb-1">Analysis History</p>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">ECG Analysis History</h1>
        </div>
        <Button 
          variant={showFilters ? 'primary' : 'secondary'} 
          size="sm" 
          icon={<Filter size={14} />}
          onClick={() => setShowFilters(!showFilters)}
        >
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>
      </div>

      {/* ── Filter Toolbar ────────────────────────────────────────── */}
      {showFilters && (
        <div className="card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 border border-surface-100 dark:border-surface-800 animate-slide-down">
          {/* Search Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-surface-400">Search</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Patient ID or Analysis ID..."
                className="input pl-9 pr-8"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-200"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Diagnosis Class Filter */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-surface-400">Diagnosis Class</label>
            <select 
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input"
            >
              <option value="all">All Classes</option>
              {classes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Risk Level Filter */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-surface-400">Risk Level</label>
              {isFiltersActive && (
                <button 
                  onClick={handleClearFilters}
                  className="text-[10px] text-indigo-500 hover:text-indigo-600 font-semibold"
                >
                  Reset Filters
                </button>
              )}
            </div>
            <select 
              value={selectedRisk}
              onChange={(e) => setSelectedRisk(e.target.value)}
              className="input"
            >
              <option value="all">All Risks</option>
              <option value="low">Low Risk</option>
              <option value="moderate">Moderate Risk</option>
              <option value="high">High Risk</option>
              <option value="critical">Critical Risk</option>
            </select>
          </div>
        </div>
      )}

      {/* Showing Result Count Banner */}
      {isFiltersActive && !isLoading && (
        <div className="text-xs text-surface-500 font-medium -mt-2">
          Showing {filteredAnalyses.length} of {analyses.length} total analysis records.
        </div>
      )}

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-100 dark:border-surface-800">
                {['Analysis ID', 'Patient', 'Prediction', 'Confidence', 'Risk', 'Heart Rate', 'Date', 'Model', 'Actions'].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-surface-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-50 dark:divide-surface-800/50">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j} className="px-5 py-3">
                          <div className="skeleton h-4 rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : filteredAnalyses.map((a) => (
                    <tr key={a.id} className="hover:bg-surface-50/50 dark:hover:bg-surface-800/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-surface-500">#{a.id.slice(-8).toUpperCase()}</td>
                      <td className="px-5 py-3 text-xs font-semibold text-surface-700 dark:text-surface-300">
                        {a.patient_id ? a.patient_id : '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-semibold" style={{ color: getClassColor(a.predicted_class) }}>
                          {a.predicted_class}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-surface-700 dark:text-surface-300">
                        {formatPercent(a.confidence)}
                      </td>
                      <td className="px-5 py-3"><RiskBadge risk={a.risk_level} /></td>
                      <td className="px-5 py-3 text-surface-600 dark:text-surface-400 font-medium">
                        {a.signal_characteristics?.heart_rate_bpm ?? '—'} BPM
                      </td>
                      <td className="px-5 py-3 text-xs text-surface-400 whitespace-nowrap">
                        {formatDateTime(a.analyzed_at)}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="info">{a.model_version || 'v1.0'}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/analysis/${a.id}`)}
                            iconRight={<ArrowRight size={12} />}
                          >
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          
          {!isLoading && filteredAnalyses.length === 0 && (
            <div className="py-16 text-center">
              <Clock size={32} className="text-surface-300 mx-auto mb-3 animate-pulse" />
              <p className="text-surface-400 font-medium">No matching records found.</p>
              {isFiltersActive && (
                <button 
                  onClick={handleClearFilters}
                  className="text-xs text-indigo-500 hover:text-indigo-600 mt-2 font-bold"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
