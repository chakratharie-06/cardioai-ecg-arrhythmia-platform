import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils';

interface ScrollRevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Smoothly reveals content with opacity + Y-translation when entering the viewport.
 */
export function ScrollReveal({ children, delayMs = 0, className }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn('transition-all duration-700 ease-out will-change-transform', className)}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 18px, 0)',
        transitionDelay: `${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
}

interface CountUpProps {
  end: number;
  durationMs?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
}

/**
 * Smooth cubic-ease-out numeric counter triggered once visible.
 */
export function CountUp({
  end,
  durationMs = 1100,
  decimals = 0,
  suffix = '',
  prefix = '',
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState<number>(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(end);
      return;
    }

    const runAnimation = () => {
      if (started.current) return;
      started.current = true;
      const startTs = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTs) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(end * eased);
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          setDisplay(end);
        }
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [end, durationMs]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
