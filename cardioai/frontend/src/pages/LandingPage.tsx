import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Activity, Shield, Zap, ArrowRight, ChevronRight, Brain, Database, Cpu } from 'lucide-react';
import { Button } from '@/components/ui';
import { generateMockECGData } from '@/utils';

// ── Animated 3D ECG Hero Mesh Canvas ───────────────────────────

function Hero3DCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Generate mock signal data
    const { signal } = generateMockECGData(20, 360, 72, false);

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

      // 3D perspective setup
      const fov = 350;
      const centerX = W / 2;
      const centerY = H / 2 + 10;
      
      const pitch = 0.45; // angle to tilt the grid down (X rotation)
      const yaw = -0.3;  // angle to rotate the grid slightly (Y rotation)

      // Project 3D coordinates (x, y, z) to 2D screen coordinates
      function project(x: number, y: number, z: number) {
        // Rotate around Y-axis (yaw)
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        // Rotate around X-axis (pitch)
        const cosX = Math.cos(pitch);
        const sinX = Math.sin(pitch);
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        // Translate depth so it is in front of the camera
        const depth = z2 + 250;
        if (depth <= 0) return null;

        const scale = fov / depth;
        return {
          x: centerX + x1 * scale,
          y: centerY + y2 * scale,
          depth: depth
        };
      }

      // Draw 3D Grid on the floor
      const gridW = 550;
      const gridD = 650;
      const gridY = 30; // Floor height
      const zOffset = (offsetRef.current * 2) % 40;

      ctx.lineWidth = 1;
      
      // Draw grid lines along depth (Z)
      for (let x = -gridW / 2; x <= gridW / 2; x += 40) {
        ctx.beginPath();
        let first = true;
        for (let z = 0; z <= gridD; z += 10) {
          const pt = project(x, gridY, z);
          if (pt) {
            // Fade out as depth increases (depth fog effect)
            const alpha = Math.max(0, 1 - z / gridD) * 0.12;
            ctx.strokeStyle = `rgba(99, 102, 241, ${alpha})`;
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
        }
        ctx.stroke();
      }

      // Draw grid lines across width (X)
      for (let z = -zOffset; z <= gridD; z += 40) {
        if (z < 0) continue;
        ctx.beginPath();
        let first = true;
        for (let x = -gridW / 2; x <= gridW / 2; x += 10) {
          const pt = project(x, gridY, z);
          if (pt) {
            const alpha = Math.max(0, 1 - z / gridD) * 0.12;
            ctx.strokeStyle = `rgba(99, 102, 241, ${alpha})`;
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
        }
        ctx.stroke();
      }

      // Draw the floating glowing ECG wave in 3D space
      const waveLength = 280;
      const scrollIndex = Math.floor(offsetRef.current) % signal.length;
      
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      
      // Neon glow effect
      ctx.shadowColor = '#6366f1';
      ctx.shadowBlur = 10;

      let firstPt = true;
      for (let i = 0; i < waveLength; i += 2) {
        // Map line to Z depth
        const z = (i / waveLength) * gridD;
        const sigIdx = (scrollIndex + i) % signal.length;
        
        // Deform Y coordinate by ECG signal value (floating above floor mesh)
        const waveH = signal[sigIdx] * 65; // Amplify signal height
        const y = gridY - 35 - waveH;
        const x = -120 + (i / waveLength) * 240; // Center wave width

        const pt = project(x, y, z);
        if (pt) {
          if (firstPt) {
            ctx.moveTo(pt.x, pt.y);
            firstPt = false;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
      }

      // Create glowing neon gradient for 3D path
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, 'rgba(99, 102, 241, 0.05)');
      grad.addColorStop(0.3, 'rgba(99, 102, 241, 0.85)');
      grad.addColorStop(0.7, 'rgba(139, 92, 246, 0.85)');
      grad.addColorStop(1, 'rgba(99, 102, 241, 0.05)');
      
      ctx.strokeStyle = grad;
      ctx.stroke();
      
      // Reset shadows for next frame draw cycles
      ctx.shadowBlur = 0;

      offsetRef.current += 1.2;
      frameRef.current = requestAnimationFrame(draw);
    }

    frameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full opacity-70"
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
          <img src="/logo.jpg" className="w-8 h-8 rounded-xl object-cover border border-surface-150 dark:border-surface-800" alt="CardioAI Logo" />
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
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 overflow-hidden bg-surface-950 text-white">
        {/* Background glow and grid overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(99,102,241,0.15),transparent_60%)] pointer-events-none" />
        <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
        
        {/* ECG canvas background */}
        <div className="absolute bottom-0 left-0 right-0 h-[450px] pointer-events-none z-0">
          <Hero3DCanvas />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto animate-fade-in flex flex-col items-center">
          {/* Glowing Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold mb-8 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            AI-Powered ECG Analysis Platform
          </div>

          <h1 className="text-5xl lg:text-7xl font-extrabold text-white leading-tight mb-6 tracking-tight">
            AI-Powered{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 drop-shadow-sm">
              ECG Intelligence
            </span>
          </h1>

          <p className="text-base lg:text-lg text-surface-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Analyze cardiac signals, identify potential arrhythmias, and accelerate clinical ECG review
            with deep-learning-powered signal classification.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/ecg-analysis')}
              icon={<Activity size={18} />}
              className="shadow-[0_0_20px_rgba(99,102,241,0.35)] hover:shadow-[0_0_30px_rgba(99,102,241,0.55)] transition-all duration-300"
            >
              Analyze ECG
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/dashboard')}
              iconRight={<ChevronRight size={18} />}
              className="border-surface-700 text-surface-200 hover:bg-surface-800"
            >
              Explore Platform
            </Button>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-center gap-8 mt-16 flex-wrap bg-surface-900/60 backdrop-blur-md px-8 py-4 rounded-2xl border border-surface-800/80">
            {[
              { value: '48', label: 'MIT-BIH Records' },
              { value: '6',  label: 'Arrhythmia Classes' },
              { value: '95%+', label: 'Model Accuracy' },
              { value: 'CNN+LSTM', label: 'Architecture' },
            ].map(({ value, label }) => (
              <div key={label} className="flex flex-col items-center px-4">
                <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">{value}</span>
                <span className="text-[10px] text-surface-400 font-bold uppercase tracking-wider mt-0.5">{label}</span>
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
            <div key={title} className="card p-6 flex gap-4 hover:shadow-card-hover group cursor-default border border-surface-100 dark:border-surface-800/60">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}18`, color }}
              >
                {icon}
              </div>
              <div>
                <h3 className="font-semibold text-surface-900 dark:text-surface-100 group-hover:text-indigo-500 transition-colors mb-1">{title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pipeline ─────────────────────────────────────────── */}
      <section className="py-20 px-6 bg-surface-50 dark:bg-surface-900/40 border-y border-surface-100 dark:border-surface-900">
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
                  <div className="hidden lg:flex items-center text-surface-300 dark:text-surface-800 px-1">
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
