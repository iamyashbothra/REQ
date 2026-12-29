import { useEffect, useRef, useState } from "react";
import { DojoLogoMark } from "./DojoLogo";

const DOJO_TIPS = [
  "State updates in React 19 compare values with Object.is.",
  "Pass () => fn when storing a function itself inside useState.",
  "Keys preserve component identity across list reorders.",
  "Use transitions for expensive updates so typing stays crisp.",
  "Return a cleanup function from effects and React 19 ref callbacks.",
  "Keep derived values out of state—compute them during render.",
];

const BELT_STEPS = [
  { name: "White", color: "#dfd4be" },
  { name: "Ochre", color: "#9f6c28" },
  { name: "Pine", color: "#3d5f53" },
  { name: "Indigo", color: "#40576f" },
  { name: "Crimson", color: "#a03224" },
  { name: "Black", color: "#272b27" },
];

type Ripple = { id: number; x: number; y: number };

export default function DojoLoader({
  label = "Preparing your dojo…",
  sublabel,
  fullScreen = false,
  compact = false,
}: {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  compact?: boolean;
}) {
  const [tipIndex, setTipIndex] = useState(0);
  const [activeBelt, setActiveBelt] = useState(0);
  const [pulseCount, setPulseCount] = useState(0);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);

  useEffect(() => {
    const beltTimer = window.setInterval(() => {
      setActiveBelt((prev) => (prev + 1) % BELT_STEPS.length);
    }, 650);
    const tipTimer = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % DOJO_TIPS.length);
    }, 3400);
    return () => {
      window.clearInterval(beltTimer);
      window.clearInterval(tipTimer);
    };
  }, []);

  function triggerRipple(clientX: number, clientY: number) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = rippleIdRef.current++;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    setRipples((prev) => [...prev.slice(-4), { id, x, y }]);
    setPulseCount((c) => c + 1);
    setTipIndex((prev) => (prev + 1) % DOJO_TIPS.length);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 900);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ x: nx * 10, y: ny * 10 });
  }

  if (compact) {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onClick={(e) => triggerRipple(e.clientX, e.clientY)}
        role="status"
        aria-live="polite"
        className="relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-lg border border-rule bg-surface-lo px-4 py-3 select-none"
      >
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            className="dojo-loader-ripple pointer-events-none absolute rounded-full border border-vermilion/50"
            style={{ left: r.x, top: r.y }}
          />
        ))}
        <span className="relative grid size-8 shrink-0 place-items-center">
          <span className="dojo-enso-ring absolute inset-0 rounded-full border-2 border-rule border-t-vermilion" />
          <span
            style={{
              ["--dojo-logo-cut" as string]: "var(--color-surface-lo)",
              transform: `translate(${tilt.x * 0.15}px, ${tilt.y * 0.15}px)`,
            }}
            className="grid place-items-center text-vermilion transition-transform duration-150"
          >
            <DojoLogoMark size={16} />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold tracking-[.1em] uppercase text-ink">
            {label}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">{sublabel ?? DOJO_TIPS[tipIndex]}</p>
        </div>
        <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
          {BELT_STEPS.map((belt, i) => (
            <span
              key={belt.name}
              className="size-2 rounded-full border border-ink/20 transition-transform duration-300"
              style={{
                backgroundColor: belt.color,
                transform: i === activeBelt ? "scale(1.45)" : "scale(1)",
                opacity: i === activeBelt ? 1 : 0.45,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      onClick={(e) => triggerRipple(e.clientX, e.clientY)}
      role="status"
      aria-live="polite"
      className={`relative flex flex-col items-center justify-center overflow-hidden px-6 text-center select-none ${
        fullScreen ? "min-h-screen bg-paper text-ink" : "min-h-[320px] rounded-xl border border-rule bg-sheet py-12"
      }`}
    >
      {/* Interactive ripple waves on tap/click */}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="dojo-loader-ripple pointer-events-none absolute rounded-full border border-vermilion/45"
          style={{ left: r.x, top: r.y }}
        />
      ))}

      {/* Soft ambient glow following pointer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-80 rounded-full opacity-55 blur-3xl transition-transform duration-300"
        style={{
          background: "radial-gradient(circle, color-mix(in srgb, var(--color-vermilion) 26%, transparent) 0%, transparent 70%)",
          transform: `translate(${tilt.x * 3.5}px, ${tilt.y * 3.5}px)`,
        }}
      />

      {/* Interactive Enso brush ring + Kanji center */}
      <button
        type="button"
        aria-label="Pulse loader and show next React tip"
        className="group relative grid size-28 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
        style={{
          transform: `perspective(600px) rotateX(${-tilt.y * 0.9}deg) rotateY(${tilt.x * 0.9}deg)`,
          transition: "transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <span className="dojo-enso-ring absolute inset-0 rounded-full border-[3px] border-rule border-r-vermilion/30 border-t-vermilion" />
        <span className="dojo-enso-ring-reverse absolute inset-2.5 rounded-full border border-dashed border-vermilion/35" />
        <span
          key={pulseCount}
          style={{ ["--dojo-logo-cut" as string]: "var(--color-vermilion-solid)" }}
          className="dojo-kanji-pop grid size-16 place-items-center rounded-full bg-vermilion-solid text-on-accent shadow-md transition-transform group-active:scale-90"
        >
          <DojoLogoMark size={36} />
        </span>
      </button>

      <p className="relative z-10 mt-6 font-mono text-xs font-semibold tracking-[.16em] uppercase text-vermilion">
        {label}
      </p>
      <p className="relative z-10 mt-2 max-w-sm text-sm leading-relaxed text-muted">
        {sublabel ?? DOJO_TIPS[tipIndex]}
      </p>

      {/* Interactive belt step dots */}
      <div className="relative z-10 mt-5 flex items-center gap-2.5">
        {BELT_STEPS.map((belt, i) => (
          <button
            key={belt.name}
            type="button"
            title={`${belt.name} belt tip`}
            onClick={(e) => {
              e.stopPropagation();
              setActiveBelt(i);
              setTipIndex(i % DOJO_TIPS.length);
              triggerRipple(e.clientX, e.clientY);
            }}
            className="size-3 rounded-full border border-ink/25 transition-all duration-300"
            style={{
              backgroundColor: belt.color,
              transform: i === activeBelt ? "scale(1.45)" : "scale(1)",
              opacity: i === activeBelt ? 1 : 0.48,
            }}
          />
        ))}
      </div>

      {/* Sweeping progress bar */}
      <div className="relative z-10 mt-5 h-1 w-48 overflow-hidden rounded-full bg-surface-hi">
        <div className="dojo-loader-bar h-full w-1/3 rounded-full bg-vermilion-solid" />
      </div>

      <p className="relative z-10 mt-3 font-mono text-[10px] tracking-[.12em] uppercase text-muted/75">
        Tap anywhere or click a belt for tips{pulseCount > 0 ? ` · ${pulseCount}` : ""}
      </p>
    </div>
  );
}
