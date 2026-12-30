import type { ExerciseQuestion } from "./types";

export type DiffLine = {
  kind: "unchanged" | "removed" | "added";
  text: string;
};

export type DryRunStep = {
  step: number;
  phase: string;
  title: string;
  codeFocus?: string;
  memoryState: string;
  detail: string;
};

export type DryRunPlan = {
  diffLines: DiffLine[];
  fullProgram: string;
  runnableComponent: string;
  phases: DryRunStep[];
  edgeCases: string[];
  takeaways: string[];
};

/**
 * Simple LCS-based line diff so learners can immediately see removed buggy lines
 * and added fixed lines side by side.
 */
function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r\n/g, "\n").split("\n");
  const b = after.replace(/\r\n/g, "\n").split("\n");

  const n = a.length;
  const m = b.length;
  // Cap DP size for huge snippets
  if (n * m > 12000) {
    return [
      ...a.map((text) => ({ kind: "removed" as const, text })),
      ...b.map((text) => ({ kind: "added" as const, text })),
    ];
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i].trim() === b[j].trim()) dp[i][j] = 1 + dp[i + 1][j + 1];
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].trim() === b[j].trim()) {
      result.push({ kind: "unchanged", text: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ kind: "removed", text: a[i] });
      i++;
    } else {
      result.push({ kind: "added", text: b[j] });
      j++;
    }
  }
  while (i < n) result.push({ kind: "removed", text: a[i++] });
  while (j < m) result.push({ kind: "added", text: b[j++] });
  return result;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z`"'(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function detectHooks(src: string): string[] {
  const matches = src.match(/\buse[A-Z][A-Za-z0-9]*/g) ?? [];
  return [...new Set(matches)];
}

/**
 * Wrap any exercise solution into a complete, self-contained runnable React program
 * with trace `console.log` checkpoints and mock helpers for any referenced external helpers.
 */
function buildFullProgram(topicId: string, question: ExerciseQuestion): { code: string; entryName: string } {
  const core = (question.solution ?? question.code).trim();

  // Detect common undefined helper calls in snippet exercises and provide trace stubs
  const helperStubs: string[] = [];
  if (/\bbuildSortedIndex\s*\(/.test(core) && !/function\s+buildSortedIndex/.test(core)) {
    helperStubs.push(
      `function buildSortedIndex(items) {
  console.log("[helper] buildSortedIndex called with", items.length, "records");
  return [...items].sort();
}`,
    );
  }
  if (/\blogClick\s*\(/.test(core) && !/function\s+logClick/.test(core)) {
    helperStubs.push(
      `function logClick(eventName) {
  console.log("[analytics] click:", eventName);
}`,
    );
  }
  if (/\bbuildIndex\s*\(/.test(core) && !/function\s+buildIndex/.test(core)) {
    helperStubs.push(
      `function buildIndex(items) {
  console.log("[helper] buildIndex executed");
  return items;
}`,
    );
  }

  // Detect if the core already defines `function App`
  const hasApp = /\bfunction\s+App\s*[<(]|\bconst\s+App\s*=/.test(core);

  // Detect primary component or hook name
  const fnNames = [...core.matchAll(/(?:export\s+(?:default\s+)?)?function\s+([A-Za-z_$][\w$]*)/g)].map(
    (m) => m[1],
  );
  const primaryComponent = fnNames.find((n) => /^[A-Z]/.test(n));
  const primaryHook = fnNames.find((n) => /^use[A-Z]/.test(n));

  // Build a clean live wrapper App so clicking "Run Dry-Run Live" renders & logs visibly
  let harness = "";
  let entryName = "App";

  if (hasApp) {
    entryName = "App";
    harness = `// Trace note: App is ready to execute directly.
console.log("[dry-run] Mounted ${question.id}: ${question.title.replace(/"/g, "'")}");`;
  } else if (primaryComponent === "SearchBox") {
    harness = `function App() {
  console.log("[dry-run] Initial render -> SearchBox mounts with ref callback");
  return (
    <div style={{ padding: 12 }}>
      <p style={{ fontSize: 12, opacity: 0.75, marginBottom: 6 }}>
        Dry-run harness · SearchBox
      </p>
      <SearchBox />
    </div>
  );
}`;
  } else if (primaryComponent === "RecordExplorer") {
    harness = `const SAMPLE_RECORDS = ["Suspense", "Fiber", "Hooks", "Portals"];
function App() {
  console.log("[dry-run] Rendering RecordExplorer — type in the box to verify buildSortedIndex does NOT re-run");
  return <RecordExplorer records={SAMPLE_RECORDS} />;
}`;
  } else if (primaryHook === "useToggle") {
    harness = `function App() {
  const [open, toggle, setOpen] = useToggle(false);
  console.log("[dry-run] useToggle state -> open:", open);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <p>Current state: <strong>{String(open)}</strong></p>
      <div>
        <button onClick={toggle}>toggle() (via event)</button>
        <button onClick={() => toggle(true)}>toggle(true)</button>
        <button onClick={() => setOpen(false)}>setOpen(false)</button>
      </div>
    </div>
  );
}`;
  } else if (primaryHook === "usePreviousDistinct") {
    harness = `const STATUSES = ["idle", "saving", "saved"];
function App() {
  const [idx, setIdx] = useState(0);
  const status = STATUSES[idx];
  const prev = usePreviousDistinct(status);
  console.log("[dry-run] status:", status, "| prevDistinct:", prev);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <p>Previous distinct: <strong>{prev ?? "undefined"}</strong> → Current: <strong>{status}</strong></p>
      <div>
        <button onClick={() => setIdx((i) => i)}>Re-render same value</button>
        <button onClick={() => setIdx((i) => (i + 1) % STATUSES.length)}>Next status</button>
      </div>
    </div>
  );
}`;
  } else if (primaryComponent) {
    // Check if the component is already called inside Usage or needs mounting
    entryName = primaryComponent;
    harness = `function App() {
  console.log("[dry-run] Mounted <${primaryComponent} /> for ${question.id}");
  return <${primaryComponent} />;
}`;
  } else {
    entryName = "App";
    harness = `function App() {
  console.log("[dry-run] Executed ${question.id} successfully.");
  return (
    <div style={{ padding: 12 }}>
      <p><strong>${question.id}</strong>: Dry-run module evaluated cleanly.</p>
      <p style={{ fontSize: 12, opacity: 0.75 }}>Check the trace console below for step-by-step output.</p>
    </div>
  );
}`;
  }

  // Strip duplicate `export default` lines before composing full program
  const header = [
    `// ───────────────────────────────────────────────────────────────`,
    `// Full Runnable Dry-Run · ${question.id} (${question.difficulty})`,
    `// ${question.title}`,
    `// ───────────────────────────────────────────────────────────────`,
  ].join("\n");

  const blocks = [header];
  if (helperStubs.length > 0) {
    blocks.push(`// Trace helper stubs (injected so this program runs end-to-end)\n${helperStubs.join("\n\n")}`);
  }
  blocks.push(core);
  if (!hasApp && topicId !== "exercise-output") {
    blocks.push(`// Full runnable entry harness\n${harness}`);
  } else if (topicId === "exercise-output") {
    blocks.push(`// Trace marker\nconsole.log("[dry-run] Expected trace:", ${JSON.stringify(question.expectedOutput)});`);
  }

  return {
    code: blocks.join("\n\n"),
    entryName: hasApp ? "App" : primaryComponent && !harness.includes("function App()") ? primaryComponent : "App",
  };
}

/**
 * Generate a rich, explainable, multi-phase dry-run walkthrough for any exercise.
 */
export function buildDryRunPlan(
  topicId: string,
  question: ExerciseQuestion,
  localize: (text: string) => string = (text) => text,
): DryRunPlan {
  const solution = question.solution ?? question.code;
  const diffLines = question.solution ? computeLineDiff(question.code, solution) : [];
  const addedLines = diffLines.filter((d) => d.kind === "added").map((d) => d.text.trim()).filter(Boolean);
  const removedLines = diffLines.filter((d) => d.kind === "removed").map((d) => d.text.trim()).filter(Boolean);
  const hooks = detectHooks(solution);
  const explanationSentences = splitSentences(localize(question.explanation));
  const { code: fullProgram, entryName } = buildFullProgram(topicId, question);

  const phases: DryRunStep[] = [];
  let stepNo = 1;

  // Phase 1: Diagnosis / Starting state
  phases.push({
    step: stepNo++,
    phase: "01 · Starting State",
    title:
      topicId === "exercise-fix"
        ? "Inspect the failing pattern in starter code"
        : topicId === "exercise-feature"
          ? "Review the API contract & missing implementation"
          : "Freeze the initial state before mounting",
    codeFocus: removedLines.slice(0, 3).join("\n") || question.code.split("\n").slice(0, 4).join("\n"),
    memoryState:
      hooks.length > 0
        ? `Hooks involved: ${hooks.join(", ")}`
        : "Pure component / JS execution context",
    detail:
      topicId === "exercise-fix"
        ? localize(question.prompt)
        : topicId === "exercise-feature"
          ? localize(`Contract requirement: ${question.prompt}`)
          : localize(`Trace setup: ${question.prompt}`),
  });

  // Phase 2: Mount / Hook registration
  phases.push({
    step: stepNo++,
    phase: "02 · Mount & Initialization",
    title: "How React sets up the fiber during initial render",
    codeFocus: addedLines.slice(0, 3).join("\n") || solution.split("\n").slice(0, 5).join("\n"),
    memoryState:
      hooks.length > 0
        ? hooks.map((h, idx) => `Slot #${idx}: ${h}()`).join(" · ")
        : "Fiber node created with initial props & element tree",
    detail:
      hooks.length > 0
        ? `During mount, React allocates persistent hook slots in call order (${hooks.join(" → ")}). Each slot stores state, refs, memoized values, or effect descriptors on the fiber.`
        : "During mount, React calls the component function once to build the initial virtual element tree and commits DOM nodes.",
  });

  // Phase 3: Sentence-by-sentence core dry-run walkthrough
  explanationSentences.forEach((sentence, idx) => {
    const focusLine = addedLines[idx] ?? addedLines[0];
    phases.push({
      step: stepNo++,
      phase: `03 · Step-by-Step Trace (${idx + 1}/${explanationSentences.length})`,
      title:
        idx === 0
          ? "Core mechanism driving the behavior"
          : idx === explanationSentences.length - 1
            ? "Why the final state settles this way"
            : "Next execution step in React's cycle",
      codeFocus: focusLine && topicId !== "exercise-output" ? focusLine : undefined,
      memoryState:
        topicId === "exercise-fix"
          ? idx === 0
            ? "Old bug path eliminated"
            : "Updated fiber state matches React 19 contract"
          : topicId === "exercise-feature"
            ? "Invariant enforced across renders & events"
            : "Console / DOM snapshot advances sequentially",
      detail: sentence,
    });
  });

  // Phase 4: Final verified output
  phases.push({
    step: stepNo++,
    phase: "04 · Expected Result",
    title: "Observed DOM / console behavior after execution",
    memoryState: `Entry: <${entryName} /> · Status: Verified`,
    detail: question.expectedOutput,
  });

  // Edge cases derived from tags & problem type
  const edgeCases: string[] = [
    `StrictMode check: In React dev mode, render bodies, initializers, and effects run twice to expose impure logic—verify behavior stays idempotent.`,
  ];
  if (question.tags.includes("usestate") || question.tags.includes("state")) {
    edgeCases.push(
      `Object.is bailout: Passing a value equal by Object.is skips re-rendering; passing a function directly is treated as an updater (wrap with () => fn to store a function).`,
    );
  }
  if (question.tags.includes("refs")) {
    edgeCases.push(
      `React 19 ref callbacks: Returning a value other than undefined or a cleanup function triggers a type/runtime issue—use block braces { ... } when assigning.`,
    );
  }
  if (question.tags.includes("hooks") || question.tags.includes("performance")) {
    edgeCases.push(
      `Re-render stability: Keep hook call order unconditional and ensure expensive mount calculations use lazy initializers instead of running on every keystroke.`,
    );
  }
  if (question.tags.includes("typescript")) {
    edgeCases.push(
      `Type contract: Ensure the runtime behavior matches the strict React 19 TypeScript signature without casting away safety.`,
    );
  }

  const takeaways: string[] = [
    `Root concept: ${question.tags.map((t) => `#${t}`).join(" ")}`,
    `Reference: ${question.source}`,
  ];
  if (removedLines.length > 0 || addedLines.length > 0) {
    takeaways.push(
      `Minimal diff: ${removedLines.length} line(s) removed · ${addedLines.length} line(s) added.`,
    );
  }

  return {
    diffLines,
    fullProgram,
    runnableComponent: entryName,
    phases,
    edgeCases,
    takeaways,
  };
}
