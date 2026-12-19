import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import FujiPrint from "./FujiPrint";
import {
  belts,
  getStageLessonCount,
  TOTAL_LESSONS,
  TOTAL_TOPICS,
  stages,
  XP_PER_LESSON,
} from "../curriculum";
import { STAGE_UNLOCK_PERCENT } from "../curriculum/unlock";

const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";
const pad = (n: number) => String(n).padStart(2, "0");

// ─── Live presence hook ──────────────────────────────────────────────────────

const PING_MS = 30_000; // must match server PING_WINDOW_SEC

interface PresenceData {
  live: number;
  today: number;
}

function useLivePresence(): PresenceData {
  const [data, setData] = useState<PresenceData>({ live: 0, today: 0 });

  useEffect(() => {
    let cancelled = false;

    async function ping() {
      try {
        await fetch("/api/presence/ping", { method: "POST", credentials: "include" });
      } catch {
        /* silent — not critical */
      }
    }

    async function fetch_data() {
      try {
        const res = await fetch("/api/presence", { credentials: "include" });
        if (!res.ok) return;
        const json = (await res.json()) as PresenceData;
        if (!cancelled) setData(json);
      } catch {
        /* silent */
      }
    }

    // Ping immediately so this visitor is counted, then poll stats
    void ping().then(fetch_data);

    const interval = window.setInterval(() => {
      void ping().then(fetch_data);
    }, PING_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return data;
}

// ─── Scroll reveal hook ──────────────────────────────────────────────────────

function useReveal(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

// ─── Belt 3-D card ──────────────────────────────────────────────────────────

function Belt3D({
  color,
  name,
  index,
  active,
}: {
  color: string;
  name: string;
  index: number;
  active: boolean;
}) {
  const [hover, setHover] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const tilt = prefersReducedMotion
    ? "none"
    : hover
      ? "rotateY(-18deg) rotateX(8deg) scale(1.07)"
      : "rotateY(-8deg) rotateX(4deg)";
  return (
    <div
      className="cursor-default select-none"
      style={{ perspective: "800px" }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        style={{
          transform: tilt,
          transformStyle: "preserve-3d",
          transition: prefersReducedMotion ? "none" : "transform .4s cubic-bezier(.2,.8,.2,1)",
          willChange: "transform",
        }}
      >
        {/* Front face */}
        <div
          style={{
            background: color,
            boxShadow: active
              ? `0 0 0 2px ${color}, 0 20px 60px ${color}55`
              : "0 8px 32px rgba(35,40,35,.18)",
          }}
          className="relative overflow-hidden rounded-sm border border-black/20 px-5 py-4"
        >
          {/* Noise grain */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[.07]"
            aria-hidden="true"
          >
            <filter id={`grain-belt-${index}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency=".75"
                numOctaves="3"
                seed={index + 2}
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#grain-belt-${index})`} />
          </svg>
          {/* Horizontal stripe lines */}
          <div className="absolute inset-0 flex flex-col justify-center gap-[6px] px-3 opacity-20">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-px w-full"
                style={{ background: name === "White" ? "#000" : "#fff" }}
              />
            ))}
          </div>
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div>
              <p
                className="font-mono text-[10px] font-bold tracking-[.18em] uppercase"
                style={{ color: name === "White" ? "#56554b" : "#fff8" }}
              >
                Belt {pad(index + 1)}
              </p>
              <p
                className="mt-0.5 font-serif text-2xl font-semibold tracking-[-.04em]"
                style={{ color: name === "White" ? "#232823" : "#fff" }}
              >
                {name}
              </p>
            </div>
            <span
              className="font-jp text-3xl"
              style={{ color: name === "White" ? "#a03224" : "#fff9" }}
              aria-hidden="true"
            >
              {["基", "核", "中", "高", "匠", "黒"][index]}
            </span>
          </div>
          {active && (
            <div className="mt-2 relative z-10 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-white/60 animate-pulse" />
              <span
                className="font-mono text-[9px] font-semibold tracking-[.14em] uppercase"
                style={{ color: name === "White" ? "#56554b" : "#fff8" }}
              >
                Your current belt
              </span>
            </div>
          )}
        </div>
        {/* Side shadow face */}
        <div
          className="absolute inset-y-0 -right-2 w-2 rounded-r-sm"
          style={{
            background: `color-mix(in srgb, ${color} 60%, #000)`,
            transform: "translateX(100%) rotateY(90deg)",
            transformOrigin: "left center",
          }}
        />
      </div>
    </div>
  );
}

// ─── Animated counter ────────────────────────────────────────────────────────

function Counter({
  target,
  suffix = "",
  duration = 1600,
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) {
  const [val, setVal] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const { ref, visible } = useReveal(0.3);
  useEffect(() => {
    if (!visible) return;
    if (prefersReducedMotion) {
      setVal(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [visible, target, duration, prefersReducedMotion]);
  return (
    <span ref={ref}>
      {val.toLocaleString()}
      {suffix}
    </span>
  );
}

// ─── Stat card ───────────────────────────────────────────────────────────────

function Stat({
  number,
  suffix,
  label,
  delay = 0,
}: {
  number: number;
  suffix?: string;
  label: string;
  delay?: number;
}) {
  const { ref, visible } = useReveal();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`border-t border-rule pt-5 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
    >
      <p className="font-serif text-[clamp(2.6rem,5vw,4.2rem)] font-medium leading-none tracking-[-.07em] text-ink">
        <Counter target={number} suffix={suffix ?? ""} />
      </p>
      <p className="mt-2 text-sm text-muted">{label}</p>
    </div>
  );
}

// ─── Belt path timeline ──────────────────────────────────────────────────────

const BELT_DETAILS = stages.map((stage, index) => ({
  color: stage.beltColor,
  name: stage.beltName,
  kanji: stage.kanji,
  stage: pad(index + 1),
  title: stage.name,
  desc: stage.intro,
  lessons: `${stage.levelLabel} · ${getStageLessonCount(stage)} lessons`,
}));

function BeltTimeline() {
  const [active, setActive] = useState(0);
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-10">
      {/* Belt selector */}
      <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {BELT_DETAILS.map((b, i) => (
          <li key={b.name} className="shrink-0">
            <button
              type="button"
              onClick={() => setActive(i)}
              className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition-all ${
                active === i
                  ? "border-rule bg-sheet shadow-sm"
                  : "border-transparent hover:border-rule hover:bg-sheet/60"
              }`}
            >
              <span
                className="shrink-0 size-7 rounded-sm grid place-items-center font-jp text-sm font-semibold"
                style={{
                  background: b.color,
                  color: b.name === "White" ? "#232823" : "#fff",
                  boxShadow: active === i ? `0 0 0 2px ${b.color}66` : "none",
                }}
                aria-hidden="true"
              >
                {b.kanji}
              </span>
              <span>
                <span className="block text-xs font-bold text-ink">{b.name} Belt</span>
                <span className="block font-mono text-[10px] text-muted">{b.stage}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {/* Detail */}
      <div key={active} className="animate-enter border border-rule bg-sheet p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span
            className="shrink-0 grid size-14 place-items-center rounded-sm font-jp text-3xl font-semibold"
            style={{
              background: BELT_DETAILS[active].color,
              color: BELT_DETAILS[active].name === "White" ? "#232823" : "#fff",
            }}
            aria-hidden="true"
          >
            {BELT_DETAILS[active].kanji}
          </span>
          <div>
            <p className={`${micro} text-vermilion`}>
              Stage {BELT_DETAILS[active].stage} · {BELT_DETAILS[active].lessons}
            </p>
            <h3 className="mt-1 font-serif text-2xl tracking-[-.04em] sm:text-3xl">
              {BELT_DETAILS[active].name} Belt · {BELT_DETAILS[active].title}
            </h3>
          </div>
        </div>
        <p className="mt-5 text-base leading-relaxed text-muted">{BELT_DETAILS[active].desc}</p>
        {/* Mini XP bar */}
        <div className="mt-5 border-t border-rule pt-4">
          <div className="flex justify-between text-xs text-muted mb-1.5">
            <span className={`${micro}`}>Completion threshold</span>
            <span className="font-mono font-semibold">{STAGE_UNLOCK_PERCENT}% to unlock next</span>
          </div>
          <div className="h-2 rounded-sm bg-[#e4d9c4]">
            <div
              className="h-full rounded-sm transition-[width] duration-700"
              style={{ background: BELT_DETAILS[active].color, width: `${STAGE_UNLOCK_PERCENT}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── How it works steps ──────────────────────────────────────────────────────

const HOW_STEPS = [
  {
    n: "01",
    title: "Pick a lesson",
    body: "Open any unlocked lesson. Choose Quick Understanding for a 5-minute concept brief, Deep Learning for internals and annotated code, or Interview Mode to practice answers.",
  },
  {
    n: "02",
    title: "Study & practise",
    body: "Read, run interactive sandboxes, and use Hinglish mode if that helps you think. Every lesson has real-world analogies and common mistakes.",
  },
  {
    n: "03",
    title: "Pass the quiz",
    body: 'Hit "Mark complete" and you get a 3-question quiz. Answer correctly to earn XP. Miss and you can reveal the answer, then continue on the next attempt.',
  },
  {
    n: "04",
    title: "Earn your belt",
    body: "Reach 80% of a stage to unlock the next one. Collect all six belts — White → Ochre → Pine → Indigo → Crimson → Black — and your Dojo UI changes colour.",
  },
];

function HowItWorks() {
  const { ref, visible } = useReveal(0.1);
  return (
    <div ref={ref} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {HOW_STEPS.map((step, i) => (
        <div
          key={step.n}
          style={{ transitionDelay: `${i * 100}ms` }}
          className={`border-t-2 border-vermilion pt-5 transition-all duration-700 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <p className={`${micro} text-vermilion`}>{step.n}</p>
          <h3 className="mt-2 font-serif text-xl tracking-[-.03em]">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Main landing page ───────────────────────────────────────────────────────

export default function LandingPage({ onEnter }: { onEnter: () => void }) {
  const prefersReducedMotion = useReducedMotion();
  const shell = "mx-auto w-full max-w-[1320px] px-5 sm:px-9 lg:px-14";

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-hidden bg-paper text-ink">
        <main id="main" tabIndex={-1}>
          <section
            className={`${shell} dojo-home-hero relative isolate grid min-h-[calc(100svh-70px)] items-center gap-8 overflow-hidden py-12 sm:py-16 lg:grid-cols-[.82fr_1.18fr] lg:gap-10 lg:py-14`}
          >
            <motion.div
              className="relative z-10 py-4 lg:py-8"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <p className={`${micro} mb-6 flex items-center gap-3 text-vermilion sm:mb-8`}>
                <span className="h-px w-8 bg-vermilion" /> A practice ground for React engineers
              </p>
              <h1 className="font-serif text-[clamp(4rem,9.3vw,8.4rem)] leading-[.82] font-medium tracking-[-.09em]">
                React
                <br />
                <em className="font-medium text-vermilion">Dojo.</em>
              </h1>
              <p className="mt-7 max-w-[460px] text-base leading-relaxed text-muted sm:mt-8 sm:text-lg">
                Train from your first component to the internals behind production React. Build
                understanding through deep lessons, practical decisions, and a steady path from
                White Belt to Black.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-8">
                <button
                  type="button"
                  onClick={onEnter}
                  className="group inline-flex min-h-14 items-center justify-center gap-4 rounded-sm bg-vermilion px-7 text-sm font-bold text-sheet transition-all duration-300 hover:-translate-y-0.5 hover:bg-deep-red hover:shadow-[0_12px_26px_-12px_rgba(124,34,24,.62)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
                >
                  Enter the dojo
                  <svg
                    aria-hidden="true"
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    <path d="M3 12h17m-6-6 6 6-6 6" />
                  </svg>
                </button>
                <span className={`${micro} text-muted`}>A–Z curriculum · Three study modes</span>
              </div>
              <div className="mt-9 grid max-w-[510px] grid-cols-3 border-y border-rule/80 py-4 sm:mt-11 sm:py-5">
                {[
                  [String(TOTAL_LESSONS).padStart(2, "0"), "deep lessons"],
                  [String(TOTAL_TOPICS).padStart(2, "0"), "focused topics"],
                  [String(stages.length).padStart(2, "0"), "training stages"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="border-r border-rule px-3 first:pl-0 last:border-0 sm:px-5"
                  >
                    <p className="font-serif text-2xl tracking-tight sm:text-3xl">{value}</p>
                    <p className={`${micro} mt-1 text-[9px] text-muted`}>{label}</p>
                  </div>
                ))}
              </div>
              <div
                className="mt-5 flex items-center gap-2.5"
                aria-label="Six belt ranks, from White to Black"
              >
                {belts.map((belt, index) => (
                  <span
                    key={belt.name}
                    title={`${belt.name} belt`}
                    className="size-4 rounded-full border border-black/15 shadow-sm sm:size-[18px]"
                    style={{ background: belt.color, transitionDelay: `${index * 70}ms` }}
                  />
                ))}
                <span className={`${micro} ml-2 text-[9px] text-muted`}>White to Black</span>
              </div>
            </motion.div>

            <motion.figure
              className="dojo-art-plate relative z-10 min-w-0 border border-rule bg-[#eee4d0] p-2.5 sm:p-3"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.965, rotate: 1.2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="dojo-art-window relative aspect-[1.18] overflow-hidden border border-[#bda888] sm:aspect-[1.24]">
                <FujiPrint />
                <span
                  aria-hidden="true"
                  lang="ja"
                  className="absolute top-[7%] right-[7%] z-[3] border border-[#8d3a28] bg-[#f4e4c899] px-2 py-3 font-jp text-base font-semibold tracking-[.18em] text-[#802e21] [writing-mode:vertical-rl] sm:text-xl"
                >
                  富士山
                </span>
              </div>
              <figcaption
                className={`${micro} flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 pt-2.5 text-[#514d41]`}
              >
                <span>Plate 01 · Mount Fuji</span>
                <span>The ascent</span>
              </figcaption>
            </motion.figure>

            <a
              href="#learning-path"
              className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 text-muted/70 transition-colors hover:text-vermilion lg:flex"
            >
              <span className={`${micro} text-[9px]`}>Descend into the path</span>
              <svg
                aria-hidden="true"
                width={15}
                height={15}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </a>
          </section>

          <section className="border-y border-rule bg-[#efe6d5]" aria-labelledby="dojo-numbers">
            <div
              className={`${shell} grid gap-6 py-8 sm:py-10 lg:grid-cols-[.55fr_1fr] lg:items-center lg:gap-10`}
            >
              <div>
                <p className={`${micro} text-vermilion`}>A real curriculum, at a glance</p>
                <h2
                  id="dojo-numbers"
                  className="mt-2 font-serif text-3xl tracking-[-.05em] sm:text-4xl"
                >
                  Built for depth.
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                <Stat number={TOTAL_LESSONS} label="Dedicated lessons" />
                <Stat number={TOTAL_TOPICS} label="Topic clusters" delay={70} />
                <Stat number={stages.length} label="Belt stages" delay={140} />
                <Stat
                  number={TOTAL_LESSONS * XP_PER_LESSON}
                  suffix=" XP"
                  label="XP available"
                  delay={210}
                />
              </div>
            </div>
          </section>

          <section id="learning-path" className={`${shell} py-16 sm:py-20`}>
            <RevealBlock>
              <p className={`${micro} text-vermilion`}>How training works</p>
              <h2 className="mt-2 max-w-3xl font-serif text-4xl tracking-[-.055em] sm:text-5xl">
                Understand it. Practice it. Earn the next rank.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                React Dojo is organized around deliberate practice. Lessons build a mental model,
                practice lets you apply it, and short checks make progress depend on understanding
                rather than time spent watching.
              </p>
            </RevealBlock>
            <div className="mt-10">
              <HowItWorks />
            </div>
          </section>

          <section className="border-y border-rule bg-[#efe6d5]">
            <div className={`${shell} py-16 sm:py-20`}>
              <RevealBlock>
                <p className={`${micro} text-vermilion`}>The belt path</p>
                <h2 className="mt-2 font-serif text-4xl tracking-[-.05em] sm:text-5xl">
                  Six stages. One connected climb.
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                  Each belt introduces a new layer of React engineering. Complete{" "}
                  {STAGE_UNLOCK_PERCENT}% of a stage to unlock the next; every description and
                  lesson count below is drawn from the live curriculum.
                </p>
              </RevealBlock>
              <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {BELT_DETAILS.map((belt, index) => (
                  <Belt3D
                    key={belt.name}
                    color={belt.color}
                    name={belt.name}
                    index={index}
                    active={false}
                  />
                ))}
              </div>
              <div className="mt-12">
                <BeltTimeline />
              </div>
            </div>
          </section>

          <section className={`${shell} py-16 text-center sm:py-24`}>
            <RevealBlock>
              <p
                className="inline-flex items-center justify-center font-jp text-5xl text-vermilion"
                aria-hidden="true"
              >
                道
              </p>
              <h2 className="mt-4 font-serif text-[clamp(3rem,7vw,6rem)] leading-[.9] font-medium tracking-[-.075em]">
                Your practice starts here.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted">
                Begin with the first lesson, then choose how deeply you want to study each topic.
                Your progress and next step stay connected to your belt path.
              </p>
              <button
                type="button"
                onClick={onEnter}
                className="mt-8 inline-flex min-h-14 items-center justify-center gap-4 rounded-sm bg-vermilion px-10 text-sm font-bold text-sheet transition-colors hover:bg-deep-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
              >
                Start training
                <svg
                  aria-hidden="true"
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12h17m-6-6 6 6-6 6" />
                </svg>
              </button>
            </RevealBlock>
          </section>
        </main>
        <LiveBar />
      </div>
    </MotionConfig>
  );
}

// ─── Live presence bar ───────────────────────────────────────────────────────

function LiveBar() {
  const { live, today } = useLivePresence();
  const [visible, setVisible] = useState(false);

  // Fade in after first real data arrives
  useEffect(() => {
    if (live > 0 || today > 0) setVisible(true);
  }, [live, today]);

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 transition-all duration-700 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <div className="flex items-center gap-4 rounded-full border border-rule/70 bg-paper/90 px-5 py-2.5 shadow-lg backdrop-blur-md sm:gap-6">
        {/* Live dot + count */}
        <div className="flex items-center gap-2">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3d9e6a] opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-[#3d9e6a]" />
          </span>
          <span className="font-mono text-xs font-semibold text-ink">
            {live.toLocaleString()} <span className="font-normal text-muted">live now</span>
          </span>
        </div>

        <span className="h-3.5 w-px bg-rule" aria-hidden="true" />

        {/* Today's visitors */}
        <div className="flex items-center gap-1.5">
          <svg
            aria-hidden="true"
            width={12}
            height={12}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-muted"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span className="font-mono text-xs font-semibold text-ink">
            {today.toLocaleString()} <span className="font-normal text-muted">today</span>
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function RevealBlock({ children }: { children: React.ReactNode }) {
  const { ref, visible } = useReveal(0.1);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      {children}
    </div>
  );
}
