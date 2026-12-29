import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { stages, TOTAL_LESSONS, TOTAL_TOPICS } from "../curriculum";

const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";

/** 3×3 grid coordinates for authentic dice pips (1–6) */
const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Exact CSS rotations that bring each face (1–6) squarely to the front camera */
const FACE_ROTATION: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: -90, ry: 0 },
  4: { rx: 90, ry: 0 },
  5: { rx: 0, ry: 90 },
  6: { rx: 0, ry: 180 },
};

function DiceCube({
  rotateX,
  rotateY,
  rotateZ = 0,
  highlight = false,
  className = "",
}: {
  rotateX: number;
  rotateY: number;
  rotateZ?: number;
  highlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`dojo-dice-scene ${className}`} aria-hidden="true">
      <div
        className="dojo-dice-cube"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
          transition: highlight
            ? "transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)"
            : undefined,
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((face) => (
          <div key={face} className={`dojo-dice-face dojo-dice-face--${face}`}>
            {Array.from({ length: 9 }, (_, cell) => {
              const hasPip = PIP_LAYOUTS[face].includes(cell);
              return hasPip ? (
                <span
                  key={cell}
                  className={`dojo-dice-pip ${face === 1 ? "" : "dojo-dice-pip--ink"}`}
                />
              ) : (
                <span key={cell} />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Reusable compact offer card linking to the full `#/pricing` experience.
 * Displays previous price ₹499 crossed out and mystery offer ₹X9.
 */
export function PricingOfferCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative flex w-full flex-col items-start justify-between gap-5 overflow-hidden rounded-2xl border border-vermilion/45 bg-obsidian p-6 text-left text-on-obsidian shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-vermilion sm:flex-row sm:items-center sm:p-8"
    >
      {/* Subtle vermilion ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-25 blur-3xl transition-opacity group-hover:opacity-45"
        style={{ background: "radial-gradient(circle, var(--color-vermilion) 0%, transparent 70%)" }}
      />

      <div className="relative z-10 max-w-xl">
        <p className={`${micro} inline-flex items-center gap-2 text-[#e9a47d]`}>
          <span className="size-1.5 rounded-full bg-[#e9a47d] animate-pulse" />
          Limited Dojo Offer · All-Access Pass
        </p>
        <h3 className="mt-2 font-serif text-3xl leading-tight tracking-[-.04em] sm:text-4xl">
          Unlock every belt &amp; all 180 Pro drills.
        </h3>
        <p className="mt-2 text-sm leading-6 text-obsidian-muted">
          One-time offer — tap to roll the dojo die and unveil your real price.
        </p>
      </div>

      <div className="relative z-10 flex w-full items-center justify-between gap-5 border-t border-obsidian-rule pt-4 sm:w-auto sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-lg text-obsidian-muted line-through decoration-vermilion decoration-2 sm:text-xl">
            ₹499
          </span>
          <span className="font-serif text-5xl font-semibold tracking-[-.06em] text-[#ffd3a6] sm:text-6xl">
            ₹X9
          </span>
        </div>
        <span className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-vermilion-solid px-4 text-xs font-bold tracking-[.08em] uppercase text-on-accent transition-transform group-hover:translate-x-0.5">
          Reveal price →
        </span>
      </div>
    </button>
  );
}

const FEATURES = [
  {
    kanji: "段",
    title: `All ${stages.length} Belt Stages Unlocked`,
    desc: `Immediate access to all ${TOTAL_TOPICS} topics and ${TOTAL_LESSONS} lessons — from JSX to Fiber, RSC & TypeScript.`,
  },
  {
    kanji: "技",
    title: "180 Medium & Hard Pro Drills",
    desc: "Real React 18/19 production bugs, custom hook challenges, and mind-bending output traces (+30 / +50 XP each).",
  },
  {
    kanji: "解",
    title: "Full Runnable Dry-Run Solutions",
    desc: "Every exercise ships with a complete runnable program, line diff, strict-mode edge cases, and live trace console.",
  },
  {
    kanji: "心",
    title: "Interview Mode & Hinglish Depth",
    desc: "Senior-level structured answers, keyword breakdowns, and instant English/Hinglish switching on every concept.",
  },
];

/**
 * Full-screen editorial Pricing Reveal Page (`#/pricing`) with a smooth
 * cursor-following 3D rotating die that maintains a relative standoff distance
 * (never touching or covering the pointer).
 */
export default function PricingPage({ onBack }: { onBack: () => void }) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const [revealed, setRevealed] = useState(false);
  const [rollPhase, setRollPhase] = useState<"idle" | "rolling" | "die3-six" | "die3-reroll" | "done">("idle");
  const [die3Value, setDie3Value] = useState<"?" | 6 | 3>("?");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const [isFinePointer, setIsFinePointer] = useState(false);

  // Clean up queued roll timers on unmount
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Smooth spring refs for the cursor-orbiting lead die (keeps relative standoff distance!)
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const dicePosRef = useRef({ x: 0, y: 0 });
  const diceRotRef = useRef({ x: 22, y: -28, z: 0 });
  const spinBoostRef = useRef(0);

  const [diceView, setDiceView] = useState({
    x: 0,
    y: 0,
    rx: 22,
    ry: -28,
    rz: 0,
    visible: false,
  });

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setIsFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Continuous 60fps physics loop: while idle, the 3 dice gently orbit near the cursor
  // with generous standoff distance so they never touch or cover the pointer.
  useEffect(() => {
    if (prefersReduced || !isFinePointer) return;

    let raf = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const t = pointerTargetRef.current;
      const angle = now * 0.00055;
      const standoffDist = 148;
      const offsetX = Math.cos(angle) * standoffDist;
      const offsetY = Math.sin(angle * 0.85) * (standoffDist * 0.72);

      const goalX = t.active ? t.x + offsetX : window.innerWidth * 0.8;
      const goalY = t.active ? t.y + offsetY : window.innerHeight * 0.34;

      const clampedX = Math.max(84, Math.min(window.innerWidth - 84, goalX));
      const clampedY = Math.max(96, Math.min(window.innerHeight - 84, goalY));

      const prevX = dicePosRef.current.x;
      const prevY = dicePosRef.current.y;

      dicePosRef.current.x += (clampedX - prevX) * 0.085;
      dicePosRef.current.y += (clampedY - prevY) * 0.085;

      const vx = dicePosRef.current.x - prevX;
      const vy = dicePosRef.current.y - prevY;

      spinBoostRef.current *= Math.pow(0.2, dt);

      diceRotRef.current.x += dt * (26 + spinBoostRef.current * 420) - vy * 1.1;
      diceRotRef.current.y += dt * (36 + spinBoostRef.current * 560) + vx * 1.1;
      diceRotRef.current.z += dt * (10 + spinBoostRef.current * 180);

      setDiceView({
        x: dicePosRef.current.x,
        y: dicePosRef.current.y,
        rx: diceRotRef.current.x,
        ry: diceRotRef.current.y,
        rz: diceRotRef.current.z,
        visible: t.active,
      });

      raf = requestAnimationFrame(tick);
    };

    dicePosRef.current = { x: window.innerWidth * 0.8, y: window.innerHeight * 0.34 };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isFinePointer, prefersReduced]);

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    pointerTargetRef.current = {
      x: e.clientX,
      y: e.clientY,
      active: true,
    };
  }

  function handleShowPrice() {
    if (rollPhase !== "idle" && rollPhase !== "done") return;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    spinBoostRef.current = 1.8;

    if (prefersReduced) {
      setDie3Value(3);
      setRollPhase("done");
      setRevealed(true);
      return;
    }

    // Step 1: Roll all three dice dramatically
    setRevealed(false);
    setDie3Value("?");
    setRollPhase("rolling");

    // Step 2: Die 1 settles on 1, Die 2 settles on 4, Die 3 lands briefly on 6!
    timersRef.current.push(
      window.setTimeout(() => {
        setRollPhase("die3-six");
        setDie3Value(6);
      }, 950),
    );

    // Step 3: Die 3 rolls again ("stroll")!
    timersRef.current.push(
      window.setTimeout(() => {
        setRollPhase("die3-reroll");
      }, 1850),
    );

    // Step 4: Die 3 settles cleanly on 3 -> 6 + 3 = 9 => ₹149!
    timersRef.current.push(
      window.setTimeout(() => {
        setDie3Value(3);
        setRollPhase("done");
        setRevealed(true);
      }, 2600),
    );
  }

  // Compute exact 3D angles for each of the 3 reveal dice
  const die1Rot =
    rollPhase === "idle"
      ? { rx: diceView.rx, ry: diceView.ry }
      : rollPhase === "rolling"
        ? { rx: 540, ry: 720 }
        : { rx: 360 + FACE_ROTATION[1].rx, ry: 360 + FACE_ROTATION[1].ry };

  const die2Rot =
    rollPhase === "idle"
      ? { rx: diceView.rx * 0.8 + 30, ry: diceView.ry * 0.9 - 25 }
      : rollPhase === "rolling"
        ? { rx: 630, ry: -540 }
        : { rx: 360 + FACE_ROTATION[4].rx, ry: 360 + FACE_ROTATION[4].ry };

  const die3Rot =
    rollPhase === "idle"
      ? { rx: diceView.rx * 0.7 - 20, ry: diceView.ry * 1.1 + 40 }
      : rollPhase === "rolling"
        ? { rx: -720, ry: 540 }
        : rollPhase === "die3-six"
          ? { rx: 360 + FACE_ROTATION[6].rx, ry: 360 + FACE_ROTATION[6].ry }
          : rollPhase === "die3-reroll"
            ? { rx: 720 + 180, ry: 900 }
            : { rx: 720 + FACE_ROTATION[3].rx, ry: 720 + FACE_ROTATION[3].ry };

  const isBusy = rollPhase === "rolling" || rollPhase === "die3-six" || rollPhase === "die3-reroll";

  return (
    <main
      ref={stageRef}
      id="main"
      tabIndex={-1}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerTargetRef.current.active = false;
      }}
      className="animate-enter relative min-h-[calc(100dvh-78px)] overflow-x-clip bg-paper pb-20"
    >
      {/* Dramatic ambient radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute top-[-12%] left-[12%] h-[36rem] w-[36rem] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--color-vermilion) 28%, transparent) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute right-[-8%] bottom-[8%] h-[32rem] w-[32rem] rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--color-warning) 32%, transparent) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.32]"
          style={{
            backgroundImage:
              "linear-gradient(var(--color-rule) 1px, transparent 1px), linear-gradient(90deg, var(--color-rule) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 35%, black 35%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 80% 70% at 50% 35%, black 35%, transparent 100%)",
          }}
        />
      </div>

      {/* Cursor-orbiting 3D die (stays at standoff distance — never touches pointer!) */}
      {isFinePointer && !prefersReduced && rollPhase === "idle" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-30 transition-opacity duration-500"
          style={{
            transform: `translate3d(${diceView.x}px, ${diceView.y}px, 0) translate(-50%, -50%) scale(0.76)`,
            opacity: diceView.visible ? 0.9 : 0.45,
          }}
        >
          <DiceCube rotateX={diceView.rx} rotateY={diceView.ry} rotateZ={diceView.rz} />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[1160px] px-4 pt-8 sm:px-9 sm:pt-12 lg:px-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-rule bg-sheet px-3.5 font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-ink transition-colors hover:border-vermilion hover:text-vermilion"
        >
          ← Back to Dojo
        </button>

        {/* Hero pricing reveal stage */}
        <section className="mt-8 grid items-center gap-10 lg:mt-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div>
            <p className={`${micro} flex items-center gap-3 text-vermilion`}>
              <span className="h-px w-8 bg-vermilion" /> All-Access Offer · 全
            </p>
            <h1 className="mt-4 font-serif text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.94] font-medium tracking-[-.065em] text-ink">
              One pass.
              <br />
              <em className="font-medium text-vermilion">Every belt forever.</em>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
              Move beyond free Easy drills and unlock every stage, all 180 Medium &amp; Hard
              production exercises, complete runnable dry-run solutions, and Interview Mode.
            </p>

            {/* Three-dice reveal showcase (1 · 4 · 6→3 = 9 => ₹149) */}
            <div className="mt-8 rounded-2xl border border-rule bg-surface-lo/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-semibold tracking-[.14em] uppercase text-vermilion">
                  {rollPhase === "idle"
                    ? "Three Dojo Dice · Ready to roll"
                    : rollPhase === "rolling"
                      ? "Rolling all three dice…"
                      : rollPhase === "die3-six"
                        ? "Wait… 3rd die landed on 6 — rolling again!"
                        : rollPhase === "die3-reroll"
                          ? "Final roll on the 3rd die…"
                          : "Rolled: 1 · 4 · (6 + 3 = 9) → ₹149!"}
                </p>
                {rollPhase !== "idle" && (
                  <button
                    type="button"
                    onClick={handleShowPrice}
                    disabled={isBusy}
                    className="font-mono text-[10px] font-semibold uppercase tracking-[.1em] text-muted hover:text-vermilion disabled:opacity-40"
                  >
                    ↻ Re-roll
                  </button>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-4 sm:gap-8">
                {/* Die 1 -> lands on 1 */}
                <div className="flex flex-col items-center gap-3">
                  <DiceCube rotateX={die1Rot.rx} rotateY={die1Rot.ry} highlight={rollPhase !== "idle"} />
                  <span className="font-mono text-xs font-bold text-ink">
                    {rollPhase === "idle" || rollPhase === "rolling" ? "?" : "1"}
                  </span>
                </div>

                {/* Die 2 -> lands on 4 */}
                <div className="flex flex-col items-center gap-3">
                  <DiceCube rotateX={die2Rot.rx} rotateY={die2Rot.ry} highlight={rollPhase !== "idle"} />
                  <span className="font-mono text-xs font-bold text-ink">
                    {rollPhase === "idle" || rollPhase === "rolling" ? "?" : "4"}
                  </span>
                </div>

                {/* Die 3 -> lands on 6, then rolls again to 3 (6 + 3 = 9)! */}
                <div className="flex flex-col items-center gap-3">
                  <DiceCube rotateX={die3Rot.rx} rotateY={die3Rot.ry} highlight={rollPhase !== "idle"} />
                  <span
                    className={`font-mono text-xs font-bold ${
                      rollPhase === "die3-six"
                        ? "text-warning"
                        : rollPhase === "done"
                          ? "text-positive"
                          : "text-ink"
                    }`}
                  >
                    {die3Value === "?"
                      ? "?"
                      : rollPhase === "die3-six"
                        ? "6…"
                        : rollPhase === "die3-reroll"
                          ? "6 + ?"
                          : "6 + 3 = 9"}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 hidden font-mono text-[10px] tracking-[.14em] uppercase text-muted/80 lg:block">
              Move your cursor — the floating die orbits at a respectful distance
            </p>
          </div>

          {/* Mystery Price Card */}
          <div className="relative overflow-hidden rounded-2xl border border-vermilion/45 bg-sheet p-6 shadow-[0_28px_72px_-28px_rgba(0,0,0,0.45)] sm:p-9">
            <div className="flex items-center justify-between gap-2">
              <span className={`${micro} text-vermilion`}>Dojo Pro Pass</span>
              <span className="rounded-full border border-positive-soft/40 bg-positive-soft/12 px-3 py-1 font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-positive">
                {revealed ? "70% Off · Save ₹350" : "Special Drop"}
              </span>
            </div>

            {/* Price Display: ₹499 crossed -> ₹X9 -> ₹149 after clicking Show price */}
            <div className="mt-6 border-y border-rule py-7 text-center">
              <div className="flex items-center justify-center gap-3">
                <span className="font-mono text-2xl text-muted line-through decoration-vermilion decoration-2 sm:text-3xl">
                  ₹499
                </span>
                {revealed && (
                  <span className="rounded-sm bg-vermilion/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-vermilion">
                    Was
                  </span>
                )}
              </div>

              <div className="mt-3 min-h-[84px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {!revealed ? (
                    <motion.div
                      key="mystery"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, rotateX: 90, scale: 0.85 }}
                      transition={{ duration: 0.32 }}
                      className="flex items-baseline gap-1"
                    >
                      <span className="font-serif text-7xl font-semibold tracking-[-.07em] text-vermilion sm:text-8xl">
                        ₹X9
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="actual"
                      initial={{ opacity: 0, rotateX: -90, scale: 0.8 }}
                      animate={{ opacity: 1, rotateX: 0, scale: 1 }}
                      transition={{ duration: 0.48, ease: [0.2, 0.8, 0.2, 1] }}
                      className="flex flex-col items-center"
                    >
                      <span className="font-serif text-7xl font-semibold tracking-[-.07em] text-positive sm:text-8xl">
                        ₹149
                      </span>
                      <span className="mt-1 font-mono text-xs uppercase tracking-[.12em] text-muted">
                        One-time payment · No monthly fees
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {!revealed ? (
              <button
                type="button"
                onClick={handleShowPrice}
                disabled={isBusy}
                className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-lg bg-vermilion-solid px-6 text-sm font-bold tracking-[.04em] uppercase text-on-accent shadow-md transition-all hover:-translate-y-0.5 hover:bg-deep-red disabled:opacity-70"
              >
                {rollPhase === "rolling"
                  ? "Rolling dice…"
                  : rollPhase === "die3-six"
                    ? "6 landed! Rolling again…"
                    : rollPhase === "die3-reroll"
                      ? "Adding the final roll…"
                      : "Show price"}
              </button>
            ) : (
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setCheckoutNotice(
                      "Payments are not enabled yet. Your ₹149 offer price is locked — no charge was made.",
                    )
                  }
                  className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-lg bg-vermilion-solid px-6 text-sm font-bold text-on-accent shadow-md transition-all hover:-translate-y-0.5 hover:bg-deep-red"
                >
                  Claim React Dojo Pro · ₹149 →
                </button>
                {checkoutNotice && (
                  <p
                    role="status"
                    className="rounded-md border border-rule bg-surface-lo px-3 py-2 text-center text-xs text-muted"
                  >
                    {checkoutNotice}
                  </p>
                )}
              </div>
            )}

            <p className="mt-4 text-center text-xs text-muted">
              Easy exercises &amp; White belt stay free forever.
            </p>
          </div>
        </section>

        {/* What's included grid */}
        <section className="mt-16 border-t border-rule pt-12 sm:mt-20">
          <p className={`${micro} text-vermilion`}>Included with your pass</p>
          <h2 className="mt-2 font-serif text-3xl tracking-[-.045em] sm:text-4xl">
            Everything built for serious React engineers.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((item) => (
              <article
                key={item.title}
                className="flex gap-4 rounded-xl border border-rule bg-sheet p-5 transition-colors hover:border-vermilion/45"
              >
                <span
                  lang="ja"
                  className="grid size-11 shrink-0 place-items-center rounded-sm border border-rule bg-surface-mid font-jp text-lg font-semibold text-vermilion"
                >
                  {item.kanji}
                </span>
                <div>
                  <h3 className="font-serif text-xl tracking-[-.03em] text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted">{item.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
