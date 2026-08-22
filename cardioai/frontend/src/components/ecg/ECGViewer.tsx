import React, { useRef, useEffect, useState, useCallback } from 'react';
import { cn } from '@/utils';
import { ZoomIn, ZoomOut, RotateCcw, Ruler, Move } from 'lucide-react';
import { Button } from '@/components/ui';

interface ECGViewerProps {
  time: number[];
  signal: number[];
  label?: string;
  color?: string;
  height?: number;
  showGrid?: boolean;
  className?: string;
  animateIn?: boolean;
  compact?: boolean;
  caliperMode?: boolean;
  samplingRate?: number;
}

/**
 * High-performance canvas-based ECG waveform renderer
 * Uses HTML5 Canvas for smooth 60fps rendering
 * Now includes zoom, pan, and a clinical measurement caliper tool
 */
export function ECGViewer({
  time,
  signal,
  label,
  color = '#6366f1',
  height = 180,
  showGrid = true,
  className,
  animateIn = false,
  compact = false,
  caliperMode = false,
  samplingRate = 360,
}: ECGViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(0);
  const isDragging = useRef(false);
  const lastX = useRef(0);

  // Caliper coordinates in sample space: { sampleIdx: number, val: number }
  const [caliperStart, setCaliperStart] = useState<{ sampleIdx: number; val: number } | null>(null);
  const [caliperEnd, setCaliperEnd] = useState<{ sampleIdx: number; val: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !signal || !signal.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Background
    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // ECG grid
    if (showGrid) {
      const majorStep = 50;
      const minorStep = 10;

      // Minor grid
      ctx.strokeStyle = isDark ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.06)';
      ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += minorStep) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += minorStep) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Major grid
      ctx.strokeStyle = isDark ? 'rgba(99,102,241,0.14)' : 'rgba(99,102,241,0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += majorStep) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += majorStep) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }

    // Determine visible data range
    const totalSamples = signal.length;
    const visibleSamples = Math.floor(totalSamples / zoom);
    const startIdx = Math.max(0, Math.min(
      Math.floor(pan * totalSamples),
      totalSamples - visibleSamples,
    ));
    const endIdx = Math.min(totalSamples, startIdx + visibleSamples);

    const visibleSignal = signal.slice(startIdx, endIdx);
    if (!visibleSignal.length) return;

    const sigMin = Math.min(...visibleSignal);
    const sigMax = Math.max(...visibleSignal);
    const sigRange = sigMax - sigMin || 1;

    const padding = { top: H * 0.08, bottom: H * 0.08 };
    const drawH = H - padding.top - padding.bottom;

    // ECG line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = compact ? 1.2 : 1.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (let i = 0; i < visibleSignal.length; i++) {
      const x = (i / (visibleSignal.length - 1)) * W;
      const y = padding.top + drawH - ((visibleSignal[i] - sigMin) / sigRange) * drawH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    // Glow effect
    if (!compact) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 4;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Helper to translate sample coordinate coordinates to canvas coordinates
    const getScreenCoords = (sampleIdx: number, val: number) => {
      if (sampleIdx < startIdx || sampleIdx > endIdx) return null;
      const sampleOffset = sampleIdx - startIdx;
      const sx = (sampleOffset / (endIdx - startIdx - 1)) * W;
      const sy = padding.top + drawH - ((val - sigMin) / sigRange) * drawH;
      return { x: sx, y: sy };
    };

    // Draw the caliper overlay (Measure Mode)
    if (caliperMode && caliperStart && caliperEnd) {
      const pStart = getScreenCoords(caliperStart.sampleIdx, caliperStart.val);
      const pEnd = getScreenCoords(caliperEnd.sampleIdx, caliperEnd.val);

      if (pStart && pEnd) {
        const caliperColor = '#06b6d4'; // Glowing Teal Caliper

        // Draw vertical start indicator line
        ctx.beginPath();
        ctx.strokeStyle = caliperColor;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.moveTo(pStart.x, 0);
        ctx.lineTo(pStart.x, H);
        ctx.stroke();

        // Draw vertical end indicator line
        ctx.beginPath();
        ctx.moveTo(pEnd.x, 0);
        ctx.lineTo(pEnd.x, H);
        ctx.stroke();

        // Draw horizontal measurement line
        ctx.beginPath();
        ctx.setLineDash([]);
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pEnd.x, pStart.y);
        ctx.stroke();

        // Draw tick marks at the caliper endpoints
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y - 8); ctx.lineTo(pStart.x, pStart.y + 8);
        ctx.moveTo(pEnd.x, pStart.y - 8); ctx.lineTo(pEnd.x, pStart.y + 8);
        ctx.stroke();

        // Calculate measurements
        const diffSamples = Math.abs(caliperEnd.sampleIdx - caliperStart.sampleIdx);
        const ms = diffSamples * (1000 / samplingRate);
        const mv = Math.abs(caliperEnd.val - caliperStart.val);
        const bpm = ms > 0 ? Math.round(60000 / ms) : 0;

        // Render stats bubble popup
        const text = `${ms.toFixed(0)} ms | ${mv.toFixed(2)} mV${bpm > 0 ? ` | ${bpm} BPM` : ''}`;
        ctx.font = 'bold 11px Inter, system-ui, sans-serif';
        const textWidth = ctx.measureText(text).width;
        const boxW = textWidth + 16;
        const boxH = 22;
        const boxX = Math.max(8, Math.min(W - boxW - 8, (pStart.x + pEnd.x) / 2 - boxW / 2));
        const boxY = Math.max(8, pStart.y - 30);

        // Glassmorphism stats popup container
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = caliperColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(boxX, boxY, boxW, boxH, 6) : ctx.rect(boxX, boxY, boxW, boxH);
        ctx.fill();
        ctx.stroke();

        // Stats text
        ctx.fillStyle = isDark ? '#22d3ee' : '#0891b2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, boxX + boxW / 2, boxY + boxH / 2);
        ctx.textAlign = 'left'; // Reset alignment
      }
    }

    // Label
    if (label) {
      ctx.fillStyle = isDark ? 'rgba(148,163,184,0.8)' : 'rgba(100,116,139,0.8)';
      ctx.font = '10px Inter, system-ui, sans-serif';
      ctx.fillText(label, 8, H - 6);
    }
  }, [signal, color, showGrid, label, zoom, pan, compact, caliperMode, caliperStart, caliperEnd, samplingRate]);

  // Redraw on changes
  useEffect(() => {
    draw();
  }, [draw]);

  // Redraw on resize
  useEffect(() => {
    const ro = new ResizeObserver(() => draw());
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [draw]);

  // Also redraw when dark mode changes
  useEffect(() => {
    const mo = new MutationObserver(() => draw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, [draw]);

  // Translate client coordinate space to canvas sample space index & voltage value
  const getSampleFromCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const W = rect.width;
    const H = rect.height;

    const totalSamples = signal.length;
    const visibleSamples = Math.floor(totalSamples / zoom);
    const startIdx = Math.max(0, Math.min(
      Math.floor(pan * totalSamples),
      totalSamples - visibleSamples,
    ));
    const endIdx = Math.min(totalSamples, startIdx + visibleSamples);

    const percentX = x / W;
    const sampleIdx = Math.floor(startIdx + percentX * (endIdx - startIdx - 1));

    // Get value range
    const visibleSignal = signal.slice(startIdx, endIdx);
    const sigMin = Math.min(...visibleSignal);
    const sigMax = Math.max(...visibleSignal);
    const sigRange = sigMax - sigMin || 1;

    const padding = { top: H * 0.08, bottom: H * 0.08 };
    const drawH = H - padding.top - padding.bottom;

    const percentY = 1 - (y - padding.top) / drawH;
    const val = sigMin + percentY * sigRange;

    return { sampleIdx, val };
  };

  // Click & Drag controls
  const handleMouseDown = (e: React.MouseEvent) => {
    if (caliperMode) {
      const pt = getSampleFromCoords(e.clientX, e.clientY);
      if (pt) {
        setCaliperStart(pt);
        setCaliperEnd(pt);
      }
      isDragging.current = true;
    } else {
      isDragging.current = true;
      lastX.current = e.clientX;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !canvasRef.current) return;
    if (caliperMode) {
      const pt = getSampleFromCoords(e.clientX, e.clientY);
      if (pt) {
        setCaliperEnd(pt);
      }
    } else {
      const dx = e.clientX - lastX.current;
      lastX.current = e.clientX;
      const totalSamples = signal.length;
      const visibleSamples = Math.floor(totalSamples / zoom);
      const panDelta = -dx / canvasRef.current.clientWidth / zoom;
      const maxPan = 1 - visibleSamples / totalSamples;
      setPan((p) => Math.max(0, Math.min(maxPan, p + panDelta)));
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    // Clear active caliper overlay on simple single click
    if (caliperMode && caliperStart && caliperEnd) {
      if (caliperStart.sampleIdx === caliperEnd.sampleIdx) {
        setCaliperStart(null);
        setCaliperEnd(null);
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        'w-full block select-none',
        caliperMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing',
        className,
      )}
      style={{ height }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  );
}

// ── ECG Waveform Card ──────────────────────────────────────────

interface ECGWaveformCardProps {
  rawSignal?: { time: number[]; signal: number[] };
  filteredSignal?: { time: number[]; signal: number[] };
  samplingRate?: number;
  duration?: number;
  heartRate?: number;
  signalQuality?: string;
  isLoading?: boolean;
  className?: string;
}

export function ECGWaveformCard({
  rawSignal,
  filteredSignal,
  samplingRate = 360,
  duration = 30,
  heartRate = 72,
  signalQuality = 'Good',
  isLoading,
  className,
}: ECGWaveformCardProps) {
  const [view, setView] = useState<'raw' | 'filtered'>('filtered');
  const [zoom, setZoom] = useState(1);
  const [caliperActive, setCaliperActive] = useState(false);

  const activeSignal = view === 'raw' ? rawSignal : filteredSignal;

  return (
    <div className={cn('card p-0 overflow-hidden', className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-surface-100 dark:border-surface-800">
        <div>
          <p className="card-label">ECG Waveform</p>
          <h3 className="text-base font-semibold text-surface-900 dark:text-surface-100 mt-0.5">
            Lead II Signal
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 rounded-lg p-1">
            {(['raw', 'filtered'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition-all',
                  view === v
                    ? 'bg-white dark:bg-surface-700 text-indigo-600 shadow-sm'
                    : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300',
                )}
              >
                {v === 'raw' ? 'Original' : 'Filtered'}
              </button>
            ))}
          </div>

          {/* Caliper vs Pan Toggle */}
          <div className="flex items-center gap-1 bg-surface-100 dark:bg-surface-800 rounded-lg p-1">
            <button
              onClick={() => setCaliperActive(false)}
              className={cn(
                'px-2 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
                !caliperActive
                  ? 'bg-white dark:bg-surface-700 text-indigo-600 shadow-sm'
                  : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300',
              )}
              title="Pan mode: Drag waveform to scroll"
            >
              <Move size={12} />
              <span>Pan</span>
            </button>
            <button
              onClick={() => setCaliperActive(true)}
              className={cn(
                'px-2 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
                caliperActive
                  ? 'bg-white dark:bg-surface-700 text-indigo-600 shadow-sm'
                  : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300',
              )}
              title="Caliper mode: Click & drag to measure intervals"
            >
              <Ruler size={12} />
              <span>Caliper</span>
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex gap-1">
            <button
              onClick={() => setZoom((z) => Math.min(8, z * 1.5))}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-indigo-600 transition-all"
              title="Zoom In"
            >
              <ZoomIn size={14} />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(1, z / 1.5))}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-indigo-600 transition-all"
              title="Zoom Out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-indigo-600 transition-all"
              title="Reset Zoom"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Signal stats row */}
      <div className="flex items-center gap-6 px-5 py-3 border-b border-surface-100 dark:border-surface-800">
        {[
          { label: 'Heart Rate',     value: heartRate ? `${heartRate} BPM` : '—' },
          { label: 'Sampling Rate',  value: `${samplingRate} Hz` },
          { label: 'Duration',       value: `${duration}s` },
          { label: 'Signal Quality', value: signalQuality ?? '—' },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col">
            <span className="text-xs text-surface-400">{label}</span>
            <span className="text-sm font-semibold text-surface-800 dark:text-surface-200">{value}</span>
          </div>
        ))}
        {zoom > 1 && (
          <div className="ml-auto">
            <span className="badge badge-info">{zoom.toFixed(1)}×</span>
          </div>
        )}
      </div>

      {/* Canvas area */}
      <div className="ecg-grid">
        {isLoading || !activeSignal ? (
          <div className="h-44 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              <p className="text-sm text-surface-400">Loading ECG signal…</p>
            </div>
          </div>
        ) : (
          <ECGViewer
            time={activeSignal.time}
            signal={activeSignal.signal}
            height={176}
            color={view === 'raw' ? '#94a3b8' : '#6366f1'}
            label={view === 'raw' ? 'Original signal' : 'Preprocessed signal'}
            caliperMode={caliperActive}
            samplingRate={samplingRate}
          />
        )}
      </div>

      {/* Helper User Guide Panel */}
      {activeSignal && (
        <div className="px-5 py-2 border-t border-surface-100 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-800/20 text-center">
          {caliperActive ? (
            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium animate-pulse">
              📏 Caliper Active: Click & drag on the signal grid to measure intervals manually. Click once to clear.
            </p>
          ) : (
            <p className="text-xs text-surface-400">
              💡 Tip: Use zoom buttons and drag the waveform left/right to pan and view long-duration signals.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Preprocessing Comparison ────────────────────────────────────

import { ArrowRight, CheckCircle2 } from 'lucide-react';

interface PreprocessingComparisonProps {
  rawSignal?: { time: number[]; signal: number[] };
  filteredSignal?: { time: number[]; signal: number[] };
  steps?: string[];
  className?: string;
}

export function PreprocessingComparison({
  rawSignal,
  filteredSignal,
  steps = [],
  className,
}: PreprocessingComparisonProps) {
  return (
    <div className={cn('grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center', className)}>
      {/* Before */}
      <div className="card p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-surface-100 dark:border-surface-800">
          <p className="card-label">Before Preprocessing</p>
          <p className="text-xs text-surface-500 mt-0.5">Raw ECG — contains noise and baseline wander</p>
        </div>
        <div className="ecg-grid">
          {rawSignal ? (
            <ECGViewer
              time={rawSignal.time}
              signal={rawSignal.signal}
              height={120}
              color="#94a3b8"
              label="Raw signal"
              compact
            />
          ) : (
            <div className="h-28 flex items-center justify-center text-surface-300 text-xs">No data</div>
          )}
        </div>
      </div>

      {/* Arrow + steps */}
      <div className="flex flex-col items-center gap-2 py-4">
        <div className="hidden lg:flex flex-col items-center gap-1.5">
          {steps.length > 0 ? steps.map((s, i) => (
            <span key={i} className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
              <CheckCircle2 size={10} />
              {s}
            </span>
          )) : (
            <>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Noise Removal</span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Normalization</span>
            </>
          )}
          <div className="mt-2 flex items-center gap-1 text-indigo-500">
            <ArrowRight size={20} />
          </div>
        </div>
        <div className="lg:hidden flex items-center gap-2 text-indigo-500 text-sm">
          <span className="text-xs text-indigo-600 font-medium">Signal Preprocessing</span>
          <ArrowRight size={16} />
        </div>
      </div>

      {/* After */}
      <div className="card p-0 overflow-hidden border-t-2 border-t-indigo-500">
        <div className="px-4 py-3 border-b border-surface-100 dark:border-surface-800">
          <p className="card-label text-indigo-500">After Preprocessing</p>
          <p className="text-xs text-surface-500 mt-0.5">Clean ECG — ready for AI analysis</p>
        </div>
        <div className="ecg-grid">
          {filteredSignal ? (
            <ECGViewer
              time={filteredSignal.time}
              signal={filteredSignal.signal}
              height={120}
              color="#6366f1"
              label="Preprocessed signal"
              compact
            />
          ) : (
            <div className="h-28 flex items-center justify-center text-surface-300 text-xs">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
