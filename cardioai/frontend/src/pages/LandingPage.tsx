import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart, Activity, Shield, Zap, ArrowRight, ChevronRight,
  Brain, Database, Cpu, FileText, Ruler, Users, BarChart2, CheckCircle2,
} from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { ScrollReveal, CountUp } from '@/components/ui/Motion';
import { LiveECGMonitor } from '@/components/ecg/LiveECGMonitor';
import { useAuth } from '@/context/AuthContext';

// ── Landing Page Data ──────────────────────────────────────────

const FEATURES = [
  {
    icon: <Brain size={22} />,
    title: 'Multi-Beat Deep Learning',
    desc: 'Evaluates up to 30 R-peak-centered 360-sample heartbeat windows per recording using a Keras CNN model trained on MIT-BIH data.',
    color: '#6366f1',
  },
  {
    icon: <Activity size={22} />,
    title: 'Clinical Signal Conditioning',
    desc: 'Applies a 0.5 Hz highpass filter for baseline wander removal, 40 Hz lowpass powerline denoising, and Z-score normalization.',
    color: '#8b5cf6',
  },
  {
    icon: <Ruler size={22} />,
    title: 'Interactive Digital Calipers',
    desc: 'Zoom, pan, and click-and-drag directly across the 60fps Lead II canvas to verify PR, QRS, and QT intervals (ms) and amplitudes (mV).',
    color: '#0ea5e9',
  },
  {
    icon: <FileText size={22} />,
    title: 'Automated PDF Reports',
    desc: 'Generates formatted A4 clinical reports with signal characteristics, class probability breakdowns, AI indication, and patient metadata.',
    color: '#10b981',
  },
  {
    icon: <Users size={22} />,
    title: 'Patient & Record Tracking',
    desc: 'Link ECG uploads to patient profiles, review longitudinal cardiac trends, and filter historical analyses by rhythm or risk level.',
    color: '#f59e0b',
  },
  {
    icon: <BarChart2 size={22} />,
    title: 'Research Analytics & Metrics',
    desc: 'Track normal vs. abnormal detection rates, rhythm distributions, average model confidence, and estimated HR, RR, and QTc intervals.',
    color: '#ec4899',
  },
];

const RHYTHM_CLASSES = [
  {
    code: 'Normal',
    name: 'Normal Sinus Rhythm',
    risk: 'low' as const,
    riskLabel: 'Low Risk',
    color: '#10b981',
    desc: 'Regular sinus cadence with consistent P-wave morphology and expected PR, QRS, and QT intervals.',
  },
  {
    code: 'APC',
    name: 'Atrial Premature Complex',
    risk: 'low' as const,
    riskLabel: 'Low Risk',
    color: '#f59e0b',
    desc: 'Early atrial depolarization marked by a premature, morphologically distinct P-wave.',
  },
  {
    code: 'PVC',
    name: 'Premature Ventricular Contraction',
    risk: 'moderate' as const,
    riskLabel: 'Moderate',
    color: '#ef4444',
    desc: 'Premature, widened QRS complex originating in the ventricles without a preceding sinus P-wave.',
  },
  {
    code: 'LBBB',
    name: 'Left Bundle Branch Block',
    risk: 'moderate' as const,
    riskLabel: 'Moderate',
    color: '#3b82f6',
    desc: 'Delayed left ventricular activation producing a broadened QRS complex and altered repolarization.',
  },
  {
    code: 'RBBB',
    name: 'Right Bundle Branch Block',
    risk: 'moderate' as const,
    riskLabel: 'Moderate',
    color: '#6366f1',
    desc: 'Delayed right ventricular conduction characterized by wide QRS morphology and terminal R-prime waves.',
  },
  {
    code: 'Fusion',
    name: 'Fusion Beat',
    risk: 'high' as const,
    riskLabel: 'High Risk',
    color: '#ec4899',
    desc: 'Hybrid beat resulting from simultaneous supraventricular and ventricular activation of the myocardium.',
  },
];

const PIPELINE = [
  { icon: <Database size={18} />, label: 'ECG Upload',          desc: 'CSV · WFDB · MAT' },
  { icon: <Activity size={18} />, label: 'Bandpass Filter',     desc: '0.5–40 Hz + Z-score' },
  { icon: <Zap size={18} />,      label: 'R-Peak Finder',       desc: '360-sample windows' },
  { icon: <Cpu size={18} />,      label: 'CNN Inference',       desc: 'Up to 30 beats/scan' },
  { icon: <Brain size={18} />,    label: 'Risk Stratification', desc: 'Probabilities + HR/QTc' },
  { icon: <Shield size={18} />,   label: 'Clinical Report',     desc: 'PDF + Caliper review' },
];

const AUDIENCE = [
  {
    title: 'Clinicians & Screening Teams',
    desc: 'Triage incoming Lead II recordings quickly with confidence scores, risk flags, and ready-to-share clinical PDF summaries.',
  },
  {
    title: 'Biomedical Researchers',
    desc: 'Upload MIT-BIH-formatted CSV strips, inspect filtered vs. raw waveforms, and track aggregate rhythm distributions.',
  },
  {
    title: 'Medical & Engineering Students',
    desc: 'Measure real P-QRS-T intervals using interactive calipers and compare automated AI predictions against beat morphology.',
  },
];

const TECHS = [
  'TensorFlow / Keras',
  'SciPy Signal',
  'MIT-BIH (PhysioNet)',
  'FastAPI',
  'React + TypeScript',
  'SQLAlchemy',
  'ReportLab PDF',
  'Recharts',
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [pipelinePaused, setPipelinePaused] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (pipelinePaused) return;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % PIPELINE.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [pipelinePaused]);

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* ── Top bar ─────────────────────────────────────────── */}
      <header
        className={`h-16 flex items-center justify-between px-6 lg:px-12 border-b sticky top-0 z-20 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-slate-200/80 shadow-sm'
            : 'bg-white/85 backdrop-blur-md border-slate-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-gradient flex items-center justify-center shadow-sm">
            <Heart size={16} className="text-white animate-heartbeat" fill="white" />
          </div>
          <span className="font-display text-sm font-bold text-slate-900 tracking-tight">CardioAI</span>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm">
          {[
            { label: 'About', href: '#about' },
            { label: 'Rhythms', href: '#rhythms' },
            { label: 'Features', href: '#features' },
            { label: 'Pipeline', href: '#pipeline' },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-slate-500 hover:text-indigo-600 font-medium transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
              Open Dashboard <ArrowRight size={14} />
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
                Get Started <ArrowRight size={14} />
              </Button>
            </>
          )}
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative min-h-[88vh] flex flex-col items-center justify-center text-center px-6 pt-12 pb-44 overflow-hidden bg-white">
        {/* Soft ambient glows */}
        <div className="absolute inset-0 bg-hero-glow pointer-events-none" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-100 rounded-full blur-3xl opacity-45 pointer-events-none animate-float" />
        <div
          className="absolute top-1/3 right-1/4 w-72 h-72 bg-violet-100 rounded-full blur-3xl opacity-35 pointer-events-none animate-float"
          style={{ animationDelay: '1.8s' }}
        />

        {/* Live running ECG monitor strip */}
        <div className="absolute bottom-0 left-0 right-0 h-44 pointer-events-none">
          <div className="max-w-6xl mx-auto px-6 flex justify-end mb-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200/80 shadow-xs text-[11px] font-medium text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>LIVE · Lead II</span>
              <span className="text-slate-300">|</span>
              <span className="font-mono font-semibold text-indigo-600">72 BPM</span>
            </div>
          </div>
          <div className="h-36 w-full">
            <LiveECGMonitor />
          </div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto">
          {/* Badge */}
          <div
            className="stagger-fade-up inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-xs font-semibold mb-8"
            style={{ animationDelay: '0ms' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            AI-Powered ECG Analysis Platform
          </div>

          <h1
            className="stagger-fade-up font-display text-5xl lg:text-[4rem] font-extrabold text-slate-900 leading-[1.08] mb-6 tracking-tight"
            style={{ animationDelay: '90ms' }}
          >
            AI-Powered{' '}
            <span className="text-gradient">ECG</span>{' '}
            <span className="font-editorial text-[1.12em] text-gradient pr-1">Intelligence</span>
          </h1>

          <p
            className="stagger-fade-up text-base lg:text-lg text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ animationDelay: '180ms' }}
          >
            Analyze cardiac signals, identify potential arrhythmias, and accelerate ECG review
            with deep-learning-powered signal analysis.
          </p>

          <div
            className="stagger-fade-up flex flex-col sm:flex-row items-center justify-center gap-4"
            style={{ animationDelay: '260ms' }}
          >
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/ecg-analysis')}
              icon={<Activity size={18} />}
              className="hover:-translate-y-0.5 transition-transform"
            >
              Analyze ECG
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/dashboard')}
              iconRight={<ChevronRight size={18} />}
              className="hover:-translate-y-0.5 transition-transform"
            >
              Explore Platform
            </Button>
          </div>

          {/* Stats */}
          <div
            className="stagger-fade-up flex items-center justify-center gap-8 sm:gap-14 mt-14 flex-wrap"
            style={{ animationDelay: '340ms' }}
          >
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-gradient tabular-nums tracking-tight">
                <CountUp end={48} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mt-1">
                MIT-BIH Records
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-gradient tabular-nums tracking-tight">
                <CountUp end={6} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mt-1">
                Arrhythmia Classes
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-gradient tabular-nums tracking-tight">
                <CountUp end={95} suffix="%+" />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mt-1">
                Model Accuracy
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-gradient tabular-nums tracking-tight">
                CNN+LSTM
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mt-1">
                Architecture
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── About the Application ────────────────────────────── */}
      <section id="about" className="py-20 px-6 lg:px-12 bg-slate-50/75 border-y border-slate-100">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <ScrollReveal className="lg:col-span-6 space-y-5">
            <p className="card-label">About CardioAI</p>
            <h2 className="font-display text-3xl lg:text-[2.2rem] font-bold text-slate-900 leading-[1.15]">
              Built to make ECG screening{' '}
              <span className="font-editorial text-[1.12em] text-indigo-600">faster, clearer,</span> and verifiable
            </h2>
            <p className="text-slate-600 leading-relaxed">
              CardioAI is a full-stack cardiac signal analysis workspace combining automated deep-learning
              classification with interactive clinical review tools. Upload a Lead II recording in CSV, WFDB, or MAT
              format and the backend runs SciPy bandpass conditioning, R-peak segmentation, and beat-by-beat Keras
              inference in seconds.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Rather than acting as a black box, every prediction includes per-class probability scores, estimated
              heart rate, RR/PR/QRS/QT/QTc intervals, signal-to-noise quality, and an interactive digital caliper so
              you can inspect every millisecond of the waveform yourself.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                '0.5–40 Hz Butterworth filtering',
                '360 Hz MIT-BIH beat segmentation',
                'Live zoom, pan & caliper ruler',
                'One-click A4 PDF clinical report',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2 text-sm text-slate-700">
                  <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </ScrollReveal>

          <div className="lg:col-span-6 grid grid-cols-1 gap-4">
            {AUDIENCE.map(({ title, desc }, idx) => (
              <ScrollReveal key={title} delayMs={idx * 90}>
                <div className="card p-5 bg-white border border-slate-200/80 shadow-xs hover:-translate-y-0.5 hover:border-indigo-200 transition-all duration-300">
                  <h3 className="text-base font-semibold text-slate-900 mb-1.5">{title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Supported Arrhythmia Classes ────────────────────── */}
      <section id="rhythms" className="py-20 px-6 lg:px-12 max-w-6xl mx-auto">
        <ScrollReveal className="text-center mb-14">
          <p className="card-label mb-2">Diagnostic Coverage</p>
          <h2 className="text-3xl font-bold text-slate-900">
            Six Cardiac Rhythm Classifications
          </h2>
          <p className="text-slate-500 mt-3 max-w-2xl mx-auto">
            Each uploaded recording is segmented beat-by-beat and scored across normal sinus rhythm and five key
            arrhythmia and conduction patterns with risk stratification.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {RHYTHM_CLASSES.map((item, idx) => (
            <ScrollReveal key={item.code} delayMs={idx * 70}>
              <div className="card p-5 bg-white border border-slate-200/80 flex flex-col justify-between gap-3 h-full hover:-translate-y-1 transition-all duration-300 group">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full group-hover:scale-125 transition-transform"
                        style={{ background: item.color }}
                      />
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                        {item.code}
                      </span>
                    </div>
                    <Badge variant={item.risk === 'low' ? 'normal' : item.risk === 'moderate' ? 'warning' : 'danger'} dot>
                      {item.riskLabel}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 mb-1.5">{item.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section id="features" className="py-20 px-6 lg:px-12 bg-slate-50/75 border-y border-slate-100">
        <div className="max-w-6xl mx-auto">
          <ScrollReveal className="text-center mb-14">
            <p className="card-label mb-2">Capabilities</p>
            <h2 className="text-3xl font-bold text-slate-900">
              Complete Clinical &amp; Research Toolkit
            </h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">
              Everything needed from raw signal upload to calibrated waveform measurement and reporting.
            </p>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon, title, desc, color }, idx) => (
              <ScrollReveal key={title} delayMs={idx * 70}>
                <div className="card p-6 flex flex-col gap-3 h-full border border-slate-200/80 hover:-translate-y-1 hover:shadow-card-hover transition-all duration-300 cursor-default bg-white group">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300"
                    style={{ background: `${color}15`, color }}
                  >
                    {icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1.5">{title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Interactive Pipeline ─────────────────────────────── */}
      <section id="pipeline" className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <ScrollReveal className="text-center mb-12">
            <p className="card-label mb-2">How It Works</p>
            <h2 className="text-3xl font-bold text-slate-900">
              AI Analysis Pipeline
            </h2>
            <p className="text-slate-500 mt-2 max-w-xl mx-auto text-sm">
              Every uploaded ECG passes through six automated stages before generating your clinical dashboard and report.
            </p>
          </ScrollReveal>

          <div
            className="flex flex-col lg:flex-row items-center lg:items-stretch gap-2"
            onMouseLeave={() => setPipelinePaused(false)}
          >
            {PIPELINE.map(({ icon, label, desc }, i) => {
              const isActive = activeStage === i;
              return (
                <React.Fragment key={label}>
                  <div
                    onMouseEnter={() => {
                      setPipelinePaused(true);
                      setActiveStage(i);
                    }}
                    className={`flex flex-col items-center text-center p-4 flex-1 rounded-2xl border transition-all duration-500 cursor-default ${
                      isActive
                        ? 'bg-indigo-50/70 border-indigo-200 shadow-sm -translate-y-1'
                        : 'bg-white border-transparent hover:border-slate-200'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-all duration-500 ${
                        isActive
                          ? 'bg-brand-gradient text-white shadow-glow-sm scale-110'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {icon}
                    </div>
                    <p className={`text-sm font-semibold transition-colors ${isActive ? 'text-indigo-900' : 'text-slate-800'}`}>
                      {label}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400 mt-1">{desc}</p>
                  </div>
                  {i < PIPELINE.length - 1 && (
                    <div className="hidden lg:flex items-center justify-center w-6 relative overflow-hidden text-slate-300">
                      <ArrowRight
                        size={16}
                        className={`transition-colors duration-300 ${
                          activeStage === i ? 'text-indigo-500' : 'text-slate-300'
                        }`}
                      />
                      {activeStage === i && (
                        <span className="absolute left-0 w-1.5 h-1.5 rounded-full bg-indigo-500 animate-flow-dot" />
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Tech Stack ───────────────────────────────────────── */}
      <section className="py-14 px-6 bg-slate-50/75 border-y border-slate-100">
        <div className="max-w-4xl mx-auto text-center">
          <p className="card-label mb-6">Technology Stack</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {TECHS.map((t) => (
              <span
                key={t}
                className="badge badge-muted px-4 py-1.5 text-xs border border-slate-200/80 bg-white hover:border-indigo-200 hover:text-indigo-700 transition-colors"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Get Started CTA ─────────────────────────────────── */}
      <section className="py-16 px-6 bg-white">
        <ScrollReveal>
          <div className="max-w-4xl mx-auto rounded-3xl p-8 lg:p-10 text-center border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/40 to-violet-50/50 shadow-sm">
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-3">
              Start analyzing ECG recordings in seconds
            </h2>
            <p className="text-sm lg:text-base text-slate-500 max-w-xl mx-auto mb-7">
              Sign in with your account, register for free, or enter immediately as a guest to upload an ECG file and
              review AI classification and waveform intervals.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/ecg-analysis')}
                icon={<Activity size={17} />}
                className="hover:-translate-y-0.5 transition-transform"
              >
                Launch ECG Analyzer
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                className="hover:-translate-y-0.5 transition-transform"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Create Free Account'}
              </Button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Disclaimer banner ─────────────────────────────────── */}
      <div className="px-6 pb-12">
        <div className="max-w-4xl mx-auto p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-center">
          <p className="text-xs text-amber-800">
            <strong>Medical Disclaimer:</strong> CardioAI is an AI-assisted clinical decision-support and research prototype.
            It does not replace diagnosis by a qualified healthcare professional.
          </p>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-slate-100 py-8 px-6 text-center bg-white">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Heart size={14} className="text-indigo-500" />
          <span className="font-display text-sm font-semibold text-slate-800">CardioAI</span>
        </div>
        <p className="text-xs text-slate-400">
          AI-Powered ECG Arrhythmia Detection Platform · Clinical Decision Support · MIT-BIH Dataset (PhysioNet)
        </p>
      </footer>
    </div>
  );
}
