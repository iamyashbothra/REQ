import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { MotionValue } from "motion/react";
import { getStageLessonCount, stages, TOTAL_LESSONS, TOTAL_TOPICS } from "../../curriculum";
import { EnsoSeal } from "./StorySketches";

const micro = "font-mono text-[11px] font-medium tracking-[.16em] uppercase";

/**
 * Chapter III: Real Code, Not Toys
 * A miniature interactive bug-fix right inside the documentary so visitors
 * experience learning-by-doing before they even create an account.
 */
export function ChapterLiveLab() {
  const [mode, setMode] = useState<"buggy" | "fixed">("buggy");
  const [count, setCount] = useState(0);
  const [queueTrace, setQueueTrace] = useState<string[]>([]);
  const [lastDelta, setLastDelta] = useState<number | null>(null);

  function runBurst() {
    if (mode === "buggy") {
      const snapshot = count;
      const next = snapshot + 1;
      setCount(next);
      setLastDelta(1);
      setQueueTrace([
        `1. setCount(${snapshot} + 1) → queued ${snapshot + 1}`,
        `2. setCount(${snapshot} + 1) → queued ${snapshot + 1} (same snapshot!)`,
        `3. setCount(${snapshot} + 1) → queued ${snapshot + 1} (overwrites previous)`,
        `Commit → count becomes ${next} (expected ${snapshot + 3})`,
      ]);
    } else {
      const start = count;
      const next = start + 3;
      setCount(next);
      setLastDelta(3);
      setQueueTrace([
        `1. setCount(c => c + 1) → ${start} → ${start + 1}`,
        `2. setCount(c => c + 1) → ${start + 1} → ${start + 2}`,
        `3. setCount(c => c + 1) → ${start + 2} → ${start + 3}`,
        `Commit → count becomes ${next} (+3 exact)`,
      ]);
    }
  }

  return (
    <section
      id="story-practice"
      className="relative mx-auto w-full max-w-[1280px] border-t border-rule pr-4 pl-8 py-16 sm:px-9 sm:py-28 lg:px-14"
    >
      <div className="mb-10 max-w-2xl">
        <p className={`${micro} flex items-center gap-3 text-vermilion`}>
          <span className="h-px w-7 bg-vermilion" /> Chapter III · 技 Practice
        </p>
        <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,4.2rem)] leading-[0.98] tracking-[-.055em] text-ink">
          Don&apos;t just nod at code.{" "}
          <em className="font-medium text-vermilion">Break it and prove it.</em>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-base">
          Try this classic React 19 batching bug right here. Run the buggy version, then switch to
          the functional updater and watch how Fiber&apos;s update queue behaves.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-stretch">
        {/* Mini interactive code editor */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-[#3a423a] bg-[#1f241f]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a423a] bg-[#181c18] px-4 py-2.5">
            <span className="font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-[#e8ae7d]">
              AddThree.tsx
            </span>
            <div className="inline-flex rounded-sm border border-[#4c564c] bg-[#131713] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMode("buggy");
                  setLastDelta(null);
                  setQueueTrace([]);
                }}
                className={`rounded-sm px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[.08em] transition-colors ${
                  mode === "buggy"
                    ? "bg-[#a03224] text-[#fff8ee]"
                    : "text-[#9eb09b] hover:text-[#f5e8cb]"
                }`}
              >
                Buggy
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("fixed");
                  setLastDelta(null);
                  setQueueTrace([]);
                }}
                className={`rounded-sm px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[.08em] transition-colors ${
                  mode === "fixed"
                    ? "bg-[#3d5f53] text-[#f5e8cb]"
                    : "text-[#9eb09b] hover:text-[#f5e8cb]"
                }`}
              >
                Apply Fix
              </button>
            </div>
          </div>

          <pre className="flex-1 overflow-x-auto p-5 font-mono text-[12px] leading-7 text-[#f5e8cb] sm:text-[13px]">
            <code>
              {`function handleAddThree() {\n`}
              {mode === "buggy" ? (
                <span className="block rounded-sm bg-[#a03224]/25 px-2 text-[#f7b2a4]">
                  {`  setCount(count + 1); // stale snapshot\n  setCount(count + 1); // same snapshot\n  setCount(count + 1); // overwrites`}
                </span>
              ) : (
                <span className="block rounded-sm bg-[#3d5f53]/30 px-2 text-[#b7e4c7]">
                  {`  setCount((c) => c + 1); // queued fn\n  setCount((c) => c + 1); // reads pending\n  setCount((c) => c + 1); // reads pending`}
                </span>
              )}
              {`}`}
            </code>
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3a423a] bg-[#181c18] px-4 py-3">
            <span className="font-mono text-[11px] text-[#9eb09b]">
              Expected on click: <strong className="text-[#f5e8cb]">+3</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCount(0);
                  setLastDelta(null);
                  setQueueTrace([]);
                }}
                className="min-h-9 rounded-sm border border-[#4c564c] px-3 font-mono text-[10px] font-semibold uppercase tracking-[.1em] text-[#c7bc9f] hover:border-[#e8ae7d] hover:text-[#e8ae7d]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={runBurst}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-sm bg-vermilion-solid px-4 font-mono text-[11px] font-bold uppercase tracking-[.08em] text-on-accent transition-colors hover:bg-deep-red"
              >
                ▶ Run handleAddThree()
              </button>
            </div>
          </div>
        </div>

        {/* Live Fiber update queue readout */}
        <div className="flex flex-col rounded-xl border border-rule bg-sheet p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3 border-b border-rule pb-4">
            <div>
              <p className={`${micro} text-muted`}>Live state</p>
              <p className="mt-1 font-serif text-4xl tracking-tight text-ink tabular-nums">
                {count}
              </p>
            </div>
            {lastDelta !== null && (
              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
                  lastDelta === 3
                    ? "border-positive-soft/40 bg-positive-soft/12 text-positive"
                    : "border-vermilion/40 bg-vermilion/12 text-vermilion"
                }`}
              >
                {lastDelta === 3 ? "+3 · Fixed" : "+1 · Stale bug"}
              </span>
            )}
          </div>

          <div className="mt-4 flex-1">
            <p className={`${micro} mb-2 text-vermilion`}>Fiber update queue trace</p>
            {queueTrace.length === 0 ? (
              <p className="text-xs leading-6 text-muted">
                Click <strong className="text-ink">Run handleAddThree()</strong> to inspect each
                queued state transition live.
              </p>
            ) : (
              <ol className="space-y-2">
                {queueTrace.map((line, i) => (
                  <motion.li
                    key={`${count}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className={`rounded-sm border px-3 py-2 font-mono text-[11px] leading-relaxed ${
                      i === queueTrace.length - 1
                        ? lastDelta === 3
                          ? "border-positive-soft/40 bg-tint-sage text-positive"
                          : "border-vermilion/40 bg-tint-rose text-vermilion"
                        : "border-rule bg-paper text-ink/90"
                    }`}
                  >
                    {line}
                  </motion.li>
                ))}
              </ol>
            )}
          </div>

          <p className="mt-4 border-t border-rule pt-3 text-xs text-muted">
            Inside React Dojo: 270 coding drills, a live TSX compiler with 0–100 scoring, and
            full runnable dry-run solutions.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * Chapter IV: The Six-Belt Ascent
 * An editorial diagonal ridge path inspired by Mount Fuji instead of a generic card grid.
 */
export function ChapterAscent() {
  const [selected, setSelected] = useState(0);
  const activeStage = stages[selected];

  return (
    <section
      id="story-ascent"
      className="relative border-y border-rule bg-surface-lo/80 py-20 sm:py-28"
    >
      <div className="mx-auto w-full max-w-[1280px] pr-4 pl-8 sm:px-9 lg:px-14">
        <div className="max-w-2xl">
          <p className={`${micro} flex items-center gap-3 text-vermilion`}>
            <span className="h-px w-7 bg-vermilion" /> Chapter IV · 道 The Ascent
          </p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,4.2rem)] leading-[0.98] tracking-[-.055em] text-ink">
            Six belts. {TOTAL_LESSONS} lessons.{" "}
            <em className="font-medium text-vermilion">No skipped rungs.</em>
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-base">
            Progress from your first JSX element through hooks, rendering internals, React 19
            actions, TypeScript, testing, and production architecture across {TOTAL_TOPICS} focused
            topics.
          </p>
        </div>

        {/* Diagonal ascending ridge */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          {stages.map((stage, i) => {
            const active = selected === i;
            const elevationPx = i * 18;
            return (
              <motion.button
                key={stage.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(i)}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
                style={{ marginBottom: undefined }}
                className={`group relative flex flex-col items-start rounded-lg border p-4 text-left transition-all ${
                  active
                    ? "border-vermilion bg-sheet shadow-lg"
                    : "border-rule bg-paper/85 hover:border-vermilion/50 hover:bg-sheet"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="mb-3 hidden w-full rounded-t-sm lg:block"
                  style={{ height: `${elevationPx}px` }}
                />
                <span
                  className="grid size-10 place-items-center rounded-sm border border-ink/20 font-jp text-lg font-semibold shadow-sm"
                  style={{
                    backgroundColor: stage.beltColor,
                    color: i === 0 ? "#232823" : "#fff",
                  }}
                >
                  {stage.kanji}
                </span>
                <span className="mt-3 font-mono text-[10px] tracking-[.12em] uppercase text-muted">
                  Stage 0{i + 1} · {stage.beltName}
                </span>
                <span className="mt-1 font-serif text-lg leading-snug tracking-[-.02em] text-ink group-hover:text-vermilion">
                  {stage.shortName}
                </span>
                <span className="mt-2 font-mono text-[10px] text-vermilion">
                  {getStageLessonCount(stage)} lessons
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Selected belt editorial detail */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStage.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28 }}
            className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rule bg-sheet p-5 sm:p-7"
          >
            <div className="max-w-2xl">
              <p className={`${micro} text-vermilion`}>
                {activeStage.levelLabel} · {activeStage.beltName} Belt
              </p>
              <h3 className="mt-1.5 font-serif text-2xl tracking-[-.04em] text-ink sm:text-3xl">
                {activeStage.name}
              </h3>
              <p className="mt-2 text-sm leading-7 text-muted">{activeStage.intro}</p>
            </div>
            <div className="flex gap-6 border-t border-rule pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
              <div>
                <p className="font-serif text-3xl text-ink">{activeStage.topics.length}</p>
                <p className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">
                  Topics
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl text-vermilion">
                  {getStageLessonCount(activeStage)}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">
                  Lessons
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/**
 * Chapter V: The Quiet Craft
 * Contrasts surface-level tutorial answers against senior engineering clarity.
 */
export function ChapterCraft() {
  return (
    <section
      id="story-craft"
      className="relative mx-auto w-full max-w-[1280px] pr-4 pl-8 py-16 sm:px-9 sm:py-28 lg:px-14"
    >
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <div>
          <p className={`${micro} flex items-center gap-3 text-vermilion`}>
            <span className="h-px w-7 bg-vermilion" /> Chapter V · 心 The Craft
          </p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,4.1rem)] leading-[0.98] tracking-[-.055em] text-ink">
            When the room gets quiet,{" "}
            <em className="font-medium text-vermilion">depth speaks.</em>
          </h2>
          <p className="mt-5 text-sm leading-7 text-muted sm:text-base">
            Every stage requires mastery checks before advancing. You never earn XP by pressing
            play — you earn it by answering real engineering questions and proving your reasoning.
          </p>
        </div>

        <div className="space-y-5">
          {/* Crossed-out surface answer */}
          <div className="rounded-lg border border-rule bg-surface-lo/70 p-5 opacity-75">
            <p className={`${micro} text-muted`}>Tutorial-dependent answer</p>
            <p className="mt-2 font-serif text-lg line-through decoration-vermilion/55 decoration-1 text-muted">
              &ldquo;I use useEffect whenever a value changes and put useMemo everywhere so React
              is faster.&rdquo;
            </p>
          </div>

          {/* Crisp senior answer */}
          <div className="rounded-lg border border-vermilion/40 bg-sheet p-5 shadow-md sm:p-6">
            <p className={`${micro} text-vermilion`}>React Dojo engineer answer</p>
            <p className="mt-2 font-serif text-lg leading-relaxed text-ink sm:text-xl">
              &ldquo;Derived state belongs directly in{" "}
              <mark className="rounded-[2px] bg-vermilion/15 px-1 text-keyword">render</mark>, not{" "}
              <code className="rounded-[2px] bg-inline-code px-1.5 font-mono text-[0.85em]">
                useEffect
              </code>
              . Effects synchronize with external systems. And I only reach for{" "}
              <mark className="rounded-[2px] bg-vermilion/15 px-1 text-keyword">memoization</mark>{" "}
              after profiling proves a real bottleneck or referential identity is required.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Epilogue: The Ink Gate — final synthesis & smooth cinematic transition into Auth.
 */
export function ChapterEpilogue({
  progress,
  onEnter,
}: {
  progress: MotionValue<number>;
  onEnter: () => void;
}) {
  return (
    <section
      id="story-gate"
      className="relative border-t border-rule bg-obsidian py-20 text-on-obsidian sm:py-28"
    >
      <div className="mx-auto w-full max-w-[1060px] px-4 text-center sm:px-9">
        <p className={`${micro} text-[#e9a47d]`}>Epilogue · 門 The Gate</p>

        <div className="mt-6">
          <EnsoSeal progress={progress} />
        </div>

        <h2 className="mt-6 font-serif text-[clamp(2.25rem,6.5vw,5.4rem)] leading-[0.94] font-medium tracking-[-.065em] text-on-obsidian">
          Stop collecting tutorials.
          <br />
          <em className="font-medium text-[#e9a47d]">Start becoming an engineer.</em>
        </h2>

        {/* 4 clear documentary takeaways */}
        <div className="mx-auto mt-10 grid max-w-3xl gap-6 border-y border-obsidian-rule py-7 text-left sm:grid-cols-2">
          {[
            ["01 · Why we exist", "To turn passive watchers into independent builders who understand the machine."],
            ["02 · Why we're different", "No video binges. Every concept unfolds into Quick, Deep, Interview, and live proof."],
            ["03 · What you'll gain", `${TOTAL_LESSONS} deep lessons, 270 coding drills, React 19 internals, and real fluency.`],
            ["04 · Why you'll stand apart", "Mastery quizzes and dry-run thinking train instincts tutorials never build."],
          ].map(([title, body]) => (
            <div key={title}>
              <p className="font-mono text-[10px] font-semibold tracking-[.14em] uppercase text-[#e9a47d]">
                {title}
              </p>
              <p className="mt-1.5 text-sm leading-6 text-obsidian-muted">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-4">
          <button
            type="button"
            onClick={onEnter}
            className="group inline-flex min-h-14 w-full max-w-xs items-center justify-center gap-4 rounded-sm bg-vermilion-solid px-8 text-sm font-bold text-on-accent shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-deep-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e9a47d]"
          >
            Begin your journey
            <svg
              aria-hidden="true"
              width={17}
              height={17}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-hover:translate-x-1"
            >
              <path d="M3 12h17m-6-6 6 6-6 6" />
            </svg>
          </button>
          <p className="font-mono text-[10px] tracking-[.14em] uppercase text-obsidian-muted">
            White belt is free · Continue with email or Google
          </p>
        </div>
      </div>
    </section>
  );
}
