import React, { useEffect, useRef } from 'react';

interface LiveECGMonitorProps {
  /** Heart rate in beats per minute for physiological timing. */
  bpm?: number;
  /** Seconds for one full left-to-right sweep across the canvas. */
  sweepDuration?: number;
  /** Whether to draw the faint clinical background grid. */
  showGrid?: boolean;
  /** Vertical baseline position as a fraction of canvas height (0..1). */
  baselineRatio?: number;
  /** Peak waveform amplitude as a fraction of canvas height. */
  amplitudeRatio?: number;
  /** Overall opacity multiplier for the rendered waveform (0..1). */
  traceOpacity?: number;
  /** Stroke width of the ECG line in CSS pixels. */
  lineWidth?: number;
  /** Optional class name on the wrapper div. */
  className?: string;
}

const GAP_FRAC = 0.045;

/**
 * Analytical Lead-II P-QRS-T waveform generator for smooth sub-pixel rendering.
 */
function sampleECGSignal(tSec: number, beatPeriodSec: number): number {
  const phase = ((tSec % beatPeriodSec) + beatPeriodSec) % beatPeriodSec;
  const p = 0.14 * Math.exp(-0.5 * Math.pow((phase - 0.14) / 0.024, 2));
  const q = -0.11 * Math.exp(-0.5 * Math.pow((phase - 0.255) / 0.009, 2));
  const r = 1.0 * Math.exp(-0.5 * Math.pow((phase - 0.28) / 0.011, 2));
  const s = -0.26 * Math.exp(-0.5 * Math.pow((phase - 0.308) / 0.011, 2));
  const tw = 0.3 * Math.exp(-0.5 * Math.pow((phase - 0.48) / 0.042, 2));
  return p + q + r + s + tw;
}

/**
 * Continuous real-time hospital-monitor ECG sweep canvas with active glowing stylus.
 */
export function LiveECGMonitor({
  bpm = 72,
  sweepDuration = 5.6,
  showGrid = true,
  baselineRatio = 0.62,
  amplitudeRatio = 0.44,
  traceOpacity = 1,
  lineWidth = 2.25,
  className = '',
}: LiveECGMonitorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const beatPeriodSec = 60 / bpm;
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTs = performance.now();
    // Start 72% across the first sweep so a full waveform is immediately visible on load
    let elapsed = sweepDuration * 0.72;

    const toY = (val: number, H: number) => H * baselineRatio - val * (H * amplitudeRatio);

    const drawGrid = (W: number, H: number) => {
      ctx.save();
      ctx.lineWidth = 1;
      const step = 32;
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.055)';
      ctx.beginPath();
      for (let x = 0; x <= W; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let y = 0; y <= H; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      const baseY = toY(0, H);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(W, baseY);
      ctx.stroke();
      ctx.restore();
    };

    const drawSegment = (
      xStart: number,
      xEnd: number,
      sweepIndex: number,
      W: number,
      H: number,
      alphaLeft: number,
      alphaRight: number,
    ) => {
      if (xEnd - xStart < 2) return;
      const aL = alphaLeft * traceOpacity;
      const aR = alphaRight * traceOpacity;
      const grad = ctx.createLinearGradient(xStart, 0, xEnd, 0);
      grad.addColorStop(0, `rgba(99, 102, 241, ${aL})`);
      grad.addColorStop(0.6, `rgba(99, 102, 241, ${(aL + aR) / 2})`);
      grad.addColorStop(1, `rgba(124, 58, 237, ${aR})`);

      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = grad;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = `rgba(99, 102, 241, ${0.35 * traceOpacity})`;
      ctx.shadowBlur = 6;

      let first = true;
      for (let x = xStart; x <= xEnd; x += 2) {
        const u = x / W;
        const t = sweepIndex * sweepDuration + u * sweepDuration;
        const y = toY(sampleECGSignal(t, beatPeriodSec), H);
        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else {
          ctx.lineTo(x, y);
        }
      }
      const endU = xEnd / W;
      const endT = sweepIndex * sweepDuration + endU * sweepDuration;
      ctx.lineTo(xEnd, toY(sampleECGSignal(endT, beatPeriodSec), H));
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = document.hidden ? 0 : Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const W = width;
      const H = height;
      ctx.clearRect(0, 0, W, H);
      if (W > 0 && H > 0) {
        if (showGrid) {
          drawGrid(W, H);
        }

        const sweepIdx = Math.floor(elapsed / sweepDuration);
        const headFrac = (elapsed % sweepDuration) / sweepDuration;
        const headX = headFrac * W;
        const gapEnd = Math.min(W, (headFrac + GAP_FRAC) * W);

        if (gapEnd < W - 2) {
          drawSegment(gapEnd, W, sweepIdx - 1, W, H, 0.14, 0.55);
        }
        if (headX > 2) {
          drawSegment(0, headX, sweepIdx, W, H, 0.25, 0.95);
        }

        // Active live stylus dot
        const headVal = sampleECGSignal(elapsed, beatPeriodSec);
        const headY = toY(headVal, H);
        const rPulse = 1 + Math.max(0, headVal) * 0.6;

        ctx.save();
        const halo = ctx.createRadialGradient(headX, headY, 0, headX, headY, 14 * rPulse);
        halo.addColorStop(0, `rgba(99, 102, 241, ${0.45 * traceOpacity})`);
        halo.addColorStop(0.5, `rgba(139, 92, 246, ${0.18 * traceOpacity})`);
        halo.addColorStop(1, 'rgba(99, 102, 241, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(headX, headY, 14 * rPulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(79, 70, 229, ${Math.min(1, traceOpacity + 0.15)})`;
        ctx.beginPath();
        ctx.arc(headX, headY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, traceOpacity + 0.2)})`;
        ctx.beginPath();
        ctx.arc(headX, headY, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        lastTs = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      ro.disconnect();
    };
  }, [bpm, sweepDuration, showGrid, baselineRatio, amplitudeRatio, traceOpacity, lineWidth]);

  return (
    <div
      className={`relative w-full h-full ${className}`}
      style={{
        maskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
