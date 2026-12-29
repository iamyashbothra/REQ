import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  size: number;
  alpha: number;
  ember: number; // 0 = cool ash, 1 = glowing ember spark
  delay: number; // 0..0.38 normalized progress before settling
  driftPhase: number;
}

const DURATION_MS = 2700; // 2.7s cinematic ash -> text reveal

/**
 * Wraps any solution content and reveals it over ~2.7 seconds with an
 * "ashes turning into text" particle animation.
 */
export default function AshReveal({
  children,
  triggerKey,
}: {
  children: ReactNode;
  triggerKey: string | number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [animDone, setAnimDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setProgress(1);
      setAnimDone(true);
      return;
    }

    setProgress(0);
    setAnimDone(false);

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      setProgress(1);
      setAnimDone(true);
      return;
    }

    const rect = container.getBoundingClientRect();
    const width = Math.max(240, rect.width);
    const height = Math.max(140, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setProgress(1);
      setAnimDone(true);
      return;
    }

    const isDark = document.documentElement.classList.contains("dark");
    const count = Math.min(280, Math.max(140, Math.floor((width * height) / 900)));

    const particles: Particle[] = Array.from({ length: count }, () => {
      const targetX = Math.random() * width;
      const targetY = Math.random() * height;
      const delay = (targetY / Math.max(1, height)) * 0.28 + Math.random() * 0.14;
      // Start scattered upward/left like drifting ash flakes
      const startX = targetX + (Math.random() - 0.5) * width * 0.45;
      const startY = targetY + (Math.random() - 0.65) * 90;
      return {
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -0.4 - Math.random() * 1.2,
        targetX,
        targetY,
        size: 1.2 + Math.random() * 3.1,
        alpha: 0.45 + Math.random() * 0.55,
        ember: Math.random() < 0.32 ? 0.6 + Math.random() * 0.4 : 0,
        delay,
        driftPhase: Math.random() * Math.PI * 2,
      };
    });

    let raf = 0;
    const startTime = performance.now();

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / DURATION_MS);
      setProgress(t);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        const local = Math.max(0, Math.min(1, (t - p.delay) / (1 - p.delay)));
        // Smooth ease-in-out condensation toward target position
        const eased = 1 - Math.pow(1 - local, 3);

        const swirl = Math.sin(local * Math.PI * 2.5 + p.driftPhase) * (1 - eased) * 14;
        const cx = p.x + (p.targetX - p.x) * eased + swirl;
        const cy = p.y + (p.targetY - p.y) * eased + Math.cos(local * Math.PI * 2 + p.driftPhase) * (1 - eased) * 8;

        // Ash rises/appears early, then dissolves smoothly into sharp text
        const fadeIn = Math.min(1, t * 5);
        const fadeOut = local > 0.55 ? 1 - (local - 0.55) / 0.45 : 1;
        const opacity = p.alpha * fadeIn * fadeOut;
        if (opacity <= 0.02) continue;

        const heat = p.ember * (1 - local * 0.85);
        if (heat > 0.18) {
          // Glowing vermilion/amber ember cooling into ash
          const r = Math.round(224 + (150 - 224) * (1 - heat));
          const g = Math.round(122 + (90 - 122) * (1 - heat));
          const b = Math.round(68 + (80 - 68) * (1 - heat));
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity.toFixed(3)})`;
          ctx.shadowBlur = heat * 10;
          ctx.shadowColor = `rgba(224, 104, 84, ${(opacity * 0.7).toFixed(3)})`;
        } else {
          const shade = isDark ? 168 : 72;
          ctx.fillStyle = `rgba(${shade}, ${shade - 6}, ${shade - 14}, ${opacity.toFixed(3)})`;
          ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        ctx.arc(cx, cy, p.size * (1 - local * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      if (t < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        setAnimDone(true);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [triggerKey]);

  const blurPx = animDone ? 0 : Math.max(0, (1 - progress) * 11);
  const contentOpacity = animDone ? 1 : Math.max(0, Math.min(1, (progress - 0.18) / 0.68));
  const sweepPercent = animDone ? 105 : Math.min(105, Math.max(0, progress * 128 - 10));

  return (
    <div ref={containerRef} className="relative overflow-hidden">
      <div
        className="transition-[filter] duration-150"
        style={{
          opacity: contentOpacity,
          filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px) grayscale(${((1 - progress) * 0.85).toFixed(2)})` : "none",
          WebkitMaskImage: animDone
            ? "none"
            : `linear-gradient(180deg, rgba(0,0,0,1) ${Math.max(0, sweepPercent - 26)}%, rgba(0,0,0,0.2) ${sweepPercent}%, rgba(0,0,0,0) ${sweepPercent + 16}%)`,
          maskImage: animDone
            ? "none"
            : `linear-gradient(180deg, rgba(0,0,0,1) ${Math.max(0, sweepPercent - 26)}%, rgba(0,0,0,0.2) ${sweepPercent}%, rgba(0,0,0,0) ${sweepPercent + 16}%)`,
        }}
      >
        {children}
      </div>

      {!animDone && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        />
      )}
    </div>
  );
}
