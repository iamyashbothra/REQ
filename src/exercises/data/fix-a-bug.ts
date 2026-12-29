import type { ExerciseQuestion } from "../types";

export const fixBugQuestions: ExerciseQuestion[] = [
  {
    id: "fix-001",
    title: "React 19 ref callback rejects implicit assignment return",
    difficulty: "Easy",
    prompt:
      "After upgrading to React 19 and `@types/react@19`, TypeScript fails on this ref callback and runtime logs a warning because the callback returns an `HTMLInputElement` instead of `void` or a cleanup function. Fix the ref callback.",
    code: `function SearchBox() {
  let inputEl: HTMLInputElement | null = null;
  return <input ref={(el) => (inputEl = el)} placeholder="Search..." />;
}`,
    solution: `function SearchBox() {
  let inputEl: HTMLInputElement | null = null;
  return (
    <input
      ref={(el) => {
        inputEl = el;
      }}
      placeholder="Search..."
    />
  );
}`,
    expectedOutput:
      "TypeScript compiles cleanly and React stores the DOM node without treating the return value as a ref cleanup function.",
    explanation:
      "React 19 introduced cleanup functions for ref callbacks (mirroring `useEffect`). An arrow function with an expression body `(el) => (inputEl = el)` implicitly returns `HTMLInputElement | null`, which violates the React 19 ref callback contract (`void | (() => void)`). Wrapping the assignment in braces forces an implicit `undefined` return so React does not interpret it as a cleanup callback.",
    tags: ["react-19", "refs", "typescript"],
    source: "react.dev — React 19 Upgrade Guide (Ref cleanup functions)",
  },
  {
    id: "fix-002",
    title: "Storing a function in useState invokes it immediately",
    difficulty: "Easy",
    prompt:
      "A toolbar tries to store the active formatter function in React state, but clicking the button executes the formatter immediately and saves its return value (a string) instead of the function itself. Fix the state initialization and update.",
    code: `type Formatter = (value: number) => string;

function PriceView() {
  const [format, setFormat] = useState<Formatter>((n) => \`$\${n.toFixed(2)}\`);

  const useCompact = () => {
    setFormat((n) => \`\${Math.round(n / 1000)}k\`);
  };

  return (
    <>
      <span>{format(12500)}</span>
      <button onClick={useCompact}>Compact</button>
    </>
  );
}`,
    solution: `type Formatter = (value: number) => string;

function PriceView() {
  const [format, setFormat] = useState<Formatter>(() => (n) => \`$\${n.toFixed(2)}\`);

  const useCompact = () => {
    setFormat(() => (n) => \`\${Math.round(n / 1000)}k\`);
  };

  return (
    <>
      <span>{format(12500)}</span>
      <button onClick={useCompact}>Compact</button>
    </>
  );
}`,
    expectedOutput:
      "Initial render displays `$12500.00`, and clicking Compact displays `13k` without throwing `format is not a function`.",
    explanation:
      "React's `useState` treats any function passed directly to `useState(fn)` as a lazy initializer and any function passed to `setState(fn)` as a functional updater receiving the previous state. When you want the state value itself to be a function, you must wrap it in an extra arrow function (`() => fn`) so React invokes the outer wrapper and stores the inner function verbatim.",
    tags: ["usestate", "hooks", "typescript"],
    source: "react.dev — Reference: useState",
  },
  {
    id: "fix-003",
    title: "Expensive initial state runs on every re-render",
    difficulty: "Easy",
    prompt:
      "Typing into the filter input feels sluggish because `buildIndex(records)` runs on every keystroke even though its result is only needed once during mount. Fix the `useState` call without adding an effect.",
    code: `function RecordExplorer({ records }: { records: string[] }) {
  const [index] = useState(() => new Map<string, number>());
  const [initialSort, setInitialSort] = useState(buildSortedIndex(records));
  const [filter, setFilter] = useState("");

  return (
    <div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      <span>{initialSort.length + index.size}</span>
    </div>
  );
}`,
    solution: `function RecordExplorer({ records }: { records: string[] }) {
  const [index] = useState(() => new Map<string, number>());
  const [initialSort, setInitialSort] = useState(() => buildSortedIndex(records));
  const [filter, setFilter] = useState("");

  return (
    <div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      <span>{initialSort.length + index.size}</span>
    </div>
  );
}`,
    expectedOutput:
      "`buildSortedIndex(records)` executes only during the initial mount (twice in dev `<StrictMode>`), not on subsequent keystrokes.",
    explanation:
      "Passing `buildSortedIndex(records)` executes the call synchronously during every render before React even enters `useState` to discard the argument on updates. Passing a zero-argument initializer function `() => buildSortedIndex(records)` delegates invocation to React's mount phase so Fiber only evaluates it once on initial render (and again only in development `<StrictMode>` to verify purity).",
    tags: ["usestate", "performance", "hooks"],
    source: "react.dev — Reference: useState (Avoiding recreating the initial state)",
  },
  {
    id: "fix-004",
    title: "useFormStatus always returns pending as false",
    difficulty: "Easy",
    prompt:
      "While the form Action is awaiting a network request, the submit button never disables or switches to 'Saving...'. Fix why `useFormStatus()` never reflects the submission state.",
    code: `import { useFormStatus } from "react-dom";

function ProfileForm({ save }: { save: (fd: FormData) => Promise<void> }) {
  const { pending } = useFormStatus();

  return (
    <form action={save}>
      <input name="displayName" defaultValue="Ada" />
      <button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </button>
    </form>
  );
}`,
    solution: `import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Save"}
    </button>
  );
}

function ProfileForm({ save }: { save: (fd: FormData) => Promise<void> }) {
  return (
    <form action={save}>
      <input name="displayName" defaultValue="Ada" />
      <SubmitButton />
    </form>
  );
}`,
    expectedOutput:
      "While `save` is pending, the button disables and shows 'Saving...', then re-enables once the Action resolves.",
    explanation:
      "`useFormStatus()` reads status from a *parent* `<form>` rendered higher in the React tree, never from a `<form>` rendered by the same component or its children. Calling it alongside `<form>` walks upward past no matching form context and always returns `{ pending: false }`. Extracting the button into a child component places it inside the form's internal status context.",
    tags: ["react-19", "forms", "useformstatus"],
    source: "react.dev — Reference: useFormStatus",
  },
  {
    id: "fix-005",
    title: "useId string breaks document.querySelector",
    difficulty: "Easy",
    prompt:
      "Clicking the toolbar button throws a `SyntaxError: Failed to execute 'querySelector' on 'Document'` because the ID generated by `useId()` is interpolated directly into a CSS selector. Fix the DOM lookup safely.",
    code: `function FocusJump() {
  const fieldId = useId();

  const focusField = () => {
    const el = document.querySelector<HTMLInputElement>(\`#\${fieldId}\`);
    el?.focus();
  };

  return (
    <>
      <button type="button" onClick={focusField}>Jump to field</button>
      <input id={fieldId} type="text" />
    </>
  );
}`,
    solution: `function FocusJump() {
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const focusField = () => {
    inputRef.current?.focus();
  };

  return (
    <>
      <button type="button" onClick={focusField}>Jump to field</button>
      <input id={fieldId} ref={inputRef} type="text" />
    </>
  );
}`,
    expectedOutput:
      "Clicking 'Jump to field' focuses the input cleanly across React 18 and React 19 with no selector SyntaxError.",
    explanation:
      "`useId()` intentionally embeds non-identifier punctuation (colons `:r0:` in React 18 and guillemets `«r0»` in React 19) to prevent collisions and discourage using generated IDs as CSS selectors. Passing it unescaped to `querySelector` fails CSS selector parsing. Prefer a React `ref` for imperative DOM access (or `CSS.escape(fieldId)` / `document.getElementById(fieldId)` if you truly must query by ID).",
    tags: ["react-19", "useid", "refs"],
    source: "react.dev — Reference: useId",
  },
  {
    id: "fix-006",
    title: "defaultProps silently ignored in React 19 function component",
    difficulty: "Easy",
    prompt:
      "After upgrading to React 19, `<Badge />` renders empty text and loses its neutral variant because `defaultProps` is no longer applied to function components. Fix the component using idiomatic React 19 / TypeScript.",
    code: `type BadgeProps = {
  label?: string;
  tone?: "neutral" | "danger";
};

function Badge(props: BadgeProps) {
  return <span className={\`badge-\${props.tone}\`}>{props.label}</span>;
}

Badge.defaultProps = {
  label: "Draft",
  tone: "neutral",
};`,
    solution: `type BadgeProps = {
  label?: string;
  tone?: "neutral" | "danger";
};

function Badge({ label = "Draft", tone = "neutral" }: BadgeProps) {
  return <span className={\`badge-\${tone}\`}>{label}</span>;
}`,
    expectedOutput:
      "`<Badge />` renders `<span className=\"badge-neutral\">Draft</span>` with no deprecation warnings.",
    explanation:
      "React 19 completely removed `defaultProps` support for function components (it only remains supported for class components). Leaving `Badge.defaultProps` assigned does nothing at runtime, so omitted props arrive as `undefined`. ES default parameter values execute during destructuring before JSX creation and are natively understood by TypeScript.",
    tags: ["react-19", "typescript", "props"],
    source: "react.dev — React 19 Upgrade Guide (Removed: defaultProps)",
  },
  {
    id: "fix-007",
    title: "Signed zero triggers extra render while NaN bails out",
    difficulty: "Easy",
    prompt:
      "A numeric stepper stores `delta` in state. Setting `delta` from `+0` to `-0` unexpectedly forces a re-render and displays `-0`, whereas updating from `NaN` to `NaN` bails out silently. Normalize the value before storing it.",
    code: `function DeltaReadout() {
  const [delta, setDelta] = useState(0);

  const applySample = (raw: number) => {
    setDelta(raw);
  };

  return (
    <div>
      <span>{delta}</span>
      <button onClick={() => applySample(-0)}>Zero down</button>
    </div>
  );
}`,
    solution: `function DeltaReadout() {
  const [delta, setDelta] = useState(0);

  const applySample = (raw: number) => {
    if (Number.isNaN(raw)) return;
    setDelta(raw === 0 ? 0 : raw);
  };

  return (
    <div>
      <span>{delta}</span>
      <button onClick={() => applySample(-0)}>Zero down</button>
    </div>
  );
}`,
    expectedOutput:
      "Updating from `+0` to `-0` normalizes to `+0` so React bails out via `Object.is(0, 0)`, and `NaN` inputs are ignored cleanly.",
    explanation:
      "React compares previous and next state using `Object.is`, not `===`. Unlike strict equality, `Object.is(NaN, NaN)` is `true` (so React bails out on repeated `NaN`), while `Object.is(+0, -0)` is `false` (so `-0` is treated as a distinct state and schedules a re-render). Normalizing `-0` to `0` keeps the readout consistent and restores bailout behavior.",
    tags: ["usestate", "reconciliation", "javascript"],
    source: "react.dev — Reference: useState (Troubleshooting: Object.is)",
  },
  {
    id: "fix-008",
    title: "Swapping sibling branches preserves the wrong draft state",
    difficulty: "Easy",
    prompt:
      "Toggling between 'Personal Note' and 'Work Note' swaps the heading label, but the text typed into the draft input stays stuck inside the other mode's editor. Fix it so each mode keeps an isolated instance.",
    code: `function NoteSwitcher({ mode }: { mode: "personal" | "work" }) {
  return (
    <section>
      {mode === "personal" ? (
        <NoteEditor label="Personal" />
      ) : (
        <NoteEditor label="Work" />
      )}
    </section>
  );
}

function NoteEditor({ label }: { label: string }) {
  const [draft, setDraft] = useState("");
  return (
    <label>
      {label}
      <input value={draft} onChange={(e) => setDraft(e.target.value)} />
    </label>
  );
}`,
    solution: `function NoteSwitcher({ mode }: { mode: "personal" | "work" }) {
  return (
    <section>
      {mode === "personal" ? (
        <NoteEditor key="personal" label="Personal" />
      ) : (
        <NoteEditor key="work" label="Work" />
      )}
    </section>
  );
}

function NoteEditor({ label }: { label: string }) {
  const [draft, setDraft] = useState("");
  return (
    <label>
      {label}
      <input value={draft} onChange={(e) => setDraft(e.target.value)} />
    </label>
  );
}`,
    expectedOutput:
      "Switching between 'personal' and 'work' unmounts the previous `NoteEditor` and mounts a fresh one with an empty `draft`.",
    explanation:
      "React's reconciler identifies component instances by element type and position in the parent fiber child list, not by JSX branch syntax. Both ternary arms render `<NoteEditor />` at index 0 inside `<section>`, so React reuses the same Fiber node and preserves its `useState` hook slot. Distinct `key` props force unmount/remount when `mode` changes.",
    tags: ["reconciliation", "keys", "state"],
    source: "react.dev — Preserving and Resetting State",
  },
  {
    id: "fix-009",
    title: "Short-circuit rendering leaks literal NaN into the DOM",
    difficulty: "Easy",
    prompt:
      "When `total` is `0` and `completed` is `0`, `completed / total` evaluates to `NaN`, and the progress badge prints `NaN` on screen instead of hiding. Fix the conditional render.",
    code: `function CompletionBadge({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const ratio = completed / total;
  return <div>{ratio && <span>{Math.round(ratio * 100)}% done</span>}</div>;
}`,
    solution: `function CompletionBadge({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const ratio = total > 0 ? completed / total : 0;
  return <div>{ratio > 0 && <span>{Math.round(ratio * 100)}% done</span>}</div>;
}`,
    expectedOutput:
      "When `total` is `0` or `completed` is `0`, nothing is rendered inside the `div`; otherwise the percentage badge appears.",
    explanation:
      "`&&` returns the left operand verbatim when it is falsy. Just like `0`, `NaN` is a falsy `number` rather than a boolean, and React renders numeric primitives directly into text nodes. Guarding division and making the JSX condition strictly boolean (`ratio > 0`) prevents `NaN` (and `0`) from reaching the DOM.",
    tags: ["jsx", "rendering", "typescript"],
    source: "react.dev — Conditional Rendering",
  },
  {
    id: "fix-010",
    title: "Effect cleanup mistakenly treated as unmount-only analytics",
    difficulty: "Easy",
    prompt:
      "A video player logs a `session_ended` event every time the user toggles playback quality, inflating analytics even though the user never left the page. Separate unmount teardown from dependency re-synchronization.",
    code: `function VideoSession({ quality, videoId }: { quality: string; videoId: string }) {
  useEffect(() => {
    const stream = openStream(videoId, quality);
    return () => {
      stream.close();
      trackEvent("session_ended", { videoId });
    };
  }, [videoId, quality]);

  return <div data-quality={quality} />;
}`,
    solution: `function VideoSession({ quality, videoId }: { quality: string; videoId: string }) {
  useEffect(() => {
    const stream = openStream(videoId, quality);
    return () => {
      stream.close();
    };
  }, [videoId, quality]);

  useEffect(() => {
    return () => {
      trackEvent("session_ended", { videoId });
    };
  }, [videoId]);

  return <div data-quality={quality} />;
}`,
    expectedOutput:
      "Changing `quality` closes and reopens the stream without logging `session_ended`; `session_ended` only fires when `videoId` changes or the component unmounts.",
    explanation:
      "An Effect's cleanup function is not an unmount hook—React runs it before every subsequent execution of that same Effect whenever any dependency changes, and once more on unmount. Bundling stream lifecycle (scoped to `[videoId, quality]`) with analytics session termination (scoped to `[videoId]`) causes spurious end events on every quality change.",
    tags: ["useeffect", "cleanup", "lifecycle"],
    source: "react.dev — Lifecycle of Reactive Effects",
  },
  {
    id: "fix-011",
    title: "cloneElement drops injected props on a Fragment child",
    difficulty: "Easy",
    prompt:
      "`ToolbarItem` tries to inject `data-active` into `children`, but when callers wrap children in a `<>...</>` Fragment, React warns that `data-active` is an invalid prop on `React.Fragment`. Fix it without `cloneElement`.",
    code: `function ToolbarItem({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactElement<{ "data-active"?: boolean }>;
}) {
  return React.cloneElement(children, { "data-active": active });
}`,
    solution: `function ToolbarItem({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="toolbar-item" data-active={active || undefined}>
      {children}
    </div>
  );
}`,
    expectedOutput:
      "Any valid `ReactNode`—including Fragments, text, or arrays—renders cleanly with `data-active` reflected on the wrapper element and zero warnings.",
    explanation:
      "`React.Fragment` only accepts `key` and `children` props, so cloning it with arbitrary DOM attributes triggers a warning and silently discards them. `cloneElement` is fragile and explicitly discouraged by React because it assumes a single non-Fragment element. Wrapping `children` in a host element (or using Context / render props) handles Fragments and multiple children safely.",
    tags: ["children", "cloneelement", "composition"],
    source: "react.dev — Reference: cloneElement (Alternatives)",
  },
  {
    id: "fix-012",
    title: "Passing undefined to Context overrides the default value",
    difficulty: "Easy",
    prompt:
      "`ThemeConsumer` expects `\"light\"` when `ThemeProvider` receives no explicit theme, yet it renders `undefined` instead. Fix the Provider so omitted values fall back to the default theme.",
    code: `const ThemeContext = createContext<"light" | "dark">("light");

function ThemeProvider({
  theme,
  children,
}: {
  theme?: "light" | "dark";
  children: React.ReactNode;
}) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

function ThemeConsumer() {
  const theme = useContext(ThemeContext);
  return <span>{theme}</span>;
}`,
    solution: `const ThemeContext = createContext<"light" | "dark">("light");

function ThemeProvider({
  theme = "light",
  children,
}: {
  theme?: "light" | "dark";
  children: React.ReactNode;
}) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

function ThemeConsumer() {
  const theme = useContext(ThemeContext);
  return <span>{theme}</span>;
}`,
    expectedOutput:
      "When `<ThemeProvider>` is rendered without a `theme` prop, `ThemeConsumer` reads `\"light\"` instead of `undefined`.",
    explanation:
      "The argument passed to `createContext(defaultValue)` is only consulted when there is *no matching Provider above the consumer* in the Fiber tree. Once a `<ThemeContext value={...}>` Provider exists, React returns its exact `value` prop—even if that value is `undefined`. Defaulting `theme = \"light\"` at the Provider boundary keeps the contract valid.",
    tags: ["context", "react-19", "typescript"],
    source: "react.dev — Reference: useContext (Caveats)",
  },
  {
    id: "fix-013",
    title: "useRef initial value re-allocated on every render",
    difficulty: "Easy",
    prompt:
      "`createMarkdownParser()` constructs expensive lookup tables, yet it runs on every re-render even though it is passed straight to `useRef(...)`. Fix the lazy ref initialization.",
    code: `function MarkdownPreview({ source }: { source: string }) {
  const parserRef = useRef(createMarkdownParser());

  return <div>{parserRef.current.render(source)}</div>;
}`,
    solution: `function MarkdownPreview({ source }: { source: string }) {
  const parserRef = useRef<ReturnType<typeof createMarkdownParser> | null>(null);
  if (parserRef.current === null) {
    parserRef.current = createMarkdownParser();
  }

  return <div>{parserRef.current.render(source)}</div>;
}`,
    expectedOutput:
      "`createMarkdownParser()` runs only once during the first render of `MarkdownPreview` and is reused on all subsequent renders.",
    explanation:
      "Unlike `useState`, `useRef` does not accept an initializer function—any expression passed to `useRef(expr)` is evaluated on every render and discarded after mount. Checking `parserRef.current === null` and assigning lazily is the official React escape hatch for one-time imperative object creation (though avoid reading/writing general mutable refs during render if using React Compiler).",
    tags: ["useref", "performance", "hooks"],
    source: "react.dev — Reference: useRef (Avoiding recreating the ref contents)",
  },
  {
    id: "fix-014",
    title: "StrictMode reveals impure mutation inside useReducer",
    difficulty: "Easy",
    prompt:
      "In development `<StrictMode>`, dispatching a single item appends the same item twice into `externalAuditLog` and duplicates entries inside `state.items`. Make the reducer pure and move the audit log out of the reducer.",
    code: `const externalAuditLog: string[] = [];

function reducer(state: { items: string[] }, action: { type: "add"; item: string }) {
  state.items.push(action.item);
  externalAuditLog.push(action.item);
  return { items: state.items };
}`,
    solution: `const externalAuditLog: string[] = [];

function reducer(state: { items: string[] }, action: { type: "add"; item: string }) {
  return { items: [...state.items, action.item] };
}

function handleAdd(dispatch: React.Dispatch<{ type: "add"; item: string }>, item: string) {
  externalAuditLog.push(item);
  dispatch({ type: "add", item });
}`,
    expectedOutput:
      "Dispatching `{ type: \"add\", item: \"A\" }` adds `\"A\"` exactly once to `state.items` and once to `externalAuditLog` in both dev StrictMode and production.",
    explanation:
      "React intentionally double-invokes reducers in development `<StrictMode>` to detect impurity before concurrent rendering replays them. Mutating `state.items` in place and pushing into an external array turns a single dispatch into two mutations. Reducers must return fresh immutable state with zero side effects; logging belongs in the event handler that dispatches the action.",
    tags: ["usereducer", "strictmode", "immutability"],
    source: "react.dev — Reference: StrictMode",
  },
  {
    id: "fix-015",
    title: "Prop spread silently overwrites explicit onClick handler",
    difficulty: "Easy",
    prompt:
      "Analytics tracking in `TrackedButton` stopped firing whenever callers pass their own `onClick`. Fix the prop ordering and compose both handlers.",
    code: `type TrackedButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  eventName: string;
};

function TrackedButton({ eventName, ...rest }: TrackedButtonProps) {
  return (
    <button
      onClick={() => logClick(eventName)}
      {...rest}
    />
  );
}`,
    solution: `type TrackedButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  eventName: string;
};

function TrackedButton({ eventName, onClick, ...rest }: TrackedButtonProps) {
  return (
    <button
      {...rest}
      onClick={(event) => {
        logClick(eventName);
        onClick?.(event);
      }}
    />
  );
}`,
    expectedOutput:
      "Both `logClick(eventName)` and the caller's `onClick(event)` run when the button is clicked.",
    explanation:
      "In JSX, attributes compile to properties on a single object in left-to-right order, so later keys overwrite earlier keys. Placing `{...rest}` *after* `onClick` lets a caller's `onClick` completely replace the wrapper's handler. Destructuring `onClick` out of `rest`, spreading `{...rest}` first, and chaining both inside an explicit handler preserves both behaviors.",
    tags: ["jsx", "events", "typescript"],
    source: "react.dev — Passing Props to a Component",
  },
  {
    id: "fix-016",
    title: "Boolean ARIA prop coerced to wrong attribute string",
    difficulty: "Easy",
    prompt:
      "Screen readers treat `<button>` as always pressed when `aria-pressed` is passed as a boolean-derived string `\"false\"` via a helper, and `disabled=\"false\"` disables a button unexpectedly. Fix the prop values to pass real booleans.",
    code: `function ToggleChip({
  pressed,
  readOnly,
}: {
  pressed: boolean;
  readOnly: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed ? "true" : "false"}
      disabled={String(readOnly) as unknown as boolean}
    >
      Pin
    </button>
  );
}`,
    solution: `function ToggleChip({
  pressed,
  readOnly,
}: {
  pressed: boolean;
  readOnly: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={readOnly}
    >
      Pin
    </button>
  );
}`,
    expectedOutput:
      "When `pressed` is `false` and `readOnly` is `false`, the button renders with `aria-pressed=\"false\"` and is interactive (not disabled).",
    explanation:
      "HTML boolean attributes like `disabled` activate whenever the attribute is present—any non-empty string including `\"false\"` is truthy in JavaScript, so React sets the DOM property `disabled = true`. By contrast, React serializes boolean props for `aria-*` attributes correctly (`aria-pressed={false}` becomes `\"false\"`), whereas passing `String(readOnly)` to `disabled` permanently locks the control.",
    tags: ["accessibility", "jsx", "typescript"],
    source: "react.dev — Reference: Common components (Props)",
  },
  {
    id: "fix-017",
    title: "useMemo sorts the incoming prop array in place",
    difficulty: "Easy",
    prompt:
      "Enabling the 'Sort A–Z' view permanently scrambles the original order inside the parent component's state array even after turning sorting back off. Fix the memoized computation.",
    code: `function TagList({ tags, sortAlpha }: { tags: string[]; sortAlpha: boolean }) {
  const visible = useMemo(() => {
    return sortAlpha ? tags.sort((a, b) => a.localeCompare(b)) : tags;
  }, [tags, sortAlpha]);

  return <ul>{visible.map((t) => <li key={t}>{t}</li>)}</ul>;
}`,
    solution: `function TagList({ tags, sortAlpha }: { tags: string[]; sortAlpha: boolean }) {
  const visible = useMemo(() => {
    return sortAlpha ? tags.toSorted((a, b) => a.localeCompare(b)) : tags;
  }, [tags, sortAlpha]);

  return <ul>{visible.map((t) => <li key={t}>{t}</li>)}</ul>;
}`,
    expectedOutput:
      "Toggling `sortAlpha` off restores the parent's exact original tag ordering without mutating props.",
    explanation:
      "`Array.prototype.sort()` mutates the array *in place* and returns the same reference. Calling it inside `useMemo` mutates the caller's `tags` prop during render—a violation of React's purity rules that breaks React Compiler assumptions and hides reference changes from `Object.is`. Using `toSorted()` (or `[...tags].sort(...)`) produces a new array while leaving `tags` untouched.",
    tags: ["usememo", "immutability", "purity"],
    source: "react.dev — Keeping Components Pure",
  },
  {
    id: "fix-018",
    title: "useCallback on un-memoized child gives false optimization",
    difficulty: "Easy",
    prompt:
      "A senior review flags that `Row` still re-renders on every keystroke in `filter` despite wrapping `onSelect` in `useCallback`. Fix the missing memoization boundary so unchanged rows actually skip rendering.",
    code: `function Row({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  return <button onClick={() => onSelect(id)}>{id}</button>;
}

function List({ ids }: { ids: string[] }) {
  const [filter, setFilter] = useState("");
  const handleSelect = useCallback((id: string) => {
    console.log("selected", id);
  }, []);

  return (
    <>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      {ids.map((id) => <Row key={id} id={id} onSelect={handleSelect} />)}
    </>
  );
}`,
    solution: `const Row = React.memo(function Row({
  id,
  onSelect,
}: {
  id: string;
  onSelect: (id: string) => void;
}) {
  return <button onClick={() => onSelect(id)}>{id}</button>;
});

function List({ ids }: { ids: string[] }) {
  const [filter, setFilter] = useState("");
  const handleSelect = useCallback((id: string) => {
    console.log("selected", id);
  }, []);

  return (
    <>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} />
      {ids.map((id) => <Row key={id} id={id} onSelect={handleSelect} />)}
    </>
  );
}`,
    expectedOutput:
      "Typing into the filter input re-renders `List` while every `Row` skips rendering because its `id` and `onSelect` props are shallowly equal.",
    explanation:
      "`useCallback` only preserves the *function reference* across renders—by itself it never prevents a child component from re-rendering when its parent renders. Without wrapping `Row` in `React.memo` (or relying on React Compiler), React unconditionally re-renders every child Fiber regardless of prop stability.",
    tags: ["usecallback", "memo", "performance"],
    source: "react.dev — Reference: useCallback",
  },
  {
    id: "fix-019",
    title: "createPortal throws ReferenceError during SSR",
    difficulty: "Easy",
    prompt:
      "The tooltip portal works in the browser but crashes server-side rendering with `ReferenceError: document is not defined`, and fails hydration if rendered conditionally with a raw `typeof document` check. Fix it safely.",
    code: `import { createPortal } from "react-dom";

function ToastPortal({ message }: { message: string }) {
  return createPortal(
    <div role="status" className="toast">{message}</div>,
    document.body
  );
}`,
    solution: `import { createPortal } from "react-dom";

function ToastPortal({ message }: { message: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div role="status" className="toast">{message}</div>,
    document.body
  );
}`,
    expectedOutput:
      "SSR renders `null` without crashing, hydration matches on the first client pass, and the portal mounts into `document.body` right after commit.",
    explanation:
      "During SSR there is no DOM (`document` is undefined), so calling `createPortal(..., document.body)` throws immediately. Gating on `typeof document !== 'undefined'` causes a hydration mismatch because server HTML is empty while the client's first render creates a portal. Deferring mount via `useEffect` (or rendering into a dedicated portal container node when present) keeps server and initial client output identical. Note also that portals escape ancestor `overflow: hidden`, though an ancestor with a CSS stacking context does not constrain `document.body`.",
    tags: ["portals", "ssr", "hydration"],
    source: "react.dev — Reference: createPortal",
  },
  {
    id: "fix-020",
    title: "React 19 ref prop overwritten by trailing spread",
    difficulty: "Easy",
    prompt:
      "In React 19, `FancyInput` takes `ref` as a regular prop. It tries to keep its own ref, yet spreading `{...props}` after `ref={localRef}` overwrites `localRef` whenever a parent passes a `ref` prop. Preserve both refs cleanly.",
    code: `type FancyInputProps = React.ComponentProps<"input">;

function FancyInput(props: FancyInputProps) {
  const localRef = useRef<HTMLInputElement>(null);

  return (
    <input
      ref={localRef}
      {...props}
    />
  );
}`,
    solution: `type FancyInputProps = React.ComponentProps<"input">;

function FancyInput({ ref, ...rest }: FancyInputProps) {
  const localRef = useRef<HTMLInputElement>(null);

  const mergedRef = (node: HTMLInputElement | null) => {
    localRef.current = node;
    if (typeof ref === "function") {
      return ref(node);
    }
    if (ref) {
      ref.current = node;
    }
  };

  return <input {...rest} ref={mergedRef} />;
}`,
    expectedOutput:
      "Both `localRef.current` and the parent's `ref` (callback or object) point to the mounted `<input>` element, and any parent ref cleanup function is forwarded.",
    explanation:
      "Because React 19 passes `ref` as a normal prop (no `forwardRef` required), spreading `{...props}` *after* `ref={localRef}` overwrites the local ref silently. Destructuring `ref` out of `props` and merging both refs inside a callback ref—while returning any cleanup returned by a callback `ref`—keeps both consumers synchronized.",
    tags: ["react-19", "refs", "typescript"],
    source: "react.dev — React 19: ref as a prop",
  },
  {
    id: "fix-021",
    title: "Async function passed directly to useEffect",
    difficulty: "Easy",
    prompt:
      "TypeScript rejects this Effect callback with a type error because an `async` function returns a `Promise` instead of `void | Destructor`. Fix the Effect so async work and cancellation behave properly.",
    code: `function UserCard({ userId }: { userId: string }) {
  const [name, setName] = useState("");

  useEffect(async () => {
    const res = await fetch(\`/api/users/\${userId}\`);
    const data = await res.json();
    setName(data.name);
  }, [userId]);

  return <h2>{name}</h2>;
}`,
    solution: `function UserCard({ userId }: { userId: string }) {
  const [name, setName] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      const res = await fetch(\`/api/users/\${userId}\`);
      const data = await res.json();
      if (!ignore) setName(data.name);
    }
    load();
    return () => {
      ignore = true;
    };
  }, [userId]);

  return <h2>{name}</h2>;
}`,
    expectedOutput:
      "TypeScript compiles cleanly, data loads for `userId`, and stale responses are ignored if `userId` changes or the component unmounts.",
    explanation:
      "React expects a `useEffect` callback to synchronously return either `undefined` or a cleanup function. Marking the callback `async` implicitly wraps its return value in a `Promise`, which React cannot invoke during teardown. Define an inner async function, invoke it immediately, and return a synchronous cleanup function setting an `ignore` guard (or aborting via `AbortController`).",
    tags: ["useeffect", "async", "typescript"],
    source: "react.dev — Synchronizing with Effects (Fetching data)",
  },
  {
    id: "fix-022",
    title: "Numeric lineHeight multiplies font size instead of pixels",
    difficulty: "Easy",
    prompt:
      "The card headline explodes vertically to 384px tall because `lineHeight: 24` is rendered as a unitless multiplier (`24em`) rather than `24px`, while `padding: 16` correctly renders as `16px`. Fix the inline style.",
    code: `function Headline({ text }: { text: string }) {
  return (
    <h1 style={{ fontSize: 16, lineHeight: 24, padding: 16, zIndex: 2 }}>
      {text}
    </h1>
  );
}`,
    solution: `function Headline({ text }: { text: string }) {
  return (
    <h1 style={{ fontSize: 16, lineHeight: "24px", padding: 16, zIndex: 2 }}>
      {text}
    </h1>
  );
}`,
    expectedOutput:
      "The headline renders with a `24px` line height (or use `lineHeight: 1.5` for a proportional multiplier), `16px` padding, and `z-index: 2`.",
    explanation:
      "React appends `px` automatically to dimensional numeric CSS properties like `fontSize` and `padding`, *except* for properties listed in its unitless table (`lineHeight`, `zIndex`, `flex`, `flexGrow`, `fontWeight`, `opacity`, etc.). Passing numeric `24` to `lineHeight` sets CSS `line-height: 24` (24× font size). Pass `\"24px\"` for fixed pixels or a ratio like `1.5`.",
    tags: ["styling", "css", "jsx"],
    source: "react.dev — Reference: Common components (style)",
  },
  {
    id: "fix-023",
    title: "useActionState action signature omits previousState",
    difficulty: "Easy",
    prompt:
      "Submitting the invite form always throws `formData.get is not a function` because the action expects `(formData)` directly instead of `(previousState, formData)` and `useActionState` is missing its initial state argument. Fix both.",
    code: `import { useActionState } from "react";

async function inviteUser(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  return { status: \`Invited \${email}\` };
}

function InviteForm() {
  const [state, formAction, isPending] = useActionState(inviteUser);

  return (
    <form action={formAction}>
      <input name="email" type="email" required />
      <button disabled={isPending}>Send</button>
      <p>{state?.status}</p>
    </form>
  );
}`,
    solution: `import { useActionState } from "react";

async function inviteUser(
  _prevState: { status: string },
  formData: FormData
) {
  const email = String(formData.get("email") ?? "");
  return { status: \`Invited \${email}\` };
}

function InviteForm() {
  const [state, formAction, isPending] = useActionState(inviteUser, {
    status: "",
  });

  return (
    <form action={formAction}>
      <input name="email" type="email" required />
      <button disabled={isPending}>Send</button>
      <p>{state.status}</p>
    </form>
  );
}`,
    expectedOutput:
      "Submitting `ada@example.com` calls `inviteUser(prevState, formData)`, sets `isPending` while awaiting, and updates `state.status` to `Invited ada@example.com`.",
    explanation:
      "Unlike a raw `<form action={fn}>` handler (which receives only `(formData)`), an action wrapped by `useActionState(fn, initialState)` is always invoked as `(previousState, payload)`. Calling `useActionState(inviteUser)` without `initialState` passes `undefined` as the first argument to `inviteUser`, causing `formData.get` to crash on the first submit.",
    tags: ["react-19", "useactionstate", "forms"],
    source: "react.dev — Reference: useActionState",
  },
  {
    id: "fix-024",
    title: "Secondary button inside form triggers submit action",
    difficulty: "Easy",
    prompt:
      "Clicking the 'Add tag' button accidentally submits the entire form and fires `saveArticle` instead of only appending a tag to local state. Fix the button element.",
    code: `function ArticleForm({ saveArticle }: { saveArticle: (fd: FormData) => Promise<void> }) {
  const [tags, setTags] = useState<string[]>([]);

  return (
    <form action={saveArticle}>
      <input name="title" />
      <button onClick={() => setTags((prev) => [...prev, "react"])}>
        Add tag ({tags.length})
      </button>
      <button type="submit">Publish</button>
    </form>
  );
}`,
    solution: `function ArticleForm({ saveArticle }: { saveArticle: (fd: FormData) => Promise<void> }) {
  const [tags, setTags] = useState<string[]>([]);

  return (
    <form action={saveArticle}>
      <input name="title" />
      <button
        type="button"
        onClick={() => setTags((prev) => [...prev, "react"])}
      >
        Add tag ({tags.length})
      </button>
      <button type="submit">Publish</button>
    </form>
  );
}`,
    expectedOutput:
      "Clicking 'Add tag' increments the tag list without invoking `saveArticle`; only clicking 'Publish' submits the form.",
    explanation:
      "Per the HTML specification, a `<button>` inside a `<form>` defaults to `type=\"submit\"` when `type` is omitted. In React 19, form Actions automatically intercept submit events—so clicking an untyped button silently invokes `saveArticle` and resets uncontrolled form inputs. Always declare `type=\"button\"` for non-submitting controls inside a `<form>`.",
    tags: ["forms", "html", "events"],
    source: "react.dev — Reference: <form>",
  },
  {
    id: "fix-025",
    title: "useOptimistic appends items with duplicate static temp key",
    difficulty: "Easy",
    prompt:
      "Sending two chat messages quickly before the server responds triggers React duplicate-key warnings and briefly displays the first message's text twice. Fix the optimistic key generation.",
    code: `type Message = { id: string; text: string; sending?: boolean };

function Chat({ messages, send }: { messages: Message[]; send: (text: string) => Promise<void> }) {
  const [optimisticMessages, addOptimistic] = useOptimistic(
    messages,
    (state, text: string) => [...state, { id: "temp", text, sending: true }]
  );

  async function submitAction(formData: FormData) {
    const text = String(formData.get("text") ?? "");
    addOptimistic(text);
    await send(text);
  }

  return (
    <>
      <ul>
        {optimisticMessages.map((m) => <li key={m.id}>{m.text}</li>)}
      </ul>
      <form action={submitAction}>
        <input name="text" />
      </form>
    </>
  );
}`,
    solution: `type Message = { id: string; text: string; sending?: boolean };

function Chat({ messages, send }: { messages: Message[]; send: (text: string) => Promise<void> }) {
  const [optimisticMessages, addOptimistic] = useOptimistic(
    messages,
    (state, payload: { id: string; text: string }) => [
      ...state,
      { id: payload.id, text: payload.text, sending: true },
    ]
  );

  async function submitAction(formData: FormData) {
    const text = String(formData.get("text") ?? "");
    addOptimistic({ id: \`temp-\${crypto.randomUUID()}\`, text });
    await send(text);
  }

  return (
    <>
      <ul>
        {optimisticMessages.map((m) => <li key={m.id}>{m.text}</li>)}
      </ul>
      <form action={submitAction}>
        <input name="text" />
      </form>
    </>
  );
}`,
    expectedOutput:
      "Multiple rapid optimistic messages each receive a unique temporary key with zero React reconciliation warnings.",
    explanation:
      "When two optimistic updates are queued concurrently, React replays the `useOptimistic` reducer over the base `messages` array for both pending actions. Returning a hardcoded `id: \"temp\"` creates colliding sibling keys in the same render tree. Generating a unique ID *inside the event/action* (not inside the reducer, so replay stays pure) guarantees distinct Fiber keys.",
    tags: ["react-19", "useoptimistic", "keys"],
    source: "react.dev — Reference: useOptimistic",
  },
  {
    id: "fix-026",
    title: "Input switches from controlled to uncontrolled on clear",
    difficulty: "Easy",
    prompt:
      "Clearing the selected user causes React to warn 'A component is changing a controlled input to be uncontrolled', and the previous user's text lingers inside the DOM input. Fix the controlled value binding.",
    code: `function ProfileEditor({
  name,
  onNameChange,
}: {
  name?: string;
  onNameChange: (value: string) => void;
}) {
  return (
    <input
      value={name}
      onChange={(e) => onNameChange(e.target.value)}
    />
  );
}`,
    solution: `function ProfileEditor({
  name,
  onNameChange,
}: {
  name?: string;
  onNameChange: (value: string) => void;
}) {
  return (
    <input
      value={name ?? ""}
      onChange={(e) => onNameChange(e.target.value)}
    />
  );
}`,
    expectedOutput:
      "When `name` becomes `undefined`, the input remains controlled and immediately clears to an empty string without warnings.",
    explanation:
      "React considers an `<input>` controlled whenever `value` is not `undefined` (and not `null`). Transitioning `value` from `\"Ada\"` to `undefined` flips the element to uncontrolled mode, leaving the browser's existing DOM value stuck. Coalescing `name ?? \"\"` (and similarly `Boolean(checked)` for checkboxes) keeps the input controlled for its entire lifetime.",
    tags: ["forms", "controlled-inputs", "typescript"],
    source: "react.dev — Reference: <input>",
  },
  {
    id: "fix-027",
    title: "event.currentTarget is null inside setTimeout",
    difficulty: "Easy",
    prompt:
      "Developers often blame 'event pooling', which React removed in v17, yet `event.currentTarget.dataset.id` still throws `Cannot read properties of null` inside `setTimeout`. Capture what you need synchronously.",
    code: `function ActionRow({ id }: { id: string }) {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setTimeout(() => {
      console.log("clicked", event.currentTarget.dataset.id);
    }, 100);
  };

  return <button data-id={id} onClick={handleClick}>Run</button>;
}`,
    solution: `function ActionRow({ id }: { id: string }) {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const clickedId = event.currentTarget.dataset.id;
    setTimeout(() => {
      console.log("clicked", clickedId);
    }, 100);
  };

  return <button data-id={id} onClick={handleClick}>Run</button>;
}`,
    expectedOutput:
      "After 100ms, the console logs `clicked <id>` reliably with no null dereference error.",
    explanation:
      "React 17 removed SyntheticEvent pooling, so `event.target` stays readable asynchronously—but `event.currentTarget` is a *native DOM spec* property that browsers reset to `null` once event dispatch finishes! Reading `event.currentTarget` inside a timer or after `await` always yields `null`. Capture the element or its attribute synchronously before leaving the handler.",
    tags: ["events", "async", "browser-dom"],
    source: "react.dev — Responding to Events",
  },
  {
    id: "fix-028",
    title: "useLayoutEffect emits warning during server rendering",
    difficulty: "Easy",
    prompt:
      "Server-side rendering logs `useLayoutEffect does nothing on the server` for a popover measurement hook that only needs layout metrics in the browser. Fix the hook so SSR runs warning-free.",
    code: `function Popover({ open }: { open: boolean }) {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.getBoundingClientRect().width);
  }, [open]);

  return <div ref={ref} data-width={width} />;
}`,
    solution: `const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function Popover({ open }: { open: boolean }) {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.getBoundingClientRect().width);
  }, [open]);

  return <div ref={ref} data-width={width} />;
}`,
    expectedOutput:
      "SSR completes with zero `useLayoutEffect` warnings, while client renders still measure synchronously before paint.",
    explanation:
      "There is no layout or paint phase on the server, so React logs an error whenever `useLayoutEffect` is called during SSR to warn that client-only visual adjustments may cause hydration flicker. Guarding with an isomorphic hook (`useEffect` on server, `useLayoutEffect` on client) silences the server warning while preserving synchronous pre-paint measurement in the browser.",
    tags: ["uselayouteffect", "ssr", "hooks"],
    source: "react.dev — Reference: useLayoutEffect (Troubleshooting)",
  },
  {
    id: "fix-029",
    title: "selected attribute on option conflicts with controlled select",
    difficulty: "Easy",
    prompt:
      "React warns `Use the defaultValue or value props on <select> instead of setting selected on <option>`, and switching `region` programmatically does not update the selected option cleanly. Fix the `<select>` markup.",
    code: `function RegionPicker({
  region,
  onChange,
}: {
  region: string;
  onChange: (next: string) => void;
}) {
  return (
    <select value={region} onChange={(e) => onChange(e.target.value)}>
      <option value="us" selected={region === "us"}>US</option>
      <option value="eu" selected={region === "eu"}>EU</option>
      <option value="apac" selected={region === "apac"}>APAC</option>
    </select>
  );
}`,
    solution: `function RegionPicker({
  region,
  onChange,
}: {
  region: string;
  onChange: (next: string) => void;
}) {
  return (
    <select value={region} onChange={(e) => onChange(e.target.value)}>
      <option value="us">US</option>
      <option value="eu">EU</option>
      <option value="apac">APAC</option>
    </select>
  );
}`,
    expectedOutput:
      "The controlled `<select>` reflects `region` accurately with zero console warnings.",
    explanation:
      "In HTML, `selected` lives on `<option>`, but React normalizes `<select>` so the active selection is controlled solely by `value` (or `defaultValue` when uncontrolled) on the `<select>` element itself. Supplying `selected` on `<option>` creates a competing source of truth and triggers a React warning.",
    tags: ["forms", "select", "jsx"],
    source: "react.dev — Reference: <select>",
  },
  {
    id: "fix-030",
    title: "useImperativeHandle omits deps and leaks raw DOM node",
    difficulty: "Easy",
    prompt:
      "`SearchField` exposes a handle to its parent, yet every render recreates the handle object and exposes the full `HTMLInputElement` instead of a narrow API tied to `placeholderPrefix`. Restrict the handle and add the missing dependency array.",
    code: `type SearchHandle = {
  focus: () => void;
};

function SearchField({
  ref,
  placeholderPrefix,
}: {
  ref?: React.Ref<HTMLInputElement | SearchHandle>;
  placeholderPrefix: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => inputRef.current!);

  return <input ref={inputRef} placeholder={\`\${placeholderPrefix}: Search\`} />;
}`,
    solution: `type SearchHandle = {
  focus: () => void;
  setQuery: (next: string) => void;
};

function SearchField({
  ref,
  placeholderPrefix,
}: {
  ref?: React.Ref<SearchHandle>;
  placeholderPrefix: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      focus() {
        inputRef.current?.focus();
      },
      setQuery(next: string) {
        if (inputRef.current) {
          inputRef.current.value = \`\${placeholderPrefix}: \${next}\`;
        }
      },
    }),
    [placeholderPrefix]
  );

  return <input ref={inputRef} placeholder={\`\${placeholderPrefix}: Search\`} />;
}`,
    expectedOutput:
      "The parent only receives `{ focus, setQuery }` (no raw DOM access), and the handle refreshes only when `placeholderPrefix` changes.",
    explanation:
      "Omitting the dependency array in `useImperativeHandle` forces React to detach, recreate, and reattach the ref handle on every render. Returning `inputRef.current!` also defeats the encapsulation purpose of `useImperativeHandle` by handing callers unrestricted DOM mutation rights (and crashes if `inputRef.current` is null).",
    tags: ["useimperativehandle", "refs", "react-19"],
    source: "react.dev — Reference: useImperativeHandle",
  },
  {
    id: "fix-031",
    title: "useOptimistic called outside a Transition flashes and warns",
    difficulty: "Medium",
    prompt:
      "Clicking 'Like' warns 'An optimistic state update occurred outside a transition or action' and the optimistic count immediately disappears instead of staying until the request completes. Fix the handler.",
    code: `function LikeButton({ likes, onLike }: { likes: number; onLike: () => Promise<void> }) {
  const [optimisticLikes, addOptimisticLike] = useOptimistic(
    likes,
    (current, delta: number) => current + delta
  );

  const handleClick = async () => {
    addOptimisticLike(1);
    await onLike();
  };

  return <button onClick={handleClick}>Like ({optimisticLikes})</button>;
}`,
    solution: `function LikeButton({ likes, onLike }: { likes: number; onLike: () => Promise<void> }) {
  const [optimisticLikes, addOptimisticLike] = useOptimistic(
    likes,
    (current, delta: number) => current + delta
  );

  const handleClick = () => {
    startTransition(async () => {
      addOptimisticLike(1);
      await onLike();
    });
  };

  return <button onClick={handleClick}>Like ({optimisticLikes})</button>;
}`,
    expectedOutput:
      "The count immediately increments by 1, remains elevated while `onLike()` is pending, and reconciles cleanly with `likes` when the transition settles—with zero warnings.",
    explanation:
      "`useOptimistic` ties temporary overlay state strictly to the lifetime of an active Transition or Form Action. Calling `addOptimisticLike` directly inside an async `onClick` handler creates no transition lane, so React warns and discards the optimistic update on the next commit because no pending async boundary owns it. Wrapping the async flow in `startTransition` anchors the optimistic state until `onLike()` finishes.",
    tags: ["react-19", "useoptimistic", "transitions"],
    source: "react.dev — Reference: useOptimistic",
  },
  {
    id: "fix-032",
    title: "useOptimistic rolls back silently with no error channel",
    difficulty: "Medium",
    prompt:
      "When `renameItem` rejects on the server, the optimistic title snaps back to the old name with zero feedback to the user. Pair `useOptimistic` with `useActionState` to surface rollback errors cleanly.",
    code: `function RenameForm({
  title,
  renameItem,
}: {
  title: string;
  renameItem: (next: string) => Promise<void>;
}) {
  const [optimisticTitle, setOptimisticTitle] = useOptimistic(title);

  async function submit(formData: FormData) {
    const next = String(formData.get("title") ?? "");
    setOptimisticTitle(next);
    await renameItem(next);
  }

  return (
    <form action={submit}>
      <input name="title" defaultValue={optimisticTitle} />
      <button type="submit">Save</button>
    </form>
  );
}`,
    solution: `type RenameState = { error: string | null };

function RenameForm({
  title,
  renameItem,
}: {
  title: string;
  renameItem: (next: string) => Promise<void>;
}) {
  const [optimisticTitle, setOptimisticTitle] = useOptimistic(title);
  const [state, formAction] = useActionState<RenameState, FormData>(
    async (_prev, formData) => {
      const next = String(formData.get("title") ?? "");
      setOptimisticTitle(next);
      try {
        await renameItem(next);
        return { error: null };
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Rename failed" };
      }
    },
    { error: null }
  );

  return (
    <form action={formAction}>
      <input name="title" defaultValue={optimisticTitle} />
      <button type="submit">Save</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}`,
    expectedOutput:
      "When `renameItem` fails, the title reverts to the committed prop value and an accessible error message is displayed to the user.",
    explanation:
      "`useOptimistic` always reverts automatically to its passthrough base value (`title`) once its enclosing Action ends—whether it succeeded or failed. Without catching the rejection and returning it through an error channel such as `useActionState`, a server rejection looks like a silent glitch where the user's edit vanishes (or triggers the nearest ErrorBoundary if unhandled).",
    tags: ["react-19", "useoptimistic", "useactionstate"],
    source: "react.dev — Reference: useOptimistic (Handling errors)",
  },
  {
    id: "fix-033",
    title: "Wrapping useActionState dispatch inside extra startTransition",
    difficulty: "Medium",
    prompt:
      "A button invokes `formAction` inside `onClick` wrapped in a redundant `startTransition`, while forgetting that `useActionState` already manages its own transition and `isPending` state—causing conflicting outer `isOuterPending` spinners that stay out of sync. Use the Action directly via `formAction` or a single transition.",
    code: `function BookmarkButton({
  saveAction,
}: {
  saveAction: (_prev: boolean, fd: FormData) => Promise<boolean>;
}) {
  const [saved, dispatch, isPending] = useActionState(saveAction, false);
  const [outerPending, startOuter] = useTransition();

  return (
    <button
      type="button"
      disabled={outerPending}
      onClick={() => {
        const fd = new FormData();
        startOuter(() => dispatch(fd));
      }}
    >
      {isPending ? "Saving..." : saved ? "Saved" : "Save"}
    </button>
  );
}`,
    solution: `function BookmarkButton({
  saveAction,
}: {
  saveAction: (_prev: boolean, fd: FormData) => Promise<boolean>;
}) {
  const [saved, formAction, isPending] = useActionState(saveAction, false);

  return (
    <form action={formAction}>
      <button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : saved ? "Saved" : "Save"}
      </button>
    </form>
  );
}`,
    expectedOutput:
      "The button disables and displays 'Saving...' consistently from a single `isPending` source managed by `useActionState`, with no redundant `useTransition`.",
    explanation:
      "`useActionState` already schedules its returned dispatch function inside a React Transition and tracks the entire queued lifecycle via its third tuple item `isPending`. Wrapping `dispatch(fd)` inside a second `startTransition` creates two separate transition trackers where `outerPending` clears when the synchronous wrapper returns rather than staying aligned with the Action queue, causing disabled/label drift.",
    tags: ["react-19", "useactionstate", "transitions"],
    source: "react.dev — Reference: useActionState",
  },
  {
    id: "fix-034",
    title: "Calling use() inside try/catch breaks Suspense",
    difficulty: "Medium",
    prompt:
      "Instead of suspending to the nearest `<Suspense>` fallback, `UserBio` hits the `catch` block immediately and renders 'Failed to load' even when the Promise resolves cleanly. Fix the error handling boundary.",
    code: `function UserBio({ bioPromise }: { bioPromise: Promise<string> }) {
  try {
    const bio = use(bioPromise);
    return <p>{bio}</p>;
  } catch {
    return <p>Failed to load bio.</p>;
  }
}`,
    solution: `function UserBio({ bioPromise }: { bioPromise: Promise<string> }) {
  const bio = use(bioPromise);
  return <p>{bio}</p>;
}

function UserBioSection({ bioPromise }: { bioPromise: Promise<string> }) {
  return (
    <ErrorBoundary fallback={<p>Failed to load bio.</p>}>
      <Suspense fallback={<p>Loading...</p>}>
        <UserBio bioPromise={bioPromise} />
      </Suspense>
    </ErrorBoundary>
  );
}`,
    expectedOutput:
      "Pending promises show 'Loading...' via `<Suspense>`, resolved promises render `<p>{bio}</p>`, and rejected promises render the `<ErrorBoundary>` fallback.",
    explanation:
      "`use(promise)` integrates with Suspense by throwing an internal pending sentinel/thenable during render (and throwing the rejection reason when rejected). Calling `use()` inside `try/catch` intercepts React's internal suspend control flow as if it were a runtime failure. Always handle pending states with `<Suspense>` and rejections with an `<ErrorBoundary>` (or `.catch()` before passing the Promise).",
    tags: ["react-19", "use-hook", "suspense"],
    source: "react.dev — Reference: use (Troubleshooting)",
  },
  {
    id: "fix-035",
    title: "use(fetch(...)) creates a fresh Promise on every render",
    difficulty: "Medium",
    prompt:
      "Mounting `MetricsPanel` freezes the tab in an infinite `<Suspense>` network request loop firing `GET /api/metrics` hundreds of times. Fix where the Promise is created.",
    code: `function MetricsPanel({ projectId }: { projectId: string }) {
  const metrics = use(
    fetch(\`/api/metrics?project=\${projectId}\`).then((r) => r.json())
  );
  return <pre>{JSON.stringify(metrics, null, 2)}</pre>;
}`,
    solution: `const metricsCache = new Map<string, Promise<unknown>>();

function getMetrics(projectId: string) {
  let promise = metricsCache.get(projectId);
  if (!promise) {
    promise = fetch(\`/api/metrics?project=\${projectId}\`).then((r) => r.json());
    metricsCache.set(projectId, promise);
  }
  return promise;
}

function MetricsPanel({ projectId }: { projectId: string }) {
  const metrics = use(getMetrics(projectId));
  return <pre>{JSON.stringify(metrics, null, 2)}</pre>;
}`,
    expectedOutput:
      "`/api/metrics?project=<id>` is fetched once per `projectId`; when the Promise resolves, `MetricsPanel` renders the JSON without re-suspending.",
    explanation:
      "When a Promise suspends, React retries rendering the component once that Promise settles. If `fetch(...)` is called directly inside render, the retry allocates a *brand-new pending Promise*, causing React to suspend again infinitely. Promises passed to `use()` must be created outside render (in a Server Component, event handler, or keyed cache) so the same Promise instance is read across retries.",
    tags: ["react-19", "use-hook", "suspense"],
    source: "react.dev — Reference: use (Streaming data)",
  },
  {
    id: "fix-036",
    title: "useSyncExternalStore getSnapshot returns fresh object literal",
    difficulty: "Medium",
    prompt:
      "Rendering `ViewportSize` crashes immediately with `Maximum update depth exceeded` and React warns 'The result of getSnapshot should be cached to avoid an infinite loop'. Fix the snapshot selector.",
    code: `function ViewportSize() {
  const size = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("resize", onChange);
      return () => window.removeEventListener("resize", onChange);
    },
    () => ({ width: window.innerWidth, height: window.innerHeight })
  );

  return <span>{size.width} × {size.height}</span>;
}`,
    solution: `let cachedSize = { width: 0, height: 0 };

function getViewportSnapshot() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (cachedSize.width !== width || cachedSize.height !== height) {
    cachedSize = { width, height };
  }
  return cachedSize;
}

function subscribeViewport(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function ViewportSize() {
  const size = useSyncExternalStore(subscribeViewport, getViewportSnapshot);
  return <span>{size.width} × {size.height}</span>;
}`,
    expectedOutput:
      "The component renders cleanly without infinite loops and only re-renders when `innerWidth` or `innerHeight` actually changes.",
    explanation:
      "React calls `getSnapshot()` multiple times during render and commit to verify tearing consistency via `Object.is`. Returning a fresh `{ width, height }` object literal on every invocation fails `Object.is` even when values are identical, forcing React to retry rendering forever. Cache the snapshot object and replace its reference only when underlying values change (or subscribe to primitives separately).",
    tags: ["usesyncexternalstore", "performance", "hooks"],
    source: "react.dev — Reference: useSyncExternalStore",
  },
  {
    id: "fix-037",
    title: "useSyncExternalStore crashes during SSR without getServerSnapshot",
    difficulty: "Medium",
    prompt:
      "The `OnlineBadge` component works in client navigation but crashes server-side rendering with `Missing getServerSnapshot, which is required for server-rendered content`. Add a stable server snapshot.",
    code: `function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function OnlineBadge() {
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine);
  return <span>{isOnline ? "Online" : "Offline"}</span>;
}`,
    solution: `function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function OnlineBadge() {
  const isOnline = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true
  );
  return <span>{isOnline ? "Online" : "Offline"}</span>;
}`,
    expectedOutput:
      "SSR renders `Online` cleanly, hydration matches without mismatch, and client offline/online events update the badge live.",
    explanation:
      "`useSyncExternalStore` reads client-only external state during initial render. During SSR (and initial hydration pass), React invokes the third argument `getServerSnapshot` instead of `getSnapshot` so server HTML and initial client render agree. Omitting `getServerSnapshot` causes React to throw during `renderToString` / `renderToPipeableStream`.",
    tags: ["usesyncexternalstore", "ssr", "hydration"],
    source: "react.dev — Reference: useSyncExternalStore (Adding support for server rendering)",
  },
  {
    id: "fix-038",
    title: "useEffectEvent misused in deps array and passed as prop",
    difficulty: "Medium",
    prompt:
      "ESLint flags two React 19.2 rules violations here: `onConnected` is included in the `useEffect` dependency array and passed directly down to `<StatusBanner>`. Fix both usages.",
    code: `function ChatRoom({
  roomId,
  theme,
}: {
  roomId: string;
  theme: "light" | "dark";
}) {
  const onConnected = useEffectEvent(() => {
    showToast(\`Joined \${roomId}\`, { theme });
  });

  useEffect(() => {
    const conn = connect(roomId);
    conn.on("open", onConnected);
    return () => conn.close();
  }, [roomId, onConnected]);

  return <StatusBanner onRetry={onConnected} />;
}`,
    solution: `function ChatRoom({
  roomId,
  theme,
}: {
  roomId: string;
  theme: "light" | "dark";
}) {
  const onConnected = useEffectEvent(() => {
    showToast(\`Joined \${roomId}\`, { theme });
  });

  useEffect(() => {
    const conn = connect(roomId);
    conn.on("open", () => {
      onConnected();
    });
    return () => conn.close();
  }, [roomId]);

  const handleRetry = () => {
    showToast(\`Retrying \${roomId}\`, { theme });
  };

  return <StatusBanner onRetry={handleRetry} />;
}`,
    expectedOutput:
      "Changing `theme` no longer reconnects the socket, `onConnected` stays strictly local to the Effect, and `StatusBanner` receives a normal event handler.",
    explanation:
      "In React 19.2, functions returned by `useEffectEvent` are non-reactive and bound to the owning component's Effects. Putting them in a dependency array violates the exhaustive-deps rule, and passing them as props (or calling them during render) fails because Effect Events may only be invoked from inside `useEffect` / `useLayoutEffect` / `useInsertionEffect` (or another Effect Event) in the same component.",
    tags: ["react-19.2", "useeffectevent", "useeffect"],
    source: "react.dev — Reference: useEffectEvent",
  },
  {
    id: "fix-039",
    title: "React Compiler violation: mutating ref.current during render",
    difficulty: "Medium",
    prompt:
      "With React Compiler enabled (and `eslint-plugin-react-hooks` strict rules), this component fails validation because it reads and writes `renderCountRef.current` directly during render. Move the write to a commit phase or derive properly.",
    code: `function RenderTracker({ label }: { label: string }) {
  const renderCountRef = useRef(0);
  renderCountRef.current += 1;

  return (
    <span>
      {label}: rendered {renderCountRef.current} times
    </span>
  );
}`,
    solution: `function RenderTracker({ label }: { label: string }) {
  const renderCountRef = useRef(0);

  useEffect(() => {
    renderCountRef.current += 1;
  });

  return <span>{label}</span>;
}`,
    expectedOutput:
      "Render stays completely pure, satisfies React Compiler's rules, and commit counts are updated inside `useEffect` without tearing across concurrent retries.",
    explanation:
      "React Compiler assumes render is pure and idempotent: it may memoize JSX subtrees, skip renders, or discard interrupted concurrent renders. Reading or writing `ref.current` during render breaks purity and leaks speculative renders into persistent state. Track committed render counts or imperative side effects inside `useEffect` (or event handlers).",
    tags: ["react-compiler", "refs", "purity"],
    source: "react.dev — Rules of React (Do not read or write refs during rendering)",
  },
  {
    id: "fix-040",
    title: "React Compiler violation: mutating object after hook/JSX use",
    difficulty: "Medium",
    prompt:
      "A helper creates a `style` config object, passes it to `useMemo` / JSX, and then conditionally mutates a field on the same object afterwards. React Compiler rejects this mutation after freeze. Fix it immutably.",
    code: `function Pill({ label, highlighted }: { label: string; highlighted: boolean }) {
  const baseStyle: React.CSSProperties = { padding: "4px 8px", borderRadius: 6 };
  const node = <span style={baseStyle}>{label}</span>;

  if (highlighted) {
    baseStyle.backgroundColor = "yellow";
  }

  return node;
}`,
    solution: `function Pill({ label, highlighted }: { label: string; highlighted: boolean }) {
  const style: React.CSSProperties = {
    padding: "4px 8px",
    borderRadius: 6,
    ...(highlighted ? { backgroundColor: "yellow" } : {}),
  };

  return <span style={style}>{label}</span>;
}`,
    expectedOutput:
      "All fields of `style` are finalized before JSX creation, satisfying React Compiler's immutability rules and preventing subtle prop-freeze bugs.",
    explanation:
      "Once a value is passed into JSX or a hook, React treats it as immutable ('frozen' in React Compiler's data-flow model). Mutating `baseStyle` after referencing it in `<span>` violates value-immutability guarantees—in strict/dev modes or compiled memo blocks, subsequent renders may cache the un-mutated object or throw on frozen props. Construct the complete object before passing it to JSX.",
    tags: ["react-compiler", "immutability", "jsx"],
    source: "react.dev — Rules of React (Props and state are immutable)",
  },
  {
    id: "fix-041",
    title: "Component defined inside another component destroys focus",
    difficulty: "Medium",
    prompt:
      "Typing a single character into `CommentBox` immediately blurs the input and resets its scroll position because `CommentBox` is declared inside `PostPage`. Fix the component definition.",
    code: `function PostPage({ postId }: { postId: string }) {
  const [draft, setDraft] = useState("");

  function CommentBox() {
    return (
      <input
        aria-label="Add comment"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
    );
  }

  return (
    <article data-post={postId}>
      <CommentBox />
    </article>
  );
}`,
    solution: `function CommentBox({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <input
      aria-label="Add comment"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function PostPage({ postId }: { postId: string }) {
  const [draft, setDraft] = useState("");

  return (
    <article data-post={postId}>
      <CommentBox value={draft} onChange={setDraft} />
    </article>
  );
}`,
    expectedOutput:
      "Typing multiple characters keeps focus inside the `<input>` and preserves DOM state across every keystroke.",
    explanation:
      "Every render of `PostPage` creates a *brand-new function identity* for `CommentBox`. During reconciliation, React compares `prevType === nextType` by reference, sees two different component functions, unmounts the entire old subtree (destroying DOM focus, state, and effects), and mounts a brand-new `<input>`. Always declare components at module scope and pass state via props.",
    tags: ["reconciliation", "components", "performance"],
    source: "react.dev — Preserving and Resetting State (Pitfall)",
  },
  {
    id: "fix-042",
    title: "Missing AbortController lets stale search response overwrite newer results",
    difficulty: "Medium",
    prompt:
      "Typing `react` quickly sometimes shows results for `re` instead of `react` when the earlier network request finishes later. Cancel superseded requests inside the Effect cleanup.",
    code: `function SearchResults({ query }: { query: string }) {
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    fetch(\`/api/search?q=\${encodeURIComponent(query)}\`)
      .then((res) => res.json())
      .then((data) => setResults(data.items));
  }, [query]);

  return <ul>{results.map((r) => <li key={r}>{r}</li>)}</ul>;
}`,
    solution: `function SearchResults({ query }: { query: string }) {
  const [results, setResults] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(\`/api/search?q=\${encodeURIComponent(query)}\`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => setResults(data.items))
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        throw err;
      });

    return () => controller.abort();
  }, [query]);

  return <ul>{results.map((r) => <li key={r}>{r}</li>)}</ul>;
}`,
    expectedOutput:
      "Only the response matching the latest `query` commits to state; superseded requests are aborted and never overwrite newer results.",
    explanation:
      "HTTP responses do not guarantee FIFO arrival order. Without an `AbortController` (or ignore flag) torn down in Effect cleanup, a slow request for `\"re\"` can resolve after `\"react\"` and clobber `results`. Aborting in cleanup cancels the in-flight request and ignores `AbortError` rejections cleanly.",
    tags: ["useeffect", "race-condition", "abortcontroller"],
    source: "react.dev — Synchronizing with Effects (Fetching data)",
  },
  {
    id: "fix-043",
    title: "Debounced callback closes over stale filter state",
    difficulty: "Medium",
    prompt:
      "Users type a query and switch `category` right before the 300ms debounce timer fires, yet the API request still sends the old `category` captured when the timer was scheduled. Fix the stale closure.",
    code: `function CatalogSearch({ category }: { category: string }) {
  const [query, setQuery] = useState("");
  const timerRef = useRef<number | null>(null);

  const scheduleSearch = useCallback((nextQuery: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      runSearch(nextQuery, category);
    }, 300);
  }, []);

  return (
    <input
      value={query}
      onChange={(e) => {
        setQuery(e.target.value);
        scheduleSearch(e.target.value);
      }}
    />
  );
}`,
    solution: `function CatalogSearch({ category }: { category: string }) {
  const [query, setQuery] = useState("");
  const categoryRef = useRef(category);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    categoryRef.current = category;
  }, [category]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleSearch = useCallback((nextQuery: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      runSearch(nextQuery, categoryRef.current);
    }, 300);
  }, []);

  return (
    <input
      value={query}
      onChange={(e) => {
        setQuery(e.target.value);
        scheduleSearch(e.target.value);
      }}
    />
  );
}`,
    expectedOutput:
      "When the debounce timer fires 300ms later, `runSearch` always receives the latest `category`, and pending timers are cleared on unmount.",
    explanation:
      "`useCallback(..., [])` locks `scheduleSearch` to the very first render's lexical closure, where `category` is frozen forever. Even adding `[category]` to `useCallback` would leave an already-queued timeout reading the previous `category` if `category` changed during the 300ms wait. Storing the latest value in a ref updated in `useEffect` (and clearing the timer on unmount) lets the timeout read fresh state.",
    tags: ["closures", "useref", "debounce"],
    source: "overreacted.io — Making setInterval Declarative with React Hooks",
  },
  {
    id: "fix-044",
    title: "useEffect resets derived selection state causing flicker",
    difficulty: "Medium",
    prompt:
      "When the user switches folders, `ItemList` renders one frame showing the *old* folder's selected item before `useEffect` clears `selectedId` in a second render pass. Eliminate the unnecessary Effect.",
    code: `function ItemList({ items }: { items: { id: string; title: string }[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(null);
  }, [items]);

  const selected = items.find((item) => item.id === selectedId);
  return <div>Selected: {selected?.title ?? "None"}</div>;
}`,
    solution: `function ItemList({ items }: { items: { id: string; title: string }[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = items.find((item) => item.id === selectedId) ?? null;
  return <div>Selected: {selected?.title ?? "None"}</div>;
}`,
    expectedOutput:
      "When `items` changes and no longer contains `selectedId`, `selected` immediately resolves to `null` on the very first render with no extra Effect pass.",
    explanation:
      "Resetting state inside `useEffect` guarantees a wasted double-render: React paints the stale `selectedId` from the previous list, runs the Effect post-commit, calls `setSelectedId(null)`, and renders again. Deriving `selected` during render (or resetting a wrapper with `key={folderId}`) eliminates both the flicker and the stale frame.",
    tags: ["useeffect", "derived-state", "performance"],
    source: "react.dev — You Might Not Need an Effect",
  },
  {
    id: "fix-045",
    title: "Reading queryClient.getQueryData in render misses updates",
    difficulty: "Medium",
    prompt:
      "The header badge stays stuck on `0 items` even after the cart mutation updates the TanStack Query cache via `setQueryData`. Subscribe to the cache reactively instead of reading imperatively.",
    code: `function CartBadge() {
  const queryClient = useQueryClient();
  const cart = queryClient.getQueryData<{ count: number }>(["cart"]);

  return <span>{cart?.count ?? 0} items</span>;
}`,
    solution: `function CartBadge() {
  const { data: cart } = useQuery<{ count: number }>({
    queryKey: ["cart"],
    queryFn: fetchCart,
  });

  return <span>{cart?.count ?? 0} items</span>;
}`,
    expectedOutput:
      "Whenever `[\"cart\"]` is fetched or updated with `setQueryData`, `CartBadge` re-renders immediately with the fresh count.",
    explanation:
      "`queryClient.getQueryData` is an imperative snapshot getter—it creates *zero* observer subscription inside the component. React has no idea the component cares about `[\"cart\"]` when the cache changes. Using `useQuery` registers a `QueryObserver` backed by `useSyncExternalStore` so cache updates trigger re-renders automatically.",
    tags: ["tanstack-query", "caching", "subscriptions"],
    source: "tkdodo.eu — Practical React Query",
  },
  {
    id: "fix-046",
    title: "Observer-level error toast fires once per mounted subscriber",
    difficulty: "Medium",
    prompt:
      "Three sibling widgets share the same `useUser()` hook. When `/api/user` fails with 500, the user gets spammed with *three* identical error toasts. Move the side effect to the cache level.",
    code: `function useUser() {
  const query = useQuery({ queryKey: ["user"], queryFn: fetchUser });

  useEffect(() => {
    if (query.error) {
      toast.error(\`Failed to load user: \${query.error.message}\`);
    }
  }, [query.error]);

  return query;
}`,
    solution: `const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.meta?.showErrorToast) {
        toast.error(\`Failed to load: \${error.message}\`);
      }
    },
  }),
});

function useUser() {
  return useQuery({
    queryKey: ["user"],
    queryFn: fetchUser,
    meta: { showErrorToast: true },
  });
}`,
    expectedOutput:
      "Regardless of how many components mount `useUser()`, a single failed request triggers exactly one error toast.",
    explanation:
      "Every call to `useQuery` mounts an independent `QueryObserver`. Side effects placed in a component/hook `useEffect` (or v4's observer `onError` callback) execute once *per observer instance*. Placing `onError` on `QueryCache` runs once *per failed fetch*, deduplicating notifications across all subscribers.",
    tags: ["tanstack-query", "side-effects", "architecture"],
    source: "tkdodo.eu — React Query Error Handling",
  },
  {
    id: "fix-047",
    title: "Manual refetch() in useEffect lags one render behind filter changes",
    difficulty: "Medium",
    prompt:
      "Changing `status` triggers `refetch()` inside `useEffect`, causing duplicate network requests, shared cache collisions across filters, and a flash of stale rows. Key the query declaratively instead.",
    code: `function Invoices({ status }: { status: "open" | "paid" }) {
  const { data, refetch } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => fetchInvoices(status),
  });

  useEffect(() => {
    refetch();
  }, [status, refetch]);

  return <ul>{data?.map((inv) => <li key={inv.id}>{inv.total}</li>)}</ul>;
}`,
    solution: `function Invoices({ status }: { status: "open" | "paid" }) {
  const { data } = useQuery({
    queryKey: ["invoices", status],
    queryFn: () => fetchInvoices(status),
  });

  return <ul>{data?.map((inv) => <li key={inv.id}>{inv.total}</li>)}</ul>;
}`,
    expectedOutput:
      "Switching between `\"open\"` and `\"paid\"` caches each status separately, fetches automatically only when stale, and drops the manual Effect.",
    explanation:
      "TanStack Query treats `queryKey` like a dependency array. Omitting `status` forces `open` and `paid` responses to overwrite the same `[\"invoices\"]` cache slot, while `useEffect(() => refetch())` fires an extra redundant request on mount and races against cache invalidations. Including `status` in `queryKey` gives each filter isolated caching and automatic refetching.",
    tags: ["tanstack-query", "useeffect", "caching"],
    source: "tkdodo.eu — Effective React Query Keys",
  },
  {
    id: "fix-048",
    title: "useMemo recomputes every render due to inline options dependency",
    difficulty: "Medium",
    prompt:
      "`filteredRows` is wrapped in `useMemo`, yet profiling shows `expensiveFilter` still executes on every unrelated parent re-render. Fix the unstable object dependency.",
    code: `function DataGrid({ rows, minScore }: { rows: Row[]; minScore: number }) {
  const [, setTick] = useState(0);
  const options = { minScore, caseSensitive: false };

  const filteredRows = useMemo(
    () => expensiveFilter(rows, options),
    [rows, options]
  );

  return (
    <>
      <button onClick={() => setTick((n) => n + 1)}>Ping</button>
      <span>{filteredRows.length}</span>
    </>
  );
}`,
    solution: `function DataGrid({ rows, minScore }: { rows: Row[]; minScore: number }) {
  const [, setTick] = useState(0);

  const filteredRows = useMemo(
    () => expensiveFilter(rows, { minScore, caseSensitive: false }),
    [rows, minScore]
  );

  return (
    <>
      <button onClick={() => setTick((n) => n + 1)}>Ping</button>
      <span>{filteredRows.length}</span>
    </>
  );
}`,
    expectedOutput:
      "Clicking 'Ping' re-renders `DataGrid` without re-running `expensiveFilter`; filtering only reruns when `rows` or `minScore` changes.",
    explanation:
      "An object literal `options = { minScore, caseSensitive: false }` allocates a new reference on every render. Because `useMemo` compares dependencies with `Object.is`, `options` is always unequal to the previous render's object, permanently invalidating the memo cache. Construct `options` inside `useMemo` and depend directly on the primitive `minScore`.",
    tags: ["usememo", "performance", "referential-equality"],
    source: "react.dev — Reference: useMemo (Troubleshooting)",
  },
  {
    id: "fix-049",
    title: "Context Provider inline object defeats React.memo consumers",
    difficulty: "Medium",
    prompt:
      "Whenever `AppShell` updates its unrelated `sidebarOpen` state, every memoized `useAuth()` consumer across the tree re-renders even though `user` never changed. Stabilize the context value.",
    code: `function AuthProvider({
  user,
  onLogout,
  children,
}: {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <AuthContext value={{ user, logout: onLogout }}>
      {children}
    </AuthContext>
  );
}`,
    solution: `function AuthProvider({
  user,
  onLogout,
  children,
}: {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ user, logout: onLogout }), [user, onLogout]);
  return <AuthContext value={value}>{children}</AuthContext>;
}`,
    expectedOutput:
      "Unrelated re-renders of `AuthProvider` preserve the same context object reference so memoized consumers skip re-rendering.",
    explanation:
      "React notifies *all* Context consumers whenever `Object.is(prevValue, nextValue)` is `false`—bypassing `React.memo` boundaries above those consumers. Passing an inline object literal `{ user, logout: onLogout }` creates a new identity on every Provider render. Memoizing the value object keeps the reference stable unless `user` or `onLogout` actually changes.",
    tags: ["context", "performance", "usememo"],
    source: "react.dev — Reference: useContext (Optimizing re-renders)",
  },
  {
    id: "fix-050",
    title: "Combined fast and slow Context triggers full-tree cascade",
    difficulty: "Medium",
    prompt:
      "Scrolling updates `scrollY` at 60fps inside `WorkspaceContext`, causing static components that only read `theme` to re-render 60 times per second. Split the context by update frequency.",
    code: `const WorkspaceContext = createContext<{ theme: string; scrollY: number }>({
  theme: "dark",
  scrollY: 0,
});

function Sidebar() {
  const { theme } = useContext(WorkspaceContext);
  return <aside className={theme}>Static Sidebar</aside>;
}`,
    solution: `const ThemeContext = createContext<string>("dark");
const ScrollContext = createContext<number>(0);

function Sidebar() {
  const theme = useContext(ThemeContext);
  return <aside className={theme}>Static Sidebar</aside>;
}`,
    expectedOutput:
      "Scroll updates only re-render consumers of `ScrollContext`; `Sidebar` and other `ThemeContext` consumers stay completely idle while scrolling.",
    explanation:
      "React's built-in Context does not support partial slice selectors—any consumer of `WorkspaceContext` re-renders whenever *any* field of its value changes, even if the component destructures only `theme`. Separating high-frequency state (`scrollY`) from low-frequency state (`theme`) into distinct Contexts isolates the render blast radius.",
    tags: ["context", "performance", "architecture"],
    source: "developerway.com — How to write performant React code",
  },
  {
    id: "fix-051",
    title: "Suspense boundary without key reuses stale profile shell",
    difficulty: "Medium",
    prompt:
      "Switching from `/users/1` to `/users/2` in a non-transition navigation fails to show the clean per-user loading fallback for a fresh boundary reset, leaving the previous user's UI subtree mounted with stale local state. Reset the boundary per entity.",
    code: `function ProfileRoute({ userId }: { userId: string }) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent userId={userId} />
    </Suspense>
  );
}`,
    solution: `function ProfileRoute({ userId }: { userId: string }) {
  return (
    <Suspense key={userId} fallback={<ProfileSkeleton />}>
      <ProfileContent userId={userId} />
    </Suspense>
  );
}`,
    expectedOutput:
      "Navigating to a new `userId` mounts a clean `<Suspense>` boundary and `ProfileContent` instance so local draft/scroll state never leaks between users.",
    explanation:
      "When `userId` changes without a `key`, React reuses both the `<Suspense>` fiber and `ProfileContent` fiber, retaining local component state from the previous user. Adding `key={userId}` tells React this is a logically distinct route screen—resetting state and displaying the boundary fallback immediately (unless intentionally kept warm with `startTransition`).",
    tags: ["suspense", "keys", "routing"],
    source: "react.dev — Reference: <Suspense>",
  },
  {
    id: "fix-052",
    title: "ErrorBoundary never catches async rejection or click handler error",
    difficulty: "Medium",
    prompt:
      "Clicking 'Delete' throws an error inside an `async` click handler, yet the surrounding `<ErrorBoundary>` never activates and the console logs an unhandled promise rejection. Route the error to React state so the boundary or inline UI handles it.",
    code: `function DangerZone({ deleteAccount }: { deleteAccount: () => Promise<void> }) {
  const handleDelete = async () => {
    await deleteAccount(); // throws on 500
  };

  return (
    <ErrorBoundary fallback={<p>Something went wrong.</p>}>
      <button onClick={handleDelete}>Delete</button>
    </ErrorBoundary>
  );
}`,
    solution: `function DeleteButton({ deleteAccount }: { deleteAccount: () => Promise<void> }) {
  const [error, setError] = useState<Error | null>(null);

  if (error) {
    throw error;
  }

  const handleDelete = async () => {
    try {
      await deleteAccount();
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Delete failed"));
    }
  };

  return <button onClick={handleDelete}>Delete</button>;
}

function DangerZone({ deleteAccount }: { deleteAccount: () => Promise<void> }) {
  return (
    <ErrorBoundary fallback={<p>Something went wrong.</p>}>
      <DeleteButton deleteAccount={deleteAccount} />
    </ErrorBoundary>
  );
}`,
    expectedOutput:
      "When `deleteAccount()` rejects, the error is thrown during render inside `<ErrorBoundary>` and the fallback UI renders.",
    explanation:
      "Error Boundaries only catch errors thrown during React's *render, lifecycle, and constructor* phases in descendant components—never inside event handlers, `setTimeout`, or asynchronous promise rejections. Also note an `<ErrorBoundary>` never catches errors thrown by *itself*. Catching the rejection in a child and storing it in state to rethrow on render bridges async errors into the boundary.",
    tags: ["error-boundary", "async", "error-handling"],
    source: "react.dev — Reference: Component (componentDidCatch)",
  },
  {
    id: "fix-053",
    title: "ErrorBoundary stays stuck after navigating to a healthy route",
    difficulty: "Medium",
    prompt:
      "After `/reports/broken` triggers the `<ErrorBoundary>`, clicking the link to `/reports/healthy` still displays the error fallback permanently until a full page reload. Reset the boundary on route change.",
    code: `function ReportShell({
  reportId,
  children,
}: {
  reportId: string;
  children: React.ReactNode;
}) {
  return (
    <ErrorBoundary fallback={<p>Could not load report.</p>}>
      {children}
    </ErrorBoundary>
  );
}`,
    solution: `function ReportShell({
  reportId,
  children,
}: {
  reportId: string;
  children: React.ReactNode;
}) {
  return (
    <ErrorBoundary key={reportId} fallback={<p>Could not load report.</p>}>
      {children}
    </ErrorBoundary>
  );
}`,
    expectedOutput:
      "Navigating from a failing `reportId` to a valid `reportId` unmounts the errored boundary instance and cleanly renders the new report.",
    explanation:
      "Class-based Error Boundaries hold internal `hasError: true` state once `getDerivedStateFromError` fires. React does not automatically reset that state when sibling props or children change. Supplying `key={reportId}` (or passing `resetKeys={[reportId]}` with `react-error-boundary`) forces a fresh boundary instance on navigation.",
    tags: ["error-boundary", "keys", "routing"],
    source: "react.dev — Reference: Component (Catching rendering errors)",
  },
  {
    id: "fix-054",
    title: "flushSync called inside useEffect triggers lifecycle warning",
    difficulty: "Medium",
    prompt:
      "After adding a message, the app calls `flushSync` inside `useEffect` to scroll to the bottom, producing the error `flushSync was called from inside a lifecycle method`. Move `flushSync` to the event handler.",
    code: `function MessageList({ messages, onAdd }: { messages: string[]; onAdd: () => void }) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    flushSync(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    });
  }, [messages.length]);

  return (
    <>
      <ul ref={listRef}>{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>
      <button onClick={onAdd}>Add</button>
    </>
  );
}`,
    solution: `function MessageList({
  messages,
  onAdd,
}: {
  messages: string[];
  onAdd: () => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  const handleAdd = () => {
    flushSync(() => {
      onAdd();
    });
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  };

  return (
    <>
      <ul ref={listRef}>{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>
      <button onClick={handleAdd}>Add</button>
    </>
  );
}`,
    expectedOutput:
      "Clicking 'Add' commits the DOM synchronously before scrolling `listRef` to the exact new bottom with zero `flushSync` warnings.",
    explanation:
      "`flushSync` forces React to synchronously flush pending state updates and commit DOM mutations immediately—it must only run from external callbacks/event handlers, *never* from inside render, `useEffect`, or `useLayoutEffect` (which already execute inside React's commit pipeline). Wrap the state update `onAdd()` in `flushSync` inside `handleAdd`, then read/scroll the updated DOM node directly.",
    tags: ["flushsync", "useeffect", "dom"],
    source: "react.dev — Reference: flushSync",
  },
  {
    id: "fix-055",
    title: "useDeferredValue given inline object causes perpetual deferral",
    difficulty: "Medium",
    prompt:
      "Typing into the search bar causes `SlowResults` to lag behind with a permanent `isStale === true` dimming effect and unnecessary background renders on every parent update. Pass a stable/primitive value.",
    code: `function Explorer({ query, sort }: { query: string; sort: "asc" | "desc" }) {
  const deferredParams = useDeferredValue({ query, sort });
  const isStale = deferredParams !== { query, sort };

  return (
    <div style={{ opacity: isStale ? 0.6 : 1 }}>
      <SlowResults query={deferredParams.query} sort={deferredParams.sort} />
    </div>
  );
}`,
    solution: `function Explorer({ query, sort }: { query: string; sort: "asc" | "desc" }) {
  const deferredQuery = useDeferredValue(query);
  const deferredSort = useDeferredValue(sort);
  const isStale = deferredQuery !== query || deferredSort !== sort;

  return (
    <div style={{ opacity: isStale ? 0.6 : 1 }}>
      <SlowResults query={deferredQuery} sort={deferredSort} />
    </div>
  );
}`,
    expectedOutput:
      "Once the deferred render finishes, `isStale` returns to `false`, opacity snaps back to `1`, and no extra background re-render loop occurs.",
    explanation:
      "`useDeferredValue` checks equality with `Object.is`. Passing a freshly created object `{ query, sort }` guarantees it is *never* equal to the previous deferred value, so React keeps scheduling redundant low-priority catch-up renders on every parent render and `deferredParams !== { query, sort }` is always `true`. Defer primitive values directly (or memoize the object).",
    tags: ["usedeferredvalue", "concurrency", "performance"],
    source: "react.dev — Reference: useDeferredValue (Caveats)",
  },
  {
    id: "fix-056",
    title: "React 19 transition loses scope for setState after await",
    difficulty: "Medium",
    prompt:
      "In React 19, `startTransition` accepts an `async` callback and keeps `isPending` true across the request, yet `setResults(data)` after `await` triggers an urgent render that briefly freezes typing. Re-wrap the post-`await` state update.",
    code: `function LiveSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const handleChange = (next: string) => {
    setQuery(next);
    startTransition(async () => {
      const data = await searchItems(next);
      setResults(data);
    });
  };

  return (
    <>
      <input value={query} onChange={(e) => handleChange(e.target.value)} />
      {isPending && <span>Updating...</span>}
      <HeavyList items={results} />
    </>
  );
}`,
    solution: `function LiveSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const handleChange = (next: string) => {
    setQuery(next);
    startTransition(async () => {
      const data = await searchItems(next);
      startTransition(() => {
        setResults(data);
      });
    });
  };

  return (
    <>
      <input value={query} onChange={(e) => handleChange(e.target.value)} />
      {isPending && <span>Updating...</span>}
      <HeavyList items={results} />
    </>
  );
}`,
    expectedOutput:
      "The `isPending` indicator stays true during `searchItems(next)`, AND committing `results` into `<HeavyList>` remains interruptible and non-blocking.",
    explanation:
      "Per the React 19 `useTransition` docs, React loses the synchronous transition lane across a JavaScript `await` microtask boundary (until `AsyncContext` lands in JS). While the outer async transition keeps `isPending` true until completion, any `setState` called *after* an `await` runs at default urgent priority unless re-wrapped in a nested `startTransition(() => setResults(data))`.",
    tags: ["react-19", "usetransition", "async"],
    source: "react.dev — Reference: useTransition (Known limitations after await)",
  },
  {
    id: "fix-057",
    title: "Controlled phone input jumps caret to the end on edit",
    difficulty: "Medium",
    prompt:
      "When a user places the cursor in the middle of a formatted phone input and inserts a digit, React reformats the string and the browser jumps the caret straight to the end. Restore the caret position synchronously before paint.",
    code: `function PhoneInput() {
  const [value, setValue] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(formatPhone(e.target.value));
  };

  return <input value={value} onChange={handleChange} />;
}`,
    solution: `function PhoneInput() {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const rawCaret = e.target.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, rawCaret).replace(/\\D/g, "").length;
    const formatted = formatPhone(raw);

    let nextPos = 0;
    let seen = 0;
    while (nextPos < formatted.length && seen < digitsBeforeCaret) {
      if (/\\d/.test(formatted[nextPos])) seen++;
      nextPos++;
    }
    caretRef.current = nextPos;
    setValue(formatted);
  };

  useLayoutEffect(() => {
    if (caretRef.current !== null && inputRef.current) {
      inputRef.current.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  }, [value]);

  return <input ref={inputRef} value={value} onChange={handleChange} />;
}`,
    expectedOutput:
      "Editing digits anywhere in the formatted phone number keeps the cursor right after the edited digit without jumping to the end.",
    explanation:
      "When a controlled input's `value` prop differs from what the user just typed (because formatting inserted dashes/spaces), React assigns `input.value = formatted`, and browsers reset `selectionStart`/`selectionEnd` to the end of the string. Computing the digit-relative offset in `onChange` and restoring it via `setSelectionRange` inside `useLayoutEffect` keeps caret placement accurate before the browser paints.",
    tags: ["forms", "uselayouteffect", "browser-dom"],
    source: "react.dev — Reference: useLayoutEffect",
  },
  {
    id: "fix-058",
    title: "Parent effect calls imperative ref before conditional child mounts",
    difficulty: "Medium",
    prompt:
      "Opening the modal toggles `isOpen` to `true`, yet `dialogRef.current?.focusTitle()` does nothing on the first open because the parent effect reads the ref too early or lacks the right dependency/timing. Fix the mount coordination.",
    code: `function Page() {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<{ focusTitle: () => void }>(null);

  const openModal = () => {
    setIsOpen(true);
    dialogRef.current?.focusTitle();
  };

  return (
    <>
      <button onClick={openModal}>Open</button>
      {isOpen && <Modal ref={dialogRef} />}
    </>
  );
}`,
    solution: `function Page() {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<{ focusTitle: () => void }>(null);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focusTitle();
    }
  }, [isOpen]);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open</button>
      {isOpen && <Modal ref={dialogRef} />}
    </>
  );
}`,
    expectedOutput:
      "When the user clicks 'Open', `<Modal>` mounts, attaches its imperative handle, and then `focusTitle()` runs reliably inside the effect.",
    explanation:
      "Calling `setIsOpen(true)` schedules an asynchronous render—`dialogRef.current` is still `null` on the very next line of `openModal`. Moving `focusTitle()` into `useEffect` keyed on `[isOpen]` guarantees React has committed `<Modal>` and executed its `useImperativeHandle` attachment before the parent invokes the handle.",
    tags: ["useimperativehandle", "refs", "useeffect"],
    source: "react.dev — Manipulating the DOM with Refs",
  },
  {
    id: "fix-059",
    title: "useLayoutEffect measurement causes synchronous update loop",
    difficulty: "Medium",
    prompt:
      "Mounting `AutoTooltip` throws `Maximum update depth exceeded` because `useLayoutEffect` stores a freshly constructed `DOMRect` object in state on every commit. Only update state when geometry actually changes.",
    code: `function AutoTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useLayoutEffect(() => {
    if (ref.current) {
      setRect(ref.current.getBoundingClientRect());
    }
  });

  return <div ref={ref} data-top={rect?.top} />;
}`,
    solution: `function AutoTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!ref.current) return;
    const next = ref.current.getBoundingClientRect();
    setCoords((prev) =>
      prev.top === next.top && prev.left === next.left
        ? prev
        : { top: next.top, left: next.left }
    );
  });

  return <div ref={ref} data-top={coords.top} />;
}`,
    expectedOutput:
      "Measurement runs once after mount (and updates only if `top` or `left` changes), terminating cleanly with no infinite loop.",
    explanation:
      "`getBoundingClientRect()` returns a brand-new `DOMRect` instance on every call. Without a dependency array or equality guard in the state updater, `useLayoutEffect` executes after every commit, sets a new object reference, triggers a synchronous re-render before paint, and loops until React throws. Returning `prev` when coordinates match lets React bail out via `Object.is`.",
    tags: ["uselayouteffect", "performance", "dom"],
    source: "react.dev — Reference: useLayoutEffect",
  },
  {
    id: "fix-060",
    title: "Hydration mismatch from locale date and random ID during render",
    difficulty: "Medium",
    prompt:
      "React 19 logs a hydration mismatch diff because the server renders `12/25/2026` (UTC) while the client renders `25/12/2026` (local TZ) and `Math.random()` differs on both sides. Fix the component so SSR and initial client HTML match.",
    code: `function ReceiptBanner({ isoDate }: { isoDate: string }) {
  const localDate = new Date(isoDate).toLocaleDateString();
  const token = Math.random().toString(36).slice(2, 8);

  return (
    <div data-token={token}>
      Issued on {localDate}
    </div>
  );
}`,
    solution: `function ReceiptBanner({ isoDate }: { isoDate: string }) {
  const id = useId();
  const [localDate, setLocalDate] = useState<string>(isoDate);

  useEffect(() => {
    setLocalDate(new Date(isoDate).toLocaleDateString());
  }, [isoDate]);

  return (
    <div data-token={id}>
      Issued on {localDate}
    </div>
  );
}`,
    expectedOutput:
      "Initial client HTML matches server HTML character-for-character with zero hydration warnings, then updates to the user's locale format after mount.",
    explanation:
      "During hydration React asserts that server-rendered markup matches the client's first render pass. Non-deterministic values like `Math.random()` and environment-dependent formatting like `toLocaleDateString()` (or `window.innerWidth`) diverge between server and browser. Use `useId()` for deterministic IDs and defer browser-locale formatting to `useEffect` (or pass an explicit `timeZone` + `locale`).",
    tags: ["hydration", "ssr", "react-19"],
    source: "react.dev — Reference: hydrateRoot (Hydration mismatch)",
  },
  {
    id: "fix-061",
    title: "Activity mode hidden destroys Effects while keeping component state",
    difficulty: "Medium",
    prompt:
      "In React 19.2, switching tabs hides `<LiveFeed>` using `<Activity mode=\"hidden\">`. Developers expected `useEffect` to stay subscribed in the background, or forgot to clean up a manual interval, causing duplicated timers every time the tab becomes visible again. Add proper Effect cleanup.",
    code: `import { Activity } from "react";

function LiveFeed() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setInterval(() => {
      setCount((c) => c + 1);
    }, 1000);
  }, []);

  return <div>Events: {count}</div>;
}

function Dashboard({ tab }: { tab: "feed" | "settings" }) {
  return (
    <Activity mode={tab === "feed" ? "visible" : "hidden"}>
      <LiveFeed />
    </Activity>
  );
}`,
    solution: `import { Activity } from "react";

function LiveFeed() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setCount((c) => c + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <div>Events: {count}</div>;
}

function Dashboard({ tab }: { tab: "feed" | "settings" }) {
  return (
    <Activity mode={tab === "feed" ? "visible" : "hidden"}>
      <LiveFeed />
    </Activity>
  );
}`,
    expectedOutput:
      "Hiding the tab pauses the interval while preserving `count`; returning to the tab resumes cleanly with exactly one active interval.",
    explanation:
      "React 19.2's `<Activity mode=\"hidden\">` hides DOM via `display: none` and *preserves React state*, but it **unmounts all Effects** (running their cleanups) while hidden and re-runs them when switching back to `\"visible\"`. Any `useEffect` without a symmetric cleanup leaks duplicate timers or subscriptions every time the user toggles tabs.",
    tags: ["react-19.2", "activity", "useeffect"],
    source: "React 19.2 Release Notes — <Activity>",
  },
  {
    id: "fix-062",
    title: "formAction button loses intent payload and omits multipart encoding",
    difficulty: "Medium",
    prompt:
      "A document form has two buttons targeting `saveDraft` and `publishDoc`, plus a file input. The `saveDraft` Action never receives which variant was clicked and `formData.get(\"attachment\")` misses multipart metadata in non-JS progressive enhancement fallback. Fix the markup.",
    code: `function DocForm({
  publishDoc,
  saveDraft,
}: {
  publishDoc: (fd: FormData) => Promise<void>;
  saveDraft: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={publishDoc}>
      <input type="file" name="attachment" />
      <button formAction={saveDraft}>Save draft</button>
      <button type="submit">Publish</button>
    </form>
  );
}`,
    solution: `function DocForm({
  publishDoc,
  saveDraft,
}: {
  publishDoc: (fd: FormData) => Promise<void>;
  saveDraft: (fd: FormData) => Promise<void>;
}) {
  return (
    <form action={publishDoc} encType="multipart/form-data">
      <input type="file" name="attachment" />
      <button type="submit" name="intent" value="draft" formAction={saveDraft}>
        Save draft
      </button>
      <button type="submit" name="intent" value="publish">
        Publish
      </button>
    </form>
  );
}`,
    expectedOutput:
      "Both actions receive the multipart `File` payload cleanly and `formData.get(\"intent\")` distinguishes `\"draft\"` from `\"publish\"`.",
    explanation:
      "Only buttons with both `name` and `value` attributes are serialized into the submitted `FormData` object as the submitter entry. In addition, forms containing `<input type=\"file\">` require `encType=\"multipart/form-data\"` so browsers and server-action fallbacks encode binary file contents rather than only the filename string.",
    tags: ["react-19", "forms", "html"],
    source: "react.dev — Reference: <form> (Handling multiple submit buttons)",
  },
  {
    id: "fix-063",
    title: "Slider drag breaks when pointer moves outside the thumb",
    difficulty: "Medium",
    prompt:
      "Dragging the range thumb works slowly while the cursor stays on the 16px knob, but moving faster immediately drops drag events and leaves the thumb stuck. Capture the pointer properly.",
    code: `function SliderThumb({ onDragX }: { onDragX: (x: number) => void }) {
  const dragging = useRef(false);

  return (
    <div
      className="thumb"
      onPointerDown={() => {
        dragging.current = true;
      }}
      onPointerMove={(e) => {
        if (dragging.current) onDragX(e.clientX);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
    />
  );
}`,
    solution: `function SliderThumb({ onDragX }: { onDragX: (x: number) => void }) {
  return (
    <div
      className="thumb"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          onDragX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onLostPointerCapture={() => {
        // Drag cancelled or ended cleanly
      }}
    />
  );
}`,
    expectedOutput:
      "Once pressed, the thumb smoothly receives `pointermove` and `pointerup` events even when the cursor leaves the element or browser viewport.",
    explanation:
      "Without Pointer Capture, `pointermove` and `pointerup` only dispatch to the element currently under the cursor—so moving outside a small knob immediately stops updates and misses `pointerup`. Calling `setPointerCapture(e.pointerId)` routes all subsequent events for that pointer to the thumb until release or `lostpointercapture`.",
    tags: ["events", "pointer-events", "browser-dom"],
    source: "MDN Web Docs — Element: setPointerCapture()",
  },
  {
    id: "fix-064",
    title: "ResizeObserver loop error from sync setState inside callback",
    difficulty: "Medium",
    prompt:
      "Resizing the panel logs `ResizeObserver loop completed with undelivered notifications` because the observer synchronously calls `setHeight` affecting the observed container itself. Break the layout feedback cycle.",
    code: `function AutoPanel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return <div ref={ref} data-w={width}>{children}</div>;
}`,
    solution: `function AutoPanel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let rafId = 0;
    const ro = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setWidth((prev) => (prev === next ? prev : next));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <div ref={ref} data-w={width}>{children}</div>;
}`,
    expectedOutput:
      "Resizing updates `width` smoothly at most once per frame with no `ResizeObserver loop` error and zero sub-pixel feedback churn.",
    explanation:
      "`ResizeObserver` callbacks run during the browser's layout/paint steps. Updating React state synchronously inside the callback (especially when child content shifts the element's fractional size) triggers another layout pass within the same frame, causing the browser to abort notification delivery. Deferring via `requestAnimationFrame`, rounding, and bailing out when unchanged breaks the loop.",
    tags: ["resizeobserver", "useeffect", "browser-dom"],
    source: "MDN Web Docs — ResizeObserver",
  },
  {
    id: "fix-065",
    title: "Enter key submits message mid-IME composition",
    difficulty: "Medium",
    prompt:
      "Japanese, Chinese, and Korean users pressing Enter to confirm an IME candidate accidentally send half-typed text immediately. Guard the `onKeyDown` handler against composition events.",
    code: `function ChatComposer({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState("");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend(text);
      setText("");
    }
  };

  return (
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={handleKeyDown}
    />
  );
}`,
    solution: `function ChatComposer({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState("");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend(text);
      setText("");
    }
  };

  return (
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={handleKeyDown}
    />
  );
}`,
    expectedOutput:
      "Pressing Enter while selecting an IME character commits the character normally; pressing Enter afterward sends the completed message.",
    explanation:
      "During Input Method Editor (IME) composition, Enter confirms the candidate word rather than submitting the form. React's SyntheticEvent does not expose `isComposing` directly—you must inspect `e.nativeEvent.isComposing` (plus `e.keyCode === 229` for older Safari ordering quirks where `keydown` fires after `compositionend`).",
    tags: ["events", "accessibility", "i18n"],
    source: "MDN Web Docs — KeyboardEvent: isComposing property",
  },
  {
    id: "fix-066",
    title: "Dynamically mounted aria-live region misses first announcement",
    difficulty: "Medium",
    prompt:
      "Screen readers remain completely silent the first time a save confirmation toast appears because the `role=\"status\"` / `aria-live=\"polite\"` node is mounted together with its text. Keep the live region mounted persistently.",
    code: `function SaveStatus({ message }: { message: string | null }) {
  return (
    <>
      {message && (
        <div role="status" aria-live="polite">
          {message}
        </div>
      )}
    </>
  );
}`,
    solution: `function SaveStatus({ message }: { message: string | null }) {
  return (
    <div role="status" aria-live="polite" className="sr-only">
      {message ?? ""}
    </div>
  );
}`,
    expectedOutput:
      "Assistive technologies register the empty live region on mount and reliably announce every subsequent `message`, including the very first one.",
    explanation:
      "Most screen readers (VoiceOver, NVDA, JAWS) only monitor DOM *mutations inside an already-mounted live region*. When React inserts `<div role=\"status\">Saved</div>` in a single commit, the region and its initial text arrive simultaneously and are frequently ignored. Render an empty live container up front and update only its text content.",
    tags: ["accessibility", "aria", "jsx"],
    source: "MDN Web Docs — ARIA live regions",
  },
  {
    id: "fix-067",
    title: "useReducer lazy initializer ignores prop reset and mutates input",
    difficulty: "Medium",
    prompt:
      "Switching to another cart mutates the caller's `initialItems` array and leaves the reducer showing items from the first cart forever because `useReducer`'s init function only runs on mount. Keep it pure and key by entity.",
    code: `function CartEditor({
  cartId,
  initialItems,
}: {
  cartId: string;
  initialItems: string[];
}) {
  const [items, dispatch] = useReducer(
    (state: string[], item: string) => [...state, item],
    initialItems,
    (raw) => {
      raw.push("fee");
      return raw;
    }
  );

  return <button onClick={() => dispatch("book")}>{items.join(", ")}</button>;
}`,
    solution: `function CartEditorInner({ initialItems }: { initialItems: string[] }) {
  const [items, dispatch] = useReducer(
    (state: string[], item: string) => [...state, item],
    initialItems,
    (raw) => [...raw, "fee"]
  );

  return <button onClick={() => dispatch("book")}>{items.join(", ")}</button>;
}

function CartEditor({
  cartId,
  initialItems,
}: {
  cartId: string;
  initialItems: string[];
}) {
  return <CartEditorInner key={cartId} initialItems={initialItems} />;
}`,
    expectedOutput:
      "`initialItems` is never mutated (even in `<StrictMode>`), and changing `cartId` resets the reducer cleanly to the new cart's items plus `\"fee\"`.",
    explanation:
      "`useReducer`'s third `init` argument runs *only on initial mount* (twice in dev `<StrictMode>`). Mutating `raw` appends `\"fee\"` repeatedly to the caller's prop array, and subsequent `initialItems` prop updates are ignored. Returning a new array `[...raw, \"fee\"]` keeps `init` pure, and keying by `cartId` cleanly re-initializes the reducer when switching carts.",
    tags: ["usereducer", "keys", "immutability"],
    source: "react.dev — Reference: useReducer (Avoiding recreating the initial state)",
  },
  {
    id: "fix-068",
    title: "window.matchMedia listener tears under concurrent rendering",
    difficulty: "Medium",
    prompt:
      "Using `useState` + `useEffect` to track `(prefers-color-scheme: dark)` initializes wrong on the first client render and can tear across concurrent sibling renders. Replace it with `useSyncExternalStore`.",
    code: `function useIsDarkMode() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isDark;
}`,
    solution: `const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeDarkMode(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function useIsDarkMode() {
  return useSyncExternalStore(
    subscribeDarkMode,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false
  );
}`,
    expectedOutput:
      "All components calling `useIsDarkMode()` read a tear-free synchronized boolean on the client, avoid a post-mount state flip flash on CSR, and stay hydration-safe on SSR.",
    explanation:
      "`useState` + `useEffect` forces an initial `false` render followed by a second post-commit flash when the user prefers dark mode, and allows concurrent renders to read inconsistent media-query states across siblings. `useSyncExternalStore` guarantees atomic, tear-free reads while cleanly supporting `getServerSnapshot` for SSR.",
    tags: ["usesyncexternalstore", "concurrency", "ssr"],
    source: "react.dev — Reference: useSyncExternalStore",
  },
  {
    id: "fix-069",
    title: "React 19 document metadata hoisting omits preload as prop",
    difficulty: "Medium",
    prompt:
      "React 19 renders `<title>`, `<meta>`, and `<link rel=\"preload\">` inside components and hoists them to `<head>`, yet this component emits duplicate `<title>` elements from sibling routes and a preload `<link>` that browsers ignore because `as` is missing. Fix the tags.",
    code: `function ArticleHeader({ title, heroUrl }: { title: string; heroUrl: string }) {
  return (
    <>
      <title>{title} | Blog</title>
      <link rel="preload" href={heroUrl} />
      <h1>{title}</h1>
    </>
  );
}`,
    solution: `function ArticleHeader({ title, heroUrl }: { title: string; heroUrl: string }) {
  return (
    <>
      <title>{\`\${title} | Blog\`}</title>
      <link rel="preload" href={heroUrl} as="image" />
      <h1>{title}</h1>
    </>
  );
}`,
    expectedOutput:
      "React 19 hoists a single concatenated `<title>` text node and a valid `<link rel=\"preload\" as=\"image\">` into `<head>` without console errors.",
    explanation:
      "React 19 `<title>` only accepts a single string (or number/array resolving to a single text node) — passing multiple children like `{title} | Blog` creates two sibling text nodes which triggers a React 19 warning/error because `<title>` cannot contain multiple child expressions. And `<link rel=\"preload\">` requires an explicit `as` attribute (or `react-dom`'s `preload()` API) so browsers know which resource priority queue to use.",
    tags: ["react-19", "metadata", "dom"],
    source: "react.dev — Reference: <title> & <link>",
  },
  {
    id: "fix-070",
    title: "Inline React 19 ref callback causes detach/cleanup storm",
    difficulty: "Medium",
    prompt:
      "Every time the user types in the search box, the `ResizeObserver` attached inside `Panel`'s inline ref callback disconnects and reconnects even though the `<div>` never unmounted. Stabilize the ref callback.",
    code: `function Panel() {
  const [query, setQuery] = useState("");

  return (
    <div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <section
        ref={(node) => {
          if (!node) return;
          const ro = new ResizeObserver(() => {});
          ro.observe(node);
          return () => ro.disconnect();
        }}
      />
    </div>
  );
}`,
    solution: `function Panel() {
  const [query, setQuery] = useState("");

  const sectionRef = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const ro = new ResizeObserver(() => {});
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  return (
    <div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <section ref={sectionRef} />
    </div>
  );
}`,
    expectedOutput:
      "Typing in the input keeps the exact same `ResizeObserver` attached; cleanup runs only when `<section>` actually unmounts.",
    explanation:
      "Whenever a ref callback function's *identity* changes between renders, React assumes the old callback must be detached (invoking its React 19 cleanup function) and the new callback must be attached with the DOM node. Defining an inline arrow function with a cleanup triggers a disconnect/reconnect storm on every keystroke. Memoizing with `useCallback` stabilizes the ref callback.",
    tags: ["react-19", "refs", "usecallback"],
    source: "react.dev — React 19 Upgrade Guide (Ref cleanup functions)",
  },
  {
    id: "fix-071",
    title: "useSyncExternalStore inside startTransition falls back to Suspense",
    difficulty: "Hard",
    prompt:
      "Navigating with `startTransition` is supposed to keep the old screen visible while data loads, yet because `UserPanel` reads a Suspense-throwing external store via `useSyncExternalStore`, the transition unexpectedly collapses into the `<Suspense>` fallback (see `facebook/react#26382`). Fix the data reading primitive.",
    code: `function UserPanel({ userId }: { userId: string }) {
  const user = useSyncExternalStore(
    (cb) => store.subscribe(userId, cb),
    () => store.readOrThrowPromise(userId)
  );
  return <h2>{user.name}</h2>;
}

function App() {
  const [userId, setUserId] = useState("1");
  const [, startTransition] = useTransition();

  return (
    <>
      <button onClick={() => startTransition(() => setUserId("2"))}>Next</button>
      <Suspense fallback={<p>Loading...</p>}>
        <UserPanel userId={userId} />
      </Suspense>
    </>
  );
}`,
    solution: `function UserPanel({ userPromise }: { userPromise: Promise<{ name: string }> }) {
  const user = use(userPromise);
  return <h2>{user.name}</h2>;
}

function App() {
  const [userId, setUserId] = useState("1");
  const [userPromise, setUserPromise] = useState(() => store.fetchUser("1"));
  const [, startTransition] = useTransition();

  const goNext = () => {
    startTransition(() => {
      setUserId("2");
      setUserPromise(store.fetchUser("2"));
    });
  };

  return (
    <>
      <button onClick={goNext}>Next</button>
      <Suspense fallback={<p>Loading...</p>}>
        <UserPanel userPromise={userPromise} />
      </Suspense>
    </>
  );
}`,
    expectedOutput:
      "Clicking 'Next' keeps user `1` visible during the transition until user `2`'s promise resolves, instead of flashing the `<Suspense>` fallback.",
    explanation:
      "`useSyncExternalStore` forces synchronous, non-concurrent rendering to prevent tearing against mutable external stores. When `getSnapshot` changes and throws a Promise during a `startTransition`, React cannot safely pause and preserve the old external value concurrently, so it de-opts the transition synchronously and exposes the `<Suspense>` fallback (the exact limitation tracked in `facebook/react#26382`). Use React-managed state + `use(promise)` (or TanStack Query / RSC promises) for transition-friendly Suspense.",
    tags: ["usesyncexternalstore", "transitions", "suspense"],
    source: "facebook/react#26382",
  },
  {
    id: "fix-072",
    title: "External store mid-render mutation tears derived sibling selectors",
    difficulty: "Hard",
    prompt:
      "Two sibling components read `useStoreSlice(selector)`. If an external mutation fires mid-render, sibling A renders from snapshot v1 while sibling B reads snapshot v2—or `useSyncExternalStore` re-checks the whole store and thrashes. Make the store expose immutable versioned snapshots and consistent memoized selection.",
    code: `let count = 0;
const listeners = new Set<() => void>();

function useCountParity() {
  const [state, setState] = useState(() => ({ count, parity: count % 2 }));
  useEffect(() => {
    const onChange = () => setState({ count, parity: count % 2 });
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);
  return state;
}`,
    solution: `let snapshot = Object.freeze({ count: 0, parity: 0 });
const listeners = new Set<() => void>();

function increment() {
  const nextCount = snapshot.count + 1;
  snapshot = Object.freeze({ count: nextCount, parity: nextCount % 2 });
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function useCountParity() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => ({ count: 0, parity: 0 })
  );
}`,
    expectedOutput:
      "Every sibling calling `useCountParity()` observes the exact same immutable `{ count, parity }` snapshot during a render pass—even if concurrent work yields mid-tree.",
    explanation:
      "Reading a mutable module variable (`count`) inside `useState` + `useEffect` leaves a gap between initial render and effect subscription, and allows concurrent rendering to yield between sibling components so A reads v1 while B reads v2 (tearing). `useSyncExternalStore` checks snapshot equality synchronously during commit and forces a synchronous restart if the immutable snapshot changed mid-render.",
    tags: ["usesyncexternalstore", "concurrency", "tearing"],
    source: "react.dev — Reference: useSyncExternalStore",
  },
  {
    id: "fix-073",
    title: "React 19 ref callback with cleanup stops receiving null on unmount",
    difficulty: "Hard",
    prompt:
      "During migration to React 19, this ref callback returns a cleanup function *and* still keeps its old `else` branch for `node === null` to fire analytics and detach listeners. When the component unmounts, the `else` branch never runs! Unify teardown cleanly.",
    code: `function TrackedBox({ onDetach }: { onDetach: () => void }) {
  const boxRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) {
        const obs = new IntersectionObserver(() => {});
        obs.observe(node);
        return () => obs.disconnect();
      } else {
        onDetach();
      }
    },
    [onDetach]
  );

  return <div ref={boxRef} />;
}`,
    solution: `function TrackedBox({ onDetach }: { onDetach: () => void }) {
  const boxRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      const obs = new IntersectionObserver(() => {});
      obs.observe(node);
      return () => {
        obs.disconnect();
        onDetach();
      };
    },
    [onDetach]
  );

  return <div ref={boxRef} />;
}`,
    expectedOutput:
      "When `<TrackedBox>` unmounts (or `onDetach` changes), both `obs.disconnect()` and `onDetach()` execute reliably.",
    explanation:
      "In React 19, the moment a ref callback returns a cleanup function, React switches that ref to the cleanup contract and **never calls the callback with `null`** on unmount or callback replacement. Mixing React 18's `else` branch with a React 19 cleanup function leaves the `else` branch dead code. Move all unmount teardown inside the returned cleanup function.",
    tags: ["react-19", "refs", "migration"],
    source: "react.dev — React 19 Upgrade Guide (Ref cleanup functions)",
  },
  {
    id: "fix-074",
    title: "Urgent state update hides already-visible sibling inside Suspense",
    difficulty: "Hard",
    prompt:
      "Both `HeaderStats` and `TabBody` sit inside one shared `<Suspense>` boundary. Switching tabs via an urgent `setTab(next)` causes the *entire* already-revealed screen—including the unrelated header—to collapse back into the spinner. Isolate the transition and boundary.",
    code: `function Workspace() {
  const [tab, setTab] = useState<"overview" | "logs">("overview");

  return (
    <div>
      <button onClick={() => setTab("logs")}>Logs</button>
      <Suspense fallback={<FullPageSpinner />}>
        <HeaderStats />
        <TabBody tab={tab} />
      </Suspense>
    </div>
  );
}`,
    solution: `function Workspace() {
  const [tab, setTab] = useState<"overview" | "logs">("overview");
  const [isPending, startTransition] = useTransition();

  return (
    <div>
      <button
        disabled={isPending}
        onClick={() => startTransition(() => setTab("logs"))}
      >
        Logs
      </button>
      <Suspense fallback={<FullPageSpinner />}>
        <HeaderStats />
        <Suspense fallback={<TabSpinner />}>
          <TabBody tab={tab} />
        </Suspense>
      </Suspense>
    </div>
  );
}`,
    expectedOutput:
      "Switching tabs keeps `HeaderStats` and the previous tab visible while the new tab loads (and even if forced to suspend outside a transition, only `TabBody` shows `<TabSpinner />`).",
    explanation:
      "Once a `<Suspense>` boundary reveals its content, a *non-transition* (urgent) update that causes any newly mounted descendant to suspend hides the entire boundary back behind its fallback. Wrapping the navigation state update in `startTransition` tells React to keep showing already-committed UI until the new branch finishes, and nesting a tighter `<Suspense>` boundary limits blast radius for non-transition suspensions.",
    tags: ["suspense", "transitions", "concurrency"],
    source: "react.dev — Reference: <Suspense> (Preventing already revealed content from hiding)",
  },
  {
    id: "fix-075",
    title: "useActionState queues duplicate requests sequentially on rapid clicks",
    difficulty: "Hard",
    prompt:
      "Users double- or triple-clicking 'Charge Card' enqueue three sequential `chargeAction` executions inside `useActionState` because the button lacks a pending guard and the action lacks idempotency. Fix both layers.",
    code: `function CheckoutButton({
  charge,
}: {
  charge: (amount: number) => Promise<{ receiptId: string }>;
}) {
  const [state, formAction] = useActionState(
    async (_prev: { receiptId: string | null }, fd: FormData) => {
      const res = await charge(Number(fd.get("amount")));
      return { receiptId: res.receiptId };
    },
    { receiptId: null }
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="amount" value="4900" />
      <button type="submit">Charge $49</button>
      {state.receiptId && <p>Paid: {state.receiptId}</p>}
    </form>
  );
}`,
    solution: `function CheckoutButton({
  charge,
}: {
  charge: (amount: number, idempotencyKey: string) => Promise<{ receiptId: string }>;
}) {
  const idempotencyRef = useRef<string>(crypto.randomUUID());

  const [state, formAction, isPending] = useActionState(
    async (_prev: { receiptId: string | null }, fd: FormData) => {
      const res = await charge(
        Number(fd.get("amount")),
        String(fd.get("idempotencyKey"))
      );
      idempotencyRef.current = crypto.randomUUID();
      return { receiptId: res.receiptId };
    },
    { receiptId: null }
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="amount" value="4900" />
      <input
        type="hidden"
        name="idempotencyKey"
        value={idempotencyRef.current}
      />
      <button type="submit" disabled={isPending}>
        {isPending ? "Charging..." : "Charge $49"}
      </button>
      {state.receiptId && <p>Paid: {state.receiptId}</p>}
    </form>
  );
}`,
    expectedOutput:
      "Rapid clicks cannot double-charge: the button disables immediately while `isPending` is true, and an idempotency key protects against races or form resubmission.",
    explanation:
      "`useActionState` *queues* multiple dispatched actions and executes them strictly **one after another** (sequentially), passing each resolved state as `prevState` to the next call—it does NOT automatically cancel or deduplicate in-flight submissions. Disabling the submit button via `isPending` blocks duplicate UI submits, while sending an idempotency key guarantees safety even under programmatic resubmission or keyboard double-Enter.",
    tags: ["react-19", "useactionstate", "concurrency"],
    source: "react.dev — Reference: useActionState",
  },
  {
    id: "fix-076",
    title: "Interleaved useOptimistic actions lose track of committed server state",
    difficulty: "Hard",
    prompt:
      "When two toggle actions run concurrently and Action 1 fails *after* Action 2 succeeds, merging blindly with `serverState` inside the optimistic updater corrupts the visual toggle or overwrites newer state. Model optimistic entries by unique action key and reconcile against authoritative versioned state.",
    code: `type Todo = { id: string; title: string; done: boolean };

function TodoRow({
  todo,
  toggleTodo,
}: {
  todo: Todo;
  toggleTodo: (id: string, done: boolean) => Promise<Todo>;
}) {
  const [serverTodo, setServerTodo] = useState(todo);
  const [optimisticDone, setOptimisticDone] = useOptimistic(serverTodo.done);

  const onToggle = () => {
    const next = !optimisticDone;
    startTransition(async () => {
      setOptimisticDone(next);
      const updated = await toggleTodo(serverTodo.id, next);
      setServerTodo(updated);
    });
  };

  return <button onClick={onToggle}>{optimisticDone ? "Done" : "Open"}</button>;
}`,
    solution: `type Todo = { id: string; title: string; done: boolean };

function TodoRow({
  todo,
  toggleTodo,
}: {
  todo: Todo;
  toggleTodo: (id: string, done: boolean) => Promise<Todo>;
}) {
  const [serverTodo, setServerTodo] = useState(todo);
  const seqRef = useRef(0);
  const latestCommittedRef = useRef(0);
  const [optimisticDone, setOptimisticDone] = useOptimistic(serverTodo.done);

  const onToggle = () => {
    const reqSeq = ++seqRef.current;
    const next = !optimisticDone;

    startTransition(async () => {
      setOptimisticDone(next);
      try {
        const updated = await toggleTodo(serverTodo.id, next);
        if (reqSeq > latestCommittedRef.current) {
          latestCommittedRef.current = reqSeq;
          startTransition(() => {
            setServerTodo(updated);
          });
        }
      } catch {
        // Ignore stale failure; if latest fails, optimistic state reverts to serverTodo.done
      }
    });
  };

  return <button onClick={onToggle}>{optimisticDone ? "Done" : "Open"}</button>;
}`,
    expectedOutput:
      "If Action 2 succeeds before a delayed Action 1 settles (or fails), Action 1 never clobbers the newer server state and the optimistic state settles cleanly on the latest authoritative result.",
    explanation:
      "Concurrent `startTransition` calls do not abort earlier HTTP requests. Without a monotonic sequence guard (and re-wrapping `setServerTodo` in `startTransition` after `await`), an out-of-order response from Action 1 overwrites Action 2's newer committed `serverTodo`, causing `useOptimistic` to jump backwards when both transitions finish.",
    tags: ["react-19", "useoptimistic", "race-condition"],
    source: "react.dev — Reference: useOptimistic",
  },
  {
    id: "fix-077",
    title: "useInsertionEffect reads layout and calls setState",
    difficulty: "Hard",
    prompt:
      "A custom CSS-in-JS hook injects a `<style>` tag inside `useInsertionEffect`, measures `el.offsetWidth`, and calls `setWidth`. React throws/warns because refs are not attached yet and state updates cannot be scheduled in the insertion phase. Split the phases properly.",
    code: `function DynamicStyleBox({ color }: { color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useInsertionEffect(() => {
    const style = document.createElement("style");
    style.textContent = \`.dyn-box { background: \${color}; }\`;
    document.head.appendChild(style);
    if (ref.current) {
      setWidth(ref.current.offsetWidth);
    }
    return () => style.remove();
  }, [color]);

  return <div ref={ref} className="dyn-box" data-w={width} />;
}`,
    solution: `function DynamicStyleBox({ color }: { color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useInsertionEffect(() => {
    const style = document.createElement("style");
    style.textContent = \`.dyn-box { background: \${color}; }\`;
    document.head.appendChild(style);
    return () => style.remove();
  }, [color]);

  useLayoutEffect(() => {
    if (ref.current) {
      const next = ref.current.offsetWidth;
      setWidth((prev) => (prev === next ? prev : next));
    }
  }, [color]);

  return <div ref={ref} className="dyn-box" data-w={width} />;
}`,
    expectedOutput:
      "Styles inject before layout effects run, `offsetWidth` measures the styled node accurately inside `useLayoutEffect`, and no phase warnings occur.",
    explanation:
      "`useInsertionEffect` runs *before* DOM mutations are flushed to refs—it exists exclusively for CSS-in-JS libraries to inject `<style>` rules before `useLayoutEffect` triggers browser layout recalculation. Inside `useInsertionEffect`, `ref.current` is not yet updated and calling `setState` is disallowed. Move DOM measurement and state updates into `useLayoutEffect`.",
    tags: ["useinsertioneffect", "uselayouteffect", "hooks"],
    source: "react.dev — Reference: useInsertionEffect",
  },
  {
    id: "fix-078",
    title: "Portal event leaks to React parent and fails to stop native document listener",
    difficulty: "Hard",
    prompt:
      "Clicking inside a modal rendered via `createPortal` into `document.body` unexpectedly triggers the parent card's `onClick` handler *and* closes the modal because a native `document.addEventListener('click', ...)` still fires despite `e.stopPropagation()`. Fix both boundaries.",
    code: `function CardWithModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <div onClick={() => trackCardClick()}>
      <button onClick={(e) => { e.stopPropagation(); setOpen(true); }}>Open</button>
      {open &&
        createPortal(
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            Inside modal
          </div>,
          document.body
        )}
    </div>
  );
}`,
    solution: `function CardWithModal() {
  const [open, setOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [open]);

  return (
    <div onClick={() => trackCardClick()}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        Open
      </button>
      {open &&
        createPortal(
          <div
            ref={modalRef}
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            Inside modal
          </div>,
          document.body
        )}
    </div>
  );
}`,
    expectedOutput:
      "Clicking inside the portal modal neither triggers `trackCardClick()` nor closes the modal; clicking outside the modal closes it reliably.",
    explanation:
      "Two separate propagation trees are at play: (1) React synthetic events bubble along the **React Fiber tree** (even across `createPortal` into `document.body`), which is why clicking inside the modal reaches the parent `<div>`'s `onClick` unless stopped. (2) Since React 17 attaches delegated listeners to the *React root container* (not `document`), `e.stopPropagation()` only halts React's synthetic bubble and stops native propagation at the root—if the portal is mounted in `document.body` outside the root, a native `document` listener still fires unless checked with `modalRef.current.contains(event.target)`!",
    tags: ["portals", "events", "dom"],
    source: "react.dev — Reference: createPortal (Event bubbling)",
  },
  {
    id: "fix-079",
    title: "Cached rejected Promise keeps use() permanently stuck on ErrorBoundary",
    difficulty: "Hard",
    prompt:
      "When `/api/report` fails once, clicking 'Retry' resets the `<ErrorBoundary>`, yet `ReportView` immediately crashes again forever because the rejected Promise stays cached inside `reportCache`. Evict failed entries on rejection and retry.",
    code: `const reportCache = new Map<string, Promise<string>>();

function getReport(id: string) {
  let promise = reportCache.get(id);
  if (!promise) {
    promise = fetch(\`/api/report/\${id}\`).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    });
    reportCache.set(id, promise);
  }
  return promise;
}

function ReportView({ id }: { id: string }) {
  const text = use(getReport(id));
  return <pre>{text}</pre>;
}`,
    solution: `const reportCache = new Map<string, Promise<string>>();

function getReport(id: string) {
  let promise = reportCache.get(id);
  if (!promise) {
    promise = fetch(\`/api/report/\${id}\`).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    });
    promise.catch(() => {
      if (reportCache.get(id) === promise) {
        reportCache.delete(id);
      }
    });
    reportCache.set(id, promise);
  }
  return promise;
}

function ReportView({ id }: { id: string }) {
  const text = use(getReport(id));
  return <pre>{text}</pre>;
}`,
    expectedOutput:
      "After a transient error, resetting the `<ErrorBoundary>` issues a fresh network request instead of re-reading the permanently rejected Promise.",
    explanation:
      "A rejected JavaScript Promise stays rejected forever. When `use(promise)` receives the exact same cached rejected Promise on retry, it rethrows synchronously on every render pass, trapping the user inside the ErrorBoundary loop. Evicting the cache entry in `.catch()` (verifying identity so a newer entry isn't deleted) lets the next render retry cleanly.",
    tags: ["react-19", "use-hook", "error-boundary"],
    source: "react.dev — Reference: use",
  },
  {
    id: "fix-080",
    title: "WebSocket Effect opens duplicate sockets during reconnect race",
    difficulty: "Hard",
    prompt:
      "Switching rooms quickly before the first WebSocket finishes connecting leaves an orphaned open socket streaming stale room messages into the active chat window. Guard lifecycle state and close properly regardless of `readyState`.",
    code: `function LiveChannel({ channelId, onMessage }: { channelId: string; onMessage: (m: string) => void }) {
  useEffect(() => {
    const ws = new WebSocket(\`wss://api.example.com/\${channelId}\`);
    ws.onmessage = (event) => onMessage(event.data);
    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [channelId, onMessage]);

  return null;
}`,
    solution: `function LiveChannel({
  channelId,
  onMessage,
}: {
  channelId: string;
  onMessage: (m: string) => void;
}) {
  const handleMessage = useEffectEvent((data: string) => {
    onMessage(data);
  });

  useEffect(() => {
    let active = true;
    const ws = new WebSocket(\`wss://api.example.com/\${channelId}\`);

    ws.onmessage = (event) => {
      if (active) handleMessage(event.data);
    };

    return () => {
      active = false;
      ws.onmessage = null;
      ws.close();
    };
  }, [channelId]);

  return null;
}`,
    expectedOutput:
      "Changing `channelId` always closes the previous socket (even while `CONNECTING`) and blocks stray frames; changing `onMessage`'s identity no longer tears down the connection.",
    explanation:
      "Two subtle bugs compound here: (1) Checking `ws.readyState === WebSocket.OPEN` skips closing sockets still in `CONNECTING` (which is common in dev `<StrictMode>` or fast switches), leaving an orphaned connection that later opens and leaks events. (2) Depending on an inline `onMessage` callback restarts the socket on every parent render. Calling `ws.close()` unconditionally, nulling `onmessage` + checking `active`, and wrapping `onMessage` in `useEffectEvent` solves both.",
    tags: ["useeffect", "websocket", "react-19.2"],
    source: "react.dev — Synchronizing with Effects (Connecting to external systems)",
  },
  {
    id: "fix-081",
    title: "useDeferredValue(query, '') still blocks due to un-memoized child prop",
    difficulty: "Hard",
    prompt:
      "`useDeferredValue` is wired up, yet typing still stutters identically to an urgent render because `<ExpensiveGrid>` is neither memoized nor receiving a stable `config` object. Fix both so React can skip/defer the heavy subtree.",
    code: `function FilterableGrid({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query, "");

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <ExpensiveGrid
        rows={rows}
        query={deferredQuery}
        config={{ highlight: true }}
      />
    </>
  );
}`,
    solution: `const MemoExpensiveGrid = React.memo(ExpensiveGrid);
const DEFAULT_CONFIG = { highlight: true };

function FilterableGrid({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query, "");

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <MemoExpensiveGrid
        rows={rows}
        query={deferredQuery}
        config={DEFAULT_CONFIG}
      />
    </>
  );
}`,
    expectedOutput:
      "Urgent keystroke renders bail out of `<MemoExpensiveGrid>` immediately because `rows`, `deferredQuery`, and `config` match previous references; grid filtering runs interruptibly in the background.",
    explanation:
      "`useDeferredValue` triggers *two* renders: an urgent render with the *old* `deferredQuery` and a background render with the *new* `deferredQuery`. If `<ExpensiveGrid>` isn't wrapped in `React.memo`—or receives a freshly allocated inline object `config={{ highlight: true }}`—the urgent pass still re-renders the entire expensive tree synchronously, destroying the responsiveness gain.",
    tags: ["usedeferredvalue", "memo", "concurrency"],
    source: "react.dev — Reference: useDeferredValue (Deferring re-rendering)",
  },
  {
    id: "fix-082",
    title: "Multi-stage async transition drops lane across second await",
    difficulty: "Hard",
    prompt:
      "In React 19, step 1 (`setStep('validating')`) stays inside the transition, yet both `setDraft(normalized)` after the first `await` and `setSaved(result)` after the second `await` execute outside the transition lane. Fix the multi-stage async flow.",
    code: `function PublishFlow() {
  const [step, setStep] = useState("idle");
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const publish = (raw: string) => {
    startTransition(async () => {
      setStep("validating");
      const normalized = await validateDraft(raw);
      setDraft(normalized);
      const result = await saveDraft(normalized);
      setSaved(result.id);
      setStep("done");
    });
  };

  return <button disabled={isPending} onClick={() => publish("hi")}>{step}: {draft ?? saved}</button>;
}`,
    solution: `function PublishFlow() {
  const [step, setStep] = useState("idle");
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const publish = (raw: string) => {
    startTransition(async () => {
      setStep("validating");
      const normalized = await validateDraft(raw);
      startTransition(() => {
        setDraft(normalized);
      });
      const result = await saveDraft(normalized);
      startTransition(() => {
        setSaved(result.id);
        setStep("done");
      });
    });
  };

  return <button disabled={isPending} onClick={() => publish("hi")}>{step}: {draft ?? saved}</button>;
}`,
    expectedOutput:
      "All state updates across both `await` boundaries remain batched in transition priority while `isPending` stays true from start until `saveDraft` finishes.",
    explanation:
      "React 19 tracks the active transition via a synchronous global variable (`ReactSharedInternals.T`). Each `await` yields out of that synchronous execution frame, clearing the transition marker before the continuation runs. Every synchronous batch of `setState` calls after *each* `await` must be wrapped in a nested `startTransition(...)` so it executes on the transition lane rather than reverting to default urgent priority.",
    tags: ["react-19", "usetransition", "concurrency"],
    source: "react.dev — Reference: useTransition",
  },
  {
    id: "fix-083",
    title: "React.memo custom comparator closes over stale callback prop",
    difficulty: "Hard",
    prompt:
      "`Row` uses a custom `areEqual` comparator that only checks `item.id` and `item.label` to skip renders. Clicking 'Archive' after toggling `dryRun` in the parent still executes the *old* `onArchive` closure where `dryRun` was `false`!",
    code: `type RowProps = {
  item: { id: string; label: string };
  onArchive: (id: string) => void;
};

const Row = React.memo(
  function Row({ item, onArchive }: RowProps) {
    return <button onClick={() => onArchive(item.id)}>{item.label}</button>;
  },
  (prev, next) =>
    prev.item.id === next.item.id && prev.item.label === next.item.label
);`,
    solution: `type RowProps = {
  item: { id: string; label: string };
  onArchive: (id: string) => void;
};

const Row = React.memo(function Row({ item, onArchive }: RowProps) {
  return <button onClick={() => onArchive(item.id)}>{item.label}</button>;
});`,
    expectedOutput:
      "Whenever `onArchive` changes (capturing the latest `dryRun` state), `Row` re-renders with the fresh handler instead of invoking a stale closure.",
    explanation:
      "Custom `React.memo` comparators that ignore function props silently retain the *previous render's closure* inside the mounted component. When `onArchive` changes because its parent closed over new state (`dryRun: true`), returning `true` causes clicks to run the obsolete function from an earlier render. Either rely on default shallow equality (and pass a stable `useCallback` / primitive props) or include `prev.onArchive === next.onArchive`.",
    tags: ["memo", "closures", "bugs"],
    source: "react.dev — Reference: memo (Specifying a custom comparison function)",
  },
  {
    id: "fix-084",
    title: "Un-guarded render-phase setState hits 25-update infinite loop",
    difficulty: "Hard",
    prompt:
      "Trying to reset `selection` during render when `items` changes throws `Too many re-renders. React limits the number of renders to prevent an infinite loop` because `prevItems` isn't tracked before calling `setSelection`. Fix the guard.",
    code: `function Selector({ items }: { items: string[] }) {
  const [selection, setSelection] = useState<string | null>(null);

  if (items.length > 0 && !items.includes(selection ?? "")) {
    setSelection(items[0]);
  }

  return <div>{selection}</div>;
}`,
    solution: `function Selector({ items }: { items: string[] }) {
  const [prevItems, setPrevItems] = useState(items);
  const [selection, setSelection] = useState<string | null>(items[0] ?? null);

  if (items !== prevItems) {
    setPrevItems(items);
    if (!items.includes(selection ?? "")) {
      setSelection(items[0] ?? null);
    }
  }

  return <div>{selection}</div>;
}`,
    expectedOutput:
      "When `items` changes to a new array without the current `selection`, React adjusts state once before committing children and stops immediately without looping.",
    explanation:
      "When a component calls `setState` during render, React discards its JSX output and immediately re-runs that component up to its hard render-phase bailout limit (25–50 nested renders). Without comparing against a stored `prevItems` state (`if (items !== prevItems) { setPrevItems(items); ... }`), any edge case where the updated value still fails the condition—such as an array containing `\"\"` or repeated failing match—loops forever.",
    tags: ["usestate", "reconciliation", "derived-state"],
    source: "react.dev — You Might Not Need an Effect (Adjusting some state when a prop changes)",
  },
  {
    id: "fix-085",
    title: "Hidden Activity keeps video/audio playing in background tab",
    difficulty: "Hard",
    prompt:
      "In React 19.2, switching away from the Media tab wraps `<VideoPlayer>` in `<Activity mode=\"hidden\">`. The video visually disappears and preserves playback time, yet its **audio keeps playing** because DOM media playback is not automatically stopped by `display: none`! Pause it in Effect cleanup.",
    code: `import { Activity } from "react";

function VideoPlayer({ src }: { src: string }) {
  return <video src={src} controls autoPlay />;
}

function Tabs({ active }: { active: "video" | "notes" }) {
  return (
    <Activity mode={active === "video" ? "visible" : "hidden"}>
      <VideoPlayer src="/clip.mp4" />
    </Activity>
  );
}`,
    solution: `import { Activity } from "react";

function VideoPlayer({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      video?.pause();
    };
  }, []);

  return <video ref={videoRef} src={src} controls />;
}

function Tabs({ active }: { active: "video" | "notes" }) {
  return (
    <Activity mode={active === "video" ? "visible" : "hidden"}>
      <VideoPlayer src="/clip.mp4" />
    </Activity>
  );
}`,
    expectedOutput:
      "Switching away from the Media tab immediately pauses audio/video while preserving `currentTime`, buffer state, and DOM element identity.",
    explanation:
      "`<Activity mode=\"hidden\">` hides DOM nodes with `display: none` and cleans up React Effects, but the browser **does not pause `<video>` / `<audio>` playback** (or clear focus/scroll offsets on hidden elements) when CSS hides them. Because `<Activity>` runs `useEffect` cleanups when entering `\"hidden\"`, calling `video.pause()` inside cleanup cleanly halts background media while keeping playback position intact.",
    tags: ["react-19.2", "activity", "media"],
    source: "React 19.2 Release Notes — <Activity>",
  },
  {
    id: "fix-086",
    title: "React.cache misses deduplication due to object parameter identity",
    difficulty: "Hard",
    prompt:
      "Two Server Components request the exact same report within one server render pass, yet `db.reports.find` still runs **twice** because `getReport` wraps a function taking an inline `{ id, includeDrafts }` object. Fix the cache key signature.",
    code: `import { cache } from "react";

const getReport = cache(async (params: { id: string; includeDrafts: boolean }) => {
  return db.reports.find(params.id, params.includeDrafts);
});

async function ReportTitle() {
  const report = await getReport({ id: "r1", includeDrafts: false });
  return <h1>{report.title}</h1>;
}

async function ReportBody() {
  const report = await getReport({ id: "r1", includeDrafts: false });
  return <article>{report.body}</article>;
}`,
    solution: `import { cache } from "react";

const getReport = cache(async (id: string, includeDrafts: boolean) => {
  return db.reports.find(id, includeDrafts);
});

async function ReportTitle() {
  const report = await getReport("r1", false);
  return <h1>{report.title}</h1>;
}

async function ReportBody() {
  const report = await getReport("r1", false);
  return <article>{report.body}</article>;
}`,
    expectedOutput:
      "`db.reports.find(\"r1\", false)` executes exactly once per server request, and both `ReportTitle` and `ReportBody` share the cached Promise.",
    explanation:
      "`React.cache` memoizes arguments using a nested `Map` / `WeakMap` keyed by **`Object.is` reference identity**, *not* deep structural equality. Passing two separate object literals `{ id: \"r1\", includeDrafts: false }` produces two distinct cache misses. Flattening the cached function signature to primitive arguments ensures hits across separate components in the same request.",
    tags: ["react-19", "rsc", "caching"],
    source: "react.dev — Reference: cache (Pitfalls)",
  },
  {
    id: "fix-087",
    title: "useImperativeHandle with memo loses ref handle on conditional swap",
    difficulty: "Hard",
    prompt:
      "A React 19 `memo`ized input wrapper exposes `focus()`, yet after swapping `readOnly` to `false` (switching between a `<span>` and `<input>`), the parent's `ref.current.focus()` becomes stale or `null`. Fix the handle's dependency and ref binding.",
    code: `type EditorHandle = { focus: () => void };

const EditableCell = React.memo(function EditableCell({
  ref,
  readOnly,
  value,
}: {
  ref?: React.Ref<EditorHandle>;
  readOnly: boolean;
  value: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }), []);

  if (readOnly) {
    return <span>{value}</span>;
  }
  return <input ref={inputRef} defaultValue={value} />;
});`,
    solution: `type EditorHandle = { focus: () => void; isEditable: boolean };

const EditableCell = React.memo(function EditableCell({
  ref,
  readOnly,
  value,
}: {
  ref?: React.Ref<EditorHandle>;
  readOnly: boolean;
  value: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      isEditable: !readOnly,
      focus: () => {
        if (!readOnly) {
          inputRef.current?.focus();
        }
      },
    }),
    [readOnly]
  );

  if (readOnly) {
    return <span>{value}</span>;
  }
  return <input ref={inputRef} defaultValue={value} />;
});`,
    expectedOutput:
      "When `readOnly` flips, the imperative handle updates consistently with `isEditable` and focuses the newly mounted `<input>` without stale closure bugs.",
    explanation:
      "Inside `React.memo` with React 19 `ref`-as-prop, `useImperativeHandle` only re-executes its factory when its dependency array changes. Using `[]` froze the handle to the initial `readOnly` closure (reporting stale metadata or failing guards when switching branches). Including `[readOnly]` keeps the imperative handle synchronized with the rendered DOM branch.",
    tags: ["useimperativehandle", "react-19", "memo"],
    source: "react.dev — Reference: useImperativeHandle",
  },
  {
    id: "fix-088",
    title: "Mutating external store snapshot in place hides all updates",
    difficulty: "Hard",
    prompt:
      "Clicking 'Add item' mutates the store array in place and notifies every subscriber, yet **zero components re-render** because `Object.is(prevSnapshot, nextSnapshot)` returns `true`. Produce immutable snapshot references on every mutation.",
    code: `const cartStore = {
  items: [] as string[],
  listeners: new Set<() => void>(),
  add(item: string) {
    this.items.push(item);
    this.listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  },
  getSnapshot() {
    return this.items;
  },
};`,
    solution: `const cartStore = {
  items: [] as readonly string[],
  listeners: new Set<() => void>(),
  add(item: string) {
    this.items = [...this.items, item];
    this.listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  },
  getSnapshot() {
    return this.items;
  },
};`,
    expectedOutput:
      "Calling `cartStore.add('book')` replaces `items` with a new array reference, causing `useSyncExternalStore` subscribers to re-render immediately.",
    explanation:
      "`useSyncExternalStore` assumes `getSnapshot()` returns an **immutable snapshot**. When a listener fires, React compares the old snapshot and new snapshot using `Object.is`. Mutating `this.items.push(item)` keeps the exact same array reference, so React concludes nothing changed and completely skips re-rendering every subscriber.",
    tags: ["usesyncexternalstore", "immutability", "reconciliation"],
    source: "react.dev — Reference: useSyncExternalStore (Caveats)",
  },
  {
    id: "fix-089",
    title: "Conditional useId violates Hook order and breaks SSR hydration",
    difficulty: "Hard",
    prompt:
      "When `showHint` differs between renders or a conditional branch skips `useId()`, React crashes with a Hook order mismatch and misaligns generated `aria-describedby` IDs during SSR streaming hydration. Call `useId()` unconditionally at the top level.",
    code: `function PasswordField({ showHint }: { showHint: boolean }) {
  let hintId: string | undefined;
  if (showHint) {
    hintId = useId();
  }

  return (
    <div>
      <input type="password" aria-describedby={hintId} />
      {showHint && <p id={hintId}>At least 12 characters.</p>}
    </div>
  );
}`,
    solution: `function PasswordField({ showHint }: { showHint: boolean }) {
  const hintId = useId();

  return (
    <div>
      <input type="password" aria-describedby={showHint ? hintId : undefined} />
      {showHint && <p id={hintId}>At least 12 characters.</p>}
    </div>
  );
}`,
    expectedOutput:
      "Toggling `showHint` preserves the exact Fiber hook list and keeps `useId()` deterministic across SSR streaming and client hydration.",
    explanation:
      "`useId()` derives its deterministic ID from the component's *position in the Fiber tree and hook call index*. Calling it conditionally shifts every subsequent hook slot, violates the Rules of Hooks, and desynchronizes server-streamed IDs from client hydration IDs. Call `useId()` unconditionally at the top level and attach the ID conditionally in JSX.",
    tags: ["useid", "hydration", "rules-of-hooks"],
    source: "react.dev — Reference: useId",
  },
  {
    id: "fix-090",
    title: "Cross-component unmount teardown reads nulled parent ref",
    difficulty: "Hard",
    prompt:
      "When a parent `<Chart>` and child `<TooltipLayer>` unmount together, the child's `useEffect` cleanup tries to call `parentContainerRef.current.removeEventListener(...)`, throwing `Cannot read properties of null` because React nulled the parent's ref during commit before passive Effect cleanups ran. Capture the DOM node inside the effect body.",
    code: `function TooltipLayer({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    const onMove = () => {};
    containerRef.current?.addEventListener("pointermove", onMove);
    return () => {
      containerRef.current!.removeEventListener("pointermove", onMove);
    };
  }, [containerRef]);

  return null;
}`,
    solution: `function TooltipLayer({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const onMove = () => {};
    node.addEventListener("pointermove", onMove);
    return () => {
      node.removeEventListener("pointermove", onMove);
    };
  }, [containerRef]);

  return null;
}`,
    expectedOutput:
      "When `<Chart>` and `<TooltipLayer>` unmount together, the captured `node` reference removes the listener cleanly with zero null errors.",
    explanation:
      "During unmount, React clears DOM `ref.current` properties synchronously during the commit/mutation phase (alongside `useLayoutEffect` cleanups)—*before* passive `useEffect` cleanups run asynchronously after paint. By the time the child's `useEffect` cleanup runs, `containerRef.current` is already `null`. Capturing `const node = containerRef.current` inside the effect body (or using `AbortController` signal options) guarantees cleanup operates on the exact node you subscribed to.",
    tags: ["useeffect", "uselayouteffect", "refs"],
    source: "react.dev — Reference: useEffect (Cleanup timing)",
  },
];
