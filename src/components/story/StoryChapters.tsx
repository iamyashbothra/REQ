import { useState } from "react";
import { motion, AnimatePresence, useIsPresent } from "motion/react";
import { EngineerMindSketch, TutorialLoopSketch } from "./StorySketches";

const micro = "font-mono text-[11px] font-medium tracking-[.16em] uppercase";

type Lens = "tutorial" | "engineer";

const MOBILE_LENSES = {
  tutorial: {
    eyebrow: "Without a mental model",
    title: "The copy-and-hope loop",
    steps: ["Watch", "Copy", "Forget", "Re-search"],
    points: [
      "Remembers hook syntax for a day, forgets why it re-renders tomorrow.",
      "Gets stuck the moment requirements drift outside the video.",
      "Freezes when an interviewer asks “what happens inside Fiber?”",
    ],
    caption: "“Ten hours of watching gives you familiarity. Familiarity evaporates the second you hit a bug nobody recorded.”",
  },
  engineer: {
    eyebrow: "The React Dojo transformation",
    title: "Thinking from first principles",
    steps: ["State", "Render", "Commit"],
    points: [
      "Sees each render as a snapshot and understands how React reconciles the tree.",
      "Debugs stale closures, batching, and race conditions from logic.",
      "Explains trade-offs clearly under pressure.",
    ],
    caption: "“One concept understood from the inside replaces a hundred tutorials memorized from the outside.”",
  },
} as const;

function AshText({ text, tone = "ink" }: { text: string; tone?: "ink" | "muted" | "accent" }) {
  return (
    <span className={`mobile-ash-text mobile-ash-text--${tone}`}>
      {text}
      <span aria-hidden="true" className="mobile-ash-grain">{text}</span>
    </span>
  );
}

function MobileLensPanel({ lens, animate }: { lens: Lens; animate: boolean }) {
  const present = useIsPresent();
  const content = MOBILE_LENSES[lens];
  return (
    <motion.div
      className={`mobile-ash-panel ${present ? (animate ? "is-entering" : "") : "is-leaving"}`}
      exit={{ opacity: [1, 1] }}
      transition={{ duration: 0.22 }}
    >
      <p className={micro}><AshText text={content.eyebrow} tone="accent" /></p>
      <h3 className="mt-2 font-serif text-2xl leading-tight tracking-[-.04em]">
        <AshText text={content.title} />
      </h3>
      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase">
        {content.steps.map((step, index) => (
          <span key={step} className="inline-flex items-center gap-2">
            {index > 0 && <span aria-hidden="true" className="text-muted">→</span>}
            <AshText text={step} tone="muted" />
          </span>
        ))}
      </p>
      <ul className="mt-5 space-y-3 text-sm leading-6">
        {content.points.map((point) => (
          <li key={point} className="flex gap-2.5">
            <span aria-hidden="true" className="shrink-0 text-vermilion">{lens === "tutorial" ? "×" : "→"}</span>
            <AshText text={point} tone="muted" />
          </li>
        ))}
      </ul>
      <p className="mt-5 border-l-2 border-vermilion/60 pl-4 font-serif text-base italic leading-relaxed">
        <AshText text={content.caption} />
      </p>
    </motion.div>
  );
}

/**
 * Chapter I: The Tutorial Trap vs. The Engineer's Mind
 * An interactive editorial juxtaposition showing why passive watching stalls
 * and how deep conceptual models unlock real engineering independence.
 */
export function ChapterTransformation() {
  const [lens, setLens] = useState<Lens>(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
      ? "tutorial"
      : "engineer",
  );
  const [hasSwitched, setHasSwitched] = useState(false);

  function selectLens(next: Lens) {
    if (next !== lens) {
      setHasSwitched(true);
      setLens(next);
    }
  }


  return (
    <section
      id="story-trap"
      className="relative mx-auto w-full max-w-[1280px] px-4 py-14 sm:px-9 sm:py-28 lg:px-14"
    >
      <div className="mb-10 max-w-2xl sm:mb-14">
        <p className={`${micro} flex items-center gap-3 text-vermilion`}>
          <span className="h-px w-7 bg-vermilion" /> Chapter I · 幻 The Illusion
        </p>
        <h2 className="mt-4 font-serif text-[clamp(2.05rem,5.4vw,4.6rem)] leading-[0.98] tracking-[-.055em] text-ink">
          Following tutorials feels like progress.{" "}
          <em className="font-medium text-vermilion">Until the blank screen appears.</em>
        </h2>
        <p className="mt-5 max-w-xl text-sm leading-7 text-muted sm:mt-6 sm:text-base">
          Most developers are taught to reproduce someone else&apos;s keystrokes. React Dojo was
          built to end that cycle — trading borrowed recipes for an independent mental model.
        </p>

        {/* Interactive lens toggle */}
        <div
          role="tablist"
          aria-label="Compare learning approaches"
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === "Home" ? "tutorial" : event.key === "End" ? "engineer" :
              lens === "tutorial" ? "engineer" : "tutorial";
            selectLens(next);
            event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next === "tutorial" ? 0 : 1]?.focus();
          }}
          className="comparison-tabs mt-6 inline-flex max-w-full rounded-full border border-rule bg-surface-lo p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lens === "tutorial"}
            onClick={() => selectLens("tutorial")}
            className={`min-h-9 rounded-full px-4 text-xs font-bold tracking-[.06em] uppercase transition-colors ${
              lens === "tutorial"
                ? "bg-sheet text-ink shadow-sm max-md:bg-transparent max-md:shadow-none max-md:text-vermilion"
                : "text-muted hover:text-ink"
            }`}
          >
            Passive Tutorial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lens === "engineer"}
            onClick={() => selectLens("engineer")}
            className={`min-h-9 rounded-full px-4 text-xs font-bold tracking-[.06em] uppercase transition-colors ${
              lens === "engineer"
                ? "bg-vermilion-solid text-on-accent shadow-sm max-md:bg-transparent max-md:text-vermilion max-md:shadow-none"
                : "text-muted hover:text-ink"
            }`}
          >
            Engineer&apos;s Mind
          </button>
        </div>
      </div>

      <div className="comparison-mobile border-t border-rule pt-6 md:hidden" role="tabpanel" aria-label={lens === "tutorial" ? "Passive Tutorial" : "Engineer's Mind"}>
        <AnimatePresence mode="wait" initial={false}>
          <MobileLensPanel key={lens} lens={lens} animate={hasSwitched} />
        </AnimatePresence>
      </div>

      {/* Desktop comparison keeps both views visible. */}
      <div className="hidden gap-8 border-t border-rule pt-10 md:grid lg:grid-cols-2 lg:gap-12">
        {/* Left: Passive Loop */}
        <div
          onClick={() => setLens("tutorial")}
          className={`group cursor-pointer border-l-2 pl-5 transition-all duration-500 sm:pl-7 ${
            lens === "tutorial"
              ? "border-ink opacity-100 max-sm:border-vermilion"
              : "border-rule opacity-55 hover:opacity-80"
          }`}
        >
          <p
            className={`${micro} transition-colors max-sm:duration-500 ${
              lens === "tutorial" ? "text-vermilion" : "text-muted"
            }`}
          >
            Without a mental model
          </p>
          <h3
            className={`mt-2 font-serif text-2xl tracking-[-.04em] transition-colors max-sm:duration-500 sm:text-3xl ${
              lens === "tutorial" ? "text-vermilion" : "text-ink"
            }`}
          >
            The copy-and-hope loop
          </h3>
          <div className="my-6">
            <TutorialLoopSketch active={lens === "tutorial"} />
          </div>
          <ul
            className={`space-y-2.5 text-sm leading-6 transition-colors max-sm:duration-500 ${
              lens === "tutorial" ? "text-ink/90" : "text-muted"
            }`}
          >
            <li className="flex gap-2.5">
              <span className="font-mono text-xs opacity-60">×</span>
              <span>Remembers hook syntax for a day, forgets why it re-renders tomorrow.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="font-mono text-xs opacity-60">×</span>
              <span>Gets stuck the moment requirements drift outside the video.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="font-mono text-xs opacity-60">×</span>
              <span>Freezes when an interviewer asks &ldquo;what happens inside Fiber?&rdquo;</span>
            </li>
          </ul>
        </div>

        {/* Right: Engineer's Mind */}
        <div
          onClick={() => setLens("engineer")}
          className={`group cursor-pointer border-l-2 pl-5 transition-all duration-500 sm:pl-7 ${
            lens === "engineer"
              ? "border-vermilion opacity-100"
              : "border-rule opacity-55 hover:opacity-80"
          }`}
        >
          <p
            className={`${micro} transition-colors max-sm:duration-500 ${
              lens === "engineer" ? "text-vermilion" : "text-muted"
            }`}
          >
            The React Dojo transformation
          </p>
          <h3
            className={`mt-2 font-serif text-2xl tracking-[-.04em] transition-colors max-sm:duration-500 sm:text-3xl ${
              lens === "engineer" ? "text-vermilion" : "text-ink"
            }`}
          >
            Thinking from first principles
          </h3>
          <div className="my-6">
            <EngineerMindSketch active={lens === "engineer"} />
          </div>
          <ul
            className={`space-y-2.5 text-sm leading-6 transition-colors max-sm:duration-500 ${
              lens === "engineer" ? "text-ink/90" : "text-muted"
            }`}
          >
            <li className="flex gap-2.5">
              <span className="font-mono text-xs font-bold text-vermilion">→</span>
              <span>Sees every component as a pure snapshot tied to a predictable Fiber tree.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="font-mono text-xs font-bold text-vermilion">→</span>
              <span>Debugs stale closures, batching, and race conditions calmly from logic.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="font-mono text-xs font-bold text-vermilion">→</span>
              <span>Explains trade-offs clearly under pressure — like a senior engineer.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Animated editorial caption */}
      <AnimatePresence mode="wait">
        <motion.p
          key={lens}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28 }}
          className="mt-10 hidden max-w-2xl border-l-2 border-vermilion/60 pl-4 font-serif text-lg italic text-ink/85 md:block sm:mt-12 sm:text-xl"
        >
          {lens === "tutorial"
            ? "“Ten hours of watching gives you familiarity. Familiarity evaporates the second you hit a bug nobody recorded.”"
            : "“One concept understood from the inside replaces a hundred tutorials memorized from the outside.”"}
        </motion.p>
      </AnimatePresence>
    </section>
  );
}

const DEPTH_DATA = {
  quick: {
    kanji: "速",
    eyebrow: "Quick Understanding",
    title: "Grasp the idea in one breath.",
    note: "Plain-English intuition + real-life analogy before heavy internals.",
    code: `// Functional updater reads the *latest* queued value
setCount((prev) => prev + 1);`,
    insight:
      "Think of a restaurant kitchen ticket rail. Instead of reading the old board on the wall three times, each update modifies the *latest* ticket waiting in line.",
  },
  deep: {
    kanji: "深",
    eyebrow: "Deep Learning",
    title: "Open the engine inside Fiber.",
    note: "Internals, batching semantics, edge cases, and production trade-offs.",
    code: `// React stores a linked update queue on the hook fiber:
// queue: (0 => 1) -> (1 => 2) -> (2 => 3)
// Object.is(prev, next) decides whether to bail out.`,
    insight:
      "State is a snapshot per render. While rendering, React processes queued updates and passes each updater the pending value. The commit applies the resulting UI changes.",
  },
  interview: {
    kanji: "試",
    eyebrow: "Interview Mode",
    title: "Speak with senior precision.",
    note: "Structured answers with the exact technical signals interviewers listen for.",
    code: `// Key signals:
// • Automatic batching  • Render snapshot closure
// • Circular update queue • Functional updater purity`,
    insight:
      "“Because React batches state updates within the same event handler, calling setCount(count + 1) repeatedly reads the same stale render snapshot. Passing an updater function queues pure transformations against the pending state.”",
  },
} as const;

type DepthKey = keyof typeof DEPTH_DATA;

/**
 * Chapter II: One Concept, Three Ways In
 * Visually demonstrates Quick / Deep / Interview depth layers on a live concept.
 */
export function ChapterDepthLayers() {
  const [depth, setDepth] = useState<DepthKey>("deep");
  const current = DEPTH_DATA[depth];

  return (
    <section
      id="story-depth"
      className="relative mx-auto w-full max-w-[1280px] border-t border-rule px-4 py-16 sm:px-9 sm:py-28 lg:px-14"
    >
      <div className="grid min-w-0 gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-16">
        <div className="min-w-0">
          <p className={`${micro} flex items-center gap-3 text-vermilion`}>
            <span className="h-px w-7 bg-vermilion" /> Chapter II · 深 Depth
          </p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,4.2rem)] leading-[0.98] tracking-[-.055em] text-ink">
            One concept.
            <br />
            <em className="font-medium text-vermilion">Three depths of mastery.</em>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-muted sm:text-base">
            Every lesson inside React Dojo adapts to what you need right now — from a two-minute
            mental model to Fiber internals and senior interview articulation, in English or
            Hinglish.
          </p>

          {/* Depth selector — vertical editorial index */}
          <div className="mt-8 divide-y divide-rule border-y border-rule" role="tablist">
            {(["quick", "deep", "interview"] as DepthKey[]).map((key, idx) => {
              const item = DEPTH_DATA[key];
              const active = depth === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDepth(key)}
                  className="group flex w-full items-center gap-4 py-4 text-left transition-colors"
                >
                  <span
                    lang="ja"
                    className={`grid size-9 shrink-0 place-items-center rounded-sm border font-jp text-sm font-semibold transition-colors ${
                      active
                        ? "border-vermilion bg-vermilion-solid text-on-accent"
                        : "border-rule bg-surface-lo text-muted group-hover:border-vermilion group-hover:text-vermilion"
                    }`}
                  >
                    {item.kanji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block font-serif text-lg tracking-[-.02em] sm:text-xl ${
                        active ? "text-vermilion" : "text-ink group-hover:text-vermilion"
                      }`}
                    >
                      0{idx + 1}. {item.eyebrow}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">{item.note}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Layered floating paper plate */}
        <div className="relative min-w-0">
          {/* Background offset parchment sheets for tactile depth */}
          <div
            aria-hidden="true"
            className="absolute -right-2 -bottom-2 left-3 top-3 hidden rounded-xl border border-rule bg-surface-lo sm:block"
          />
          <div className="relative overflow-hidden rounded-xl border border-rule bg-sheet p-5 shadow-lg sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={depth}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`${micro} text-vermilion`}>{current.eyebrow}</span>
                  <span lang="ja" className="font-jp text-2xl text-vermilion/40">
                    {current.kanji}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-2xl tracking-[-.04em] text-ink sm:text-3xl">
                  {current.title}
                </h3>
                <pre className="mt-5 max-w-full overflow-x-auto rounded-md border border-[#3a423a] bg-[#1f241f] p-4 font-mono text-[12px] leading-relaxed text-[#f5e8cb] sm:text-[13px]">
                  <code>{current.code}</code>
                </pre>
                <p className="mt-5 border-l-2 border-vermilion pl-4 text-sm leading-7 text-ink/90 sm:text-[15px]">
                  {current.insight}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
