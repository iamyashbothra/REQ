import { useMemo, useRef, useState } from "react";
import CodeBlock from "./CodeBlock";
import LockedExerciseDialog from "./LockedExerciseDialog";
import { useScrollFocus } from "./ScrollFocus";
import { exerciseTopics } from "../exercises";
import type { Difficulty, ExerciseQuestion, ExerciseTopic } from "../exercises";
import { useCopyGuard } from "../exercises/copyGuard";
import { getExerciseXp, isExerciseFree } from "../exercises/xp";

const shell = "mx-auto w-full max-w-[1392px] px-4 sm:px-9 lg:px-[4.25rem]";
const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";
const PAGE_SIZE = 12;

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  Easy: "border-positive-soft/35 bg-positive-soft/12 text-positive",
  Medium: "border-warning/35 bg-warning/12 text-warning",
  Hard: "border-vermilion/35 bg-vermilion/12 text-vermilion",
};

const DIFFICULTY_FILTERS: Array<"All" | Difficulty> = ["All", "Easy", "Medium", "Hard"];

function LockIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <rect x="5" y="11" width="14" height="10" rx="1.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function countByDifficulty(questions: ExerciseQuestion[]) {
  const counts = { Easy: 0, Medium: 0, Hard: 0 };
  for (const question of questions) {
    counts[question.difficulty]++;
  }
  return counts;
}

function QuestionCard({
  question,
  topicId,
  solved,
  unlockAll,
  onSolve,
  onLocked,
}: {
  question: ExerciseQuestion;
  topicId: string;
  solved: boolean;
  unlockAll: boolean;
  onSolve: (id: string) => void;
  onLocked: (question: ExerciseQuestion) => void;
}) {
  const xpReward = getExerciseXp(question.difficulty);
  const free = unlockAll || isExerciseFree(question.difficulty);
  const codeTitle =
    topicId === "exercise-fix"
      ? "Buggy snippet"
      : topicId === "exercise-feature"
        ? "Starter contract"
        : "Trace this snippet";

  return (
    <article
      className={`no-copy flex h-full min-w-0 flex-col border p-4 transition-colors select-none sm:p-6 ${
        !free
          ? "border-rule bg-surface-lo/80 opacity-90"
          : solved
            ? "border-positive-soft/50 bg-sheet"
            : "border-rule bg-sheet"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-[.1em] uppercase text-muted">
            {question.id}
          </span>
          <span
            className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[.12em] uppercase ${DIFFICULTY_STYLES[question.difficulty]}`}
          >
            {question.difficulty}
          </span>
          <span className="inline-flex items-center rounded-sm border border-rule bg-surface-lo px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-vermilion">
            +{xpReward} XP
          </span>
          {unlockAll ? (
            <span className="inline-flex items-center rounded-sm border border-positive-soft/30 bg-positive-soft/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-positive">
              Unlocked
            </span>
          ) : free ? (
            <span className="inline-flex items-center rounded-sm border border-positive-soft/30 bg-positive-soft/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-positive">
              Free
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-sm border border-warning/40 bg-warning/12 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-warning">
              <LockIcon size={10} /> Pro
            </span>
          )}
        </div>
        {solved && free && (
          <span className="inline-flex items-center gap-1 rounded-sm border border-positive-soft/40 bg-positive-soft/12 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-positive">
            ✓ Solved
          </span>
        )}
      </div>

      <h3 className="mt-3 [overflow-wrap:anywhere] font-serif text-xl leading-tight tracking-[-.035em] text-ink sm:text-2xl">
        {question.title}
      </h3>
      <p className="mt-2.5 [overflow-wrap:anywhere] text-sm leading-6 text-muted">{question.prompt}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {question.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-sm border border-rule bg-paper/80 px-2 py-0.5 font-mono text-[10px] tracking-[.06em] text-muted"
          >
            #{tag}
          </span>
        ))}
      </div>

      {free ? (
        <CodeBlock
          code={question.code}
          language="tsx"
          title={codeTitle}
          ariaLabel={question.title}
          allowCopy={false}
        />
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-sm border border-rule bg-surface-mid p-4">
          <pre
            aria-hidden="true"
            className="pointer-events-none select-none overflow-hidden font-mono text-[12px] leading-relaxed text-muted/45 blur-[4.5px]"
          >
            {question.code.split("\n").slice(0, 6).join("\n")}
          </pre>
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-sheet/55 px-4 text-center backdrop-blur-[1.5px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-sheet px-3 py-1 font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-warning shadow-sm">
              <LockIcon size={11} /> Paid · React Dojo Pro
            </span>
            <p className="mt-2 text-xs text-muted">
              Unlock {question.difficulty} drills (+{xpReward} XP) &amp; full dry-run solutions.
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rule/70 pt-4">
        <span className="font-mono text-[11px] text-muted">
          {!free
            ? `${question.difficulty} tier requires Pro access`
            : solved
              ? "Re-open compiler to practice again"
              : "Open React compiler to run & submit"}
        </span>
        {free ? (
          <button
            type="button"
            onClick={() => onSolve(question.id)}
            className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-vermilion-solid px-4 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
          >
            {solved ? "Practice again" : "Solve it"}
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onLocked(question)}
            className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-warning/45 bg-warning/12 px-4 text-sm font-bold text-warning transition-colors hover:bg-warning/20"
          >
            <LockIcon size={14} /> Unlock Pro
          </button>
        )}
      </div>
    </article>
  );
}

export default function CodingExercises({
  solvedIds,
  exerciseXp,
  unlockAll = false,
  onSolve,
}: {
  solvedIds: Set<string>;
  exerciseXp: number;
  unlockAll?: boolean;
  onSolve: (questionId: string) => void;
}) {
  const [activeTopicId, setActiveTopicId] = useState<string>(
    exerciseTopics[0]?.id ?? "exercise-fix",
  );
  const [difficultyFilter, setDifficultyFilter] = useState<"All" | Difficulty>(
    unlockAll ? "All" : "Easy",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lockedQuestion, setLockedQuestion] = useState<ExerciseQuestion | null>(null);
  const [lockedTierLabel, setLockedTierLabel] = useState<string | null>(null);

  // Maximum copy/cut/context-menu/shortcut protection on the entire exercise bank
  const { warning: copyWarning, blockProps } = useCopyGuard(true);
  const boardRef = useRef<HTMLDivElement>(null);

  // Scroll-linked reading spotlight on exercise task cards
  useScrollFocus(boardRef, [activeTopicId, difficultyFilter, searchQuery, visibleCount]);

  const totalQuestions = useMemo(
    () => exerciseTopics.reduce((sum, topic) => sum + topic.questions.length, 0),
    [],
  );

  const totalCounts = useMemo(() => {
    const all = exerciseTopics.flatMap((topic) => topic.questions);
    return countByDifficulty(all);
  }, []);

  const activeTopic: ExerciseTopic = useMemo(
    () => exerciseTopics.find((topic) => topic.id === activeTopicId) ?? exerciseTopics[0],
    [activeTopicId],
  );

  const activeTopicCounts = useMemo(
    () => countByDifficulty(activeTopic.questions),
    [activeTopic],
  );

  const filteredQuestions = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return activeTopic.questions.filter((question) => {
      if (difficultyFilter !== "All" && question.difficulty !== difficultyFilter) {
        return false;
      }
      if (!term) return true;
      return (
        question.id.toLowerCase().includes(term) ||
        question.title.toLowerCase().includes(term) ||
        question.prompt.toLowerCase().includes(term) ||
        question.source.toLowerCase().includes(term) ||
        question.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });
  }, [activeTopic, difficultyFilter, searchQuery]);

  const displayedQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleCount),
    [filteredQuestions, visibleCount],
  );

  function selectTopic(topicId: string) {
    setActiveTopicId(topicId);
    setVisibleCount(PAGE_SIZE);
    document.getElementById("exercise-board")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const totalSolved = useMemo(() => {
    let count = 0;
    for (const topic of exerciseTopics) {
      for (const question of topic.questions) {
        if (solvedIds.has(question.id)) count++;
      }
    }
    return count;
  }, [solvedIds]);

  return (
    <main
      id="main"
      tabIndex={-1}
      {...blockProps}
      className="no-copy no-copy-print-hide animate-enter min-w-0 select-none"
    >
      {/* Subtle toast when user attempts to copy protected questions */}
      {copyWarning && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-vermilion/40 bg-obsidian px-4 py-2 font-mono text-xs font-medium text-on-obsidian shadow-lg"
        >
          🔒 {copyWarning}
        </div>
      )}

      <section className={`${shell} py-8 sm:py-20`}>
        <p className={`${micro} flex items-center gap-3 text-[10px] text-vermilion sm:text-xs`}>
          <span className="h-px w-6 bg-vermilion sm:w-7" />
          Practice floor · {totalQuestions} senior coding exercises
        </p>
        <div className="mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 sm:mt-6 sm:gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,.7fr)] md:items-end">
          <h1 className="max-w-3xl font-serif text-[clamp(2.6rem,10vw,4.5rem)] leading-[.98] tracking-[-.065em]">
            Learn it.
            <br />
            <em className="font-medium text-vermilion">Prove it.</em>
          </h1>
          <div className="space-y-3">
            <p className="max-w-lg text-base leading-7 text-muted sm:text-lg">
              Click <strong className="text-ink">Solve it</strong> to open the React compiler, run
              your code, earn a score, and inspect the full step-by-step dry-run solution.
            </p>
            <p className="font-mono text-xs tracking-[.08em] uppercase text-ink/75">
              {unlockAll ? (
                <span className="text-positive">
                  All tiers unlocked free · Easy (+{getExerciseXp("Easy")}) · Medium (+
                  {getExerciseXp("Medium")}) · Hard (+{getExerciseXp("Hard")}) XP
                </span>
              ) : (
                <>
                  <span className="text-positive">Easy FREE (+{getExerciseXp("Easy")} XP)</span> ·{" "}
                  <span className="text-warning">
                    Medium Pro (+{getExerciseXp("Medium")} XP)
                  </span>{" "}
                  ·{" "}
                  <span className="text-vermilion">Hard Pro (+{getExerciseXp("Hard")} XP)</span>
                </>
              )}
            </p>
            <p className="font-mono text-xs tracking-[.08em] uppercase text-ink/75">
              {totalCounts.Easy} Easy · {totalCounts.Medium} Medium · {totalCounts.Hard} Hard ·{" "}
              <span className="text-positive">
                {totalSolved}/{totalQuestions} solved ({exerciseXp} XP earned)
              </span>
            </p>
          </div>
        </div>

        <nav
          aria-label="Exercise topics"
          data-tour="exercises-topics"
          className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 sm:mt-10 md:grid-cols-3"
        >
          {exerciseTopics.map((topic) => {
            const counts = countByDifficulty(topic.questions);
            const active = topic.id === activeTopic.id;
            const topicSolved = topic.questions.filter((q) => solvedIds.has(q.id)).length;
            return (
              <button
                type="button"
                key={topic.id}
                aria-pressed={active}
                onClick={() => selectTopic(topic.id)}
                className={`group flex min-w-0 flex-col items-start border p-4 text-left transition-all sm:min-h-40 sm:p-6 ${
                  active
                    ? "border-vermilion bg-surface-lo shadow-md"
                    : "border-rule bg-sheet hover:-translate-y-0.5 hover:border-vermilion/50 hover:shadow-lg"
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className={`${micro} text-vermilion`}>{topic.number}</span>
                  <span className="font-mono text-[11px] text-muted">
                    {topicSolved}/{topic.questions.length} solved
                  </span>
                </span>
                <span className="mt-4 font-serif text-2xl tracking-[-.04em] group-hover:text-vermilion">
                  {topic.title}
                </span>
                <span className="mt-2 text-sm leading-5 text-muted">{topic.summary}</span>
                <span className="mt-auto pt-4 font-mono text-[10px] tracking-[.1em] uppercase text-ink/70">
                  {unlockAll
                    ? `${topic.questions.length} unlocked (all free)`
                    : `${counts.Easy} Free · ${counts.Medium + counts.Hard} Pro`}
                </span>
              </button>
            );
          })}
        </nav>
      </section>

      <section
        id="exercise-board"
        data-tour="exercises-board"
        className="scroll-mt-20 border-y border-rule bg-surface-lo py-12 sm:py-16"
      >
        <div className={shell}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${micro} text-vermilion`}>
                Topic {activeTopic.number} · {filteredQuestions.length} matching of{" "}
                {activeTopic.questions.length}
              </p>
              <h2 className="mt-2 font-serif text-4xl tracking-[-.05em] sm:text-5xl">
                {activeTopic.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{activeTopic.summary}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-rule bg-sheet px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-muted">
              <LockIcon size={11} /> Copy-protected bank
            </span>
          </div>

          <div
            data-tour="exercises-filters"
            className="mt-7 flex flex-col gap-3 border border-rule bg-sheet p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
          >
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filter by difficulty">
              {DIFFICULTY_FILTERS.map((level) => {
                const selected = difficultyFilter === level;
                const lockedTier = !unlockAll && (level === "Medium" || level === "Hard");
                const count =
                  level === "All" ? activeTopic.questions.length : activeTopicCounts[level];
                return (
                  <button
                    type="button"
                    key={level}
                    aria-pressed={selected}
                    onClick={() => {
                      setDifficultyFilter(level);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-sm border px-3 font-mono text-[11px] font-semibold tracking-[.1em] uppercase transition-colors ${
                      selected
                        ? "border-vermilion-solid bg-vermilion-solid text-on-accent"
                        : "border-rule bg-paper text-muted hover:border-ink/40 hover:text-ink"
                    }`}
                  >
                    {lockedTier && <LockIcon size={10} />}
                    {!unlockAll && level === "Easy"
                      ? `Easy · Free (${count})`
                      : `${level} (${count})`}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full min-w-0 sm:w-80 sm:shrink-0">
              <label htmlFor="exercise-search" className="sr-only">
                Search exercises
              </label>
              <input
                id="exercise-search"
                type="search"
                data-allow-copy="true"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search hooks, issues, tags..."
                className="min-h-10 w-full rounded-sm border border-rule bg-paper px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-vermilion focus:outline-none"
              />
            </div>
          </div>

          {!unlockAll && (difficultyFilter === "Medium" || difficultyFilter === "Hard") && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/35 bg-warning/10 px-4 py-3">
              <p className="text-sm text-ink">
                <strong className="inline-flex items-center gap-1.5 text-warning">
                  <LockIcon size={13} /> {difficultyFilter} tier is paid (React Dojo Pro).
                </strong>{" "}
                Practice all {activeTopicCounts.Easy} Easy drills free right now, or unlock Pro to
                solve Medium (+30 XP) and Hard (+50 XP) exercises.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLockedQuestion(null);
                  setLockedTierLabel(difficultyFilter);
                }}
                className="inline-flex min-h-9 items-center rounded-sm bg-vermilion-solid px-3.5 text-xs font-bold text-on-accent hover:bg-deep-red"
              >
                Unlock Pro
              </button>
            </div>
          )}

          {displayedQuestions.length === 0 ? (
            <div className="mt-8 border border-dashed border-rule bg-sheet p-10 text-center">
              <p className="font-serif text-2xl tracking-[-.03em]">No matching exercises</p>
              <p className="mt-2 text-sm text-muted">
                Try clearing your search or switching difficulty filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDifficultyFilter("Easy");
                }}
                className="mt-4 inline-flex min-h-10 items-center rounded-sm bg-vermilion-solid px-4 text-sm font-bold text-on-accent hover:bg-deep-red"
              >
                Show free Easy exercises
              </button>
            </div>
          ) : (
            <div ref={boardRef} className="mt-7 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
              {displayedQuestions.map((question) => (
                <div key={question.id} data-focus-block className="min-w-0">
                  <QuestionCard
                    question={question}
                    topicId={activeTopic.id}
                    solved={solvedIds.has(question.id)}
                    unlockAll={unlockAll}
                    onSolve={onSolve}
                    onLocked={(q) => {
                      setLockedTierLabel(null);
                      setLockedQuestion(q);
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {filteredQuestions.length > displayedQuestions.length && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="inline-flex min-h-11 items-center rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
              >
                Load next{" "}
                {Math.min(PAGE_SIZE, filteredQuestions.length - displayedQuestions.length)}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredQuestions.length)}
                className="inline-flex min-h-11 items-center rounded-sm border border-rule bg-sheet px-5 text-sm font-semibold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
              >
                Show all {filteredQuestions.length}
              </button>
            </div>
          )}
        </div>
      </section>

      {(lockedQuestion || lockedTierLabel) && (
        <LockedExerciseDialog
          question={lockedQuestion}
          tierLabel={lockedTierLabel ?? undefined}
          onClose={() => {
            setLockedQuestion(null);
            setLockedTierLabel(null);
          }}
          onExploreFree={() => {
            setLockedQuestion(null);
            setLockedTierLabel(null);
            setDifficultyFilter("Easy");
            setVisibleCount(PAGE_SIZE);
          }}
        />
      )}
    </main>
  );
}
