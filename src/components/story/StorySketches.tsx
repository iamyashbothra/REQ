import { motion, useSpring, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";

/**
 * A continuous, organic hand-drawn SVG pencil stroke spanning the entire landing
 * documentary. As the user scrolls, `pathLength` progressively draws the curve
 * across every chapter while an ink nib dot rides the active tip.
 */
export function StoryScrollPath({ progress }: { progress: MotionValue<number> }) {
  const smooth = useSpring(progress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.001,
  });

  const pathLength = useTransform(smooth, [0, 0.98], [0.02, 1]);
  const glowOpacity = useTransform(smooth, [0, 0.08, 0.92, 1], [0.25, 0.55, 0.55, 0.85]);

  return (
    <div
      aria-hidden="true"
      className="story-scroll-path pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* Desktop / tablet sweeping organic curve threading behind every chapter */}
      <svg
        viewBox="0 0 1440 5200"
        preserveAspectRatio="none"
        fill="none"
        className="hidden h-full w-full md:block"
      >
        <defs>
          <linearGradient id="story-ink-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-vermilion)" stopOpacity="0.55" />
            <stop offset="28%" stopColor="var(--color-ink)" stopOpacity="0.38" />
            <stop offset="56%" stopColor="var(--color-vermilion)" stopOpacity="0.52" />
            <stop offset="82%" stopColor="var(--color-ink)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-vermilion)" stopOpacity="0.72" />
          </linearGradient>
        </defs>

        {/* Faint graphite guide line underneath */}
        <path
          d="M 1090 120
             C 1260 360, 880 560, 720 740
             C 480 1010, 120 980, 190 1320
             C 260 1660, 1180 1580, 1210 1980
             C 1240 2360, 290 2380, 230 2760
             C 170 3140, 1120 3080, 1180 3480
             C 1240 3880, 320 3920, 340 4340
             C 360 4680, 620 4860, 720 5050"
          stroke="var(--color-rule)"
          strokeWidth="1.5"
          strokeDasharray="6 10"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Soft secondary pencil grain echo */}
        <motion.path
          d="M 1090 120
             C 1260 360, 880 560, 720 740
             C 480 1010, 120 980, 190 1320
             C 260 1660, 1180 1580, 1210 1980
             C 1240 2360, 290 2380, 230 2760
             C 170 3140, 1120 3080, 1180 3480
             C 1240 3880, 320 3920, 340 4340
             C 360 4680, 620 4860, 720 5050"
          stroke="var(--color-vermilion)"
          strokeWidth="5"
          strokeLinecap="round"
          style={{ pathLength, opacity: glowOpacity }}
          className="blur-[4px]"
        />

        {/* Primary continuous hand-drawn sumi/pencil stroke */}
        <motion.path
          d="M 1090 120
             C 1260 360, 880 560, 720 740
             C 480 1010, 120 980, 190 1320
             C 260 1660, 1180 1580, 1210 1980
             C 1240 2360, 290 2380, 230 2760
             C 170 3140, 1120 3080, 1180 3480
             C 1240 3880, 320 3920, 340 4340
             C 360 4680, 620 4860, 720 5050"
          stroke="url(#story-ink-grad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          style={{ pathLength }}
        />

        {/* Hand-drawn node ticks along the journey */}
        {[
          [720, 740],
          [190, 1320],
          [1210, 1980],
          [230, 2760],
          [1180, 3480],
          [340, 4340],
        ].map(([cx, cy], idx) => (
          <g key={idx} opacity="0.45">
            <circle
              cx={cx}
              cy={cy}
              r="7"
              fill="var(--color-paper)"
              stroke="var(--color-vermilion)"
              strokeWidth="1.5"
            />
            <circle cx={cx} cy={cy} r="2.2" fill="var(--color-vermilion)" />
          </g>
        ))}
      </svg>

      {/* Mobile slim vertical curved ink thread running along the left margin */}
      <svg
        viewBox="0 0 60 3600"
        preserveAspectRatio="none"
        fill="none"
        className="block h-full w-10 opacity-75 md:hidden"
      >
        <path
          d="M 18 40 C 38 420, 6 760, 22 1140 C 38 1520, 8 1900, 22 2280 C 36 2660, 10 3040, 20 3560"
          stroke="var(--color-rule)"
          strokeWidth="1.2"
          strokeDasharray="4 8"
          opacity="0.6"
        />
        <motion.path
          d="M 18 40 C 38 420, 6 760, 22 1140 C 38 1520, 8 1900, 22 2280 C 36 2660, 10 3040, 20 3560"
          stroke="var(--color-vermilion)"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ pathLength }}
        />
      </svg>
    </div>
  );
}

/**
 * Hand-drawn pencil sketch illustrating the passive tutorial loop
 * (Watch -> Copy -> Forget -> Repeat).
 */
export function TutorialLoopSketch({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-label="Circular sketch of the passive tutorial loop"
      className="h-auto w-full max-w-[360px]"
    >
      {/* Loose graphite loop */}
      <motion.path
        d="M 180 34 C 258 32, 314 70, 312 114 C 310 158, 250 188, 178 186 C 106 184, 48 154, 50 108 C 52 66, 108 36, 172 34"
        stroke="var(--color-muted)"
        strokeWidth="1.6"
        strokeDasharray="5 5"
        strokeLinecap="round"
        initial={false}
        animate={{ pathLength: active ? 1 : 0.45, opacity: active ? 0.85 : 0.35 }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      />
      {/* Arrowheads */}
      <path
        d="M 278 60 L 290 66 L 281 74 M 80 162 L 68 156 L 77 148"
        stroke="var(--color-muted)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={active ? 0.8 : 0.3}
      />

      {/* Center faded play triangle */}
      <g opacity={active ? 0.9 : 0.35}>
        <rect
          x="138"
          y="82"
          width="84"
          height="54"
          rx="8"
          stroke="var(--color-muted)"
          strokeWidth="1.5"
          fill="var(--color-surface-lo)"
        />
        <path d="M 173 98 L 194 109 L 173 120 Z" fill="var(--color-muted)" opacity="0.6" />
        <line
          x1="150"
          y1="146"
          x2="210"
          y2="146"
          stroke="var(--color-rule)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <motion.line
          x1="150"
          y1="146"
          x2="188"
          y2="146"
          stroke="var(--color-muted)"
          strokeWidth="2.5"
          strokeLinecap="round"
          animate={active ? { x2: [154, 206, 154] } : { x2: 162 }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </g>

      {/* Hand-lettered style nodes */}
      {[
        { x: 180, y: 20, label: "Watch" },
        { x: 328, y: 115, label: "Copy" },
        { x: 180, y: 208, label: "Forget" },
        { x: 28, y: 115, label: "Re-search" },
      ].map((n) => (
        <text
          key={n.label}
          x={n.x}
          y={n.y}
          textAnchor="middle"
          fill="var(--color-muted)"
          className="font-mono text-[10px] tracking-[.12em] uppercase"
          opacity={active ? 0.95 : 0.4}
        >
          {n.label}
        </text>
      ))}
    </svg>
  );
}

/**
 * Crisp vermilion-ink sketch showing the React Engineer's mental model
 * (Trigger -> Render / Fiber -> Commit -> Predictable UI).
 */
export function EngineerMindSketch({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-label="Diagram of an engineer's React mental model"
      className="h-auto w-full max-w-[360px]"
    >
      {/* Curved connecting spine */}
      <motion.path
        d="M 48 110 C 95 55, 145 55, 180 110 C 215 165, 265 165, 312 110"
        stroke="var(--color-vermilion)"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={false}
        animate={{ pathLength: active ? 1 : 0.25, opacity: active ? 1 : 0.3 }}
        transition={{ duration: 0.95, ease: [0.2, 0.8, 0.2, 1] }}
      />

      {/* Fiber tree branches radiating from center node */}
      <motion.path
        d="M 180 110 L 146 164 M 180 110 L 214 164 M 180 110 L 180 48"
        stroke="var(--color-ink)"
        strokeWidth="1.2"
        strokeDasharray="3 4"
        opacity={active ? 0.48 : 0.15}
      />

      {/* Nodes */}
      {[
        { cx: 48, cy: 110, r: 16, tag: "01", title: "State", sub: "Trigger" },
        { cx: 180, cy: 110, r: 22, tag: "02", title: "Fiber", sub: "Reconcile" },
        { cx: 312, cy: 110, r: 16, tag: "03", title: "Commit", sub: "DOM" },
      ].map((node, i) => (
        <motion.g
          key={node.tag}
          initial={false}
          animate={{ opacity: active ? 1 : 0.32, scale: active ? 1 : 0.94 }}
          transition={{ duration: 0.5, delay: i * 0.08 }}
          style={{ transformOrigin: `${node.cx}px ${node.cy}px` }}
        >
          <circle
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill="var(--color-sheet)"
            stroke="var(--color-vermilion)"
            strokeWidth={i === 1 ? "2.2" : "1.6"}
          />
          <text
            x={node.cx}
            y={node.cy + 4}
            textAnchor="middle"
            fill="var(--color-vermilion)"
            className="font-mono text-[10px] font-semibold"
          >
            {node.tag}
          </text>
          <text
            x={node.cx}
            y={node.cy + node.r + 16}
            textAnchor="middle"
            fill="var(--color-ink)"
            className="font-serif text-[12px] font-semibold"
          >
            {node.title}
          </text>
          <text
            x={node.cx}
            y={node.cy + node.r + 29}
            textAnchor="middle"
            fill="var(--color-muted)"
            className="font-mono text-[8.5px] tracking-[.12em] uppercase"
          >
            {node.sub}
          </text>
        </motion.g>
      ))}

      {/* Top crown label */}
      <text
        x="180"
        y="34"
        textAnchor="middle"
        fill="var(--color-ink)"
        className="font-mono text-[9.5px] tracking-[.16em] uppercase"
        opacity={active ? 0.78 : 0.28}
      >
        Object.is · Queue · Render Purity
      </text>
    </svg>
  );
}

/**
 * Scroll-driven Enso brush circle that closes smoothly in the Epilogue.
 */
export function EnsoSeal({ progress }: { progress: MotionValue<number> }) {
  const strokeLength = useTransform(progress, [0.78, 0.97], [0.05, 0.96]);
  const smoothLength = useSpring(strokeLength, { stiffness: 90, damping: 20 });

  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
      className="mx-auto size-44 sm:size-52"
    >
      <circle
        cx="110"
        cy="110"
        r="86"
        stroke="var(--color-rule)"
        strokeWidth="1"
        strokeDasharray="4 8"
        opacity="0.6"
      />
      <motion.path
        d="M 110 24 C 162 24, 198 62, 196 112 C 194 160, 156 196, 108 196 C 58 196, 22 158, 24 108 C 26 62, 62 26, 104 24"
        stroke="var(--color-vermilion)"
        strokeWidth="6.5"
        strokeLinecap="round"
        style={{ pathLength: smoothLength }}
      />
      <motion.path
        d="M 112 31 C 156 32, 190 66, 189 112 C 188 154, 154 189, 109 189 C 66 189, 32 156, 32 110"
        stroke="var(--color-ink)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.35"
        style={{ pathLength: smoothLength }}
      />
      {/* Centered unique Dojo emblem inside the closing Enso ring */}
      <g transform="translate(76 76)" style={{ ["--dojo-logo-cut" as string]: "var(--color-obsidian)" }}>
        <path
          d="M34 10 L39.4 28.6 L58 34 L39.4 39.4 L34 58 L28.6 39.4 L10 34 L28.6 28.6 Z"
          transform="rotate(45 34 34) scale(0.74) translate(12 12)"
          fill="var(--color-vermilion)"
          opacity="0.4"
        />
        <path
          d="M34 4 C36.8 19.6 48.4 31.2 64 34 C48.4 36.8 36.8 48.4 34 64 C31.2 48.4 19.6 36.8 4 34 C19.6 31.2 31.2 19.6 34 4 Z"
          fill="var(--color-vermilion)"
        />
        <path d="M34 24.5 L43.5 34 L34 43.5 L24.5 34 Z" fill="var(--color-obsidian)" />
        <circle cx="34" cy="34" r="3.4" fill="var(--color-vermilion)" />
      </g>
    </svg>
  );
}
