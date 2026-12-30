import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Difficulty, ExerciseQuestion, ExerciseTopic } from "../exercises/types";
import {
  buildSandboxSrcDoc,
  evaluateSubmission,
  transpileCode,
  type ConsoleEntry,
  type EvaluationResult,
  type TranspileResult,
} from "../exercises/compiler";
import { useCopyGuard } from "../exercises/copyGuard";
import { buildDryRunPlan } from "../exercises/dryRun";
import { useTranslate } from "../i18n/language";
import { allExercises, getExerciseXp, isExerciseFree } from "../exercises/xp";
import AshReveal from "./AshReveal";
import CodeBlock from "./CodeBlock";
import DojoLoader from "./DojoLoader";
import { useScrollFocus } from "./ScrollFocus";

const micro = "font-mono text-xs font-medium tracking-[.14em] uppercase";

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  Easy: "border-positive-soft/35 bg-positive-soft/12 text-positive",
  Medium: "border-warning/35 bg-warning/12 text-warning",
  Hard: "border-vermilion/35 bg-vermilion/12 text-vermilion",
};

type LeftTab = "description" | "solution";
type OutputTab = "result" | "preview" | "console";

export default function ExerciseCompiler({
  topic,
  question,
  solved,
  darkMode,
  unlockAll = false,
  onMarkSolved,
  onBack,
  onOpenExercise,
}: {
  topic: ExerciseTopic;
  question: ExerciseQuestion;
  solved: boolean;
  darkMode: boolean;
  unlockAll?: boolean;
  onMarkSolved: (questionId: string, difficulty: Difficulty) => boolean;
  onBack: () => void;
  onOpenExercise: (id: string) => void;
}) {
  const isOutputMode = topic.id === "exercise-output";
  const xpReward = getExerciseXp(question.difficulty);

  // Maximum copy protection everywhere EXCEPT inside the editable compiler textarea!
  const { warning: copyWarning, blockProps } = useCopyGuard(true);

  // Build rich full-program dry-run walkthrough plan
  const t = useTranslate();
  const dryRun = useMemo(() => buildDryRunPlan(topic.id, question, t), [topic.id, question, t]);

  const [code, setCode] = useState(question.code);
  const [predictedOutput, setPredictedOutput] = useState("");
  const [leftTab, setLeftTab] = useState<LeftTab>("description");
  const [outputTab, setOutputTab] = useState<OutputTab>(isOutputMode ? "console" : "result");

  // Solution stays strictly hidden until the user taps the Solution button
  const [solutionUnlocked, setSolutionUnlocked] = useState(false);
  const [ashTrigger, setAshTrigger] = useState(0);

  // Embedded live dry-run sandbox state inside the Solution tab
  const [dryRunRunId, setDryRunRunId] = useState(0);
  const [dryRunSrcDoc, setDryRunSrcDoc] = useState("");
  const [dryRunLogs, setDryRunLogs] = useState<ConsoleEntry[]>([]);
  const [dryRunError, setDryRunError] = useState<string | null>(null);

  // Main compiler sandbox execution state
  const [isRunning, setIsRunning] = useState(false);
  const [runPhaseLabel, setRunPhaseLabel] = useState("Compiling TSX…");
  const [runId, setRunId] = useState(0);
  const [srcDoc, setSrcDoc] = useState("");
  const [compileError, setCompileError] = useState<string | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [xpJustAwarded, setXpJustAwarded] = useState<number | null>(null);

  const pendingSubmitRef = useRef<{
    runId: number;
    compileResult: TranspileResult;
    codeSnapshot: string;
    guessSnapshot: string;
  } | null>(null);
  const runtimeErrorsRef = useRef<string[]>([]);
  const finishTimerRef = useRef<number | null>(null);
  const leftPaneScrollRef = useRef<HTMLDivElement>(null);

  // Scroll-linked focus inside the problem description & dry-run walkthrough
  useScrollFocus(leftPaneScrollRef, [question.id, leftTab, solutionUnlocked], leftPaneScrollRef);

  // Reset workspace whenever the user switches to a different exercise
  useEffect(() => {
    setCode(question.code);
    setPredictedOutput("");
    setLeftTab("description");
    setOutputTab(topic.id === "exercise-output" ? "console" : "preview");
    setSolutionUnlocked(false);
    setAshTrigger(0);
    setDryRunSrcDoc("");
    setDryRunLogs([]);
    setDryRunError(null);
    setSrcDoc("");
    setCompileError(null);
    setConsoleLogs([]);
    setRuntimeErrors([]);
    runtimeErrorsRef.current = [];
    setEvaluation(null);
    setXpJustAwarded(null);
    setIsRunning(false);
    pendingSubmitRef.current = null;
    if (finishTimerRef.current) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  }, [question.id, question.code, topic.id]);

  // Listen to both main compiler sandbox & solution dry-run sandbox iframe messages
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const data = event.data as
        | {
            source?: string;
            runId?: number;
            type?: string;
            level?: ConsoleEntry["level"];
            args?: string[];
            message?: string;
          }
        | undefined;
      if (!data || data.source !== "dojo-sandbox") return;

      // Negative runIds belong to the embedded Solution Dry-Run sandbox
      if (typeof data.runId === "number" && data.runId < 0) {
        if (data.type === "console" && data.level && Array.isArray(data.args)) {
          setDryRunLogs((prev) => [...prev.slice(-80), { level: data.level!, args: data.args! }]);
        } else if (data.type === "runtime-error" && data.message) {
          setDryRunError(data.message);
          setDryRunLogs((prev) => [...prev.slice(-80), { level: "error", args: [data.message!] }]);
        }
        return;
      }

      if (data.type === "console" && data.level && Array.isArray(data.args)) {
        setConsoleLogs((prev) => [...prev.slice(-100), { level: data.level!, args: data.args! }]);
      } else if (data.type === "runtime-error" && data.message) {
        runtimeErrorsRef.current = [...runtimeErrorsRef.current, data.message];
        setRuntimeErrors((prev) => [...prev, data.message!]);
        setConsoleLogs((prev) => [...prev.slice(-100), { level: "error", args: [data.message!] }]);
      } else if (data.type === "run-complete") {
        const pending = pendingSubmitRef.current;
        if (pending && pending.runId === data.runId) {
          pendingSubmitRef.current = null;
          if (finishTimerRef.current) {
            window.clearTimeout(finishTimerRef.current);
            finishTimerRef.current = null;
          }
          finalizeSubmission(
            pending.compileResult,
            pending.codeSnapshot,
            pending.guessSnapshot,
            runtimeErrorsRef.current,
          );
        } else {
          setIsRunning(false);
        }
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  });

  const finalizeSubmission = useCallback(
    (
      compileResult: TranspileResult,
      codeSnapshot: string,
      guessSnapshot: string,
      errors: string[],
    ) => {
      const result = evaluateSubmission({
        topicId: topic.id,
        question,
        userCode: codeSnapshot,
        predictedOutput: guessSnapshot,
        compileResult,
        runtimeErrors: errors,
      });

      let newlyEarned = 0;
      if (result.passed) {
        const wasNew = onMarkSolved(question.id, question.difficulty);
        if (wasNew) {
          newlyEarned = xpReward;
        }
      }

      setXpJustAwarded(newlyEarned > 0 ? newlyEarned : result.passed ? 0 : null);
      setEvaluation({
        ...result,
        xpAwarded: newlyEarned,
      });
      setIsRunning(false);
      setOutputTab("result");
    },
    [onMarkSolved, question, topic.id, xpReward],
  );

  const handleRun = useCallback(() => {
    setCompileError(null);
    setConsoleLogs([]);
    setRuntimeErrors([]);
    runtimeErrorsRef.current = [];
    setRunPhaseLabel("Transpiling TSX…");
    setIsRunning(true);
    pendingSubmitRef.current = null;

    const compiled = transpileCode(code);
    if (!compiled.ok) {
      setIsRunning(false);
      const msg = compiled.line ? `Line ${compiled.line}: ${compiled.error}` : compiled.error;
      setCompileError(msg);
      setConsoleLogs([{ level: "error", args: [msg] }]);
      setOutputTab("console");
      return;
    }

    const nextRun = runId + 1;
    setRunId(nextRun);
    setRunPhaseLabel("Executing in sandbox…");
    setSrcDoc(buildSandboxSrcDoc(compiled.js, compiled.componentName, darkMode, nextRun));
    setOutputTab(isOutputMode ? "console" : "preview");

    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    finishTimerRef.current = window.setTimeout(() => {
      setIsRunning(false);
    }, 1200);
  }, [code, darkMode, isOutputMode, runId]);

  const handleSubmit = useCallback(() => {
    setCompileError(null);
    setConsoleLogs([]);
    setRuntimeErrors([]);
    runtimeErrorsRef.current = [];
    setEvaluation(null);
    setXpJustAwarded(null);
    setRunPhaseLabel("Compiling & scoring submission…");
    setIsRunning(true);
    setOutputTab("result");

    const compiled = transpileCode(code);

    if (isOutputMode) {
      window.setTimeout(() => {
        finalizeSubmission(compiled, code, predictedOutput, []);
      }, 420);
      return;
    }

    if (!compiled.ok) {
      const msg = compiled.line ? `Line ${compiled.line}: ${compiled.error}` : compiled.error;
      setCompileError(msg);
      setConsoleLogs([{ level: "error", args: [msg] }]);
      window.setTimeout(() => {
        finalizeSubmission(compiled, code, predictedOutput, []);
      }, 360);
      return;
    }

    const nextRun = runId + 1;
    setRunId(nextRun);
    pendingSubmitRef.current = {
      runId: nextRun,
      compileResult: compiled,
      codeSnapshot: code,
      guessSnapshot: predictedOutput,
    };
    setSrcDoc(buildSandboxSrcDoc(compiled.js, compiled.componentName, darkMode, nextRun));

    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    finishTimerRef.current = window.setTimeout(() => {
      const pending = pendingSubmitRef.current;
      if (pending && pending.runId === nextRun) {
        pendingSubmitRef.current = null;
        finalizeSubmission(
          pending.compileResult,
          pending.codeSnapshot,
          pending.guessSnapshot,
          runtimeErrorsRef.current,
        );
      }
    }, 1050);
  }, [code, darkMode, finalizeSubmission, isOutputMode, predictedOutput, runId]);

  // Execute the full runnable dry-run solution inside its own embedded sandbox
  const handleRunDryRunLive = useCallback(() => {
    setDryRunLogs([]);
    setDryRunError(null);
    const compiled = transpileCode(dryRun.fullProgram);
    if (!compiled.ok) {
      setDryRunError(compiled.error);
      setDryRunLogs([{ level: "error", args: [compiled.error] }]);
      return;
    }
    const nextNegId = -(Math.abs(dryRunRunId) + 1);
    setDryRunRunId(nextNegId);
    setDryRunSrcDoc(
      buildSandboxSrcDoc(compiled.js, dryRun.runnableComponent || compiled.componentName, darkMode, nextNegId),
    );
  }, [darkMode, dryRun.fullProgram, dryRun.runnableComponent, dryRunRunId]);

  // Keyboard shortcuts: Cmd/Ctrl+Enter to Run, Cmd/Ctrl+Shift+Enter to Submit
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey) handleSubmit();
        else handleRun();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleRun, handleSubmit]);

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      setCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  }

  function handleRevealSolution() {
    setLeftTab("solution");
    if (!solutionUnlocked) {
      setSolutionUnlocked(true);
      setAshTrigger((t) => t + 1);
    }
  }

  const lineCount = useMemo(() => Math.max(12, code.split("\n").length), [code]);

  const exerciseIndex = allExercises.findIndex((e) => e.question.id === question.id);
  const nextExercise = useMemo(() => {
    if (exerciseIndex < 0) return null;
    for (let i = exerciseIndex + 1; i < allExercises.length; i++) {
      if (unlockAll || isExerciseFree(allExercises[i].question.difficulty)) {
        return allExercises[i];
      }
    }
    return null;
  }, [exerciseIndex, unlockAll]);

  return (
    <main
      id="main"
      tabIndex={-1}
      {...blockProps}
      className="no-copy-print-hide animate-enter min-h-[calc(100dvh-60px)] bg-paper sm:min-h-[calc(100dvh-78px)]"
    >
      {/* Subtle toast when user attempts to copy protected question text */}
      {copyWarning && (
        <div
          role="status"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-vermilion/40 bg-obsidian px-4 py-2 text-center font-mono text-[11px] font-medium text-on-obsidian shadow-lg sm:text-xs"
        >
          🔒 {copyWarning}
        </div>
      )}

      {/* Sticky LeetCode-style workspace bar */}
      <div className="no-copy select-none border-b border-rule bg-sheet px-3.5 py-2.5 sm:px-6 sm:py-3">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-sm border border-rule bg-paper px-2.5 font-mono text-[10px] font-semibold tracking-[.08em] uppercase text-ink transition-colors hover:border-vermilion hover:text-vermilion sm:gap-1.5 sm:px-3 sm:text-[11px]"
            >
              ← Back
            </button>
            <div className="min-w-0">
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
                  {solved ? `Solved · ${xpReward} XP` : `+${xpReward} XP`}
                </span>
              </div>
              <h1 className="mt-0.5 [overflow-wrap:anywhere] font-serif text-lg leading-tight tracking-[-.025em] text-ink sm:text-xl">
                {question.title}
              </h1>
            </div>
          </div>

          <div
            data-tour="compiler-actions"
            className="flex flex-wrap items-center gap-2"
          >
            {!isOutputMode && (
              <button
                type="button"
                onClick={() => {
                  setCode(question.code);
                  setCompileError(null);
                }}
                className="inline-flex min-h-9 items-center rounded-sm border border-rule bg-paper px-3 text-xs font-semibold text-muted transition-colors hover:border-ink/40 hover:text-ink"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleRevealSolution}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-bold transition-colors ${
                leftTab === "solution" && solutionUnlocked
                  ? "border-vermilion bg-vermilion/12 text-vermilion"
                  : "border-rule bg-surface-lo text-ink hover:border-vermilion hover:text-vermilion"
              }`}
            >
              <span aria-hidden="true">✦</span> Solution
            </button>
            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              title="Run code (Ctrl/Cmd + Enter)"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-sm border border-rule bg-surface-mid px-3.5 text-xs font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion disabled:opacity-50"
            >
              <span aria-hidden="true">▶</span> Run
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isRunning}
              title="Submit and score (Ctrl/Cmd + Shift + Enter)"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-sm bg-vermilion-solid px-4 text-xs font-bold text-on-accent transition-colors hover:bg-deep-red disabled:opacity-50"
            >
              {isRunning ? "Scoring…" : "Submit"}
            </button>
          </div>
          <nav aria-label="Jump to compiler panel" className="grid grid-cols-3 gap-1.5 lg:hidden">
            {[
              ["compiler-problem", "Problem"],
              ["compiler-code", "Editor"],
              ["compiler-results", "Output"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })}
                className="min-h-10 rounded-sm border border-rule bg-paper px-2 text-xs font-semibold text-ink"
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main split pane */}
      <div className="mx-auto grid min-w-0 max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-3.5 p-3 sm:gap-4 sm:p-5 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:items-start">
        {/* Left pane: Protected Problem Description & Full Dry-Run Solution */}
        <section id="compiler-problem" className="no-copy flex min-w-0 scroll-mt-24 select-none flex-col overflow-hidden rounded-lg border border-rule bg-sheet lg:sticky lg:top-[86px] lg:max-h-[calc(100dvh-110px)]">
          <div
            role="tablist"
            data-tour="compiler-left-tabs"
            aria-label="Exercise panel tabs"
            className="no-scrollbar flex flex-nowrap overflow-x-auto border-b border-rule bg-surface-lo px-2 pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === "description"}
              onClick={() => setLeftTab("description")}
              className={`min-h-10 shrink-0 rounded-t-md border-b-2 px-3.5 text-xs font-bold tracking-[.06em] whitespace-nowrap uppercase transition-colors sm:px-4 ${
                leftTab === "description"
                  ? "border-vermilion bg-sheet text-vermilion"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              Description
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === "solution"}
              onClick={() => setLeftTab("solution")}
              className={`min-h-10 shrink-0 rounded-t-md border-b-2 px-3.5 text-xs font-bold tracking-[.06em] whitespace-nowrap uppercase transition-colors sm:px-4 ${
                leftTab === "solution"
                  ? "border-vermilion bg-sheet text-vermilion"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              Dry-Run Solution {solutionUnlocked ? "· Revealed" : "· Sealed"}
            </button>
          </div>

          <div ref={leftPaneScrollRef} className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {leftTab === "description" ? (
              <div className="space-y-5">
                <div>
                  <p className={`${micro} text-vermilion`}>
                    Topic {topic.number} · {topic.title}
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl leading-tight tracking-[-.04em] text-ink sm:text-3xl">
                    {question.title}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {question.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-sm border border-rule bg-paper px-2 py-0.5 font-mono text-[10px] tracking-[.06em] text-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="space-y-2 border-t border-rule pt-4">
                  <p className={`${micro} text-muted`}>Challenge</p>
                  <p className="text-sm leading-7 text-ink/95 sm:text-[15px]">{question.prompt}</p>
                </div>

                <div className="rounded-md border border-rule bg-surface-mid p-4">
                  <p className={`${micro} mb-1.5 text-vermilion`}>
                    {isOutputMode ? "Your mission" : "Expected behavior"}
                  </p>
                  <p className="text-sm leading-6 text-ink">
                    {isOutputMode
                      ? "Trace the snippet carefully, run it to observe live logs if you want a hint, and enter your predicted output on the right. Submit to receive your score and XP."
                      : question.expectedOutput}
                  </p>
                </div>

                <div className="rounded-md border border-rule/80 bg-surface-lo/70 p-3.5 text-xs leading-relaxed text-muted">
                  <strong className="text-ink">XP Rules:</strong> Easy +{getExerciseXp("Easy")} XP
                  (Free) · Medium +{getExerciseXp("Medium")} XP (Pro) · Hard +
                  {getExerciseXp("Hard")} XP (Pro). Awarded once on your first accepted submission
                  (score {isOutputMode ? "65+" : "70+"}).
                </div>

                <p className="border-t border-rule pt-3 font-mono text-[11px] text-muted">
                  Source: {question.source}
                </p>
              </div>
            ) : !solutionUnlocked ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-rule bg-surface-lo/70 p-7 text-center">
                <span
                  aria-hidden="true"
                  className="mb-4 grid size-14 place-items-center rounded-full border border-vermilion/30 bg-vermilion/10 font-jp text-2xl text-vermilion"
                >
                  解
                </span>
                <h3 className="font-serif text-2xl tracking-[-.03em] text-ink">
                  Dry-run solution sealed in ash
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  Try solving and submitting first. When you tap the button below, the complete
                  step-by-step dry run, diff, and runnable full program will materialize from ash
                  over 2.7 seconds.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSolutionUnlocked(true);
                    setAshTrigger((t) => t + 1);
                  }}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
                >
                  <span aria-hidden="true">✦</span> Reveal Full Dry-Run Solution
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`${micro} text-vermilion`}>Complete Dry-Run Walkthrough</p>
                  <button
                    type="button"
                    onClick={() => setAshTrigger((t) => t + 1)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-sm border border-rule bg-paper px-2.5 font-mono text-[10px] font-semibold tracking-[.1em] uppercase text-muted transition-colors hover:border-vermilion hover:text-vermilion"
                  >
                    ↻ Replay ash reveal
                  </button>
                </div>

                <AshReveal triggerKey={`${question.id}-${ashTrigger}`}>
                  <div className="space-y-6">
                    {/* 1. Interactive Live Dry-Run Runner */}
                    <div className="rounded-lg border border-vermilion/30 bg-surface-mid p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className={`${micro} text-vermilion`}>Execute full program</p>
                          <p className="mt-0.5 text-xs text-muted">
                            Run the complete solution end-to-end inside the sandbox with live
                            trace logs.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleRunDryRunLive}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-sm bg-vermilion-solid px-3.5 text-xs font-bold text-on-accent transition-colors hover:bg-deep-red"
                          >
                            <span aria-hidden="true">▶</span> Run Dry-Run Live
                          </button>
                          {!isOutputMode && (
                            <button
                              type="button"
                              onClick={() => {
                                setCode(dryRun.fullProgram);
                                setOutputTab("preview");
                              }}
                              className="inline-flex min-h-9 items-center rounded-sm border border-rule bg-sheet px-3 text-xs font-semibold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
                            >
                              Load into Editor
                            </button>
                          )}
                        </div>
                      </div>

                      {dryRunSrcDoc && (
                        <div className="mt-3 grid gap-2.5">
                          <iframe
                            key={dryRunRunId}
                            title={`Dry-run execution for ${question.title}`}
                            sandbox="allow-scripts"
                            srcDoc={dryRunSrcDoc}
                            className="h-[150px] w-full rounded-sm border border-rule bg-paper"
                          />
                          <div className="max-h-[140px] space-y-1 overflow-y-auto rounded-sm border border-[#3a423a] bg-[#181c18] p-2.5 font-mono text-[11px]">
                            <p className="text-[10px] tracking-[.12em] uppercase text-[#8ea18a]">
                              Live dry-run trace console
                            </p>
                            {dryRunLogs.length === 0 ? (
                              <p className="text-[#8ea18a] italic">
                                Interact with the rendered preview above to watch live trace logs…
                              </p>
                            ) : (
                              dryRunLogs.map((entry, idx) => (
                                <div
                                  key={idx}
                                  className={
                                    entry.level === "error"
                                      ? "text-[#f29d8d]"
                                      : entry.level === "warn"
                                        ? "text-[#e8c67d]"
                                        : "text-[#f5e8cb]"
                                  }
                                >
                                  <span className="mr-1.5 opacity-60">&gt;</span>
                                  {entry.args.join(" ")}
                                </div>
                              ))
                            )}
                            {dryRunError && (
                              <p className="text-[#f29d8d]">Error: {dryRunError}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. Before vs. After Line Diff */}
                    {dryRun.diffLines.length > 0 && (
                      <div>
                        <p className={`${micro} mb-2 text-muted`}>Before vs. After Diff</p>
                        <div className="overflow-x-auto rounded-sm border border-[#3a423a] bg-[#1f241f] font-mono text-[12px] leading-relaxed">
                          {dryRun.diffLines.map((line, idx) => (
                            <div
                              key={idx}
                              className={`flex gap-2 px-3 py-0.5 whitespace-pre ${
                                line.kind === "removed"
                                  ? "bg-[#a03224]/25 text-[#f7b2a4]"
                                  : line.kind === "added"
                                    ? "bg-[#3d5f53]/30 text-[#b7e4c7]"
                                    : "text-[#c7bc9f]/80"
                              }`}
                            >
                              <span className="w-3 shrink-0 select-none opacity-75">
                                {line.kind === "removed"
                                  ? "−"
                                  : line.kind === "added"
                                    ? "+"
                                    : " "}
                              </span>
                              <span>{line.text || " "}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Step-by-Step Dry-Run Execution Timeline */}
                    <div>
                      <p className={`${micro} mb-2.5 text-vermilion`}>
                        Step-by-step dry-run execution ({dryRun.phases.length} steps)
                      </p>
                      <ol className="space-y-3 border-l-2 border-rule pl-4">
                        {dryRun.phases.map((step) => (
                          <li
                            key={step.step}
                            data-focus-block
                            className="relative rounded-md border border-rule bg-paper p-3.5"
                          >
                            <span
                              aria-hidden="true"
                              className="absolute -left-[25px] top-4 grid size-4 place-items-center rounded-full bg-vermilion-solid font-mono text-[9px] font-bold text-on-accent"
                            >
                              {step.step}
                            </span>
                            <p className="font-mono text-[10px] font-semibold tracking-[.12em] uppercase text-vermilion">
                              {step.phase}
                            </p>
                            <h4 className="mt-0.5 text-sm font-bold text-ink">{step.title}</h4>
                            <p className="mt-1.5 text-xs leading-6 text-ink/90">{step.detail}</p>
                            {step.codeFocus && (
                              <pre className="mt-2 overflow-x-auto rounded-sm border border-[#3a423a] bg-[#202620] px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[#f5e8cb]">
                                <code>{step.codeFocus}</code>
                              </pre>
                            )}
                            <p className="mt-2 border-t border-rule/70 pt-1.5 font-mono text-[10px] text-muted">
                              <strong className="text-ink">Memory / State:</strong>{" "}
                              {step.memoryState}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* 4. Complete Runnable Full Program */}
                    <div>
                      <p className={`${micro} mb-1 text-muted`}>Complete runnable full program</p>
                      <CodeBlock
                        code={dryRun.fullProgram}
                        language="tsx"
                        title={`FullDryRun_${question.id}.tsx`}
                        ariaLabel={`Complete runnable solution for ${question.title}`}
                        allowCopy={false}
                      />
                    </div>

                    {/* 5. Edge Cases & Verification */}
                    <div className="rounded-md border border-rule bg-tint-sage p-4">
                      <p className={`${micro} mb-2 text-positive`}>Edge cases &amp; verification</p>
                      <ul className="space-y-1.5 text-xs leading-6 text-ink/90">
                        {dryRun.edgeCases.map((ec, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="font-mono text-positive">✓</span>
                            <span>{ec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 6. Key Takeaways */}
                    <div className="rounded-md border border-rule bg-surface-lo p-3.5 text-xs text-muted">
                      <p className={`${micro} mb-1.5 text-ink`}>Key takeaways</p>
                      <ul className="space-y-1">
                        {dryRun.takeaways.map((t, i) => (
                          <li key={i}>• {t}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </AshReveal>
              </div>
            )}
          </div>
        </section>

        {/* Right pane: Compiler Editor (ONLY place where typing/copying user code is allowed!) */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Code editor card */}
          <section
            id="compiler-code"
            data-tour="compiler-editor"
            className="min-w-0 scroll-mt-24 overflow-hidden rounded-lg border border-[#3a423a] bg-[#1f241f]"
          >
            <div className="no-copy flex min-h-10 select-none flex-wrap items-center justify-between gap-2 border-b border-[#3a423a] bg-[#181c18] px-3.5 py-1.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] font-semibold tracking-[.12em] uppercase text-[#e8ae7d]">
                  {isOutputMode ? "Trace.tsx" : "Solution.tsx"}
                </span>
                <span className="rounded-sm border border-[#4c564c] px-1.5 py-0.5 font-mono text-[10px] text-[#9eb09b]">
                  {isOutputMode ? "Read-only · Copy locked" : "Compiler · Editable"}
                </span>
              </div>
              <span className="hidden font-mono text-[10px] text-[#9eb09b] sm:inline">
                Ctrl/⌘+Enter to run
              </span>
            </div>

            <div className="compiler-editor-scroll relative flex max-h-[55dvh] min-h-[210px] overflow-auto lg:max-h-[420px] lg:min-h-[260px]">
              {/* Line numbers */}
              <div
                aria-hidden="true"
                className="no-copy sticky left-0 z-10 shrink-0 select-none border-r border-[#333b33] bg-[#1a1f1a] px-2 py-3 text-right font-mono text-[12px] leading-[1.65] text-[#6d7c6d] sm:px-3"
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                readOnly={isOutputMode}
                data-allow-copy={isOutputMode ? undefined : "true"}
                spellCheck={false}
                wrap="off"
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                aria-label={isOutputMode ? "Exercise code to trace" : "React TSX code editor"}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                rows={Math.max(12, Math.min(26, code.split("\n").length + 2))}
                className={`min-w-0 flex-1 resize-y overflow-auto border-0 bg-[#1f241f] p-3 font-mono text-[13px] leading-[1.65] whitespace-pre text-[#f5e8cb] caret-[#e8ae7d] focus:outline-none ${
                  isOutputMode ? "no-copy select-none cursor-default" : ""
                }`}
              />
            </div>
          </section>

          {/* Prediction box for Guess-the-Output drills */}
          {isOutputMode && (
            <section className="rounded-lg border border-rule bg-sheet p-4">
              <label
                htmlFor="predicted-output-box"
                className={`${micro} no-copy mb-2 block select-none text-vermilion`}
              >
                Your predicted output
              </label>
              <textarea
                id="predicted-output-box"
                data-allow-copy="true"
                value={predictedOutput}
                onChange={(e) => setPredictedOutput(e.target.value)}
                rows={3}
                placeholder="Type what logs to the console or renders on screen (in order)..."
                className="w-full rounded-sm border border-rule bg-paper p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-muted/70 focus:border-vermilion focus:outline-none"
              />
            </section>
          )}

          {/* Output / Test / Preview dock */}
          <section
            id="compiler-results"
            data-tour="compiler-output"
            className="no-copy min-w-0 scroll-mt-24 select-none overflow-hidden rounded-lg border border-rule bg-sheet"
          >
            <div
              role="tablist"
              aria-label="Compiler output tabs"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-surface-lo px-2 pt-2"
            >
              <div className="flex min-w-0 flex-wrap">
                {(
                  [
                    ["result", evaluation ? `Result · ${evaluation.score}/100` : "Result & Score"],
                    ["preview", "Live Preview"],
                    ["console", `Console${consoleLogs.length ? ` (${consoleLogs.length})` : ""}`],
                  ] as [OutputTab, string][]
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={outputTab === tab}
                    onClick={() => setOutputTab(tab)}
                    className={`min-h-9 shrink-0 rounded-t-md border-b-2 px-3 text-xs font-bold tracking-[.05em] whitespace-nowrap uppercase transition-colors sm:px-3.5 sm:tracking-[.06em] ${
                      outputTab === tab
                        ? "border-vermilion bg-sheet text-vermilion"
                        : "border-transparent text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {compileError && (
                <span className="mb-1.5 mr-2 rounded-sm bg-vermilion/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-vermilion">
                  Compile error
                </span>
              )}
            </div>

            <div className="min-h-[200px] min-w-0 p-3 sm:min-h-[240px] sm:p-4">
              {isRunning && (
                <div className="mb-3">
                  <DojoLoader compact label={runPhaseLabel} />
                </div>
              )}

              {/* Result & Score tab */}
              {outputTab === "result" && (
                <div>
                  {!evaluation ? (
                    <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
                      <p className="font-serif text-xl text-ink">Ready when you are</p>
                      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted">
                        Click <strong className="text-ink">Run</strong> to execute and inspect your
                        component live, then <strong className="text-ink">Submit</strong> to get
                        your score (0–100), error feedback, and +{xpReward} XP.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Score banner */}
                      <div
                        className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4 ${
                          evaluation.passed
                            ? "border-positive-soft/45 bg-positive-soft/12"
                            : "border-vermilion/40 bg-vermilion/10"
                        }`}
                      >
                        <div>
                          <p
                            className={`${micro} ${
                              evaluation.passed ? "text-positive" : "text-vermilion"
                            }`}
                          >
                            {evaluation.passed ? "✓ Accepted" : "✗ Needs work"}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-ink">
                            {evaluation.summary}
                          </p>
                          {xpJustAwarded !== null && evaluation.passed && (
                            <p className="mt-1 font-mono text-xs text-positive">
                              {xpJustAwarded > 0
                                ? `+${xpJustAwarded} XP added to your Dojo profile!`
                                : "Already solved — XP was previously awarded."}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span
                            className={`font-serif text-4xl font-semibold tracking-tight ${
                              evaluation.passed ? "text-positive" : "text-vermilion"
                            }`}
                          >
                            {evaluation.score}
                          </span>
                          <span className="font-mono text-xs text-muted"> / 100</span>
                        </div>
                      </div>

                      {/* Score bar */}
                      <div className="h-2 overflow-hidden rounded-full bg-surface-hi">
                        <div
                          className={`h-full rounded-full transition-[width] duration-700 ${
                            evaluation.passed ? "bg-positive-soft" : "bg-vermilion-solid"
                          }`}
                          style={{ width: `${evaluation.score}%` }}
                        />
                      </div>

                      {/* Checks breakdown */}
                      <ul className="space-y-2">
                        {evaluation.checks.map((check, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 rounded-md border border-rule bg-paper/70 px-3 py-2.5 text-xs"
                          >
                            <span
                              className={`mt-0.5 font-mono font-bold ${
                                check.passed ? "text-positive" : "text-vermilion"
                              }`}
                            >
                              {check.passed ? "✓" : "✗"}
                            </span>
                            <div>
                              <p className="font-bold text-ink">{check.label}</p>
                              <p className="mt-0.5 text-muted">{check.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {/* Specific error diagnostics */}
                      {evaluation.errors.length > 0 && (
                        <div className="rounded-md border-l-2 border-vermilion bg-tint-rose p-3.5">
                          <p className={`${micro} mb-1.5 text-vermilion`}>What went wrong</p>
                          <ul className="space-y-1 text-xs leading-relaxed text-ink">
                            {evaluation.errors.map((err, i) => (
                              <li key={i}>• {err}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {!evaluation.passed && (
                          <button
                            type="button"
                            onClick={handleRevealSolution}
                            className="text-xs font-bold text-vermilion hover:underline"
                          >
                            Stuck? Tap to reveal full dry-run solution →
                          </button>
                        )}
                        {evaluation.passed && nextExercise && (
                          <button
                            type="button"
                            onClick={() => onOpenExercise(nextExercise.question.id)}
                            className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-sm bg-vermilion-solid px-4 text-xs font-bold text-on-accent transition-colors hover:bg-deep-red"
                          >
                            Next: {nextExercise.question.id} →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sandboxed Live Preview tab */}
              <div className={outputTab === "preview" ? "block" : "hidden"}>
                {srcDoc ? (
                  <iframe
                    key={runId}
                    title={`Live preview for ${question.title}`}
                    sandbox="allow-scripts"
                    srcDoc={srcDoc}
                    className="h-[240px] w-full rounded-md border border-rule bg-paper"
                  />
                ) : (
                  <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
                    <p className="text-sm font-semibold text-ink">No preview rendered yet</p>
                    <p className="mt-1 text-xs text-muted">
                      Hit <strong className="text-ink">Run</strong> to render your React code in an
                      isolated sandbox.
                    </p>
                  </div>
                )}
              </div>

              {/* Console tab */}
              {outputTab === "console" && (
                <div className="max-h-[260px] space-y-1.5 overflow-y-auto rounded-md border border-[#3a423a] bg-[#181c18] p-3 font-mono text-xs">
                  {consoleLogs.length === 0 ? (
                    <p className="text-[#8ea18a] italic">
                      Console output will appear here when you run the code…
                    </p>
                  ) : (
                    consoleLogs.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`flex gap-2 border-b border-[#2b322b] pb-1 last:border-0 ${
                          entry.level === "error"
                            ? "text-[#f29d8d]"
                            : entry.level === "warn"
                              ? "text-[#e8c67d]"
                              : "text-[#f5e8cb]"
                        }`}
                      >
                        <span className="shrink-0 opacity-60">&gt;</span>
                        <span className="whitespace-pre-wrap break-words">
                          {entry.args.join(" ")}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
