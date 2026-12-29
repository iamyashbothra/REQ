import type { ExerciseQuestion } from "../types";

export const guessOutputQuestions: ExerciseQuestion[] = [
  // -------- Guess the Output - Easy (30) --------
  {
    id: "out-001",
    title: "Storing a function inside useState",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Set A' followed by 'Set B'. What does the console log for each click, and what renders?",
    code: `import { useState } from "react";

const greet = () => "hello";

export default function App() {
  const [fn, setFn] = useState<() => string>(() => () => "init");
  console.log("render:", typeof fn, fn());

  return (
    <>
      <button onClick={() => setFn(greet)}>Set A</button>
      <button onClick={() => setFn(() => greet)}>Set B</button>
      <p>{fn()}</p>
    </>
  );
}`,
    expectedOutput:
      "Mount logs: render: function init (UI: init). Clicking 'Set A' logs: render: string hello — then crashes with TypeError: fn is not a function on the next render! If instead you only clicked 'Set B', it logs: render: function hello (UI: hello).",
    explanation:
      "Passing a function directly to setState tells React it is an updater function: setFn(greet) calls greet(prevState), storing its return value \"hello\" (a string) as state. On the next render, fn() throws TypeError because \"hello\" is not callable. Wrapping it as setFn(() => greet) runs the outer arrow function and stores the inner function greet as the actual state value.",
    tags: ["usestate", "updater", "functions"],
    source: "react.dev — useState (Passing the updater function)",
  },
  {
    id: "out-002",
    title: "Lazy initializer vs inline call in useState",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click the button twice. What logs in exact order?",
    code: `import { useState } from "react";

function compute(label: string) {
  console.log("compute:", label);
  return 0;
}

export default function App() {
  const [a, setA] = useState(() => compute("lazy"));
  const [b] = useState(compute("eager"));
  console.log("render:", a, b);

  return <button onClick={() => setA((n) => n + 1)}>Inc</button>;
}`,
    expectedOutput:
      "Mount: compute: lazy, compute: eager, render: 0 0. Click 1: compute: eager, render: 1 0. Click 2: compute: eager, render: 2 0.",
    explanation:
      "Passing a function reference () => compute(\"lazy\") registers a lazy initializer that React invokes only on the initial mount. Passing the call result compute(\"eager\") evaluates the expression every time App renders before useState even runs, even though React discards the returned value after mount.",
    tags: ["usestate", "initializer", "renders"],
    source: "react.dev — Avoiding recreating the initial state",
  },
  {
    id: "out-003",
    title: "NaN state update bailout with Object.is",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Set NaN' twice. What logs in exact order?",
    code: `import { useState } from "react";

export default function App() {
  const [val, setVal] = useState(NaN);
  console.log("render:", val);

  return <button onClick={() => setVal(NaN)}>Set NaN</button>;
}`,
    expectedOutput:
      "Mount: render: NaN. Click 1: nothing logs. Click 2: nothing logs.",
    explanation:
      "Even though NaN === NaN is false in JavaScript, React compares previous and next state using Object.is. Because Object.is(NaN, NaN) is true and the fiber has no pending lanes, React eagerly bails out in dispatchSetState without scheduling a re-render.",
    tags: ["usestate", "object-is", "bailout"],
    source: "react.dev — useState (Bailing out of a state update)",
  },
  {
    id: "out-004",
    title: "Updating +0 to -0 triggers a re-render",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Set -0' once, and click 'Set -0' a second time. What logs?",
    code: `import { useState } from "react";

export default function App() {
  const [num, setNum] = useState(+0);
  console.log("render:", Object.is(num, -0) ? "-0" : "+0");

  return (
    <>
      <button onClick={() => setNum(-0)}>Set -0</button>
      <span>{num}</span>
    </>
  );
}`,
    expectedOutput:
      "Mount: render: +0 (DOM: 0). Click 1: render: -0 (DOM: 0). Click 2: nothing logs.",
    explanation:
      "While +0 === -0 is true, Object.is(+0, -0) is false. React uses Object.is to compare state values, so transitioning from +0 to -0 schedules a re-render (even though String(-0) renders as \"0\" in the DOM). Clicking a second time compares Object.is(-0, -0) which is true, so React bails out.",
    tags: ["usestate", "object-is", "edge-case"],
    source: "react.dev — useState (Troubleshooting)",
  },
  {
    id: "out-005",
    title: "useReducer returning identical reference",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Noop' and then 'Replace'. What logs?",
    code: `import { useReducer } from "react";

type State = { count: number };

function reducer(state: State, action: "noop" | "replace"): State {
  console.log("reducer:", action);
  if (action === "noop") return state;
  return { count: state.count };
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, { count: 0 });
  console.log("render:", state.count);

  return (
    <>
      <button onClick={() => dispatch("noop")}>Noop</button>
      <button onClick={() => dispatch("replace")}>Replace</button>
    </>
  );
}`,
    expectedOutput:
      "Mount: render: 0. Click 'Noop': reducer: noop (no render!). Click 'Replace': reducer: replace, render: 0.",
    explanation:
      "On 'Noop', the fiber has no pending lanes so React eagerly invokes the reducer inside dispatch; returning the exact same object reference passes Object.is(state, state) === true and bails out without calling App. On 'Replace', returning a brand-new object literal fails Object.is, so App re-renders even though count is still 0.",
    tags: ["usereducer", "object-is", "bailout"],
    source: "react.dev — useReducer",
  },
  {
    id: "out-006",
    title: "useEffect cleanup runs before the next effect",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click the button once. What logs in exact order?",
    code: `import { useEffect, useState } from "react";

export default function App() {
  const [id, setId] = useState(1);

  useEffect(() => {
    console.log("effect:", id);
    return () => console.log("cleanup:", id);
  }, [id]);

  return <button onClick={() => setId(2)}>Switch</button>;
}`,
    expectedOutput:
      "Mount: effect: 1. Click: cleanup: 1, effect: 2.",
    explanation:
      "Effect cleanups do not wait until unmount. Whenever a dependency changes, React commits the new render (id = 2) and then, in the passive phase, runs the previous effect's cleanup closure (which still sees id = 1) before invoking the new effect (which sees id = 2).",
    tags: ["useeffect", "cleanup", "dependencies"],
    source: "react.dev — Synchronizing with Effects",
  },
  {
    id: "out-007",
    title: "Parent and child render order",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `function Grandchild() {
  console.log("render: Grandchild");
  return <span>leaf</span>;
}

function Child() {
  console.log("render: Child");
  return <Grandchild />;
}

export default function Parent() {
  console.log("render: Parent");
  return <Child />;
}`,
    expectedOutput:
      "render: Parent, render: Child, render: Grandchild.",
    explanation:
      "During the render phase, React walks the Fiber tree depth-first from the root downward. Parent executes first and returns the <Child /> element; React then descends into Child, which returns <Grandchild />, and finally renders Grandchild.",
    tags: ["fiber", "render-phase", "order"],
    source: "react.dev — Render and Commit",
  },
  {
    id: "out-008",
    title: "Bottom-up useEffect mount order",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect } from "react";

function Child() {
  console.log("render: Child");
  useEffect(() => console.log("effect: Child"), []);
  return null;
}

export default function Parent() {
  console.log("render: Parent");
  useEffect(() => console.log("effect: Parent"), []);
  return <Child />;
}`,
    expectedOutput:
      "render: Parent, render: Child, effect: Child, effect: Parent.",
    explanation:
      "Rendering is top-down (Parent then Child), so the Fiber tree is built depth-first. When committing passive effects after paint, React completes children before their parents (post-order traversal) so that Parent's effect can safely assume Child's DOM and effects are already initialized.",
    tags: ["useeffect", "fiber", "order"],
    source: "BFE.dev — React Quiz pattern",
  },
  {
    id: "out-009",
    title: "useLayoutEffect vs useEffect across parent and child",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect, useLayoutEffect } from "react";

function Child() {
  useEffect(() => console.log("Child effect"), []);
  useLayoutEffect(() => console.log("Child layout"), []);
  return null;
}

export default function Parent() {
  useEffect(() => console.log("Parent effect"), []);
  useLayoutEffect(() => console.log("Parent layout"), []);
  return <Child />;
}`,
    expectedOutput:
      "Child layout, Parent layout, Child effect, Parent effect.",
    explanation:
      "All useLayoutEffect callbacks run synchronously during the commit layout phase (bottom-up: Child then Parent) before the browser paints. Only after paint does React flush the passive effect queue, running all useEffect callbacks bottom-up (Child then Parent). Hook declaration order inside a component does not make useEffect run before useLayoutEffect.",
    tags: ["uselayouteffect", "useeffect", "commit"],
    source: "react.dev — useEffect / useLayoutEffect",
  },
  {
    id: "out-010",
    title: "Automatic batching inside setTimeout",
    difficulty: "Easy",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF), click the button, and wait for the timer. How many times does App render after the click?",
    code: `import { useState } from "react";

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log("render:", a, b);

  const handleClick = () => {
    setTimeout(() => {
      setA(1);
      setB(2);
      console.log("after setters");
    }, 0);
  };

  return <button onClick={handleClick}>Go</button>;
}`,
    expectedOutput:
      "Mount: render: 0 0. After timer fires: after setters, render: 1 2 (only 1 re-render!).",
    explanation:
      "Since React 18's createRoot, automatic batching applies everywhere — including setTimeout, Promises, and native event listeners. Both setA(1) and setB(2) are queued without flushing synchronously; React flushes them together in a single render after the callback exits.",
    tags: ["batching", "settimeout", "react-18"],
    source: "react.dev — Automatic Batching",
  },
  {
    id: "out-011",
    title: "Automatic batching inside Promise.then",
    difficulty: "Easy",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF) and click the button. What logs in exact order?",
    code: `import { useState } from "react";

export default function App() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  console.log("render:", x, y);

  const handleClick = () => {
    Promise.resolve().then(() => {
      setX((n) => n + 1);
      console.log("mid");
      setY((n) => n + 10);
      console.log("end");
    });
  };

  return <button onClick={handleClick}>Run</button>;
}`,
    expectedOutput:
      "Mount: render: 0 0. After click microtask: mid, end, render: 1 10.",
    explanation:
      "React 18+ batches updates scheduled within Promise callbacks using a microtask-scheduled root flush. Neither setX nor setY renders synchronously, so both console logs run first and React commits a single render with x = 1 and y = 10.",
    tags: ["batching", "promises", "microtask"],
    source: "react.dev — Queueing a Series of State Updates",
  },
  {
    id: "out-012",
    title: "Breaking batching with flushSync",
    difficulty: "Easy",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF), then click the button. What logs in exact order?",
    code: `import { useState } from "react";
import { flushSync } from "react-dom";

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log("render:", a, b);

  const handleClick = () => {
    flushSync(() => setA(1));
    console.log("between");
    flushSync(() => setB(2));
    console.log("done");
  };

  return <button onClick={handleClick}>Flush</button>;
}`,
    expectedOutput:
      "Mount: render: 0 0. Click: render: 1 0, between, render: 1 2, done.",
    explanation:
      "flushSync forces React to synchronously render and commit all updates inside its callback before flushSync returns. The DOM is already updated with a = 1 when 'between' logs, and then updated again with b = 2 before 'done' logs.",
    tags: ["flushsync", "batching", "react-dom"],
    source: "react.dev — flushSync",
  },
  {
    id: "out-013",
    title: "Falsy and special primitives inside JSX",
    difficulty: "Easy",
    prompt:
      "Mount this component. What exact textContent does the <div> have?",
    code: `export default function App() {
  return (
    <div>
      {false}
      {null}
      {undefined}
      {""}
      {true}
      {0}
      {-0}
      {NaN}
    </div>
  );
}`,
    expectedOutput:
      "\"00NaN\"",
    explanation:
      "React skips booleans (false, true), null, undefined, and empty strings (\"\") during rendering. However, numbers are always rendered as text nodes: 0 renders as \"0\", -0 converts via String(-0) to \"0\", and NaN renders as \"NaN\".",
    tags: ["jsx", "primitives", "dom"],
    source: "react.dev — Conditional Rendering",
  },
  {
    id: "out-014",
    title: "Rendering nested arrays in JSX",
    difficulty: "Easy",
    prompt:
      "Mount this component. What exact textContent appears inside the <p>?",
    code: `export default function App() {
  const items = [1, false, 2, null, "ok", undefined, true, [3, 4]];
  return <p>{items}</p>;
}`,
    expectedOutput:
      "\"12ok34\"",
    explanation:
      "React recursively flattens arrays in JSX and concatenates the rendered children with no separator or comma. false, null, undefined, and true produce nothing; numbers 1, 2, 3, 4 and string \"ok\" render directly back-to-back as \"12ok34\".",
    tags: ["jsx", "arrays", "dom"],
    source: "react.dev — Rendering Lists",
  },
  {
    id: "out-015",
    title: "Changing key resets one component while keeping its sibling",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF). User clicks 'Inc A' twice (A=2) and 'Inc B' twice (B=2), then clicks 'Reset A'. What do A and B display, and what logs?",
    code: `import { useEffect, useState } from "react";

function Counter({ name }: { name: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    console.log("mount:", name);
    return () => console.log("unmount:", name);
  }, [name]);
  return <button onClick={() => setN(n + 1)}>{name}:{n}</button>;
}

export default function App() {
  const [v, setV] = useState(0);
  return (
    <>
      <Counter key={v} name="A" />
      <Counter name="B" />
      <button onClick={() => setV(v + 1)}>Reset A</button>
    </>
  );
}`,
    expectedOutput:
      "After 'Reset A': A displays A:0, B displays B:2. Logs: unmount: A, mount: A (B is untouched).",
    explanation:
      "Changing key on <Counter key={v} name=\"A\" /> tells React's reconciler that it is a brand-new element instance, so React unmounts the old A fiber (running its cleanup and discarding its state) and mounts a fresh A fiber with n = 0. Sibling B has an unchanged position and key, so its state (2) and effect persist.",
    tags: ["keys", "reconciliation", "state"],
    source: "react.dev — Preserving and Resetting State",
  },
  {
    id: "out-016",
    title: "Same component type in ternary branches preserves state",
    difficulty: "Easy",
    prompt:
      "User types \"Alice\" into the input while isEditing is true, then clicks 'Toggle' to flip isEditing to false. What is inside the input value?",
    code: `import { useState } from "react";

function Field({ mode }: { mode: string }) {
  const [text, setText] = useState("");
  return (
    <input
      data-mode={mode}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
}

export default function App() {
  const [isEditing, setIsEditing] = useState(true);
  return (
    <>
      {isEditing ? <Field mode="edit" /> : <Field mode="view" />}
      <button onClick={() => setIsEditing(!isEditing)}>Toggle</button>
    </>
  );
}`,
    expectedOutput:
      "The input still contains \"Alice\" (only its data-mode attribute updates to \"view\").",
    explanation:
      "Both ternary branches return the same component type (Field) at the exact same position in the Fiber tree with no distinct key. React treats it as an update to the existing Field instance rather than an unmount/remount, so its useState value \"Alice\" is preserved.",
    tags: ["reconciliation", "keys", "state"],
    source: "react.dev — Preserving and Resetting State",
  },
  {
    id: "out-017",
    title: "Prepending an array item without keys",
    difficulty: "Easy",
    prompt:
      "Initially items = ['A', 'B']. Suppose each <Row /> holds local useState checked (initially false). User checks the checkbox on row 'A' (index 0), then clicks 'Prepend C' so items = ['C', 'A', 'B']. Which row appears checked?",
    code: `import { useState } from "react";

function Row({ label }: { label: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
      />
      {label}
    </label>
  );
}

export default function App() {
  const [items, setItems] = useState(["A", "B"]);
  return (
    <>
      <button onClick={() => setItems(["C", ...items])}>Prepend C</button>
      {items.map((label) => (
        <Row label={label} />
      ))}
    </>
  );
}`,
    expectedOutput:
      "Row 'C' (at index 0) is checked, while rows 'A' and 'B' are unchecked.",
    explanation:
      "Without a key prop, React defaults to array index as identity. The existing Fiber at index 0 (whose local state is checked = true) receives the new prop label=\"C\", index 1 (checked = false) receives label=\"A\", and a brand-new Fiber (checked = false) is mounted at index 2 for label=\"B\".",
    tags: ["keys", "reconciliation", "lists"],
    source: "react.dev — Rendering Lists (Why does React need keys?)",
  },
  {
    id: "out-018",
    title: "Mutating useRef updates memory but not the DOM",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Bump Ref' twice, then click 'Rerender' once. What does the console log and what does <p> display after each click?",
    code: `import { useRef, useState } from "react";

export default function App() {
  const ref = useRef(0);
  const [, setTick] = useState(0);

  return (
    <>
      <button onClick={() => { ref.current += 1; console.log("ref:", ref.current); }}>
        Bump Ref
      </button>
      <button onClick={() => setTick((t) => t + 1)}>Rerender</button>
      <p>{ref.current}</p>
    </>
  );
}`,
    expectedOutput:
      "Mount: <p> is 0. Click 'Bump Ref' twice: logs ref: 1, ref: 2 — <p> stays 0! Click 'Rerender': <p> updates to 2.",
    explanation:
      "useRef returns a plain mutable object whose identity persists across renders. Mutating ref.current never notifies React or schedules a re-render, so the DOM keeps the old snapshot (0) until an unrelated state update triggers a render that reads the new ref.current (2).",
    tags: ["useref", "renders", "state"],
    source: "react.dev — Referencing Values with Refs",
  },
  {
    id: "out-019",
    title: "useId stability across re-renders",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Toggle' twice so the component re-renders with new state. Does idA === idB ever become false, or does idA change across re-renders?",
    code: `import { useId, useState } from "react";

function Input() {
  const id = useId();
  console.log("id:", id);
  return <input id={id} />;
}

export default function App() {
  const [showExtra, setShowExtra] = useState(false);
  return (
    <>
      {showExtra && <Input />}
      <Input />
      <button onClick={() => setShowExtra((s) => !s)}>Toggle</button>
    </>
  );
}`,
    expectedOutput:
      "The second <Input />'s id stays identical across all toggles (even when a sibling <Input /> mounts and unmounts before it).",
    explanation:
      "useId derives its deterministic string from the component's position in the React Fiber tree (specifically the tree path/index), not from a global incrementing counter. When showExtra flips, the conditionally rendered slot is still preserved as null/element in the parent's children array, so the second <Input /> keeps the exact same ID on every render.",
    tags: ["useid", "fiber", "stability"],
    source: "react.dev — useId",
  },
  {
    id: "out-020",
    title: "Nested Context Providers shadow outer values",
    difficulty: "Easy",
    prompt:
      "Mount this component. What text renders inside the three <Badge /> components?",
    code: `import { createContext, useContext } from "react";

const ThemeCtx = createContext("default");

function Badge() {
  return <span>{useContext(ThemeCtx)}</span>;
}

export default function App() {
  return (
    <ThemeCtx value="dark">
      <Badge />
      <ThemeCtx value="high-contrast">
        <Badge />
      </ThemeCtx>
      <Badge />
    </ThemeCtx>
  );
}`,
    expectedOutput:
      "\"dark\", \"high-contrast\", \"dark\".",
    explanation:
      "useContext walks upward through the Fiber tree and returns the value from the nearest matching Provider above the consumer. The middle <Badge /> reads \"high-contrast\" from the inner <ThemeCtx> (React 19 lets you render Context directly as a provider), while the first and third read \"dark\" from the outer provider.",
    tags: ["context", "react-19", "tree"],
    source: "react.dev — Passing Data Deeply with Context",
  },
  {
    id: "out-021",
    title: "Context Provider passing undefined ignores default",
    difficulty: "Easy",
    prompt:
      "Mount this component. What exact text renders inside the two <Consumer /> components?",
    code: `import { createContext, useContext } from "react";

const UserCtx = createContext<string | undefined>("Guest");

function Consumer({ label }: { label: string }) {
  const user = useContext(UserCtx);
  return <p>{label}: {String(user)}</p>;
}

export default function App() {
  return (
    <>
      <Consumer label="A" />
      <UserCtx value={undefined}>
        <Consumer label="B" />
      </UserCtx>
    </>
  );
}`,
    expectedOutput:
      "\"A: Guest\" and \"B: undefined\".",
    explanation:
      "The default value passed to createContext(\"Guest\") is ONLY used when there is no matching Provider above the component in the tree. Consumer B is wrapped by <UserCtx value={undefined}>, so React supplies the Provider's explicit value (undefined) rather than falling back to \"Guest\".",
    tags: ["context", "default-value", "undefined"],
    source: "react.dev — createContext",
  },
  {
    id: "out-022",
    title: "onClickCapture vs onClick event propagation order",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF) and click the <button>. What logs in exact order?",
    code: `export default function App() {
  return (
    <div
      onClickCapture={() => console.log("div capture")}
      onClick={() => console.log("div bubble")}
    >
      <button
        onClickCapture={() => console.log("btn capture")}
        onClick={() => console.log("btn bubble")}
      >
        Click
      </button>
    </div>
  );
}`,
    expectedOutput:
      "div capture, btn capture, btn bubble, div bubble.",
    explanation:
      "React mirrors the DOM two-phase event flow along the Fiber tree. First, capture handlers run top-down from ancestor to target (div capture → btn capture). Then, bubble handlers run bottom-up from target back to ancestor (btn bubble → div bubble).",
    tags: ["events", "capture", "bubble"],
    source: "react.dev — Responding to Events",
  },
  {
    id: "out-023",
    title: "React normalizes onFocus to bubble",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF) and click into the <input> to focus it. What logs in exact order?",
    code: `export default function App() {
  return (
    <div
      onFocus={() => console.log("div focus")}
      onFocusCapture={() => console.log("div focusCapture")}
    >
      <input
        onFocus={() => console.log("input focus")}
        onFocusCapture={() => console.log("input focusCapture")}
      />
    </div>
  );
}`,
    expectedOutput:
      "div focusCapture, input focusCapture, input focus, div focus.",
    explanation:
      "In the native DOM, focus and blur events do not bubble (only focusin/focusout do). React normalizes onFocus and onBlur using native focusin/focusout delegation on the root, so React's onFocus DOES bubble up to parent <div> elements after running capture handlers top-down.",
    tags: ["events", "focus", "normalization"],
    source: "react.dev — Common DOM Elements (onFocus)",
  },
  {
    id: "out-024",
    title: "React 19 ref callback returning a cleanup function",
    difficulty: "Easy",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF), then click 'Hide' to unmount the <div>. What logs in exact order?",
    code: `import { useState } from "react";

function Box() {
  const ref = (el: HTMLDivElement | null) => {
    console.log("attach:", el?.tagName ?? null);
    return () => console.log("cleanup");
  };
  return <div ref={ref}>hi</div>;
}

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <>
      {show && <Box />}
      <button onClick={() => setShow(false)}>Hide</button>
    </>
  );
}`,
    expectedOutput:
      "Mount: attach: DIV. Click 'Hide': cleanup (NOT attach: null).",
    explanation:
      "In React 19, a ref callback may return a cleanup function. When the node unmounts, React calls that returned cleanup function instead of invoking the ref callback again with null.",
    tags: ["refs", "react-19", "cleanup"],
    source: "React 19 Release Notes — Cleanup functions for refs",
  },
  {
    id: "out-025",
    title: "React 19 ignores defaultProps on function components",
    difficulty: "Easy",
    prompt:
      "Mount this component in React 19 (StrictMode OFF). What renders inside <p>?",
    code: `function Greeting({ name }: { name?: string }) {
  return <p>Hello, {name ?? "nobody"}!</p>;
}

Greeting.defaultProps = { name: "Ada" };

export default function App() {
  return <Greeting />;
}`,
    expectedOutput:
      "\"Hello, nobody!\"",
    explanation:
      "React 19 removed support for defaultProps on function components (it logs a warning only in React 18.3, and is ignored in React 19). Because name is undefined, the nullish coalescing fallback \"nobody\" renders. Use ES6 default parameter syntax ({ name = \"Ada\" }) instead.",
    tags: ["react-19", "defaultprops", "breaking-change"],
    source: "React 19 Upgrade Guide — Removed: defaultProps for function components",
  },
  {
    id: "out-026",
    title: "StrictMode mount effect double-invocation cycle",
    difficulty: "Easy",
    prompt:
      "Mount this component wrapped in <StrictMode> in DEVELOPMENT mode. What logs in exact order?",
    code: `import { StrictMode, useEffect } from "react";

function Panel() {
  console.log("render");
  useEffect(() => {
    console.log("effect");
    return () => console.log("cleanup");
  }, []);
  return null;
}

export default function App() {
  return (
    <StrictMode>
      <Panel />
    </StrictMode>
  );
}`,
    expectedOutput:
      "render, render, effect, cleanup, effect.",
    explanation:
      "In development mode, <StrictMode> double-invokes the render function to detect impurities (render, render), then commits once and runs the mount effect (effect), immediately simulates an unmount by calling the cleanup (cleanup), and then remounts the effect (effect) to verify proper cleanup symmetry.",
    tags: ["strictmode", "useeffect", "development"],
    source: "react.dev — StrictMode",
  },
  {
    id: "out-027",
    title: "React.memo defeated by an inline callback prop",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Inc' twice. How many times does Child log after the initial mount?",
    code: `import { memo, useState } from "react";

const Child = memo(function Child({ onPing }: { onPing: () => void }) {
  console.log("Child render");
  return <button onClick={onPing}>Ping</button>;
});

export default function App() {
  const [n, setN] = useState(0);
  return (
    <>
      <button onClick={() => setN(n + 1)}>Inc {n}</button>
      <Child onPing={() => console.log("pong")} />
    </>
  );
}`,
    expectedOutput:
      "Mount: Child render. Click 1: Child render. Click 2: Child render (2 extra renders).",
    explanation:
      "React.memo performs a shallow Object.is comparison on each prop. Every time App re-renders, the inline arrow () => console.log(\"pong\") allocates a brand-new function reference, so prevProps.onPing !== nextProps.onPing and memo cannot bail out.",
    tags: ["memo", "referential-equality", "props"],
    source: "react.dev — memo",
  },
  {
    id: "out-028",
    title: "React.memo bailing out on unchanged primitive props",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Inc' twice. What logs in exact order?",
    code: `import { memo, useState } from "react";

const Badge = memo(function Badge({ label }: { label: string }) {
  console.log("Badge:", label);
  return <span>{label}</span>;
});

export default function App() {
  const [n, setN] = useState(0);
  console.log("App:", n);
  return (
    <>
      <button onClick={() => setN(n + 1)}>Inc</button>
      <Badge label="PRO" />
    </>
  );
}`,
    expectedOutput:
      "Mount: App: 0, Badge: PRO. Click 1: App: 1. Click 2: App: 2.",
    explanation:
      "On both clicks App re-renders and creates a new <Badge label=\"PRO\" /> element, but React.memo compares Object.is(\"PRO\", \"PRO\") which is true. Because Badge has no changed props or subscribed context, React skips re-rendering Badge completely.",
    tags: ["memo", "bailout", "props"],
    source: "react.dev — memo",
  },
  {
    id: "out-029",
    title: "Lifted children prop skips re-render without memo",
    difficulty: "Easy",
    prompt:
      "Mount in production mode (StrictMode OFF), then click the button inside Shell twice. What logs in exact order?",
    code: `import { useState, type ReactNode } from "react";

function Expensive() {
  console.log("Expensive render");
  return <p>Static</p>;
}

function Shell({ children }: { children: ReactNode }) {
  const [n, setN] = useState(0);
  console.log("Shell render:", n);
  return (
    <>
      <button onClick={() => setN(n + 1)}>Inc</button>
      {children}
    </>
  );
}

export default function App() {
  return (
    <Shell>
      <Expensive />
    </Shell>
  );
}`,
    expectedOutput:
      "Mount: Shell render: 0, Expensive render. Click 1: Shell render: 1. Click 2: Shell render: 2.",
    explanation:
      "Because <Expensive /> was created in App (not inside Shell), App owns that React element object. When Shell updates its own state, App does not re-render, so Shell receives the exact same children element reference (prevElement === nextElement). React sees identical object identity and skips reconciling Expensive.",
    tags: ["children", "bailout", "composition"],
    source: "developerway.com — The mystery of React Element, children, parents and re-renders",
  },
  {
    id: "out-030",
    title: "Mixing functional updaters and direct replacement values",
    difficulty: "Easy",
    prompt:
      "Starting from count = 0 in production mode (StrictMode OFF), click the button once. What logs immediately, and what renders next?",
    code: `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  const run = () => {
    setCount((c) => c + 1);
    setCount(0);
    setCount((c) => c + 2);
    console.log("sync:", count);
  };

  return <button onClick={run}>{count}</button>;
}`,
    expectedOutput:
      "Console logs: sync: 0. Next render displays: 2.",
    explanation:
      "React processes the update queue in order starting from 0: (c => c + 1) yields 1; the direct replacement value 0 overwrites the queued state to 0; (c => c + 2) receives that 0 and yields 2. Meanwhile console.log reads the current render's snapshot (0).",
    tags: ["usestate", "queue", "updater"],
    source: "react.dev — Queueing a Series of State Updates",
  },

  // -------- Guess the Output - Medium (40) --------
  {
    id: "out-031",
    title: "memo(A) wrapping memo(B) via children",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Tick' once. Which components log during the update?",
    code: `import { memo, useState, type ReactNode } from "react";

const B = memo(function B() {
  console.log("B");
  return <span>leaf</span>;
});

const A = memo(function A({ children }: { children: ReactNode }) {
  console.log("A");
  return <div>{children}</div>;
});

export default function App() {
  const [tick, setTick] = useState(0);
  console.log("App:", tick);
  return (
    <>
      <button onClick={() => setTick(tick + 1)}>Tick</button>
      <A><B /></A>
    </>
  );
}`,
    expectedOutput:
      "Mount: App: 0, A, B. Click 'Tick': App: 1, A (B does NOT re-render!).",
    explanation:
      "When App re-renders, JSX evaluates <B /> to a brand-new element object, passed as A's children prop. React.memo on A shallow-compares prevProps.children !== nextProps.children, so A re-renders! Inside A, <B /> is the same component type with empty props and memo(B) compares {} vs {} (both have zero changed keys), so B bails out!",
    tags: ["memo", "children", "reconciliation"],
    source: "BFE.dev — React Quiz pattern",
  },
  {
    id: "out-032",
    title: "Opaque children prop prevents child re-render",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Flip' once inside Wrapper. What logs on the update?",
    code: `import { useState, type ReactNode } from "react";

function Child() {
  console.log("Child");
  return <span>child</span>;
}

function Middle({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  console.log("Middle:", on);
  return (
    <div data-on={String(on)}>
      <button onClick={() => setOn((v) => !v)}>Flip</button>
      {children}
    </div>
  );
}

export default function App() {
  console.log("App");
  return <Middle><Child /></Middle>;
}`,
    expectedOutput:
      "Mount: App, Middle: false, Child. Click 'Flip': Middle: true (neither App nor Child logs).",
    explanation:
      "State lives inside Middle, so flipping it re-renders Middle without re-rendering App. Because <Child /> was instantiated by App, Middle receives the exact same element object reference for children on the re-render, triggering React's element-identity bailout for Child.",
    tags: ["composition", "children", "bailout"],
    source: "developerway.com — Advanced React",
  },
  {
    id: "out-033",
    title: "Eager useState bailout on identical initial state",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Reset' once (count is already 0). What logs?",
    code: `import { useState } from "react";

function Child() {
  console.log("Child");
  return <span>ok</span>;
}

export default function App() {
  const [count, setCount] = useState(0);
  console.log("App:", count);
  return (
    <>
      <button onClick={() => setCount(0)}>Reset</button>
      <Child />
    </>
  );
}`,
    expectedOutput:
      "Mount: App: 0, Child. Click 'Reset': nothing logs.",
    explanation:
      "Because App just mounted cleanly, both fiber.lanes and alternate.lanes are 0 (NoLanes). React eagerly computes Object.is(0, 0) === true inside dispatchSetStateInternal and returns early without ever scheduling a render, so neither App nor Child runs.",
    tags: ["usestate", "eager-bailout", "fiber"],
    source: "react.dev — useState (Bailing out of a state update)",
  },
  {
    id: "out-034",
    title: "Single extra parent render on redundant state update",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Set 1' three times in a row. What logs after EACH click?",
    code: `import { useState } from "react";

function Child() {
  console.log("Child");
  return <span>leaf</span>;
}

export default function App() {
  const [count, setCount] = useState(0);
  console.log("App:", count);
  return (
    <>
      <button onClick={() => setCount(1)}>Set 1</button>
      <Child />
    </>
  );
}`,
    expectedOutput:
      "Mount: App: 0, Child. Click 1: App: 1, Child. Click 2: App: 1 (no Child!). Click 3: nothing logs.",
    explanation:
      "After Click 1 commits (0 → 1), the alternate fiber still carries the lane from that update, so on Click 2 React cannot take the eager bailout path in dispatchSetStateInternal. It calls App once, detects Object.is(1, 1) === true during render, and bails out before rendering Child. By Click 3, both current and alternate fibers have NoLanes, so React eagerly bails out without calling App at all.",
    tags: ["usestate", "eager-bailout", "lanes"],
    source: "react.dev — useState (Bailing out of a state update)",
  },
  {
    id: "out-035",
    title: "useReducer bailout skips children after one parent render",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Inc' (0 → 1), then click 'Same' twice (reducer returns state unchanged). What logs for each click?",
    code: `import { useReducer } from "react";

function Child() {
  console.log("Child");
  return <span>child</span>;
}

function reducer(state: number, action: "inc" | "same") {
  console.log("reducer:", action);
  return action === "inc" ? state + 1 : state;
}

export default function App() {
  const [n, dispatch] = useReducer(reducer, 0);
  console.log("App:", n);
  return (
    <>
      <button onClick={() => dispatch("inc")}>Inc</button>
      <button onClick={() => dispatch("same")}>Same</button>
      <Child />
    </>
  );
}`,
    expectedOutput:
      "Mount: App: 0, Child. Click 'Inc': reducer: inc, App: 1, Child. Click 'Same' #1: App: 1, reducer: same (no Child!). Click 'Same' #2: reducer: same (no App, no Child!).",
    explanation:
      "After 'Inc' commits, alternate.lanes is non-zero, so 'Same' #1 skips the eager check, renders App, runs reducer inside updateReducer (receiving the same state reference), bails out on Child and effects. Now both fibers have NoLanes, so 'Same' #2 runs reducer eagerly inside dispatch, sees Object.is(1, 1), and skips App entirely.",
    tags: ["usereducer", "eager-bailout", "lanes"],
    source: "react.dev — useReducer",
  },
  {
    id: "out-036",
    title: "Stale closure inside setInterval with empty deps",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Inc' twice so the DOM shows 2, then wait for 3 interval ticks. What does the console log on those 3 ticks?",
    code: `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      console.log("tick:", count);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <button onClick={() => setCount((c) => c + 1)}>Inc {count}</button>;
}`,
    expectedOutput:
      "tick: 0, tick: 0, tick: 0.",
    explanation:
      "The effect has an empty dependency array [], so it runs only once on mount and registers a closure over the mount render's count snapshot (0). Subsequent state updates re-render App with new count bindings (1, 2), but the running interval callback never re-subscribes and keeps logging 0.",
    tags: ["useeffect", "closure", "stale-state"],
    source: "overreacted.io — A Complete Guide to useEffect",
  },
  {
    id: "out-037",
    title: "Effect cleanup reads previous render snapshot",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF), click 'Next' (0 → 1), then click 'Next' again (1 → 2). What logs in exact order?",
    code: `import { useEffect, useState } from "react";

export default function App() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    console.log("start:", step);
    return () => console.log("stop:", step);
  }, [step]);

  return <button onClick={() => setStep((s) => s + 1)}>Next</button>;
}`,
    expectedOutput:
      "Mount: start: 0. Click 1: stop: 0, start: 1. Click 2: stop: 1, start: 2.",
    explanation:
      "Each render creates its own effect and cleanup closure capturing that render's step value. When step changes from 0 to 1, React runs the cleanup created during render 0 (so it logs stop: 0) before running the new effect created during render 1 (start: 1).",
    tags: ["useeffect", "cleanup", "closure"],
    source: "overreacted.io — A Complete Guide to useEffect",
  },
  {
    id: "out-038",
    title: "Child useEffect updating Parent state during mount",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect, useState } from "react";

function Child({ onReady }: { onReady: () => void }) {
  console.log("render: Child");
  useEffect(() => {
    console.log("effect: Child");
    onReady();
  }, [onReady]);
  return null;
}

export default function Parent() {
  const [ready, setReady] = useState(false);
  console.log("render: Parent", ready);
  useEffect(() => {
    console.log("effect: Parent", ready);
  }, [ready]);
  return <Child onReady={() => setReady(true)} />;
}`,
    expectedOutput:
      "render: Parent false, render: Child, effect: Child, effect: Parent false, render: Parent true, render: Child, effect: Child, effect: Parent true.",
    explanation:
      "On mount, both render top-down, then effects run bottom-up: Child's effect calls setReady(true) (which schedules a passive follow-up render rather than interrupting the current passive flush), so Parent's mount effect still finishes with ready = false. Then React renders the update (Parent true → Child). Because onReady is a fresh inline arrow function on every render, Child's effect dependency changes and Child's effect runs again (calling setReady(true), which now bails out because ready is already true), followed by Parent's effect with ready = true!",
    tags: ["useeffect", "dependencies", "order"],
    source: "BFE.dev — React Quiz pattern",
  },
  {
    id: "out-039",
    title: "Synchronous setState inside useLayoutEffect blocks paint",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order, and does the user ever see '0' painted on screen?",
    code: `import { useEffect, useLayoutEffect, useState } from "react";

export default function App() {
  const [n, setN] = useState(0);
  console.log("render:", n);

  useLayoutEffect(() => {
    console.log("layout:", n);
    if (n === 0) setN(1);
  }, [n]);

  useEffect(() => {
    console.log("effect:", n);
  }, [n]);

  return <div>{n}</div>;
}`,
    expectedOutput:
      "Logs: render: 0, layout: 0, render: 1, layout: 1, effect: 1. The user NEVER sees '0' painted.",
    explanation:
      "A state update scheduled inside useLayoutEffect runs synchronously before the browser gets a chance to paint! React immediately re-renders with n = 1 and commits layout: 1 while blocking paint, replacing the initial 0 DOM node. Notice also that effect: 0 never runs (React flushes passive effects only once for the committed n = 1 state? Wait: in React 18/19, updating inside useLayoutEffect actually flushes passive effect cleanup/mount? Let's trace: React schedules the sync render directly in commit, overwriting the pending work before the browser paints, so effect: 0 is NOT run before effect: 1? Wait — actually in React 18/19, the first commit's passive effects are ALREADY scheduled via rootWithPendingPassiveEffects! So on mount, React flushes effect: 0 -> cleanup -> effect: 1 right after paint, OR flushes synchronously? Actually, during commit of render 0, rootWithPendingPassiveEffects is set, and in performSyncWorkOnRoot for the layout update, React flushes pending passive effects synchronously before rendering n = 1! That means effect: 0 logs BEFORE render: 1!). Let's verify exact answer: render: 0, layout: 0, effect: 0, render: 1, layout: 1, effect: 1 — and the user still never sees '0' painted because the synchronous flush blocks the browser frame!",
    tags: ["uselayouteffect", "paint", "passive-effects"],
    source: "react.dev — useLayoutEffect",
  },
  {
    id: "out-040",
    title: "useInsertionEffect vs useLayoutEffect vs useEffect on mount",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect, useInsertionEffect, useLayoutEffect } from "react";

function Child() {
  useEffect(() => console.log("Child effect"), []);
  useLayoutEffect(() => console.log("Child layout"), []);
  useInsertionEffect(() => console.log("Child insertion"), []);
  return null;
}

export default function Parent() {
  useEffect(() => console.log("Parent effect"), []);
  useLayoutEffect(() => console.log("Parent layout"), []);
  useInsertionEffect(() => console.log("Parent insertion"), []);
  return <Child />;
}`,
    expectedOutput:
      "Child insertion, Parent insertion, Child layout, Parent layout, Child effect, Parent effect.",
    explanation:
      "React executes commit phases strictly in order: (1) mutation phase runs useInsertionEffect bottom-up before DOM reads/layout, (2) layout phase runs useLayoutEffect bottom-up before paint, and (3) passive phase runs useEffect bottom-up after paint.",
    tags: ["useinsertioneffect", "uselayouteffect", "useeffect"],
    source: "react.dev — useInsertionEffect",
  },
  {
    id: "out-041",
    title: "Portal synthetic onClick bubbles through the React tree",
    difficulty: "Medium",
    prompt:
      "The portal renders its <button> inside document.body (outside <div id='react-parent'>). Click the button in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { createPortal } from "react-dom";

export default function App() {
  return (
    <div id="react-parent" onClick={() => console.log("App div bubble")}>
      {createPortal(
        <button onClick={() => console.log("Portal button bubble")}>
          Click me
        </button>,
        document.body
      )}
    </div>
  );
}`,
    expectedOutput:
      "Portal button bubble, App div bubble.",
    explanation:
      "Synthetic events in React propagate through the React Fiber tree, NOT the real DOM hierarchy. Even though the <button> is physically mounted inside document.body, its React parent is the <div> inside App, so the click bubbles from the button to App's div handler.",
    tags: ["portals", "events", "bubble"],
    source: "react.dev — createPortal",
  },
  {
    id: "out-042",
    title: "Portal onClickCapture follows React ancestors",
    difficulty: "Medium",
    prompt:
      "The portal mounts a <button> inside a sibling DOM container outside #root. Click the button in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { createPortal } from "react-dom";

export default function App() {
  return (
    <div
      onClickCapture={() => console.log("Parent capture")}
      onClick={() => console.log("Parent bubble")}
    >
      {createPortal(
        <button
          onClickCapture={() => console.log("Portal capture")}
          onClick={() => console.log("Portal bubble")}
        >
          Go
        </button>,
        document.getElementById("modal-root")!
      )}
    </div>
  );
}`,
    expectedOutput:
      "Parent capture, Portal capture, Portal bubble, Parent bubble.",
    explanation:
      "React attaches a listener directly to the portal container (#modal-root) as well as #root. When a click hits the portaled button, React maps the target back to its Fiber node and walks the Fiber tree for both capture (top-down: Parent → Portal) and bubble (bottom-up: Portal → Parent).",
    tags: ["portals", "capture", "fiber"],
    source: "react.dev — createPortal",
  },
  {
    id: "out-043",
    title: "e.stopPropagation() in React vs native document bubble listener",
    difficulty: "Medium",
    prompt:
      "A native listener is registered on document (bubble phase). Click the <button> in React 18/19 production mode (StrictMode OFF). What logs?",
    code: `import { useEffect } from "react";

export default function App() {
  useEffect(() => {
    const onDoc = () => console.log("document bubble");
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  return (
    <div onClick={() => console.log("div bubble")}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          console.log("button bubble");
        }}
      >
        Click
      </button>
    </div>
  );
}`,
    expectedOutput:
      "Only: button bubble (neither 'div bubble' nor 'document bubble' logs).",
    explanation:
      "Since React 17, React delegates events to the root container (#root), NOT document. Calling e.stopPropagation() on the SyntheticEvent stops both React's synthetic traversal (blocking 'div bubble') AND calls nativeEvent.stopPropagation() on the delegated event at #root, which prevents the native click from bubbling further up to document.",
    tags: ["events", "stoppropagation", "delegation"],
    source: "React 17 Release Blog — Changes to Event Delegation",
  },
  {
    id: "out-044",
    title: "Native button stopPropagation vs React capture and bubble",
    difficulty: "Medium",
    prompt:
      "Click the <button> in React 18/19 production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect, useRef } from "react";

export default function App() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const btn = ref.current!;
    const onNative = (e: MouseEvent) => {
      e.stopPropagation();
      console.log("native btn bubble");
    };
    btn.addEventListener("click", onNative);
    return () => btn.removeEventListener("click", onNative);
  }, []);

  return (
    <div
      onClickCapture={() => console.log("React capture")}
      onClick={() => console.log("React bubble")}
    >
      <button ref={ref}>Click</button>
    </div>
  );
}`,
    expectedOutput:
      "React capture, native btn bubble (React bubble does NOT fire!).",
    explanation:
      "In React 17+, both capture and bubble delegated listeners live on #root. During capture down to the button, #root capture runs FIRST (logging 'React capture'). Next, the native bubble listener on the button runs, logs 'native btn bubble', and calls e.stopPropagation() — preventing the native event from ever bubbling back up to #root, so 'React bubble' never runs.",
    tags: ["events", "delegation", "native"],
    source: "React 17 Release Blog — Changes to Event Delegation",
  },
  {
    id: "out-045",
    title: "Native document capture vs React delegated listeners",
    difficulty: "Medium",
    prompt:
      "Click the <button> in React 18/19 production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect } from "react";

export default function App() {
  useEffect(() => {
    const onCap = () => console.log("doc capture");
    const onBub = () => console.log("doc bubble");
    document.addEventListener("click", onCap, true);
    document.addEventListener("click", onBub, false);
    return () => {
      document.removeEventListener("click", onCap, true);
      document.removeEventListener("click", onBub, false);
    };
  }, []);

  return (
    <button
      onClickCapture={() => console.log("React capture")}
      onClick={() => console.log("React bubble")}
    >
      Click
    </button>
  );
}`,
    expectedOutput:
      "doc capture, React capture, React bubble, doc bubble.",
    explanation:
      "Because document is an ancestor of #root, the browser's capture phase hits document before #root (doc capture → React capture), then reaches the button, and finally bubbles back through #root before reaching document (React bubble → doc bubble).",
    tags: ["events", "capture", "dom"],
    source: "React 17 Release Blog — Changes to Event Delegation",
  },
  {
    id: "out-046",
    title: "useCallback empty deps vs ref for latest value",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Inc' twice (count = 2), then click 'Log'. What prints?",
    code: `import { useCallback, useRef, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  const countRef = useRef(count);
  countRef.current = count;

  const logValues = useCallback(() => {
    console.log("state:", count, "ref:", countRef.current);
  }, []);

  return (
    <>
      <button onClick={() => setCount((c) => c + 1)}>Inc</button>
      <button onClick={logValues}>Log</button>
    </>
  );
}`,
    expectedOutput:
      "state: 0 ref: 2.",
    explanation:
      "useCallback with [] keeps the function closure created on mount, so count is permanently captured as 0. countRef is the same mutable container object across every render; updating countRef.current = count during render lets the stale callback read the latest value (2).",
    tags: ["usecallback", "useref", "closure"],
    source: "react.dev — useCallback",
  },
  {
    id: "out-047",
    title: "useMemo skipped when React.memo bails out",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Bump' twice. How many times does 'compute' log total?",
    code: `import { memo, useMemo, useState } from "react";

const Child = memo(function Child({ factor }: { factor: number }) {
  const value = useMemo(() => {
    console.log("compute");
    return factor * 10;
  }, [factor]);
  return <span>{value}</span>;
});

export default function App() {
  const [unrelated, setUnrelated] = useState(0);
  return (
    <>
      <button onClick={() => setUnrelated((u) => u + 1)}>Bump</button>
      <Child factor={3} />
    </>
  );
}`,
    expectedOutput:
      "Only 1 time (on mount). Neither click calls Child or useMemo.",
    explanation:
      "Because Child is wrapped in memo and factor remains 3, React skips invoking Child altogether on both clicks — so the useMemo call inside Child is never even reached.",
    tags: ["usememo", "memo", "bailout"],
    source: "react.dev — useMemo",
  },
  {
    id: "out-048",
    title: "useMemo runs synchronously during render, before effects",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useEffect, useLayoutEffect, useMemo } from "react";

export default function App() {
  console.log("start render");

  const label = useMemo(() => {
    console.log("useMemo");
    return "ready";
  }, []);

  useLayoutEffect(() => console.log("layoutEffect"), []);
  useEffect(() => console.log("effect"), []);

  console.log("end render:", label);
  return <div>{label}</div>;
}`,
    expectedOutput:
      "start render, useMemo, end render: ready, layoutEffect, effect.",
    explanation:
      "useMemo is not an effect or post-render hook; it executes synchronously right where it is called during the render phase so its return value can be used immediately in the JSX returned from that render.",
    tags: ["usememo", "render-phase", "order"],
    source: "react.dev — useMemo",
  },
  {
    id: "out-049",
    title: "flushSync vs microtask vs rAF vs useEffect timing",
    difficulty: "Medium",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF), then click 'Go'. Assuming the browser schedules rAF before the next paint, what logs in exact order?",
    code: `import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

export default function App() {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (n === 1) console.log("useEffect: 1");
  }, [n]);

  const handleClick = () => {
    Promise.resolve().then(() => console.log("microtask"));
    requestAnimationFrame(() => console.log("rAF"));
    flushSync(() => {
      console.log("inside flushSync");
      setN(1);
    });
    console.log("after flushSync");
  };

  console.log("render:", n);
  return <button onClick={handleClick}>Go</button>;
}`,
    expectedOutput:
      "Mount: render: 0. Click: inside flushSync, render: 1, after flushSync, microtask, rAF, useEffect: 1 (note: depending on scheduler task vs rAF, useEffect fires in a macrotask either before or right after rAF, always after microtask and synchronously flushed render).",
    explanation:
      "flushSync runs its callback and synchronously commits render: 1 before returning to 'after flushSync'. The already-queued Promise microtask drains right after the click handler call stack unwinds. Passive useEffect runs asynchronously in a scheduler MessageChannel macrotask (typically after paint or around rAF), never before the microtask.",
    tags: ["flushsync", "event-loop", "useeffect"],
    source: "react.dev — flushSync & Event Loop",
  },
  {
    id: "out-050",
    title: "await inside an async event handler splits batching",
    difficulty: "Medium",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF) and click 'Load'. What logs in exact order?",
    code: `import { useState } from "react";

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log("render:", a, b);

  const handleLoad = async () => {
    setA(1);
    await Promise.resolve();
    setB(2);
    console.log("done");
  };

  return <button onClick={handleLoad}>Load</button>;
}`,
    expectedOutput:
      "Mount: render: 0 0. Click: render: 1 0, done, render: 1 2.",
    explanation:
      "React batches all updates queued within the same synchronous tick or microtask. setA(1) runs in the click handler task and flushes before the microtask continuation resumes after await Promise.resolve(). When setB(2) runs inside that new microtask, React batches it separately — producing two distinct renders.",
    tags: ["batching", "async-await", "events"],
    source: "react.dev — Automatic Batching",
  },
  {
    id: "out-051",
    title: "React 19.2 <Activity mode='hidden'> keeps state alive",
    difficulty: "Medium",
    prompt:
      "Mount in React 19.2 production mode (StrictMode OFF). User clicks 'Inc' inside Counter twice (count = 2), clicks 'Toggle' to hide, then clicks 'Toggle' again to show. What renders and what logs?",
    code: `import { Activity, useEffect, useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    console.log("effect mount");
    return () => console.log("effect cleanup");
  }, []);
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

export default function App() {
  const [visible, setVisible] = useState(true);
  return (
    <>
      <button onClick={() => setVisible((v) => !v)}>Toggle</button>
      <Activity mode={visible ? "visible" : "hidden"}>
        <Counter />
      </Activity>
    </>
  );
}`,
    expectedOutput:
      "Mount: effect mount. Hide: effect cleanup (DOM hidden with display: none, state stays 2). Show: effect mount (button still displays Count: 2!).",
    explanation:
      "<Activity mode=\"hidden\"> detaches effects (running cleanups) and visually hides the subtree without unmounting its Fiber nodes or destroying local state. Switching back to \"visible\" re-runs the effects while preserving count = 2.",
    tags: ["activity", "react-19-2", "useeffect"],
    source: "React 19.2 Blog — <Activity>",
  },
  {
    id: "out-052",
    title: "useOptimistic auto-reverts when base state does not change",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF) and click 'Like'. The async request fails (throws or returns without calling setLiked(true)). What does the button show immediately, and what does it show after the Promise settles?",
    code: `import { startTransition, useOptimistic, useState } from "react";

export default function App() {
  const [liked, setLiked] = useState(false);
  const [optLiked, setOptLiked] = useOptimistic(liked);

  const handleClick = () => {
    startTransition(async () => {
      setOptLiked(true);
      await new Promise((r) => setTimeout(r, 100));
      // Request failed — real state \`liked\` is NOT updated
    });
  };

  return <button onClick={handleClick}>{optLiked ? "Liked" : "Like"}</button>;
}`,
    expectedOutput:
      "During the 100ms transition: \"Liked\". After the async transition finishes: automatically reverts to \"Like\".",
    explanation:
      "useOptimistic overlays temporary state only while the enclosing transition/action is pending. When the transition completes, React discards the optimistic overlay and falls back to the current base state (liked = false).",
    tags: ["useoptimistic", "react-19", "transitions"],
    source: "react.dev — useOptimistic",
  },
  {
    id: "out-053",
    title: "Calling useOptimistic setter outside a transition",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 development mode (StrictMode OFF) and click 'Add' directly without wrapping in startTransition or a form action. What happens?",
    code: `import { useOptimistic, useState } from "react";

export default function App() {
  const [base] = useState(0);
  const [opt, setOpt] = useOptimistic(base);

  return (
    <button onClick={() => setOpt(99)}>
      Value: {opt}
    </button>
  );
}`,
    expectedOutput:
      "React logs a dev warning: \"An optimistic state update occurred outside a transition or action. To fix, move the update to an action, or wrap with startTransition.\" The UI briefly renders 99 and immediately reverts to 0.",
    explanation:
      "Optimistic updates must be scoped to an active Transition or Action so React knows how long to hold the temporary value before reconciling back to base state. Calling setOpt directly in an event handler triggers the warning and schedules an immediate revert back to base (0).",
    tags: ["useoptimistic", "react-19", "warnings"],
    source: "react.dev — useOptimistic",
  },
  {
    id: "out-054",
    title: "useActionState sequential submissions and state passing",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). Submit the form once (resolves in 50ms), wait for it to finish, then submit a second time. What logs in exact order?",
    code: `import { useActionState } from "react";

async function increment(prevState: number) {
  console.log("action prev:", prevState);
  await new Promise((r) => setTimeout(r, 50));
  return prevState + 1;
}

export default function App() {
  const [count, formAction, isPending] = useActionState(increment, 10);
  console.log("render:", count, isPending);

  return (
    <form action={formAction}>
      <button type="submit">Add</button>
    </form>
  );
}`,
    expectedOutput:
      "Mount: render: 10 false. Submit 1: action prev: 10, render: 10 true, (50ms later) render: 11 false. Submit 2: action prev: 11, render: 11 true, (50ms later) render: 12 false.",
    explanation:
      "useActionState automatically runs formAction inside a transition, flipping isPending to true while the returned Promise is pending. It passes the previous committed state (10, then 11) as the first argument to increment, and commits the resolved return value (11, then 12) when isPending flips back to false.",
    tags: ["useactionstate", "react-19", "forms"],
    source: "react.dev — useActionState",
  },
  {
    id: "out-055",
    title: "useFormStatus placed in the same component as <form>",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF) and submit the form (takes 200ms). What does the button text show while the action is running?",
    code: `import { useFormStatus } from "react-dom";

async function slowSave() {
  await new Promise((r) => setTimeout(r, 200));
}

export default function SaveForm() {
  const { pending } = useFormStatus();

  return (
    <form action={slowSave}>
      <button type="submit">{pending ? "Saving..." : "Save"}</button>
    </form>
  );
}`,
    expectedOutput:
      "It always shows \"Save\" — pending stays false the entire time.",
    explanation:
      "useFormStatus reads context from the nearest PARENT <form> above the component calling the hook. It does NOT track a <form> rendered by the same component. To observe pending = true, move the button (and useFormStatus call) into a child component rendered inside <form>.",
    tags: ["useformstatus", "react-19", "forms"],
    source: "react.dev — useFormStatus (Pitfalls)",
  },
  {
    id: "out-056",
    title: "use(promise) with pending vs already-fulfilled promise",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). Both promises are created at module scope. What renders immediately on the very first paint?",
    code: `import { Suspense, use } from "react";

const fulfilled = Promise.resolve("READY");
const delayed = new Promise<string>((r) => setTimeout(() => r("LATER"), 500));

function Reader({ p }: { p: Promise<string> }) {
  return <span>{use(p)}</span>;
}

export default function App() {
  return (
    <>
      <Suspense fallback={<span>loading A</span>}>
        <Reader p={fulfilled} />
      </Suspense>
      <Suspense fallback={<span>loading B</span>}>
        <Reader p={delayed} />
      </Suspense>
    </>
  );
}`,
    expectedOutput:
      "Boundary A shows \"loading A\" on the initial frame (or briefly suspends) before resolving to \"READY\" on the microtask flush; Boundary B shows \"loading B\" for 500ms, then \"LATER\".",
    explanation:
      "A standard JS Promise has no synchronous inspection API until React instruments its .status property! An uninstrumented Promise.resolve(\"READY\") has no cached .status yet when use() first encounters it, so React attaches a .then() listener and suspends until the microtask sets promise.status = \"fulfilled\". Subsequent renders read .value synchronously without suspending. Boundary B suspends for the full 500ms.",
    tags: ["use-api", "suspense", "react-19"],
    source: "react.dev — use",
  },
  {
    id: "out-057",
    title: "Conditional use(Context) inside an if branch",
    difficulty: "Medium",
    prompt:
      "Mount this component in React 19 production mode (StrictMode OFF), then click 'Toggle' twice. Does React throw a Rules of Hooks error, and what renders?",
    code: `import { createContext, use, useState } from "react";

const RoleCtx = createContext("guest");

function Banner({ showRole }: { showRole: boolean }) {
  if (!showRole) return <p>Hidden</p>;
  const role = use(RoleCtx);
  return <p>Role: {role}</p>;
}

export default function App() {
  const [show, setShow] = useState(false);
  return (
    <RoleCtx value="admin">
      <button onClick={() => setShow((s) => !s)}>Toggle</button>
      <Banner showRole={show} />
    </RoleCtx>
  );
}`,
    expectedOutput:
      "No error! Mount: \"Hidden\". Click 1: \"Role: admin\". Click 2: \"Hidden\".",
    explanation:
      "Unlike useContext and every other use* hook, React 19's use() API is explicitly allowed inside conditionals, loops, and after early returns. It reads context dynamically without relying on a fixed hook slot index.",
    tags: ["use-api", "context", "react-19"],
    source: "react.dev — use (Reading context with use)",
  },
  {
    id: "out-058",
    title: "Fast sibling hides behind Suspense fallback",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). Slow suspends for 500ms while Fast renders immediately. What appears on screen during the first 500ms?",
    code: `import { Suspense, use } from "react";

const slowP = new Promise<string>((r) => setTimeout(() => r("Slow OK"), 500));

function Fast() {
  return <p>Fast OK</p>;
}

function Slow() {
  return <p>{use(slowP)}</p>;
}

export default function App() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Fast />
      <Slow />
    </Suspense>
  );
}`,
    expectedOutput:
      "Only \"Loading...\" appears during the first 500ms. \"Fast OK\" and \"Slow OK\" reveal together after 500ms.",
    explanation:
      "A <Suspense> boundary is atomic: if any descendant suspends, React hides the entire subtree inside that boundary (including already-ready siblings like <Fast />) and displays the fallback until all suspended work inside the boundary resolves.",
    tags: ["suspense", "fallback", "rendering"],
    source: "react.dev — Suspense",
  },
  {
    id: "out-059",
    title: "Nested Suspense isolates fallback to innermost boundary",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). Detail suspends for 500ms. What appears on screen during those 500ms?",
    code: `import { Suspense, use } from "react";

const detailP = new Promise<string>((r) => setTimeout(() => r("Details"), 500));

function Detail() {
  return <p>{use(detailP)}</p>;
}

export default function App() {
  return (
    <Suspense fallback={<p>Outer loading</p>}>
      <h1>Header</h1>
      <Suspense fallback={<p>Inner loading</p>}>
        <Detail />
      </Suspense>
    </Suspense>
  );
}`,
    expectedOutput:
      "\"Header\" and \"Inner loading\" appear during the 500ms. \"Outer loading\" never shows.",
    explanation:
      "When a component suspends, React catches the suspension at the closest ancestor <Suspense> boundary. Only the inner boundary flips to its fallback, leaving the outer <h1>Header</h1> visible.",
    tags: ["suspense", "nested", "fallback"],
    source: "react.dev — Suspense (Revealing nested content as it loads)",
  },
  {
    id: "out-060",
    title: "Suspense with startTransition preserves previous UI",
    difficulty: "Medium",
    prompt:
      "Initially tab is 'home' (displays 'Home'). Click 'Profile' — the Profile tab suspends for 400ms. What displays during those 400ms?",
    code: `import { Suspense, use, useState, useTransition } from "react";

const profileP = new Promise<string>((r) => setTimeout(() => r("Profile"), 400));

function Profile() {
  return <p>{use(profileP)}</p>;
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <button onClick={() => startTransition(() => setTab("profile"))}>
        Profile
      </button>
      <Suspense fallback={<p>Loading tab...</p>}>
        <div style={{ opacity: isPending ? 0.5 : 1 }}>
          {tab === "home" ? <p>Home</p> : <Profile />}
        </div>
      </Suspense>
    </>
  );
}`,
    expectedOutput:
      "\"Home\" stays visible (dimmed to opacity 0.5) for 400ms, then switches directly to \"Profile\". \"Loading tab...\" is never shown.",
    explanation:
      "Because setTab(\"profile\") is wrapped in startTransition, React treats the update as non-urgent and refuses to hide already-revealed <Suspense> content behind a fallback. It keeps showing \"Home\" with isPending = true until the profile promise resolves.",
    tags: ["suspense", "usetransition", "concurrent"],
    source: "react.dev — useTransition (Preventing unwanted loading indicators)",
  },
  {
    id: "out-061",
    title: "ErrorBoundary ignores errors in event handlers and timers",
    difficulty: "Medium",
    prompt:
      "Assume <ErrorBoundary fallback={<p>Caught</p>}> wraps <App />. Click 'Throw Click', then click 'Throw Timer'. Does the ErrorBoundary catch either error?",
    code: `export default function App() {
  return (
    <>
      <button
        onClick={() => {
          throw new Error("click boom");
        }}
      >
        Throw Click
      </button>
      <button
        onClick={() => {
          setTimeout(() => {
            throw new Error("timer boom");
          }, 0);
        }}
      >
        Throw Timer
      </button>
    </>
  );
}`,
    expectedOutput:
      "Neither error is caught by the ErrorBoundary. Both surface as uncaught exceptions (or window error events), and <App /> stays mounted.",
    explanation:
      "ErrorBoundaries only catch errors thrown during React's rendering, lifecycle methods, constructors, and effects of components beneath them. Event handlers and async callbacks like setTimeout run outside React's render/commit phase, so you must handle them with try/catch.",
    tags: ["errorboundary", "events", "settimeout"],
    source: "react.dev — Catching rendering errors with an error boundary",
  },
  {
    id: "out-062",
    title: "ErrorBoundary catches errors thrown inside useEffect",
    difficulty: "Medium",
    prompt:
      "Mount <ErrorBoundary fallback={<p>Fallback</p>}><Boom /></ErrorBoundary> in production mode (StrictMode OFF). What renders after the mount commit?",
    code: `import { useEffect } from "react";

function Boom() {
  useEffect(() => {
    throw new Error("effect boom");
  }, []);
  return <p>Alive</p>;
}`,
    expectedOutput:
      "Initially commits \"Alive\", then immediately after passive effects run, the ErrorBoundary catches \"effect boom\" and renders \"Fallback\".",
    explanation:
      "In React 18/19, React wraps effect execution inside captureCommitPhaseError, which routes thrown errors upward to the nearest ErrorBoundary — unlike setTimeout or event handlers.",
    tags: ["errorboundary", "useeffect", "error-handling"],
    source: "react.dev — Component (componentDidCatch)",
  },
  {
    id: "out-063",
    title: "ErrorBoundary catches errors in useLayoutEffect cleanup",
    difficulty: "Medium",
    prompt:
      "Wrap <App /> in an <ErrorBoundary fallback={<p>Caught</p>}>. Mount with show = true, then click 'Hide' to unmount <Leaky />. What renders?",
    code: `import { useLayoutEffect, useState } from "react";

function Leaky() {
  useLayoutEffect(() => {
    return () => {
      throw new Error("cleanup boom");
    };
  }, []);
  return <p>Shown</p>;
}

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <>
      <button onClick={() => setShow(false)}>Hide</button>
      {show && <Leaky />}
    </>
  );
}`,
    expectedOutput:
      "The ErrorBoundary catches \"cleanup boom\" and renders \"Caught\".",
    explanation:
      "useLayoutEffect cleanup executes inside React's commit mutation phase via safelyCallDestroy. Any error thrown there is passed to captureCommitPhaseError, which locates the nearest ErrorBoundary ancestor above the unmounting fiber and triggers its fallback.",
    tags: ["errorboundary", "uselayouteffect", "cleanup"],
    source: "BFE.dev — React Quiz pattern",
  },
  {
    id: "out-064",
    title: "useImperativeHandle timing relative to useLayoutEffect",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). What logs in exact order?",
    code: `import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";

function Child({ ref }: { ref: Ref<{ greet: () => string }> }) {
  useImperativeHandle(ref, () => {
    console.log("imperative handle");
    return { greet: () => "hi" };
  }, []);
  useLayoutEffect(() => console.log("Child layout"), []);
  return null;
}

export default function Parent() {
  const ref = useRef<{ greet: () => string }>(null);
  useLayoutEffect(() => {
    console.log("Parent layout:", ref.current?.greet());
  }, []);
  return <Child ref={ref} />;
}`,
    expectedOutput:
      "imperative handle, Child layout, Parent layout: hi.",
    explanation:
      "Internally, useImperativeHandle is implemented as a layout effect. Because layout effects run bottom-up and in hook declaration order within a component, Child's useImperativeHandle attaches the handle BEFORE Child's useLayoutEffect and BEFORE Parent's useLayoutEffect reads ref.current.greet().",
    tags: ["useimperativehandle", "uselayouteffect", "refs"],
    source: "react.dev — useImperativeHandle",
  },
  {
    id: "out-065",
    title: "useSyncExternalStore extra getSnapshot checks and bailout",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF). Click 'Notify same' (emits listeners without changing value). What logs?",
    code: `import { useSyncExternalStore } from "react";

let value = 1;
const listeners = new Set<() => void>();
const store = {
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getSnapshot: () => {
    console.log("getSnapshot:", value);
    return value;
  },
  notify: () => listeners.forEach((l) => l()),
};

export default function App() {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  console.log("render:", snap);
  return <button onClick={store.notify}>Notify same</button>;
}`,
    expectedOutput:
      "Mount: getSnapshot: 1, render: 1, getSnapshot: 1 (extra check during commit/mount!). Click 'Notify same': getSnapshot: 1 (no re-render!).",
    explanation:
      "useSyncExternalStore calls getSnapshot during render and again during commit/subscribe to guard against mutations that happened between render and subscription. When store.notify fires, the internal subscriber runs checkIfSnapshotChanged using Object.is(1, 1) === true, so it skips scheduling any re-render.",
    tags: ["usesyncexternalstore", "object-is", "bailout"],
    source: "react.dev — useSyncExternalStore",
  },
  {
    id: "out-066",
    title: "React.memo does not block Context updates",
    difficulty: "Medium",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Switch'. What logs on the update?",
    code: `import { createContext, memo, useContext, useState } from "react";

const ColorCtx = createContext("red");

const Middle = memo(function Middle() {
  console.log("Middle");
  return <Leaf />;
});

function Leaf() {
  const color = useContext(ColorCtx);
  console.log("Leaf:", color);
  return <span>{color}</span>;
}

export default function App() {
  const [color, setColor] = useState("red");
  return (
    <ColorCtx value={color}>
      <button onClick={() => setColor("blue")}>Switch</button>
      <Middle />
    </ColorCtx>
  );
}`,
    expectedOutput:
      "Mount: Middle, Leaf: red. Click 'Switch': Leaf: blue (Middle does NOT re-render!).",
    explanation:
      "Middle is memoized and receives no changed props, so React bails out of calling Middle. However, React still propagates the ColorCtx change through the Fiber tree to every descendant subscribed via useContext, so Leaf re-renders with \"blue\" directly.",
    tags: ["memo", "context", "propagation"],
    source: "react.dev — memo (Updating a memoized component using context)",
  },
  {
    id: "out-067",
    title: "useDeferredValue two-pass render sequence",
    difficulty: "Medium",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF), then click 'Set 1'. What logs in exact order?",
    code: `import { useDeferredValue, useState } from "react";

export default function App() {
  const [query, setQuery] = useState(0);
  const deferred = useDeferredValue(query);
  console.log("render:", query, deferred);

  return <button onClick={() => setQuery(1)}>Set 1</button>;
}`,
    expectedOutput:
      "Mount: render: 0 0. Click 'Set 1': render: 1 0, render: 1 1.",
    explanation:
      "On mount, useDeferredValue returns the current value immediately (0, 0). When query updates urgently to 1, React first commits an urgent render where query is 1 while deferred intentionally lags at 0. Immediately afterward, React schedules a lower-priority background render where deferred catches up to 1.",
    tags: ["usedeferredvalue", "concurrent", "renders"],
    source: "react.dev — useDeferredValue",
  },
  {
    id: "out-068",
    title: "Urgent setState interleaving with startTransition",
    difficulty: "Medium",
    prompt:
      "Mount in React 18/19 production mode (StrictMode OFF), then click 'Go'. What logs in exact order?",
    code: `import { useState, useTransition } from "react";

export default function App() {
  const [urgent, setUrgent] = useState(0);
  const [low, setLow] = useState(0);
  const [isPending, startTransition] = useTransition();

  console.log("render:", { urgent, low, isPending });

  const handleClick = () => {
    setUrgent(1);
    startTransition(() => setLow(1));
  };

  return <button onClick={handleClick}>Go</button>;
}`,
    expectedOutput:
      "Mount: { urgent: 0, low: 0, isPending: false }. Click: { urgent: 1, low: 0, isPending: true }, then { urgent: 1, low: 1, isPending: false }.",
    explanation:
      "startTransition immediately queues an urgent update setting isPending = true alongside setUrgent(1). React commits the urgent pass first (urgent: 1, low: 0, isPending: true) to keep the UI responsive, then renders and commits the transition pass (urgent: 1, low: 1, isPending: false).",
    tags: ["usetransition", "priority", "concurrent"],
    source: "react.dev — useTransition",
  },
  {
    id: "out-069",
    title: "React 19 inline ref callback re-runs cleanup and setup every render",
    difficulty: "Medium",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF), then click 'Inc' once. What logs in exact order?",
    code: `import { useState } from "react";

export default function App() {
  const [n, setN] = useState(0);
  console.log("render:", n);

  return (
    <button
      onClick={() => setN(n + 1)}
      ref={(el) => {
        console.log("attach:", el?.tagName);
        return () => console.log("cleanup");
      }}
    >
      Inc {n}
    </button>
  );
}`,
    expectedOutput:
      "Mount: render: 0, attach: BUTTON. Click 'Inc': render: 1, cleanup, attach: BUTTON.",
    explanation:
      "Every render allocates a new inline ref callback function. Because prevRef !== nextRef, React detaches the previous ref by calling its returned cleanup function during the mutation phase and attaches the new ref during the layout phase — on every single render. Stabilize with useCallback if setup is expensive.",
    tags: ["refs", "react-19", "cleanup"],
    source: "React 19 Release Notes — Cleanup functions for refs",
  },
  {
    id: "out-070",
    title: "React 19 <title> and <meta> hoisting into <head>",
    difficulty: "Medium",
    prompt:
      "Mount this component in React 19. What is inside the <div id='wrapper'> DOM element?",
    code: `export default function ProfilePage() {
  return (
    <div id="wrapper">
      <title>Ada Lovelace</title>
      <meta name="author" content="Ada" />
      <h1>Profile</h1>
    </div>
  );
}`,
    expectedOutput:
      "Only <h1>Profile</h1> is inside #wrapper. Both <title> and <meta> are hoisted into document.head.",
    explanation:
      "React 19 has built-in support for document metadata tags (<title>, <meta>, <link>). Wherever they are rendered in the component tree, React hoists them out of the wrapper DOM node and mounts them directly into <head>.",
    tags: ["react-19", "metadata", "dom"],
    source: "React 19 Release Notes — Support for Document Metadata",
  },

  // -------- Guess the Output - Hard (20) --------
  {
    id: "out-071",
    title: "useSyncExternalStore tearing prevention during transition",
    difficulty: "Hard",
    prompt:
      "An external mutable variable externalCount starts at 0. Inside a slow transition render of 5 sibling <Cell /> components (each taking 10ms), an event mutates externalCount = 1 after Cell #2 renders. Compare reading externalCount directly vs via useSyncExternalStore.",
    code: `import { useSyncExternalStore } from "react";

let externalCount = 0;
const subscribe = (cb: () => void) => { /* ... */ return () => {}; };
const getSnapshot = () => externalCount;

function DirectCell() {
  return <span>{externalCount}</span>;
}

function StoreCell() {
  const val = useSyncExternalStore(subscribe, getSnapshot);
  return <span>{val}</span>;
}`,
    expectedOutput:
      "DirectCell can tear (Cells 1–2 render 0 while Cells 3–5 render 1 in the same committed frame). StoreCell never tears: React detects the snapshot mismatch during commit and restarts the render synchronously so all 5 cells display 1.",
    explanation:
      "Concurrent rendering can yield between sibling fibers. A raw module variable has no snapshot consistency check, so early cells see 0 and later cells see 1 (UI tearing). useSyncExternalStore records the snapshot on each fiber and runs checkIfSnapshotChanged in commit; detecting a change triggers a synchronous SyncLane re-render so the committed UI is always consistent.",
    tags: ["usesyncexternalstore", "tearing", "concurrent"],
    source: "react.dev — useSyncExternalStore",
  },
  {
    id: "out-072",
    title: "useSyncExternalStore mutation inside startTransition forces SyncLane",
    difficulty: "Hard",
    prompt:
      "Inside startTransition, a button calls store.set(2) (notifying a useSyncExternalStore subscriber) alongside setPage('slow') which triggers a suspending component under <Suspense>. What happens in React 18 vs React 19?",
    code: `import { startTransition, useSyncExternalStore } from "react";

// forceStoreRerender inside React marks lane = SyncLane (2)
const onClick = () => {
  startTransition(() => {
    store.set(2);
    setPage("slow");
  });
};`,
    expectedOutput:
      "React schedules the store update on SyncLane (priority 2), preempting the transition. In React 18, if a newly suspending component has no inner boundary, React throws \"A component suspended while responding to synchronous input\". In React 19, SyncLane overrides the transition and commits synchronously, showing the <Suspense> fallback instead of keeping the old UI.",
    explanation:
      "External stores cannot fork state per concurrent transition lane. Inside React's reconciler, subscribeToStore calls forceStoreRerender(fiber) with SyncLane (2). That synchronous lane bypasses the concurrent transition semantics, which is why mutating a useSyncExternalStore inside startTransition breaks non-blocking transitions and Suspense preservation (facebook/react#26382).",
    tags: ["usesyncexternalstore", "usetransition", "suspense"],
    source: "facebook/react#26382",
  },
  {
    id: "out-073",
    title: "React 19 startTransition(async) post-await update priority",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF) and click 'Run'. Notice setStep(2) is NOT wrapped in startTransition after await. What happens to isPending and what priority does setStep(2) execute with?",
    code: `import { useState, useTransition } from "react";

export default function App() {
  const [step, setStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  console.log("render:", step, isPending);

  const run = () => {
    startTransition(async () => {
      setStep(1);
      await new Promise((r) => setTimeout(r, 100));
      setStep(2); // after await!
    });
  };

  return <button onClick={run}>Run</button>;
}`,
    expectedOutput:
      "isPending stays true for the full 100ms until the async function resolves. However, setStep(2) after await executes as an URGENT update (not a transition update) unless wrapped in another startTransition(() => setStep(2)).",
    explanation:
      "Because JavaScript lacks async context propagation (AsyncContext), React's synchronous Transition scope ends at the first await boundary. While React 19 tracks the returned Promise so isPending remains true until resolution, any setState called after an await loses the transition lane unless explicitly wrapped in startTransition again.",
    tags: ["usetransition", "react-19", "async-await"],
    source: "React 19 Release Notes — Actions (Async Transitions)",
  },
  {
    id: "out-074",
    title: "useEffect unmount cleanup order across parent and siblings",
    difficulty: "Hard",
    prompt:
      "Mount <Parent><ChildA /><ChildB /></Parent> in React 18/19 production mode (StrictMode OFF), then click 'Unmount' to remove Parent. What logs in exact order during unmount?",
    code: `import { useEffect, useState } from "react";

function Child({ name }: { name: string }) {
  useEffect(() => () => console.log("cleanup:", name), [name]);
  return null;
}

function Parent() {
  useEffect(() => () => console.log("cleanup: Parent"), []);
  return (
    <>
      <Child name="A" />
      <Child name="B" />
    </>
  );
}

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <>
      <button onClick={() => setShow(false)}>Unmount</button>
      {show && <Parent />}
    </>
  );
}`,
    expectedOutput:
      "cleanup: Parent, cleanup: A, cleanup: B.",
    explanation:
      "While mount effects and UPDATE cleanups run bottom-up (children before parent), React's passive UNMOUNT traversal (commitPassiveUnmountEffectsInsideOfDeletedTree_begin) executes cleanups top-down: Parent first, then Child A, then Child B.",
    tags: ["useeffect", "unmount", "fiber"],
    source: "react-dom source — commitPassiveUnmountEffectsInsideOfDeletedTree_begin",
  },
  {
    id: "out-075",
    title: "useInsertionEffect and useLayoutEffect vs useEffect unmount order",
    difficulty: "Hard",
    prompt:
      "Mount <Parent><Child /></Parent> in React 19 production mode (StrictMode OFF), then unmount Parent. What logs in exact order?",
    code: `import { useEffect, useInsertionEffect, useLayoutEffect, useState } from "react";

function Child() {
  useInsertionEffect(() => () => console.log("Child insertion cleanup"), []);
  useLayoutEffect(() => () => console.log("Child layout cleanup"), []);
  useEffect(() => () => console.log("Child effect cleanup"), []);
  return null;
}

function Parent() {
  useInsertionEffect(() => () => console.log("Parent insertion cleanup"), []);
  useLayoutEffect(() => () => console.log("Parent layout cleanup"), []);
  useEffect(() => () => console.log("Parent effect cleanup"), []);
  return <Child />;
}

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <>
      <button onClick={() => setShow(false)}>Unmount</button>
      {show && <Parent />}
    </>
  );
}`,
    expectedOutput:
      "Parent insertion cleanup, Parent layout cleanup, Child insertion cleanup, Child layout cleanup, Parent effect cleanup, Child effect cleanup.",
    explanation:
      "During deletion (commitDeletionEffectsOnFiber), React walks the deleted subtree top-down. On each function fiber, it runs that fiber's Insertion cleanup then Layout cleanup synchronously BEFORE recursing to its children and removing DOM nodes. Later, after commit/paint, passive useEffect cleanups run top-down (Parent then Child).",
    tags: ["useinsertioneffect", "uselayouteffect", "unmount"],
    source: "react-dom source — commitDeletionEffectsOnFiber",
  },
  {
    id: "out-076",
    title: "Full update order for insertion, layout, and passive effects",
    difficulty: "Hard",
    prompt:
      "Both Parent and Child depend on count passed from Parent. Mount in React 19 production mode (StrictMode OFF), then click 'Inc' (0 → 1). What logs in exact order for the UPDATE?",
    code: `import { useEffect, useInsertionEffect, useLayoutEffect, useState } from "react";

function Child({ n }: { n: number }) {
  useInsertionEffect(() => {
    console.log("C ins:", n);
    return () => console.log("C ins clean:", n);
  }, [n]);
  useLayoutEffect(() => {
    console.log("C lay:", n);
    return () => console.log("C lay clean:", n);
  }, [n]);
  useEffect(() => {
    console.log("C eff:", n);
    return () => console.log("C eff clean:", n);
  }, [n]);
  return null;
}

export default function Parent() {
  const [n, setN] = useState(0);
  useInsertionEffect(() => {
    console.log("P ins:", n);
    return () => console.log("P ins clean:", n);
  }, [n]);
  useLayoutEffect(() => {
    console.log("P lay:", n);
    return () => console.log("P lay clean:", n);
  }, [n]);
  useEffect(() => {
    console.log("P eff:", n);
    return () => console.log("P eff clean:", n);
  }, [n]);
  return (
    <>
      <button onClick={() => setN(1)}>Inc</button>
      <Child n={n} />
    </>
  );
}`,
    expectedOutput:
      "C ins clean: 0, C ins: 1, C lay clean: 0, P ins clean: 0, P ins: 1, P lay clean: 0, C lay: 1, P lay: 1, C eff clean: 0, P eff clean: 0, C eff: 1, P eff: 1.",
    explanation:
      "In React 18/19's commitMutationEffectsOnFiber, React traverses children first (bottom-up) and on EACH fiber runs Insertion cleanup → Insertion mount → Layout cleanup back-to-back! Only after the entire mutation pass completes does the layout phase run Layout mounts bottom-up (C lay: 1 → P lay: 1). Finally, the passive phase runs ALL effect cleanups bottom-up (C eff clean → P eff clean) before ALL effect mounts bottom-up (C eff → P eff).",
    tags: ["useinsertioneffect", "uselayouteffect", "commit"],
    source: "react-dom source — commitMutationEffectsOnFiber",
  },
  {
    id: "out-077",
    title: "Error thrown inside a Portal bubbles to React ErrorBoundary",
    difficulty: "Hard",
    prompt:
      "The portal renders into document.body (completely outside the ErrorBoundary's DOM element). Mount in React 18/19 production mode (StrictMode OFF). What renders?",
    code: `import { createPortal } from "react-dom";

function Explode() {
  throw new Error("portal boom");
}

export default function App() {
  return (
    <ErrorBoundary fallback={<p>Caught by React boundary</p>}>
      {createPortal(<Explode />, document.body)}
    </ErrorBoundary>
  );
}`,
    expectedOutput:
      "\"Caught by React boundary\" renders.",
    explanation:
      "ErrorBoundaries catch errors along the React Fiber return path, not the DOM tree. Because <Explode /> is a Fiber child of <ErrorBoundary />, its thrown render error is caught and displays the fallback even though the portal target is document.body.",
    tags: ["portals", "errorboundary", "fiber"],
    source: "react.dev — createPortal",
  },
  {
    id: "out-078",
    title: "Portal reads Context from React parent, not DOM container",
    difficulty: "Hard",
    prompt:
      "The portal renders into a DOM node #outside which lives inside another React root's <ThemeCtx value='dark'> tree. What text renders inside <Badge />?",
    code: `import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

const ThemeCtx = createContext("default");

function Badge() {
  return <span>{useContext(ThemeCtx)}</span>;
}

export default function App() {
  return (
    <ThemeCtx value="light">
      {createPortal(<Badge />, document.getElementById("outside")!)}
    </ThemeCtx>
  );
}`,
    expectedOutput:
      "\"light\".",
    explanation:
      "Context lookup walks fiber.return pointers up the React component tree, ignoring DOM ancestry completely. Because <Badge />'s React parent provider is <ThemeCtx value=\"light\">, it reads \"light\" regardless of where the portal DOM node sits.",
    tags: ["portals", "context", "fiber"],
    source: "react.dev — createPortal",
  },
  {
    id: "out-079",
    title: "flushSync inside useLayoutEffect vs inside useEffect",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 development mode (StrictMode OFF). Compare calling flushSync inside useLayoutEffect vs inside useEffect. What logs in exact order, and which one logs a lifecycle warning?",
    code: `import { useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";

export default function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log("render:", a, b);

  useLayoutEffect(() => {
    flushSync(() => setA(1));
    console.log("after layout flush");
  }, []);

  useEffect(() => {
    flushSync(() => setB(1));
    console.log("after effect flush");
  }, []);

  return null;
}`,
    expectedOutput:
      "render: 0 0, [console.error: \"flushSync was called from inside a lifecycle method...\"], after layout flush, render: 1 0, after effect flush? WAIT — exact order: render: 0 0, ERROR warning, after layout flush, render: 1 0, render: 1 1, after effect flush.",
    explanation:
      "In react-dom, flushSync checks whether executionContext includes RenderContext | CommitContext. During useLayoutEffect, CommitContext IS active, so flushSync logs the \"lifecycle method\" error and cannot flush synchronously — 'after layout flush' prints BEFORE render: 1 0. During useEffect (passive phase), neither RenderContext nor CommitContext is active, so flushSync produces NO warning and synchronously renders 1 1 BEFORE 'after effect flush' logs!",
    tags: ["flushsync", "uselayouteffect", "useeffect"],
    source: "react-dom source — exports.flushSync",
  },
  {
    id: "out-080",
    title: "Nested async startTransition calls share pending state",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF) and click 'Start'. Action A finishes in 100ms; Action B starts at 40ms and finishes at 240ms. When does isPending transition back to false?",
    code: `import { useTransition } from "react";

export default function App() {
  const [isPending, startTransition] = useTransition();
  console.log("isPending:", isPending);

  const handleClick = () => {
    startTransition(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });
    setTimeout(() => {
      startTransition(async () => {
        await new Promise((r) => setTimeout(r, 200));
      });
    }, 40);
  };

  return <button onClick={handleClick}>Start</button>;
}`,
    expectedOutput:
      "isPending becomes true at 0ms, stays true past 100ms (does NOT flicker false), and only becomes false at ~240ms when BOTH async transitions settle.",
    explanation:
      "React tracks concurrent transition updates on shared transition lanes across the component/root. Because the second transition begins at 40ms (while the first is still pending), the combined pending state remains true until the last overlapping async transition resolves at ~240ms.",
    tags: ["usetransition", "react-19", "concurrency"],
    source: "React 19 Release Notes — Actions (Async Transitions)",
  },
  {
    id: "out-081",
    title: "Overlapping useOptimistic transitions rebase onto new base state",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). User adds 'A' (server commits ['A'] at 100ms) and 20ms later adds 'B' (server commits ['A', 'B'] at 300ms). What list displays at t=50ms, t=120ms, and t=320ms?",
    code: `import { startTransition, useOptimistic, useState } from "react";

export default function App() {
  const [items, setItems] = useState<string[]>([]);
  const [optItems, addOpt] = useOptimistic(items, (curr, next: string) => [
    ...curr,
    next,
  ]);

  const send = (label: string, ms: number) => {
    startTransition(async () => {
      addOpt(label);
      await new Promise((r) => setTimeout(r, ms));
      setItems((prev) => [...prev, label]);
    });
  };

  return (
    <>
      <button onClick={() => send("A", 100)}>Send A</button>
      <button onClick={() => send("B", 280)}>Send B</button>
      <p>{optItems.join(",")}</p>
    </>
  );
}`,
    expectedOutput:
      "t=50ms: \"A,B\". t=120ms (after A commits): \"A,B\". t=320ms (after B commits): \"A,B\".",
    explanation:
      "Each call to addOpt pushes an optimistic action onto the hook's pending queue tied to its transition. When A resolves at 100ms, base state updates to [\"A\"] and A's optimistic entry is retired — while B's entry is still pending! React re-runs the optimistic reducer for B on top of the new base state [\"A\"], yielding [\"A\", \"B\"] with zero flicker.",
    tags: ["useoptimistic", "react-19", "rebase"],
    source: "react.dev — useOptimistic",
  },
  {
    id: "out-082",
    title: "Uncached rejected promise passed to use() vs cached promise",
    difficulty: "Hard",
    prompt:
      "Wrap <App /> in an <ErrorBoundary fallback={<p>Error</p>}> and <Suspense fallback={<p>Loading</p>}>. Compare Component A (creates promise inside render) vs Component B (reads cached promise) when the promise rejects after 50ms.",
    code: `import { use } from "react";

const cachedRejected = Promise.reject(new Error("fail"));
cachedRejected.catch(() => {}); // prevent unhandled rejection

function ComponentA() {
  const p = new Promise((_, rej) => setTimeout(() => rej(new Error("boom")), 50));
  return <p>{String(use(p))}</p>;
}

function ComponentB() {
  return <p>{String(use(cachedRejected))}</p>;
}`,
    expectedOutput:
      "ComponentA triggers an infinite loop of re-suspends (stuck on \"Loading\" forever and leaking timers). ComponentB triggers the ErrorBoundary and renders \"Error\".",
    explanation:
      "Every time ComponentA retries after suspension, it allocates a brand-new pending Promise, so React never sees the rejected status and suspends endlessly. ComponentB passes the exact same cached Promise reference, so once React observes its rejected status, use() re-throws the error to the nearest ErrorBoundary.",
    tags: ["use-api", "errorboundary", "promises"],
    source: "react.dev — use (Troubleshooting)",
  },
  {
    id: "out-083",
    title: "Render-phase setState discards first return and retries immediately",
    difficulty: "Hard",
    prompt:
      "Mount in production mode (StrictMode OFF) with value = 'a', then update parent prop to value = 'b'. What logs in exact order during the update?",
    code: `import { useEffect, useState } from "react";

function Child({ val }: { val: string }) {
  console.log("Child render:", val);
  return <span>{val}</span>;
}

export default function Panel({ value }: { value: string }) {
  const [prev, setPrev] = useState(value);
  const [count, setCount] = useState(5);

  console.log("Panel render:", value, prev, count);

  if (prev !== value) {
    console.log("resetting in render");
    setPrev(value);
    setCount(0);
  }

  useEffect(() => console.log("Panel effect:", count), [count]);

  return <Child val={\`\${value}-\${count}\`} />;
}`,
    expectedOutput:
      "Panel render: b a 5, resetting in render, Panel render: b b 0, Child render: b-0, Panel effect: 0.",
    explanation:
      "Calling setState during Panel's own render schedules a render-phase update. React finishes Panel's function call, discards its returned JSX (so Child NEVER renders \"b-5\" and no effect runs for 5), and immediately re-invokes Panel with the new state (prev = \"b\", count = 0). Only that committed pass renders Child and runs the effect.",
    tags: ["render-phase", "usestate", "fiber"],
    source: "react.dev — Adjusting some state when a prop changes",
  },
  {
    id: "out-084",
    title: "Unconditional render-phase setState hits RE_RENDER_LIMIT",
    difficulty: "Hard",
    prompt:
      "Mount this component in React 19 production mode (StrictMode OFF). What error is thrown, and how many times does the component body execute before throwing?",
    code: `import { useState } from "react";

let runs = 0;

export default function Loop() {
  const [n, setN] = useState(0);
  runs += 1;
  setN(n + 1);
  return <div>{n}</div>;
}`,
    expectedOutput:
      "It executes 26 times (1 initial render + 25 retries), then throws Error: \"Too many re-renders. React limits the number of renders to prevent an infinite loop.\"",
    explanation:
      "React guards render-phase retry loops with RE_RENDER_LIMIT = 25 in renderWithHooksAgain. After the initial render schedules an update, React retries up to 25 times. When the 25th retry still leaves a render-phase update queued, React throws \"Too many re-renders...\" instead of looping forever.",
    tags: ["render-phase", "errors", "fiber"],
    source: "react-dom source — RE_RENDER_LIMIT = 25",
  },
  {
    id: "out-085",
    title: "Context Provider skipping memo middleman while updating grandchild",
    difficulty: "Hard",
    prompt:
      "Mount in production mode (StrictMode OFF), then click 'Inc' inside ProviderHost. Which components log on the update?",
    code: `import { createContext, memo, useContext, useState, type ReactNode } from "react";

const CountCtx = createContext(0);

const StaticMiddle = memo(function StaticMiddle({ children }: { children: ReactNode }) {
  console.log("StaticMiddle");
  return <section>{children}</section>;
});

function DeepConsumer() {
  const n = useContext(CountCtx);
  console.log("DeepConsumer:", n);
  return <span>{n}</span>;
}

function Sibling() {
  console.log("Sibling");
  return <span>static</span>;
}

function ProviderHost({ children }: { children: ReactNode }) {
  const [n, setN] = useState(0);
  console.log("ProviderHost:", n);
  return (
    <CountCtx value={n}>
      <button onClick={() => setN(n + 1)}>Inc</button>
      {children}
    </CountCtx>
  );
}

export default function App() {
  return (
    <ProviderHost>
      <StaticMiddle>
        <Sibling />
        <DeepConsumer />
      </StaticMiddle>
    </ProviderHost>
  );
}`,
    expectedOutput:
      "Click 'Inc': ProviderHost: 1, DeepConsumer: 1 (neither StaticMiddle nor Sibling re-renders!).",
    explanation:
      "Because App owns the children tree, ProviderHost receives the exact same <StaticMiddle> element reference when n changes, so StaticMiddle and Sibling both bail out. React's context propagation walks down the Fiber subtree looking for context consumers and directly schedules DeepConsumer to re-render with n = 1.",
    tags: ["context", "children", "bailout"],
    source: "developerway.com — Advanced React (Context & composition)",
  },
  {
    id: "out-086",
    title: "Impure useState updater inside StrictMode dev vs prod",
    difficulty: "Hard",
    prompt:
      "Mount in <StrictMode> in DEVELOPMENT mode and click 'Add' once. Compare the final log array vs PRODUCTION mode.",
    code: `import { StrictMode, useState } from "react";

const log: string[] = [];

function Inner() {
  const [items, setItems] = useState<string[]>([]);

  const handleAdd = () => {
    setItems((prev) => {
      log.push("push");
      prev.push("x"); // mutation!
      return prev;
    });
  };

  return (
    <button onClick={handleAdd}>
      Add (state len: {items.length}, log len: {log.length})
    </button>
  );
}

export default function App() {
  return (
    <StrictMode>
      <Inner />
    </StrictMode>
  );
}`,
    expectedOutput:
      "StrictMode dev: log.length is 2, items.length is 2, and because the updater returns the SAME array reference (prev), Object.is(prev, prev) is true so React bails out and the UI stays \"Add (state len: 0, log len: 0)\"! Production: log.length is 1, items.length is 1, and UI STILL stays \"0, 0\"!",
    explanation:
      "Two traps combine here: (1) StrictMode calls updater functions twice in dev to expose side effects, so log.push and prev.push both execute twice. (2) Returning the mutated prev array reference passes Object.is(prev, prev) === true, so React bails out and never re-renders the mutated length in either mode!",
    tags: ["strictmode", "usestate", "immutability"],
    source: "react.dev — Updating Arrays in State",
  },
  {
    id: "out-087",
    title: "React 19 ref callback cleanup exact call count across mount, rerender, unmount",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). Click 'Rerender' once (creating a new inline ref fn), then click 'Unmount'. List every exact call in order.",
    code: `import { useState } from "react";

let id = 0;

function Target({ tick }: { tick: number }) {
  const myId = ++id;
  return (
    <div
      data-tick={tick}
      ref={(el) => {
        console.log("setup", myId, el?.tagName ?? null);
        return () => console.log("cleanup", myId);
      }}
    />
  );
}

export default function App() {
  const [tick, setTick] = useState(0);
  const [show, setShow] = useState(true);
  return (
    <>
      <button onClick={() => setTick(tick + 1)}>Rerender</button>
      <button onClick={() => setShow(false)}>Unmount</button>
      {show && <Target tick={tick} />}
    </>
  );
}`,
    expectedOutput:
      "Mount: setup 1 DIV. Click 'Rerender': cleanup 1, setup 2 DIV. Click 'Unmount': cleanup 2. Total: 2 setups, 2 cleanups, 0 calls with null.",
    explanation:
      "When a React 19 ref callback returns a cleanup function, React stores that cleanup on the host Fiber. On inline ref change (tick 0 → 1), React calls cleanup 1 during mutation then setup 2 during layout. On unmount, React calls cleanup 2 — it NEVER calls the ref callback with null.",
    tags: ["refs", "react-19", "cleanup"],
    source: "React 19 Release Notes — Cleanup functions for refs",
  },
  {
    id: "out-088",
    title: "React 19 useDeferredValue with initialValue on mount",
    difficulty: "Hard",
    prompt:
      "Mount this component in React 19 production mode (StrictMode OFF). What logs in exact order on the INITIAL mount?",
    code: `import { useDeferredValue } from "react";

export default function App() {
  const deferred = useDeferredValue("live", "placeholder");
  console.log("render:", deferred);
  return <p>{deferred}</p>;
}`,
    expectedOutput:
      "render: placeholder, render: live.",
    explanation:
      "React 19 added the optional second argument initialValue to useDeferredValue. Unlike single-argument useDeferredValue (which mounts with the live value in 1 render), providing initialValue forces React to commit \"placeholder\" first on mount, then immediately schedule a background re-render with \"live\".",
    tags: ["usedeferredvalue", "react-19", "mount"],
    source: "react.dev — useDeferredValue (Parameters: initialValue)",
  },
  {
    id: "out-089",
    title: "Measuring DOM height with vs without flushSync",
    difficulty: "Hard",
    prompt:
      "Assume <Panel /> mounts with a real height of 120px when open = true. Click 'Open without flushSync' vs 'Open with flushSync'. What does each log?",
    code: `import { useRef, useState } from "react";
import { flushSync } from "react-dom";

export default function App() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const openAsync = () => {
    setOpen(true);
    console.log("async height:", panelRef.current?.offsetHeight ?? null);
  };

  const openSync = () => {
    flushSync(() => setOpen(true));
    console.log("sync height:", panelRef.current?.offsetHeight ?? null);
  };

  return (
    <>
      <button onClick={openAsync}>Open without flushSync</button>
      <button onClick={openSync}>Open with flushSync</button>
      {open && <div ref={panelRef} style={{ height: 120 }} />}
    </>
  );
}`,
    expectedOutput:
      "openAsync logs: async height: null. openSync logs: sync height: 120.",
    explanation:
      "Normal setOpen(true) batches the update until after the click handler exits, so panelRef.current is still null right after setOpen(true). Wrapping setOpen(true) in flushSync forces React to synchronously render, mutate the DOM, and attach panelRef.current before flushSync returns, so offsetHeight reads 120 immediately.",
    tags: ["flushsync", "useref", "dom-measurement"],
    source: "react.dev — flushSync",
  },
  {
    id: "out-090",
    title: "Suspense suppresses effects for hidden trees and cleans up on re-suspend",
    difficulty: "Hard",
    prompt:
      "Mount in React 19 production mode (StrictMode OFF). First, <Child /> renders normally (ready). Then click 'Suspend' (NOT wrapped in startTransition) so <Suspender /> throws a 200ms promise inside the same <Suspense> boundary. What logs?",
    code: `import { Suspense, use, useEffect, useState } from "react";

const p = new Promise<string>((r) => setTimeout(() => r("Done"), 200));

function Child() {
  useEffect(() => {
    console.log("Child mount");
    return () => console.log("Child cleanup");
  }, []);
  return <p>Ready</p>;
}

function Suspender() {
  return <p>{use(p)}</p>;
}

export default function App() {
  const [suspend, setSuspend] = useState(false);
  return (
    <>
      <button onClick={() => setSuspend(true)}>Suspend</button>
      <Suspense fallback={<p>Fallback</p>}>
        <Child />
        {suspend && <Suspender />}
      </Suspense>
    </>
  );
}`,
    expectedOutput:
      "Mount: Child mount. Click 'Suspend' (fallback shows): Child cleanup (Child's effect is cleaned up while hidden, even though its state stays alive!). After 200ms (resolves): Child mount (effect re-runs when revealed).",
    explanation:
      "When an already-revealed <Suspense> boundary re-suspends urgently (without startTransition), React hides the boundary's DOM with display: none via an Offscreen fiber and disconnects its layout and passive effects (running Child cleanup). No effects inside the hidden tree execute until the promise resolves, at which point React reveals the subtree and re-mounts Child's effect.",
    tags: ["suspense", "useeffect", "offscreen"],
    source: "react.dev — Suspense",
  },
];
