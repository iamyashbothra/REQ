import { useEffect, useRef, useState } from "react";
import { flatLessons, lessonById, stages, TOTAL_LESSONS, XP_PER_LESSON } from "../curriculum";
import { getLessonExtension } from "../curriculum/extensions";
import {
  getCumulativeUnlockXP,
  getStageProgress,
  isStageUnlocked,
  STAGE_UNLOCK_PERCENT,
} from "../curriculum/unlock";
import type { FlatLesson } from "../curriculum/types";
import CodeBlock from "./CodeBlock";
import FieldCheck from "./FieldCheck";
import InteractiveLab from "./InteractiveLabs";
import LessonQuiz from "./LessonQuiz";
import RichText from "./RichText";
import { useScrollFocus } from "./ScrollFocus";

const shell = "mx-auto w-full max-w-[1392px] px-4 sm:px-9 lg:px-[4.25rem]";
const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";
const cta =
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red";
const outline =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-rule bg-sheet px-4 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion";
const pad = (n: number) => String(n).padStart(2, "0");

export type DepthMode = "quick" | "deep" | "interview";
export type LanguageMode = "en" | "hi";

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
    back: <path d="M21 12H4m6-6-6 6 6 6" />,
    check: <path d="m5 12 4 4 10-10" />,
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z" />,
    bookmarkFilled: <path d="M6 4h12v17l-6-4-6 4Z" fill="currentColor" />,
    external: <path d="M14 5h5v5m0-5-9 9M19 14v5H5V5h5" />,
    down: <path d="m6 9 6 6 6-6" />,
    lock: (
      <>
        <rect x="5" y="11" width="14" height="10" rx="1.5" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </>
    ),
    lang: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {paths[name]}
    </svg>
  );
}

function ReadingNavigation({
  sections,
  progress,
  activeSection,
  onSelect,
  compact = false,
}: {
  sections: { id: string; label: string }[];
  progress: number;
  activeSection: string;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const sectionLinks = (
    <nav aria-label="On this page" className="grid gap-1">
      {sections.map((section, index) => (
        <button
          key={section.id}
          type="button"
          aria-current={activeSection === section.id ? "location" : undefined}
          onClick={() => onSelect(section.id)}
          className={`flex min-h-9 items-center gap-2 rounded-md px-2.5 text-left text-xs transition-colors ${
            activeSection === section.id
              ? "bg-vermilion/10 font-semibold text-vermilion"
              : "text-muted hover:bg-paper hover:text-ink"
          }`}
        >
          <span className="font-mono text-[10px] opacity-70">{pad(index + 1)}</span>
          <span>{section.label}</span>
        </button>
      ))}
    </nav>
  );

  if (compact) {
    return (
      <details className="sticky top-[102px] z-20 mb-5 rounded-xl border border-rule bg-sheet/95 shadow-sm backdrop-blur lg:hidden landscape:top-[58px]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="text-sm font-bold text-ink">On this page</span>
          <span className="font-mono text-xs text-vermilion">{progress}% read</span>
        </summary>
        <div className="border-t border-rule px-3 py-3">
          <div
            className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-hi"
            role="progressbar"
            aria-label="Reading progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-vermilion-solid transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          {sectionLinks}
        </div>
      </details>
    );
  }

  return (
    <div className="border border-rule bg-sheet p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className={`${micro} text-vermilion`}>Reading progress</p>
        <span className="font-mono text-xs text-muted">{progress}%</span>
      </div>
      <div
        className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-hi"
        role="progressbar"
        aria-label="Reading progress"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-vermilion-solid transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mb-2 text-sm font-bold text-ink">On this page</p>
      <div className="max-h-64 overflow-y-auto">{sectionLinks}</div>
    </div>
  );
}

export default function LessonView({
  entry,
  completed,
  bookmarked,
  depth,
  language,
  unlockAll = false,
  onDepthChange,
  onLanguageChange,
  onToggleComplete,
  onToggleBookmark,
  onOpenLesson,
  onBackToCurriculum,
}: {
  entry: FlatLesson;
  completed: Set<string>;
  bookmarked: Set<string>;
  depth: DepthMode;
  language: LanguageMode;
  unlockAll?: boolean;
  onDepthChange: (mode: DepthMode) => void;
  onLanguageChange: (mode: LanguageMode) => void;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenLesson: (id: string) => void;
  onBackToCurriculum: (stageIndex?: number) => void;
}) {
  const { lesson, topic, stage, stageIndex, globalIndex } = entry;
  const deepExamples = [lesson.quick.example, ...lesson.deep.examples].filter(
    (example, index, all) => all.findIndex((item) => item.code === example.code) === index,
  );
  const ext = getLessonExtension(lesson.id);
  const isHi = language === "hi" && Boolean(ext);
  const isDone = completed.has(lesson.id);
  const isSaved = bookmarked.has(lesson.id);
  const prev = globalIndex > 0 ? flatLessons[globalIndex - 1] : null;
  const next = globalIndex < flatLessons.length - 1 ? flatLessons[globalIndex + 1] : null;
  const nextUnlocked = next ? unlockAll || isStageUnlocked(next.stageIndex, completed) : true;
  const currentStageProgress = getStageProgress(stageIndex, completed);
  const nextStageXP = next ? getCumulativeUnlockXP(next.stageIndex, completed) : null;
  const [notice, setNotice] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const [activeReadingSection, setActiveReadingSection] = useState("reading-overview");
  const articleRef = useRef<HTMLElement>(null);

  // Scroll-linked reading spotlight: dims blocks above/below & lights active reading area
  useScrollFocus(articleRef, [lesson.id, depth, language]);

  useEffect(() => {
    setNotice("");
  }, [lesson.id]);

  useEffect(() => {
    if (depth !== "deep") return;
    const article = articleRef.current;
    if (!article) return;

    const sections = Array.from(article.querySelectorAll<HTMLElement>("[data-reading-section]"));
    let frame = 0;
    const updateReadingPosition = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const articleTop = window.scrollY + article.getBoundingClientRect().top;
        const scrollableDistance = Math.max(1, article.scrollHeight - window.innerHeight);
        const progress = Math.round(
          Math.max(0, Math.min(1, (window.scrollY - articleTop) / scrollableDistance)) * 100,
        );
        setReadingProgress((current) => (current === progress ? current : progress));

        const activeSection =
          sections.filter((section) => section.getBoundingClientRect().top <= 190).at(-1)?.id ??
          sections[0]?.id;
        if (activeSection) {
          setActiveReadingSection((current) =>
            current === activeSection ? current : activeSection,
          );
        }
      });
    };

    updateReadingPosition();
    window.addEventListener("scroll", updateReadingPosition, { passive: true });
    window.addEventListener("resize", updateReadingPosition);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateReadingPosition);
      window.removeEventListener("resize", updateReadingPosition);
    };
  }, [depth, lesson.id]);

  // Called when user passes the quiz (or when un-marking complete, which needs no quiz).
  const commitComplete = () => {
    const willComplete = !isDone;
    const completedAfter = new Set(completed);
    if (willComplete) completedAfter.add(lesson.id);
    const stageUnlockedNow =
      willComplete &&
      stageIndex < stages.length - 1 &&
      !isStageUnlocked(stageIndex + 1, completed) &&
      isStageUnlocked(stageIndex + 1, completedAfter);

    onToggleComplete(lesson.id);
    if (willComplete) {
      setNotice(
        stageUnlockedNow
          ? copy(
              `+${XP_PER_LESSON} XP earned · ${stages[stageIndex + 1].shortName} is now unlocked.`,
              `+${XP_PER_LESSON} XP mile · ${stages[stageIndex + 1].shortName} ab khul gaya.`,
            )
          : copy(
              `+${XP_PER_LESSON} XP earned · Lesson marked complete.`,
              `+${XP_PER_LESSON} XP mile · Lesson poora hua.`,
            ),
      );
    } else {
      setNotice(copy("Lesson moved back to in progress.", "Lesson phir se jaari hai."));
    }
  };

  const handleComplete = () => {
    if (isDone) {
      // Un-marking needs no quiz
      commitComplete();
      return;
    }
    const hasQuestions = lesson.deep.interviewQuestions.length > 0;
    // Always require passing the English MCQ quiz in every mode and language (including Hinglish)
    if (hasQuestions) {
      setQuizOpen(true);
    } else {
      commitComplete();
    }
  };

  const prereqEntries = (lesson.prerequisites ?? [])
    .map((id) => lessonById.get(id))
    .filter((item): item is FlatLesson => Boolean(item));

  const relatedEntries = (lesson.related ?? [])
    .map((id) => lessonById.get(id))
    .filter((item): item is FlatLesson => Boolean(item) && item!.lesson.id !== lesson.id);

  const progressPct = Math.round((completed.size / TOTAL_LESSONS) * 100);
  const copy = (english: string, hinglish: string) => (isHi ? hinglish : english);
  const codeCopyProps = isHi
    ? {
        copyLabel: "Copy",
        copiedLabel: "Copy ho gaya",
        copyAriaLabel: "Code clipboard par copy karein",
        copiedAriaLabel: "Code clipboard par copy ho gaya",
      }
    : {};
  const readingSections = [
    { id: "reading-overview", label: "Overview" },
    { id: "reading-internals", label: "How it works" },
    { id: "reading-examples", label: "Code examples" },
    { id: "reading-mistakes", label: "Common mistakes" },
    { id: "reading-practices", label: "Practices & real-world" },
    { id: "reading-performance", label: "Performance" },
    { id: "reading-when-to-use", label: "When to use it" },
    ...(lesson.deep.practiceScenarios?.length
      ? [{ id: "reading-scenarios", label: "Practice scenarios" }]
      : []),
    ...(lesson.deep.interviewQuestions.length
      ? [{ id: "reading-interview", label: "Interview questions" }]
      : []),
    ...(lesson.deep.insights.length
      ? [{ id: "reading-insights", label: "Engineering insights" }]
      : []),
    ...(ext?.realLife ? [{ id: "reading-real-life", label: "Real-life connection" }] : []),
  ];

  const jumpToReadingSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <main id="main" tabIndex={-1} className={`${shell} animate-enter pt-8 pb-16 sm:pt-11`}>
      {/* Breadcrumb */}
      <nav
        aria-label={copy("Breadcrumb", "Raasta")}
        className="mb-6 flex flex-wrap items-center gap-2 text-muted"
      >
        <button
          type="button"
          onClick={() => onBackToCurriculum(stageIndex)}
          className={`${micro} inline-flex items-center gap-1.5 text-vermilion hover:underline`}
        >
          <Icon name="back" size={14} /> {copy("Curriculum", "Pathyakram")}
        </button>
        <span aria-hidden="true" className="text-rule">
          /
        </span>
        <button
          type="button"
          onClick={() => onBackToCurriculum(stageIndex)}
          className={`${micro} hover:text-vermilion`}
        >
          {copy("Stage", "Charan")} {pad(stageIndex + 1)} · {stage.shortName}
        </button>
        <span aria-hidden="true" className="text-rule">
          /
        </span>
        <span className={micro}>{topic.title}</span>
      </nav>

      {/* Lesson Header */}
      <header className="relative overflow-hidden border-b border-rule pb-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[4%] bottom-[-55%] hidden aspect-square w-64 rounded-full border-[28px] border-vermilion/10 sm:block"
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className={`${micro} text-vermilion`}>
            {copy(stage.levelLabel, `Charan ${pad(stageIndex + 1)}`)} · {pad(globalIndex + 1)} /{" "}
            {TOTAL_LESSONS}
          </span>
          <span className="text-rule" aria-hidden="true">
            ·
          </span>
          <span className={`${micro} text-muted`}>
            {lesson.readTime} {copy("read", "padhne ka samay")}
          </span>
          <span className="text-rule" aria-hidden="true">
            ·
          </span>
          <span className={`${micro} text-muted`}>
            {isDone ? copy("Completed", "Poora hua") : `+${XP_PER_LESSON} XP`}
          </span>
        </div>
        <h1 className="mt-3 max-w-4xl font-serif text-[clamp(2rem,7.2vw,4.8rem)] leading-[.98] font-medium tracking-[-.065em] text-ink">
          {lesson.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          <RichText text={isHi && ext ? ext.hinglish.summary : lesson.summary} />
        </p>

        {/* Mode Switcher + Explain in Hinglish Toggle */}
        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            data-tour="lesson-modes"
            aria-label={copy("Explanation mode", "Samjhane ka tareeka")}
            className="no-scrollbar flex w-full flex-nowrap overflow-x-auto rounded-sm border border-rule bg-surface-lo p-1 sm:inline-flex sm:w-auto sm:flex-wrap"
          >
            <button
              type="button"
              role="tab"
              id="tab-quick"
              aria-selected={depth === "quick"}
              aria-controls="panel-lesson-content"
              onClick={() => onDepthChange("quick")}
              className={`min-h-10 shrink-0 rounded-sm px-3 text-xs font-bold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                depth === "quick"
                  ? "bg-sheet text-vermilion shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {copy("Quick Understanding", "Jaldi samjhein")}
            </button>
            <button
              type="button"
              role="tab"
              id="tab-deep"
              aria-selected={depth === "deep"}
              aria-controls="panel-lesson-content"
              onClick={() => onDepthChange("deep")}
              className={`min-h-10 shrink-0 rounded-sm px-3 text-xs font-bold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                depth === "deep"
                  ? "bg-sheet text-vermilion shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {copy("Deep Learning", "Gehrai se seekhein")}
            </button>
            <button
              type="button"
              role="tab"
              id="tab-interview"
              aria-selected={depth === "interview"}
              aria-controls="panel-lesson-content"
              onClick={() => onDepthChange("interview")}
              className={`min-h-10 shrink-0 rounded-sm px-3 text-xs font-bold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                depth === "interview"
                  ? "bg-sheet text-vermilion shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {copy("Interview Mode", "Interview ki taiyari")}
            </button>
          </div>

          {ext && (
            <button
              type="button"
              data-tour="lesson-lang"
              aria-pressed={isHi}
              onClick={() => {
                onLanguageChange(isHi ? "en" : "hi");
              }}
              className={`inline-flex min-h-11 items-center gap-2 rounded-sm border px-4 text-sm font-bold transition-colors ${
                isHi
                  ? "border-vermilion-solid bg-vermilion-solid text-on-accent hover:bg-deep-red"
                  : "border-rule bg-sheet text-ink hover:border-vermilion hover:text-vermilion"
              }`}
            >
              <Icon name="lang" size={16} />
              {isHi ? "English me dekhein" : "Hinglish me samjhein"}
            </button>
          )}
        </div>

        {isHi && (
          <div className="mt-3 space-y-1 border-l-2 border-vermilion bg-surface-mid px-3 py-2 text-ink">
            <p className="font-mono text-[11px] tracking-[.06em]">
              HINGLISH MODE · Code aur zaroori technical terms English me rahenge.
            </p>
            <p className="text-xs leading-relaxed">
              Is mode me available Hinglish text hi dikh raha hai. Jis detail ka Hinglish roop
              maujood nahi, use chhupaya gaya hai; code waise hi rahega.
            </p>
          </div>
        )}
      </header>

      {/* Main 2-column grid matching Curriculum layout */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
        {/* Left: Lesson Body */}
        <article
          ref={articleRef}
          id="panel-lesson-content"
          data-tour="lesson-body"
          role="tabpanel"
          aria-labelledby={
            depth === "quick" ? "tab-quick" : depth === "deep" ? "tab-deep" : "tab-interview"
          }
          className={`min-w-0 lg:max-w-[850px] ${depth === "deep" ? "lesson-deep-content" : ""}`}
        >
          {depth === "deep" && (
            <ReadingNavigation
              sections={readingSections}
              progress={readingProgress}
              activeSection={activeReadingSection}
              onSelect={jumpToReadingSection}
              compact
            />
          )}
          {depth === "quick" && (
            <div className="space-y-8">
              <section className="border-b border-rule pb-7">
                <p className={`${micro} mb-2 text-vermilion`}>
                  {copy("In one breath", "Asaan bhasha me")}
                </p>
                <p className="max-w-3xl text-lg leading-relaxed text-ink">
                  <RichText
                    text={isHi && ext ? ext.hinglish.quickExplanation : lesson.quick.explanation}
                  />
                </p>
              </section>

              <section className="grid gap-5 border-b border-rule pb-7 md:grid-cols-3 md:gap-7">
                <div className="border-t border-rule pt-3 md:border-t-0 md:pt-0">
                  <p className={`${micro} text-vermilion`}>
                    {copy("What it means", "Iska matlab")}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    <RichText
                      text={isHi && ext ? ext.hinglish.whatItMeans : lesson.quick.whatItMeans}
                    />
                  </p>
                </div>
                <div className="border-t border-rule pt-3 md:border-t-0 md:pt-0">
                  <p className={`${micro} text-vermilion`}>
                    {copy("Why it exists", "Yeh kyun hai")}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    <RichText
                      text={isHi && ext ? ext.hinglish.whyItExists : lesson.quick.whyItExists}
                    />
                  </p>
                </div>
                <div className="border-t border-rule pt-3 md:border-t-0 md:pt-0">
                  <p className={`${micro} text-vermilion`}>
                    {copy("Where it is used", "Kahan istemal hota hai")}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    <RichText
                      text={isHi && ext ? ext.hinglish.whereUsed : lesson.quick.whereUsed}
                    />
                  </p>
                </div>
              </section>

              <section>
                <p className={`${micro} text-vermilion`}>
                  {copy("Simple example", "Asaan udaharan")}
                </p>
                <h2 className="mt-1 font-serif text-2xl tracking-[-.035em]">
                  {isHi ? "Code udaharan" : lesson.quick.example.title}
                </h2>
                <CodeBlock
                  {...codeCopyProps}
                  code={lesson.quick.example.code}
                  language={lesson.quick.example.language ?? "tsx"}
                  title={isHi ? "Code udaharan" : lesson.quick.example.title}
                  ariaLabel={isHi ? "Code udaharan" : "Code example"}
                />
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  <RichText
                    text={isHi && ext ? ext.hinglish.exampleNote : lesson.quick.example.explanation}
                  />
                </p>
              </section>

              <FieldCheck key={lesson.id} lessonId={lesson.id} hinglish={isHi} showDecision />

              {!isHi && lesson.interactive && (
                <InteractiveLab key={lesson.id} id={lesson.interactive} />
              )}

              <section className="flex flex-wrap items-center justify-between gap-4 border border-rule bg-sheet p-5">
                <div>
                  <p className={`${micro} text-vermilion`}>
                    {copy("Ready to go deeper?", "Aur gehrai se seekhna hai?")}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {copy(
                      "Explore internals, step-by-step code walkthroughs, common mistakes, and switch to Interview Mode when ready.",
                      "Internals, code ke kadam-ba-kadam walkthroughs aur aam galtiyan dekhein; taiyar hone par Interview Mode kholen.",
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onDepthChange("deep");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={cta}
                  >
                    {copy("Deep Learning", "Gehrai se seekhein")} <Icon name="arrow" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDepthChange("interview");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={outline}
                  >
                    {copy("Interview Mode", "Interview ki taiyari")}
                  </button>
                </div>
              </section>
            </div>
          )}

          {depth === "deep" && (
            <div className="space-y-10">
              {/* Technical Overview */}
              <section
                id="reading-overview"
                data-reading-section
                className="scroll-mt-28 space-y-4"
              >
                <div>
                  <p className={`${micro} text-vermilion`}>
                    {copy("01 · Start with the mental model", "01 · Pehle soch samjhein")}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                    Understanding {lesson.title}
                  </h2>
                </div>
                {isHi && ext && (
                  <p className="text-sm leading-relaxed text-muted">
                    Hinglish summaries accompany the full English technical reference below.
                  </p>
                )}
                {isHi && ext && (
                  <div className="rounded-xl border border-vermilion/25 bg-vermilion/10 p-4 text-sm leading-relaxed text-ink">
                    <p className={`${micro} mb-2 text-vermilion`}>Hinglish me saar</p>
                    <RichText text={ext.hinglish.deepOverview} highlightKeywords sentenceBlocks />
                  </div>
                )}
                {lesson.deep.overview.map((paragraph, i) => (
                    <p key={i} className="max-w-[72ch] text-[15px] leading-7 text-ink/90 sm:text-base">
                      <RichText text={paragraph} highlightKeywords sentenceBlocks />
                    </p>
                  ))}
                <FieldCheck key={lesson.id} lessonId={lesson.id} hinglish={isHi} showDecision />
              </section>

              {/* How it works internally */}
              <section
                id="reading-internals"
                data-reading-section
                className="scroll-mt-28 rounded-2xl border border-rule bg-surface-mid p-5 sm:p-6"
              >
                <div className="mb-4">
                  <p className={`${micro} text-vermilion`}>
                    {copy("02 · Open the mental model", "02 · Andar kaise kaam karta hai")}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl tracking-[-.035em]">
                    {copy("How it works internally", "Andar kaise kaam karta hai")}
                  </h2>
                </div>
                <div className="grid gap-3">
                  {isHi && ext && (
                    <div className="rounded-lg border border-rule/80 bg-sheet/80 p-4 text-sm font-medium leading-relaxed text-ink">
                      <p className={`${micro} mb-2 text-vermilion`}>Hinglish walkthrough</p>
                      <RichText
                        text={ext.hinglish.deepInternals}
                        highlightKeywords
                        sentenceBlocks
                      />
                    </div>
                  )}
                  {lesson.deep.internals.map((paragraph, i) => (
                      <article
                        key={i}
                        className="grid gap-3 rounded-lg border border-rule/80 bg-sheet/80 p-4 sm:grid-cols-[2rem_1fr] sm:gap-4"
                      >
                        <span className="grid size-7 place-items-center rounded-full bg-vermilion/10 font-mono text-[10px] font-semibold text-vermilion">
                          {pad(i + 1)}
                        </span>
                        <p className="text-sm leading-7 text-ink sm:text-[15px]">
                          <RichText text={paragraph} highlightKeywords sentenceBlocks />
                        </p>
                      </article>
                    ))}
                </div>
              </section>

              {/* Working Examples */}
              <section
                id="reading-examples"
                data-reading-section
                className="scroll-mt-28 space-y-5"
              >
                <div>
                  <p className={`${micro} text-vermilion`}>
                    {copy("03 · Learn by seeing it", "03 · Code se samjhein")}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                    {copy("Annotated code walkthroughs", "Code ke saath udaharan")}
                  </h2>
                </div>
                {deepExamples.map((ex, idx) => (
                  <article key={idx} className="reading-prose-card">
                    <p className={`${micro} mb-2 text-muted`}>
                      {copy(`Example ${pad(idx + 1)}`, `Udaharan ${pad(idx + 1)}`)}
                    </p>
                    <h3 className="font-serif text-xl tracking-[-.03em] text-ink">
                      {isHi ? `Code udaharan ${pad(idx + 1)}` : ex.title}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      <RichText text={ex.explanation} highlightKeywords sentenceBlocks />
                    </p>
                    <CodeBlock
                      {...codeCopyProps}
                      code={ex.code}
                      language={ex.language ?? "tsx"}
                      title={isHi ? `Code udaharan ${pad(idx + 1)}` : ex.title}
                      ariaLabel={isHi ? `Code udaharan ${pad(idx + 1)}` : "Code example"}
                      pencilAnnotations
                    />
                    {ex.walkthrough && ex.walkthrough.length > 0 && (
                      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                        {ex.walkthrough.map((step, si) => (
                          <li
                            key={si}
                            className="flex gap-3 rounded-lg border border-rule bg-paper/70 p-3 text-sm leading-relaxed text-ink/90"
                          >
                            <span className="mt-0.5 font-mono text-xs font-semibold text-vermilion">
                              {pad(si + 1)}
                            </span>
                            <span>
                              <RichText text={step} highlightKeywords sentenceBlocks />
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </article>
                ))}
              </section>

              {!isHi && lesson.interactive && (
                <InteractiveLab key={lesson.id} id={lesson.interactive} />
              )}

              {/* Common Mistakes */}
              {(
                <section
                  id="reading-mistakes"
                  data-reading-section
                  className="scroll-mt-28 space-y-4"
                >
                  <div>
                    <p className={`${micro} text-vermilion`}>04 · Common mistakes</p>
                    <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                      Pitfalls to avoid
                    </h2>
                  </div>
                  <div className="space-y-5">
                    {lesson.deep.mistakes.map((mistake, idx) => (
                      <div key={idx} className="border border-rule bg-sheet p-4 sm:p-5">
                        <h3 className="text-base font-bold text-ink">{mistake.title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">
                          <RichText text={mistake.why} highlightKeywords sentenceBlocks />
                        </p>
                        {(mistake.wrong || mistake.right) && (
                          <div className="mt-3 grid gap-3 xl:grid-cols-2">
                            {mistake.wrong && (
                              <div className="min-w-0">
                                <p className={`${micro} mb-1 text-vermilion`}>Avoid</p>
                                <CodeBlock
                                  {...codeCopyProps}
                                  code={mistake.wrong}
                                  language="tsx"
                                  title="Anti-pattern"
                                  ariaLabel="Incorrect code example"
                                  pencilAnnotations
                                />
                              </div>
                            )}
                            {mistake.right && (
                              <div className="min-w-0">
                                <p className={`${micro} mb-1 text-positive-soft`}>Prefer</p>
                                <CodeBlock
                                  {...codeCopyProps}
                                  code={mistake.right}
                                  language="tsx"
                                  title="Recommended"
                                  ariaLabel="Recommended code example"
                                  pencilAnnotations
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Best Practices & Real-World */}
              {(
                <section
                  id="reading-practices"
                  data-reading-section
                  className="scroll-mt-28 grid gap-4 md:grid-cols-2"
                >
                  <div className="rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
                    <p className={`${micro} mb-3 text-vermilion`}>05 · Best practices</p>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-ink/90">
                      {lesson.deep.bestPractices.map((item, i) => (
                        <li key={i} className="flex gap-2.5 border-t border-rule/70 pt-2.5">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-vermilion" />
                          <span>
                            <RichText text={item} highlightKeywords sentenceBlocks />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-rule bg-tint-sage p-5 sm:p-6">
                    <p className={`${micro} mb-3 text-positive`}>06 · Real-world use cases</p>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-ink/90">
                      {lesson.deep.realWorld.map((item, i) => (
                        <li key={i} className="flex gap-2.5 border-t border-rule/70 pt-2.5">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-positive-soft" />
                          <span>
                            <RichText text={item} highlightKeywords sentenceBlocks />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {/* Performance */}
              <section
                id="reading-performance"
                data-reading-section
                className="scroll-mt-28 rounded-2xl border border-rule bg-surface-lo p-5 sm:p-6"
              >
                <p className={`${micro} mb-2 text-vermilion`}>
                  {copy("07 · Performance considerations", "07 · Performance par asar")}
                </p>
                {isHi && ext && (
                  <p className="mb-2 text-sm font-medium leading-relaxed text-ink">
                    <span className={`${micro} mr-2 text-vermilion`}>Hinglish me:</span>{" "}
                    <RichText text={ext.hinglish.performanceNote} sentenceBlocks />
                  </p>
                )}
                {(
                  <p className="text-sm leading-7 text-ink sm:text-[15px]">
                    <RichText text={lesson.deep.performance} highlightKeywords sentenceBlocks />
                  </p>
                )}
              </section>

              {/* When to use / avoid */}
              {(
                <section
                  id="reading-when-to-use"
                  data-reading-section
                  className="scroll-mt-28 grid gap-4 md:grid-cols-2"
                >
                  <div className="rounded-2xl border border-rule bg-sheet p-5">
                    <p className={`${micro} mb-3 text-positive`}>When to use</p>
                    <ul className="space-y-2 text-sm leading-relaxed text-ink/90">
                      {lesson.deep.whenToUse.use.map((item, i) => (
                        <li key={i} className="flex gap-2.5">
                          <Icon name="check" size={15} />
                          <span>
                            <RichText text={item} highlightKeywords sentenceBlocks />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-rule bg-tint-rose p-5">
                    <p className={`${micro} mb-3 text-vermilion`}>When to avoid</p>
                    <ul className="space-y-2 text-sm leading-relaxed text-ink/85">
                      {lesson.deep.whenToUse.avoid.map((item, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span aria-hidden="true" className="font-mono text-vermilion">
                            ×
                          </span>
                          <span>
                            <RichText text={item} highlightKeywords sentenceBlocks />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {lesson.deep.practiceScenarios &&
                lesson.deep.practiceScenarios.length > 0 && (
                  <section
                    id="reading-scenarios"
                    data-reading-section
                    className="scroll-mt-28 space-y-4"
                  >
                    <div>
                      <p className={`${micro} text-vermilion`}>08 · Apply the idea</p>
                      <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                        Practice scenarios
                      </h2>
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
                        Decide on an approach before opening the discussion. More than one solution
                        may be reasonable when the tradeoffs are clear.
                      </p>
                    </div>
                    {lesson.deep.practiceScenarios.map((scenario, i) => (
                      <article
                        key={i}
                        className="rounded-2xl border border-rule bg-sheet p-5 sm:p-6"
                      >
                        <p className={`${micro} text-vermilion`}>Scenario {pad(i + 1)}</p>
                        <h3 className="mt-1 font-serif text-xl">{scenario.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-ink/90">
                          <RichText text={scenario.challenge} highlightKeywords sentenceBlocks />
                        </p>
                        <p className="mt-3 border-l-2 border-rule pl-3 text-sm leading-relaxed text-muted">
                          <span className="font-bold text-ink">Your decision: </span>
                          <RichText text={scenario.prompt} highlightKeywords sentenceBlocks />
                        </p>
                        <details className="reading-disclosure mt-4">
                          <summary className="cursor-pointer text-sm font-bold text-vermilion">
                            Compare approaches and tradeoffs
                          </summary>
                          <p className="mt-3 text-sm leading-7 text-ink/90">
                            <RichText text={scenario.solution} highlightKeywords sentenceBlocks />
                          </p>
                          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                            {scenario.tradeoffs.map((tradeoff, tradeoffIndex) => (
                              <li key={tradeoffIndex} className="flex gap-2.5">
                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-vermilion" />
                                <span>
                                  <RichText text={tradeoff} highlightKeywords sentenceBlocks />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      </article>
                    ))}
                  </section>
                )}

              {/* Interview Questions */}
              {(
                <section
                  id="reading-interview"
                  data-reading-section
                  className="scroll-mt-28 space-y-3"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className={`${micro} text-vermilion`}>
                        {copy("09 · Interview readiness", "09 · Interview ki taiyari")}
                      </p>
                      <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                        {copy("Questions engineers ask", "Engineers ke aam sawaal")}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onDepthChange("interview");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={outline}
                    >
                      {copy("Open full Interview Mode", "Poora Interview Mode kholen")}{" "}
                      <Icon name="arrow" size={14} />
                    </button>
                  </div>
                  <div className="grid gap-2">
                    {lesson.deep.interviewQuestions.map((qa, i) => (
                      <details key={i} className="group reading-disclosure">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink [&::-webkit-details-marker]:hidden">
                          <span>{qa.q}</span>
                          <span className="text-vermilion transition-transform group-open:rotate-180">
                            <Icon name="down" size={18} />
                          </span>
                        </summary>
                        <p className="mt-3 text-sm leading-7 text-muted">
                          <RichText text={qa.a} highlightKeywords sentenceBlocks />
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              )}

              {/* Advanced Engineering Insights */}
              {(
                <section id="reading-insights" data-reading-section className="scroll-mt-28">
                  <details className="group reading-disclosure">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                      <span>
                        <span className={`${micro} text-vermilion`}>10 · Optional deep dive</span>
                        <span className="mt-1 block font-serif text-2xl tracking-[-.035em] text-ink">
                          Engineering insights
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
                        {lesson.deep.insights.length} takeaways
                        <span className="text-vermilion transition-transform group-open:rotate-180">
                          <Icon name="down" size={18} />
                        </span>
                      </span>
                    </summary>
                    <ul className="mt-5 grid gap-2.5 text-sm leading-7 text-ink/90">
                      {lesson.deep.insights.map((insight, i) => (
                        <li
                          key={i}
                          className="flex gap-3 rounded-lg border border-rule bg-paper/70 p-3"
                        >
                          <span className="font-mono text-xs text-vermilion">{pad(i + 1)}</span>
                          <span>
                            <RichText text={insight} highlightKeywords sentenceBlocks />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </section>
              )}
            </div>
          )}

          {depth === "interview" && (
            <div className="space-y-8">
              <section className="border-b border-rule pb-6">
                <p className={`${micro} text-vermilion`}>
                  {copy(
                    "Interview Mode · Speak like a senior engineer",
                    "Interview ki taiyari · Apni soch saaf tareeke se samjhayen",
                  )}
                </p>
                <h2 className="mt-1 font-serif text-3xl tracking-[-.04em]">
                  {copy("Preparing for", "Is topic ki taiyari")} {lesson.title}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
                  <RichText
                    text={
                      isHi && ext
                        ? ext.hinglish.interviewTip
                        : "Practice answering each question aloud before expanding follow-ups. Highlighted keywords show the exact technical signals interviewers listen for."
                    }
                  />
                </p>
              </section>

              <FieldCheck key={lesson.id} lessonId={lesson.id} hinglish={isHi} />

              {/* Primary Structured Interview Cards (with Keywords, Follow-ups, Advanced Answer) */}
              {ext && ext.interview.length > 0 && (
                <section className="space-y-6">
                  {ext.interview.map((card, idx) => (
                    <div key={idx} className="border border-rule bg-sheet p-5 sm:p-6">
                      <p className={`${micro} text-vermilion`}>
                        {copy(`Featured Question ${pad(idx + 1)}`, `Jawab ${pad(idx + 1)}`)}
                      </p>
                      <h3 className="mt-1.5 font-serif text-2xl leading-snug tracking-[-.03em] text-ink">
                        <RichText text={card.question} />
                      </h3>

                      <div className="mt-4 border-l-2 border-vermilion bg-paper p-4">
                        <p className={`${micro} mb-1.5 text-vermilion`}>
                          {copy("Professional Answer", "Hinglish me jawab")}
                        </p>
                        <p className="text-[15px] leading-relaxed text-ink">
                          <RichText text={isHi ? card.answerHi : card.answer} highlightKeywords />
                        </p>
                      </div>

                      {!isHi && card.keywords.length > 0 && (
                        <div className="mt-5">
                          <p className={`${micro} mb-2.5 text-vermilion`}>
                            Why these keywords matter
                          </p>
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {card.keywords.map((kw, ki) => (
                              <div
                                key={ki}
                                className="rounded-sm border border-rule bg-surface-lo/75 p-3"
                              >
                                <span className="inline-block rounded-[2px] border-b border-vermilion/60 bg-vermilion/15 px-1.5 py-[1px] font-mono text-xs font-bold text-keyword">
                                  {kw.term.replace(/`/g, "")}
                                </span>
                                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                                  {kw.why}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {!isHi && card.followUps.length > 0 && (
                        <div className="mt-5 border-t border-rule pt-4">
                          <p className={`${micro} mb-2 text-muted`}>Likely follow-up questions</p>
                          <ul className="space-y-1.5 text-sm text-ink/90">
                            {card.followUps.map((fq, fi) => (
                              <li key={fi} className="flex gap-2.5">
                                <span className="font-mono text-xs text-vermilion">→</span>
                                <span>
                                  <RichText text={fq} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {card.advancedAnswer && (!isHi || card.advancedAnswerHi) && (
                        <details className="group mt-4 border border-rule bg-paper/70">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
                            <span>
                              {copy(
                                "Advanced Answer (Deep engineering follow-up)",
                                "Advanced jawab",
                              )}
                            </span>
                            <span className="text-vermilion transition-transform group-open:rotate-180">
                              <Icon name="down" size={16} />
                            </span>
                          </summary>
                          <div className="border-t border-rule px-4 py-3 text-sm leading-relaxed text-ink/90">
                            <RichText
                              text={
                                isHi && card.advancedAnswerHi
                                  ? card.advancedAnswerHi
                                  : card.advancedAnswer
                              }
                              highlightKeywords
                            />
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {/* Additional Practice Questions from Core Lesson */}
              {lesson.deep.interviewQuestions.length > 0 && (
                <section className="space-y-3">
                  <div>
                    <p className={`${micro} text-vermilion`}>Additional practice prompts</p>
                    <h3 className="mt-1 font-serif text-2xl tracking-[-.035em]">
                      Quick-fire interview drill
                    </h3>
                  </div>
                  <div className="divide-y divide-rule border-y border-rule">
                    {lesson.deep.interviewQuestions.map((qa, i) => (
                      <details key={i} className="group py-3">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-base font-bold text-ink [&::-webkit-details-marker]:hidden">
                          <span>{qa.q}</span>
                          <span className="text-vermilion transition-transform group-open:rotate-180">
                            <Icon name="down" size={18} />
                          </span>
                        </summary>
                        <p className="mt-2 pb-2 text-sm leading-relaxed text-muted">
                          <RichText text={qa.a} highlightKeywords />
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Dedicated Real-Life Connection Section (shown at the end of EVERY lesson & mode) */}
          {ext?.realLife && (
            <section
              id="reading-real-life"
              data-reading-section
              aria-labelledby="real-life-heading"
              className="scroll-mt-28 mt-10 rounded-2xl border border-rule bg-surface-lo p-5 sm:p-6"
            >
              <p className={`${micro} text-vermilion`}>
                {copy("Real-Life Connection", "Rozmarra zindagi se jod")}
              </p>
              <h2
                id="real-life-heading"
                className="mt-1 font-serif text-2xl tracking-[-.035em] text-ink sm:text-3xl"
              >
                {isHi ? ext.realLife.titleHi : ext.realLife.title}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink/90 sm:text-[15px]">
                <RichText
                  text={isHi ? ext.realLife.scenarioHi : ext.realLife.scenario}
                  highlightKeywords
                  sentenceBlocks
                />
              </p>

              {!isHi && (
                <div className="mt-4 overflow-hidden rounded-sm border border-rule bg-sheet">
                  <div className="grid grid-cols-2 border-b border-rule bg-surface-mid px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-muted">
                    <span>Real World</span>
                    <span>In React</span>
                  </div>
                  <div className="divide-y divide-rule">
                    {ext.realLife.mappings.map((row, ri) => (
                      <div key={ri} className="grid grid-cols-2 gap-3 px-3.5 py-2.5 text-sm">
                        <span className="text-muted">{row.real}</span>
                        <span className="font-semibold text-ink">{row.react}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-4 border-l-2 border-vermilion pl-3 text-sm font-medium leading-relaxed text-ink">
                <span className={`${micro} mr-2 text-vermilion`}>
                  {copy("In real code:", "Asli code me:")}
                </span>{" "}
                <RichText
                  text={isHi ? ext.realLife.takeawayHi : ext.realLife.takeaway}
                  highlightKeywords
                  sentenceBlocks
                />
              </p>
            </section>
          )}

          {/* Official Docs References */}
          {!isHi && lesson.docs.length > 0 && (
            <section className="mt-10 border-t border-rule pt-6">
              <p className={`${micro} mb-3 text-vermilion`}>Official references</p>
              <ul className="flex flex-wrap gap-3">
                {lesson.docs.map((doc) => (
                  <li key={doc.url}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-rule bg-sheet px-3.5 text-sm font-semibold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
                    >
                      {doc.label}
                      <Icon name="external" size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Previous / Next Navigation */}
          <nav
            aria-label={copy("Lesson navigation", "Lesson par aage-peeche jaayein")}
            className="mt-10 grid gap-4 border-t border-rule pt-7 sm:grid-cols-2"
          >
            {prev ? (
              <button
                type="button"
                onClick={() => onOpenLesson(prev.lesson.id)}
                className="group flex min-h-20 flex-col items-start justify-center border border-rule bg-sheet p-4 text-left transition-colors hover:border-vermilion"
              >
                <span className={`${micro} inline-flex items-center gap-1.5 text-muted`}>
                  <Icon name="back" size={13} /> {copy("Previous lesson", "Pichhla lesson")}
                </span>
                <span className="mt-1 font-serif text-xl tracking-[-.03em] text-ink group-hover:text-vermilion">
                  {prev.lesson.title}
                </span>
              </button>
            ) : (
              <div />
            )}
            {next ? (
              nextUnlocked ? (
                <button
                  type="button"
                  onClick={() => onOpenLesson(next.lesson.id)}
                  className="group flex min-h-20 flex-col items-end justify-center border border-rule bg-sheet p-4 text-right transition-colors hover:border-vermilion"
                >
                  <span className={`${micro} inline-flex items-center gap-1.5 text-muted`}>
                    {copy("Next lesson", "Agla lesson")} <Icon name="arrow" size={13} />
                  </span>
                  <span className="mt-1 font-serif text-xl tracking-[-.03em] text-ink group-hover:text-vermilion">
                    {next.lesson.title}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="flex min-h-20 cursor-not-allowed flex-col items-end justify-center border border-rule bg-surface-lo/70 p-4 text-right opacity-80"
                >
                  <span className={`${micro} inline-flex items-center gap-1.5 text-vermilion`}>
                    <Icon name="lock" size={13} />{" "}
                    {copy(
                      `Locked · Reach ${STAGE_UNLOCK_PERCENT}% in`,
                      `Band · ${STAGE_UNLOCK_PERCENT}% poora karein`,
                    )}{" "}
                    {stage.shortName}
                  </span>
                  <span className="mt-1 font-serif text-lg tracking-[-.02em] text-muted">
                    {next.lesson.title}
                  </span>
                  <span className="mt-0.5 text-xs text-muted">
                    {isHi
                      ? `${nextStageXP?.remainingXP} XP chahiye · ${next.stage.shortName} kholne ke liye`
                      : `${nextStageXP?.remainingXP} XP left across ${next.stageIndex === 1 ? "Stage 01" : `Stages 01–${pad(next.stageIndex)}`} to unlock ${next.stage.shortName}`}
                  </span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => onBackToCurriculum()}
                className="group flex min-h-20 flex-col items-end justify-center border border-rule bg-sheet p-4 text-right transition-colors hover:border-vermilion"
              >
                <span className={`${micro} text-vermilion`}>
                  {copy("Final lesson complete", "Aakhri lesson poora hua")}
                </span>
                <span className="mt-1 font-serif text-xl tracking-[-.03em] text-ink group-hover:text-vermilion">
                  {copy("Return to curriculum", "Pathyakram par lautein")}
                </span>
              </button>
            )}
          </nav>
        </article>

        {/* Right: Sticky Dojo Sidebar */}
        <aside
          aria-label={copy("Lesson tools and navigation", "Lesson ke tools aur navigation")}
          className="space-y-5 self-start lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
        >
          {depth === "deep" && !isHi && (
            <ReadingNavigation
              sections={readingSections}
              progress={readingProgress}
              activeSection={activeReadingSection}
              onSelect={jumpToReadingSection}
            />
          )}
          {/* Progress / Actions Card */}
          <div data-tour="lesson-complete" className="border border-rule bg-sheet p-5">
            <p className={`${micro} text-vermilion`}>{copy("Lesson status", "Lesson ki sthiti")}</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <strong className="font-serif text-2xl tracking-[-.04em]">
                {isDone ? copy("Completed", "Poora hua") : copy("In training", "Abhyas jaari")}
              </strong>
              <span className="font-mono text-xs text-muted">
                {progressPct}% {copy("overall", "kul")}
              </span>
            </div>
            <div
              className="mt-3 h-2 rounded-sm bg-surface-hi"
              role="progressbar"
              aria-label={copy("Overall curriculum progress", "Pathyakram ki kul pragati")}
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-sm bg-vermilion-solid transition-[width] duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <button
              type="button"
              onClick={handleComplete}
              className={`${isDone ? outline : cta} mt-4 w-full justify-between`}
            >
              <span>
                {isDone
                  ? copy("Marked complete", "Poora chihnit")
                  : copy(
                      `Mark complete (+${XP_PER_LESSON} XP)`,
                      `Poora karein (+${XP_PER_LESSON} XP)`,
                    )}
              </span>
              <Icon name="check" size={16} />
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(lesson.id)}
              className={`${outline} mt-2.5 w-full justify-between ${
                isSaved ? "border-vermilion text-vermilion" : ""
              }`}
            >
              <span>
                {isSaved
                  ? copy("Bookmarked", "Sanjokar rakha")
                  : copy("Bookmark lesson", "Lesson sanjokein")}
              </span>
              <Icon name={isSaved ? "bookmarkFilled" : "bookmark"} size={16} />
            </button>

            <p className="mt-3 border-t border-rule pt-3 text-xs text-muted">
              {copy("Stage progress:", "Charan ki pragati:")}{" "}
              <strong>
                {currentStageProgress.done}/{currentStageProgress.total}
              </strong>{" "}
              {copy("lessons in", "lessons me")} {stage.shortName}
              {stageIndex < stages.length - 1 && !currentStageProgress.unlockReady && (
                <span>
                  {" "}
                  ·{" "}
                  {copy(
                    `Reach ${STAGE_UNLOCK_PERCENT}% to unlock`,
                    `${STAGE_UNLOCK_PERCENT}% poora karke kholen`,
                  )}{" "}
                  {stages[stageIndex + 1].shortName}
                </span>
              )}
            </p>

            {notice && (
              <p role="status" className="mt-2 text-xs font-medium text-vermilion">
                {notice}
              </p>
            )}
          </div>

          {/* Prerequisites */}
          {prereqEntries.length > 0 && (
            <div className="border border-rule bg-sheet p-5">
              <p className={`${micro} mb-3 text-vermilion`}>
                {copy("Prerequisites", "Pehle seekhein")}
              </p>
              <ul className="space-y-1.5">
                {prereqEntries.map((item) => {
                  const unlocked = unlockAll || isStageUnlocked(item.stageIndex, completed);
                  return (
                    <li key={item.lesson.id}>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && onOpenLesson(item.lesson.id)}
                        className={`flex w-full items-center justify-between gap-2 py-1 text-left text-sm ${
                          unlocked
                            ? "text-ink hover:text-vermilion"
                            : "cursor-not-allowed text-muted/60"
                        }`}
                      >
                        <span className="truncate">{item.lesson.title}</span>
                        <span className="shrink-0 font-mono text-[11px] text-muted">
                          {completed.has(item.lesson.id) ? "✓" : unlocked ? "→" : "🔒"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* In this topic */}
          <div className="border border-rule bg-sheet p-5">
            <p className={`${micro} mb-1 text-vermilion`}>
              {copy("In this topic", "Is vishay me")}
            </p>
            <p className="mb-3 text-sm font-bold text-ink">{topic.title}</p>
            <ol className="divide-y divide-rule border-t border-rule">
              {topic.lessons.map((item, idx) => {
                const active = item.id === lesson.id;
                const finished = completed.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => onOpenLesson(item.id)}
                      className={`flex min-h-10 w-full items-center gap-2.5 py-1.5 text-left text-sm transition-colors ${
                        active ? "font-bold text-vermilion" : "text-muted hover:text-ink"
                      }`}
                    >
                      <span className="w-5 shrink-0 font-mono text-[11px]">
                        {finished ? "✓" : pad(idx + 1)}
                      </span>
                      <span className="flex-1 truncate">{item.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Related lessons */}
          {relatedEntries.length > 0 && (
            <div className="border border-rule bg-sheet p-5">
              <p className={`${micro} mb-3 text-vermilion`}>
                {copy("Related lessons", "Jude hue lessons")}
              </p>
              <ul className="space-y-1.5">
                {relatedEntries.slice(0, 5).map((item) => {
                  const unlocked = unlockAll || isStageUnlocked(item.stageIndex, completed);
                  return (
                    <li key={item.lesson.id}>
                      <button
                        type="button"
                        disabled={!unlocked}
                        title={
                          unlocked
                            ? item.lesson.title
                            : `Reach ${STAGE_UNLOCK_PERCENT}% in each previous stage to unlock ${item.stage.shortName}`
                        }
                        onClick={() => unlocked && onOpenLesson(item.lesson.id)}
                        className={`flex w-full items-center justify-between gap-2 py-1 text-left text-sm ${
                          unlocked
                            ? "text-ink hover:text-vermilion"
                            : "cursor-not-allowed text-muted/60"
                        }`}
                      >
                        <span className="truncate">{item.lesson.title}</span>
                        <span className="shrink-0 font-mono text-[11px] text-muted">
                          {unlocked ? item.stage.kanji : <Icon name="lock" size={12} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Quiz gate — rendered as a portal-like fixed overlay */}
      {quizOpen && (
        <LessonQuiz
          lessonId={lesson.id}
          lessonTitle={lesson.title}
          interviewQuestions={lesson.deep.interviewQuestions}
          xpLabel={String(XP_PER_LESSON)}
          onPass={() => {
            setQuizOpen(false);
            commitComplete();
          }}
          onDismiss={() => setQuizOpen(false)}
        />
      )}
    </main>
  );
}
