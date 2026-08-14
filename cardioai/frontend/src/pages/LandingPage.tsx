import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Activity, Shield, Zap, ArrowRight, ChevronRight, Brain, Database, Cpu } from 'lucide-react';
import { Button } from '@/components/ui';
import { generateMockECGData } from '@/utils';

// ── Animated ECG Hero Line ─────────────────────────────────────

function HeroECGCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { time, signal } = generateMockECGData(20, 360, 72, false);
    const isDark = document.documentElement.classList.contains('dark');

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      canvas.width  = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);

      ctx.clearRect(0, 0, W, H);

      const totalPts = signal.length;
      const visiblePts = Math.floor(totalPts * 0.35);

      // Draw ECG line with scrolling effect
      const startIdx = Math.floor(offsetRef.current) % totalPts;

      const gradient = ctx.createLinearGradient(0, 0, W, 0);
      gradient.addColorStop(0, 'rgba(99,102,241,0)');
      gradient.addColorStop(0.2, 'rgba(99,102,241,0.6)');
      gradient.addColorStop(0.8, 'rgba(139,92,246,0.8)');
      gradient.addColorStop(1, 'rgba(99,102,241,0)');

      ctx.beginPath();
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = '#6366f1';
      ctx.shadowBlur = 8;

      const sigMin = Math.min(...signal);
      const sigMax = Math.max(...signal);
      const sigRange = sigMax - sigMin;
      const padding = H * 0.15;
      const drawH = H - padding * 2;

      for (let i = 0; i < visiblePts; i++) {
        const idx = (startIdx + i) % totalPts;
        const x = (i / (visiblePts - 1)) * W;
        const y = padding + drawH - ((signal[idx] - sigMin) / sigRange) * drawH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      offsetRef.current += 2;
      frameRef.current = requestAnimationFrame(draw);
    }

    frameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full opacity-60"
    />
  );
}

// ── Landing Page ───────────────────────────────────────────────

const FEATURES = [
  {
    icon: <Brain size={24} />,
    title: 'Deep Learning Detection',
    desc: 'CNN + LSTM architecture trained on MIT-BIH Arrhythmia Database for accurate beat classification.',
    color: '#6366f1',
  },
  {
    icon: <Activity size={24} />,
    title: 'Real-time Signal Analysis',
    desc: 'Advanced ECG preprocessing: bandpass filtering, baseline removal, beat segmentation.',
    color: '#8b5cf6',
  },
  {
    icon: <Shield size={24} />,
    title: 'Clinical Decision Support',
    desc: 'AI-assisted, not AI-replacing. Every prediction includes confidence scores and risk assessment.',
    color: '#10b981',
  },
  {
    icon: <Zap size={24} />,
    title: 'Instant Classification',
    desc: 'Classifies 6 arrhythmia types: Normal, LBBB, RBBB, APC, PVC, Fusion — with probability distributions.',
    color: '#f59e0b',
  },
];

const PIPELINE = [
  { icon: <Database size={18} />, label: 'ECG Data',              desc: 'WFDB · CSV · MAT' },
  { icon: <Activity size={18} />, label: 'Signal Preprocessing',  desc: 'Filter · Normalize · Segment' },
  { icon: <Zap size={18} />,      label: 'Beat Segmentation',      desc: '234-sample windows' },
  { icon: <Cpu size={18} />,      label: 'CNN + LSTM Model',       desc: 'PyTorch inference' },
  { icon: <Brain size={18} />,    label: 'Arrhythmia Class',       desc: '6-class prediction' },
  { icon: <Shield size={18} />,   label: 'Clinical Review',        desc: 'Confidence + risk' },
];

const TECHS = ['PyTorch', 'MIT-BIH', 'FastAPI', 'React', 'PostgreSQL', 'Python', 'Recharts'];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white dark:bg-surface-950 overflow-x-hidden">
      {/* ── Top bar ─────────────────────────────────────────── */}
      <header className="h-16 flex items-center justify-between px-6 lg:px-12 border-b border-surface-100 dark:border-surface-800 sticky top-0 z-10 glassmorphism">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center">
            <Heart size={16} className="text-white" fill="white" />
          </div>
          <span className="text-sm font-bold text-surface-900 dark:text-surface-100">CardioAI</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign In</Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
            Get Started <ArrowRight size={14} />
          </Button>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative min-h-[88vh] flex flex-col items-center justify-center text-center px-6 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 bg-hero-glow pointer-events-none" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-100 dark:bg-indigo-900/20 rounded-full blur-3xl opacity-40 pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-violet-100 dark:bg-violet-900/20 rounded-full blur-3xl opacity-30 pointer-events-none" />

        {/* ECG canvas background */}
        <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none">
          <HeroECGCanvas />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto animate-fade-in">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            AI-Powered ECG Analysis Platform
          </div>

          <h1 className="text-5xl lg:text-6xl font-bold text-surface-900 dark:text-surface-100 leading-tight mb-6">
            AI-Powered{' '}
            <span className="text-gradient">ECG Intelligence</span>
          </h1>

          <p className="text-lg lg:text-xl text-surface-500 dark:text-surface-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Analyze cardiac signals, identify potential arrhythmias, and accelerate ECG review
            with deep-learning-powered signal analysis.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/ecg-analysis')}
              icon={<Activity size={18} />}
            >
              Analyze ECG
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/dashboard')}
              iconRight={<ChevronRight size={18} />}
            >
              Explore Platform
            </Button>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-center gap-8 mt-14 flex-wrap">
            {[
              { value: '48', label: 'MIT-BIH Records' },
              { value: '6',  label: 'Arrhythmia Classes' },
              { value: '95%+', label: 'Model Accuracy' },
              { value: 'CNN+LSTM', label: 'Architecture' },
            ].map(({ value, label }) => (
              <div key={label} className="flex flex-col items-center">
                <span className="text-2xl font-bold text-gradient">{value}</span>
                <span className="text-xs text-surface-400 mt-0.5">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="py-24 px-6 lg:px-12 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="card-label mb-2">Capabilities</p>
          <h2 className="text-3xl font-bold text-surface-900 dark:text-surface-100">
            End-to-End ECG Analysis Pipeline
          </h2>
          <p className="text-surface-500 mt-3 max-w-xl mx-auto">
            From raw ECG upload to clinical decision support — powered by real deep learning.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES.map(({ icon, title, desc, color }) => (
            <div key={title} className="card p-6 flex gap-4 hover:shadow-card-hover group cursor-default">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}18`, color }}
              >
                {icon}
              </div>
              <div>
                <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-1">{title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pipeline ─────────────────────────────────────────── */}
      <section className="py-20 px-6 bg-surface-50 dark:bg-surface-900/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="card-label mb-2">How It Works</p>
            <h2 className="text-3xl font-bold text-surface-900 dark:text-surface-100">
              AI Analysis Pipeline
            </h2>
          </div>
          <div className="flex flex-col lg:flex-row items-center lg:items-stretch gap-0">
            {PIPELINE.map(({ icon, label, desc }, i) => (
              <React.Fragment key={label}>
                <div className="flex flex-col items-center text-center p-4 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-brand-gradient flex items-center justify-center text-white mb-3 shadow-glow">
                    {icon}
                  </div>
                  <p className="text-sm font-semibold text-surface-800 dark:text-surface-200">{label}</p>
                  <p className="text-xs text-surface-400 mt-1">{desc}</p>
                </div>
                {i < PIPELINE.length - 1 && (
                  <div className="hidden lg:flex items-center text-surface-300 dark:text-surface-700 px-1">
                    <ArrowRight size={18} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tech Stack ───────────────────────────────────────── */}
      <section className="py-16 px-6 max-w-4xl mx-auto text-center">
        <p className="card-label mb-6">Built With</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {TECHS.map((t) => (
            <span key={t} className="badge badge-muted text-sm px-4 py-1.5 text-xs">{t}</span>
          ))}
        </div>
      </section>

      {/* ── Disclaimer banner ─────────────────────────────────── */}
      <div className="px-6 pb-12">
        <div className="max-w-4xl mx-auto p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 text-center">
          <p className="text-xs text-amber-700 dark:text-amber-300">
            <strong>Medical Disclaimer:</strong> CardioAI is an AI-assisted clinical decision-support and research prototype.
            It does not replace diagnosis by a qualified healthcare professional.
          </p>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-surface-100 dark:border-surface-800 py-8 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Heart size={14} className="text-indigo-500" />
          <span className="text-sm font-semibold text-surface-700 dark:text-surface-300">CardioAI</span>
        </div>
        <p className="text-xs text-surface-400">
          AI-Powered ECG Arrhythmia Detection Platform · Portfolio Project · MIT-BIH Dataset (PhysioNet)
        </p>
      </footer>
    </div>
  );
}
