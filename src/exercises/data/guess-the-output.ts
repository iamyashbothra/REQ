import type { ExerciseQuestion } from "../types";

export const guessOutputQuestions: ExerciseQuestion[] = [
  // -------- Guess the Output - Easy (30) --------
  {
    id: "output-001",
    title: "Two direct state updates",
    difficulty: "Easy",
    prompt:
      "Assuming count starts at 0, after addTwice runs once, what does the UI show and what does the console log?",
    code: `function addTwice() {\n  setCount(count + 1);\n  setCount(count + 1);\n  console.log(count);\n}`,
    expectedOutput:
      "UI shows 1; console logs 0.",
    explanation:
      "Both setState calls read the same count snapshot (0) from the current render, so both queue the replacement value 1. React renders 1. The console reads the same snapshot, so it logs 0.",
  },
  {
    id: "output-002",
    title: "Queued functional updaters",
    difficulty: "Easy",
    prompt:
      "Starting from count = 0, what is the next rendered count, and what does the immediate console.log print?",
    code: `setCount((current) => current + 1);\nsetCount((current) => current + 1);\nconsole.log(count);`,
    expectedOutput:
      "Next render shows 2; console logs 0.",
    explanation:
      "Functional updaters are applied in sequence to the queued state (0 -> 1 -> 2). The console.log reads count from the current render snapshot, which is still 0.",
  },
  {
    id: "output-003",
    title: "A conditional zero",
    difficulty: "Easy",
    prompt:
      "If total is 0, what visible content does this expression produce?",
    code: `{total && <p>{total} items</p>}`,
    expectedOutput:
      "It renders the text 0.",
    explanation:
      "0 is falsy but React still renders the number 0 as the result of the && expression. To render nothing for zero, use total > 0 && <p>...</p>.",
  },
  {
    id: "output-004",
    title: "An arrow function with a block body",
    difficulty: "Easy",
    prompt:
      "Why are no list items rendered by this map?",
    code: `items.map((item) => {\n  <li key={item.id}>{item.name}</li>;\n})`,
    expectedOutput:
      "Nothing is rendered; each callback returns undefined.",
    explanation:
      "A function body wrapped in braces needs an explicit return. Without it each callback returns undefined, so React renders nothing for those entries.",
  },
  {
    id: "output-005",
    title: "var in a setTimeout loop",
    difficulty: "Easy",
    prompt:
      "What is logged after the timers fire?",
    code: `for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 100);\n}`,
    expectedOutput:
      "3, 3, 3",
    explanation:
      "var is function-scoped, so all three closures share the same i. By the time the timers fire, the loop has finished and i is 3.",
  },
  {
    id: "output-006",
    title: "let in a setTimeout loop",
    difficulty: "Easy",
    prompt:
      "What is logged after the timers fire?",
    code: `for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 100);\n}`,
    expectedOutput:
      "0, 1, 2",
    explanation:
      "let is block-scoped, so each iteration gets its own i binding. Each closure captures the value of i for that iteration.",
  },
  {
    id: "output-007",
    title: "setTimeout versus synchronous code",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs?",
    code: `console.log("a");\nsetTimeout(() => console.log("b"), 0);\nconsole.log("c");`,
    expectedOutput:
      "a, c, b",
    explanation:
      "Synchronous code runs first (a, c). The setTimeout callback is a macrotask and runs only after the current call stack and microtasks are empty.",
  },
  {
    id: "output-008",
    title: "Promise microtask versus setTimeout",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs?",
    code: `console.log("a");\nPromise.resolve().then(() => console.log("b"));\nconsole.log("c");`,
    expectedOutput:
      "a, c, b",
    explanation:
      "Promise callbacks are microtasks, which run after the current synchronous task but before macrotasks such as setTimeout.",
  },
  {
    id: "output-009",
    title: "async function ordering",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs?",
    code: `async function demo() {\n  console.log("b");\n  await Promise.resolve();\n  console.log("c");\n}\nconsole.log("a");\ndemo();\nconsole.log("d");`,
    expectedOutput:
      "a, b, d, c",
    explanation:
      "The async body runs synchronously until the first await (prints b). The awaited promise yields to the event loop, so d prints next, and c prints when the microtask resumes.",
  },
  {
    id: "output-010",
    title: "Array reference equality",
    difficulty: "Easy",
    prompt:
      "What does this log?",
    code: `console.log([] === []);`,
    expectedOutput:
      "false",
    explanation:
      "Arrays are compared by reference. Two distinct array literals are never strictly equal, even with identical contents.",
  },
  {
    id: "output-011",
    title: "Object reference aliasing",
    difficulty: "Easy",
    prompt:
      "What is user.a after the mutation?",
    code: `const user = { a: 1 };\nconst copy = user;\ncopy.a = 2;\nconsole.log(user.a);`,
    expectedOutput:
      "2",
    explanation:
      "copy and user reference the same object, so mutating copy mutates user too.",
  },
  {
    id: "output-012",
    title: "Component rendering order",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs when App first renders?",
    code: `function Parent() {\n  console.log("parent");\n  return <Child />;\n}\nfunction Child() {\n  console.log("child");\n  return null;\n}`,
    expectedOutput:
      "parent, child",
    explanation:
      "React renders a parent component before descending into its children, so the parent log runs first.",
  },
  {
    id: "output-013",
    title: "useEffect runs after render",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs on first render?",
    code: `function Comp() {\n  console.log("render");\n  useEffect(() => console.log("effect"), []);\n  return null;\n}`,
    expectedOutput:
      "render, effect",
    explanation:
      "Effects run after the commit/paint phase, not during render.",
  },
  {
    id: "output-014",
    title: "useRef does not trigger re-renders",
    difficulty: "Easy",
    prompt:
      "The counter ref is incremented on each click. What does the paragraph show after two clicks?",
    code: `const counter = useRef(0);\nreturn <>\n  <button onClick={() => { counter.current += 1; }}>\n  <p>{counter.current}</p>\n</>;`,
    expectedOutput:
      "It shows 0 after both clicks (the value read during render never changes).",
    explanation:
      "Mutating ref.current does not trigger a re-render, so the displayed value stays at its initial render-time value.",
  },
  {
    id: "output-015",
    title: "Event propagation stopped",
    difficulty: "Easy",
    prompt:
      "What is logged when the inner button is clicked?",
    code: `<button onClick={() => console.log("outer")}>\n  <span onClick={(e) => { e.stopPropagation(); console.log("inner"); }}>x</span>\n</button>`,
    expectedOutput:
      "inner",
    explanation:
      "stopPropagation() prevents the event from bubbling to the outer button, so only the inner handler runs.",
  },
  {
    id: "output-016",
    title: "False conditional renders nothing",
    difficulty: "Easy",
    prompt:
      "What renders when show is false?",
    code: `{show && <p>Hello</p>}`,
    expectedOutput:
      "Nothing.",
    explanation:
      "false && <p>...</p> evaluates to false, which React renders as nothing.",
  },
  {
    id: "output-017",
    title: "Lazy initializer runs once",
    difficulty: "Easy",
    prompt:
      "How many times does init log during the component's life if it never re-renders?",
    code: `const [state, setState] = useState(() => { console.log("init"); return 0; });`,
    expectedOutput:
      "Once.",
    explanation:
      "The lazy initializer function runs only during the initial render.",
  },
  {
    id: "output-018",
    title: "Setting state to the same value",
    difficulty: "Easy",
    prompt:
      "Does the component re-render when setCount(count) is called with the current value?",
    code: `setCount(count);`,
    expectedOutput:
      "No.",
    explanation:
      "React bails out of re-rendering when the new state is Object.is-equal to the current state.",
  },
  {
    id: "output-019",
    title: "Strict Mode double-mounts effects in development",
    difficulty: "Easy",
    prompt:
      "How many times does the effect log on mount when wrapped in <React.StrictMode> in development?",
    code: `useEffect(() => console.log("effect"), []);`,
    expectedOutput:
      "Twice.",
    explanation:
      "React 19 Strict Mode in development intentionally mounts, unmounts, and remounts components to surface effect cleanup bugs, so the effect runs twice.",
  },
  {
    id: "output-020",
    title: "defaultValue versus value",
    difficulty: "Easy",
    prompt:
      "What does the input display after setValue(\"b\") if it was rendered with defaultValue=\"a\"?",
    code: `<input defaultValue="a" value={value} onChange={...} />`,
    expectedOutput:
      "b (the controlled value).",
    explanation:
      "defaultValue only seeds an uncontrolled input. Once value is supplied, the input is controlled and displays value.",
  },
  {
    id: "output-021",
    title: "Children are rendered where placed",
    difficulty: "Easy",
    prompt:
      "What renders inside Wrapper?",
    code: `<Wrapper><p>Hi</p></Wrapper>\nfunction Wrapper({ children }) { return <div>{children}</div>; }`,
    expectedOutput:
      "Hi",
    explanation:
      "children is rendered wherever the component includes {children} in its JSX.",
  },
  {
    id: "output-022",
    title: "Boolean attribute",
    difficulty: "Easy",
    prompt:
      "Is the button disabled?",
    code: `<button disabled={false}>Click</button>`,
    expectedOutput:
      "No.",
    explanation:
      "disabled={false} means the attribute is not applied, so the button is enabled.",
  },
  {
    id: "output-023",
    title: "Null conditional",
    difficulty: "Easy",
    prompt:
      "What renders when user is null?",
    code: `{user && <p>{user.name}</p>}`,
    expectedOutput:
      "Nothing.",
    explanation:
      "null && <p>...</p> evaluates to null, which React renders as nothing.",
  },
  {
    id: "output-024",
    title: "setState batching in an event handler",
    difficulty: "Easy",
    prompt:
      "Starting from 0, what does the UI show after the click handler runs?",
    code: `setCount(count + 1);\nsetCount(count + 1);`,
    expectedOutput:
      "1",
    explanation:
      "Both calls read the same snapshot (0) and queue the replacement value 1, so the UI shows 1. (Use functional updaters to increment by 2.)",
  },
  {
    id: "output-025",
    title: "useEffect cleanup on unmount",
    difficulty: "Easy",
    prompt:
      "What is logged when the component unmounts?",
    code: `useEffect(() => {\n  return () => console.log("cleanup");\n}, []);`,
    expectedOutput:
      "cleanup",
    explanation:
      "The cleanup function runs when the component unmounts or before the effect re-runs.",
  },
  {
    id: "output-026",
    title: "Promise.then chaining order",
    difficulty: "Easy",
    prompt:
      "What is the order of the logs?",
    code: `Promise.resolve().then(() => console.log("first")).then(() => console.log("second"));\nconsole.log("sync");`,
    expectedOutput:
      "sync, first, second",
    explanation:
      "Synchronous code runs first, then the chained then callbacks run as microtasks in order.",
  },
  {
    id: "output-027",
    title: "useEffect with no dependency array",
    difficulty: "Easy",
    prompt:
      "How many times does the effect log if the component renders three times?",
    code: `useEffect(() => console.log("effect"));`,
    expectedOutput:
      "Three times.",
    explanation:
      "An effect with no dependency list runs after every commit.",
  },
  {
    id: "output-028",
    title: "Array filter creates a new array",
    difficulty: "Easy",
    prompt:
      "What is items.length after filter?",
    code: `const items = [1, 2, 3];\nitems.filter(x => x > 1);\nconsole.log(items.length);`,
    expectedOutput:
      "3",
    explanation:
      "filter does not mutate the original array; it returns a new array.",
  },
  {
    id: "output-029",
    title: "Object spread creates a new reference",
    difficulty: "Easy",
    prompt:
      "Are original and copy the same object?",
    code: `const original = { a: 1 };\nconst copy = { ...original };\nconsole.log(original === copy);`,
    expectedOutput:
      "false",
    explanation:
      "Spread creates a shallow copy with a different reference.",
  },
  {
    id: "output-030",
    title: "Undefined conditional renders nothing",
    difficulty: "Easy",
    prompt:
      "What renders when ready is undefined?",
    code: `{ready && <p>Ready</p>}`,
    expectedOutput:
      "Nothing.",
    explanation:
      "undefined && <p>...</p> evaluates to undefined, which React renders as nothing.",
  },

  // -------- Guess the Output - Medium (30) --------
  {
    id: "output-031",
    title: "Three functional updaters then a snapshot read",
    difficulty: "Medium",
    prompt:
      "Starting from 0, what is the next rendered count, and what does console.log(count) print immediately?",
    code: `setCount((c) => c + 1);\nsetCount((c) => c + 1);\nsetCount((c) => c + 1);\nconsole.log(count);`,
    expectedOutput:
      "Next render shows 3; console logs 0.",
    explanation:
      "The three updaters chain (0 -> 1 -> 2 -> 3). The immediate log reads the current render's snapshot, 0.",
  },
  {
    id: "output-032",
    title: "Effect re-runs on dependency change",
    difficulty: "Medium",
    prompt:
      "How many times does the effect log if query changes from \"a\" to \"b\" after mount?",
    code: `useEffect(() => console.log(query), [query]);`,
    expectedOutput:
      "Twice: \"a\" on mount, then \"b\" after the change.",
    explanation:
      "The effect runs on mount with the initial query and again whenever query changes.",
  },
  {
    id: "output-033",
    title: "Microtask before macrotask",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs?",
    code: `setTimeout(() => console.log("timeout"), 0);\nPromise.resolve().then(() => console.log("promise"));`,
    expectedOutput:
      "promise, timeout",
    explanation:
      "Microtasks (promise callbacks) run before the next macrotask (setTimeout callback).",
  },
  {
    id: "output-034",
    title: "async/await with setTimeout",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs?",
    code: `async function demo() {\n  console.log("a");\n  await new Promise(r => setTimeout(r, 0));\n  console.log("b");\n}\ndemo();\nconsole.log("c");`,
    expectedOutput:
      "a, c, b",
    explanation:
      "The async body prints a synchronously, then yields at await. c prints synchronously after demo() returns, and b prints after the timer resolves the promise.",
  },
  {
    id: "output-035",
    title: "Stale closure in a delayed handler",
    difficulty: "Medium",
    prompt:
      "What does the alert show one second after clicking, if text was \"first\" at click time and changes to \"second\" before the timer fires?",
    code: `setTimeout(() => alert(text), 1000);`,
    expectedOutput:
      "first",
    explanation:
      "The closure captures the render snapshot where text was \"first\"; it does not see later updates.",
  },
  {
    id: "output-036",
    title: "useRef always reads the latest value",
    difficulty: "Medium",
    prompt:
      "After two clicks, what does the alert show if the handler reads ref.current at click time?",
    code: `const ref = useRef(0);\n<button onClick={() => { ref.current += 1; alert(ref.current); }}>`,
    expectedOutput:
      "1 on the first click, 2 on the second.",
    explanation:
      "ref.current is mutated directly and read immediately, so each click sees the latest value.",
  },
  {
    id: "output-037",
    title: "Missing useMemo dependency",
    difficulty: "Medium",
    prompt:
      "If filterText changes from \"a\" to \"b\", does the memoized value recompute?",
    code: `const visible = useMemo(() => items.filter(i => i.name.includes(filterText)), [items]);`,
    expectedOutput:
      "No.",
    explanation:
      "filterText is read inside the memo but omitted from the dependency array, so the memo returns the stale result.",
  },
  {
    id: "output-038",
    title: "useCallback identity and memoized child",
    difficulty: "Medium",
    prompt:
      "Does the memoized child re-render when the parent re-renders?",
    code: `<Child onClick={() => handleClick(id)} />`,
    expectedOutput:
      "Yes.",
    explanation:
      "The inline arrow is a new function reference every render, so React.memo sees a changed prop and re-renders the child.",
  },
  {
    id: "output-039",
    title: "Context value change re-renders consumers",
    difficulty: "Medium",
    prompt:
      "Does every component consuming this context re-render when the provider value changes?",
    code: `<Ctx.Provider value={{ user, setUser }}>{children}</Ctx.Provider>`,
    expectedOutput:
      "Yes, all consumers re-render.",
    explanation:
      "Context consumers re-render whenever the provider value reference changes, regardless of which field they use.",
  },
  {
    id: "output-040",
    title: "Index keys scramble local state",
    difficulty: "Medium",
    prompt:
      "After sorting the list, does typed text stay with the same item when keys are array indices?",
    code: `items.map((item, index) => <input key={index} defaultValue={item.text} />)`,
    expectedOutput:
      "No; text appears to jump between items.",
    explanation:
      "React associates state with keys. Index keys change meaning when the list reorders, so input state moves with the position rather than the item.",
  },
  {
    id: "output-041",
    title: "Conditional zero with ternary",
    difficulty: "Medium",
    prompt:
      "What renders when total is 0?",
    code: `{total > 0 ? <p>{total} items</p> : null}`,
    expectedOutput:
      "Nothing.",
    explanation:
      "The condition is false for zero, so the ternary evaluates to null, which renders nothing.",
  },
  {
    id: "output-042",
    title: "Event bubbling without stopPropagation",
    difficulty: "Medium",
    prompt:
      "What is logged, in order, when the inner button is clicked?",
    code: `<div onClick={() => console.log("outer")}>\n  <button onClick={() => console.log("inner")}>x</button>\n</div>`,
    expectedOutput:
      "inner, outer",
    explanation:
      "The inner handler runs first, then the event bubbles up to the outer handler.",
  },
  {
    id: "output-043",
    title: "Lazy initializer reads a prop once",
    difficulty: "Medium",
    prompt:
      "Does the state update when the seed prop changes?",
    code: `const [value, setValue] = useState(() => props.seed);`,
    expectedOutput:
      "No.",
    explanation:
      "The lazy initializer runs only on the initial render; later prop changes are ignored unless synced with an effect.",
  },
  {
    id: "output-044",
    title: "Promise.all timing",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs?",
    code: `Promise.all([delay(100).then(() => console.log("a")), delay(10).then(() => console.log("b"))]);\nconsole.log("sync");`,
    expectedOutput:
      "sync, b, a",
    explanation:
      "Synchronous code runs first. Both promises run concurrently; b resolves after 10ms and a after 100ms, so their logs appear in that order.",
  },
  {
    id: "output-045",
    title: "Sequential awaits are additive",
    difficulty: "Medium",
    prompt:
      "Approximately how long before \"done\" logs?",
    code: `await delay(100);\nawait delay(100);\nconsole.log("done");`,
    expectedOutput:
      "About 200ms.",
    explanation:
      "Sequential awaits wait one after another, so the delays add up.",
  },
  {
    id: "output-046",
    title: "Multiple microtasks in order",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs?",
    code: `Promise.resolve().then(() => console.log("a"));\nPromise.resolve().then(() => console.log("b"));\nconsole.log("sync");`,
    expectedOutput:
      "sync, a, b",
    explanation:
      "Synchronous code runs first, then queued microtasks run in FIFO order.",
  },
  {
    id: "output-047",
    title: "async function returns a promise",
    difficulty: "Medium",
    prompt:
      "What does demo() return?",
    code: `async function demo() { return 5; }`,
    expectedOutput:
      "A promise that resolves to 5.",
    explanation:
      "An async function always returns a promise; returning a value resolves that promise with the value.",
  },
  {
    id: "output-048",
    title: "Effect cleanup then re-run order",
    difficulty: "Medium",
    prompt:
      "If query changes from \"a\" to \"b\", what is the order of logs?",
    code: `useEffect(() => {\n  console.log("setup", query);\n  return () => console.log("cleanup", query);\n}, [query]);`,
    expectedOutput:
      "setup a, cleanup a, setup b",
    explanation:
      "On dependency change, React runs the previous effect's cleanup, then the new setup.",
  },
  {
    id: "output-049",
    title: "Strict Mode double effect invocation",
    difficulty: "Medium",
    prompt:
      "How many setup/cleanup pairs occur on mount and unmount in development Strict Mode?",
    code: `useEffect(() => {\n  console.log("setup");\n  return () => console.log("cleanup");\n}, []);`,
    expectedOutput:
      "setup, setup, cleanup, setup, cleanup, cleanup",
    explanation:
      "Strict Mode mounts (setup), unmounts (cleanup), remounts (setup), then on final unmount runs cleanup twice total across the two mounts.",
  },
  {
    id: "output-050",
    title: "useLayoutEffect runs before useEffect",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs after commit?",
    code: `useLayoutEffect(() => console.log("layout"));\nuseEffect(() => console.log("effect"));`,
    expectedOutput:
      "layout, effect",
    explanation:
      "useLayoutEffect runs synchronously after DOM mutations but before paint; useEffect runs after paint.",
  },
  {
    id: "output-051",
    title: "Object dependency recreated every render",
    difficulty: "Medium",
    prompt:
      "Does the effect run once or on every render?",
    code: `useEffect(() => console.log("run"), [{ a: 1 }]);`,
    expectedOutput:
      "On every render.",
    explanation:
      "The inline object is a new reference each render, so the dependency check fails and the effect re-runs.",
  },
  {
    id: "output-052",
    title: "map does not mutate",
    difficulty: "Medium",
    prompt:
      "What is items after map?",
    code: `const items = [1, 2, 3];\nitems.map(x => x * 2);\nconsole.log(items);`,
    expectedOutput:
      "[1, 2, 3]",
    explanation:
      "map returns a new array and leaves the original unchanged.",
  },
  {
    id: "output-053",
    title: "const versus let reassignment",
    difficulty: "Medium",
    prompt:
      "What does the second log print?",
    code: `let x = 1;\nx = 2;\nconsole.log(x);`,
    expectedOutput:
      "2",
    explanation:
      "let allows reassignment; const would throw.",
  },
  {
    id: "output-054",
    title: "Nullish coalescing",
    difficulty: "Medium",
    prompt:
      "What is logged?",
    code: `const value = 0;\nconsole.log(value ?? "default");`,
    expectedOutput:
      "0",
    explanation:
      "?? only falls back for null or undefined, not for falsy values like 0.",
  },
  {
    id: "output-055",
    title: "Optional chaining",
    difficulty: "Medium",
    prompt:
      "What is logged?",
    code: `const user = null;\nconsole.log(user?.name);`,
    expectedOutput:
      "undefined",
    explanation:
      "?. short-circuits and returns undefined when the left side is null or undefined.",
  },
  {
    id: "output-056",
    title: "React 19 automatic batching outside handlers",
    difficulty: "Medium",
    prompt:
      "Starting from 0, how many renders occur after these two updates inside a setTimeout?",
    code: `setTimeout(() => { setCount(c => c + 1); setCount(c => c + 1); }, 0);`,
    expectedOutput:
      "One render; the UI shows 2.",
    explanation:
      "React 19 automatically batches state updates even outside event handlers, so both updates are flushed in a single render.",
  },
  {
    id: "output-057",
    title: "useRef persists across renders",
    difficulty: "Medium",
    prompt:
      "What does ref.current equal after three renders if it starts at 0 and increments by 1 during each render?",
    code: `const ref = useRef(0);\nref.current += 1;`,
    expectedOutput:
      "3 after the third render.",
    explanation:
      "Refs persist for the lifetime of the component and accumulate across renders.",
  },
  {
    id: "output-058",
    title: "Conditional rendering a null component variable",
    difficulty: "Medium",
    prompt:
      "What renders when Panel is null?",
    code: `{Panel && <Panel />}`,
    expectedOutput:
      "Nothing.",
    explanation:
      "null && <Panel /> evaluates to null and renders nothing.",
  },
  {
    id: "output-059",
    title: "Promise microtask inside an event handler",
    difficulty: "Medium",
    prompt:
      "What is the order of the logs after the click?",
    code: `onClick={() => {\n  console.log("click");\n  Promise.resolve().then(() => console.log("micro"));\n}}`,
    expectedOutput:
      "click, micro",
    explanation:
      "The handler runs synchronously, then the queued microtask runs before the browser paints.",
  },
  {
    id: "output-060",
    title: "setState functional updater receives latest queued state",
    difficulty: "Medium",
    prompt:
      "Starting from 5, what is the result of setCount((c) => c - 1); setCount((c) => c - 1);?",
    expectedOutput:
      "3.",
    explanation:
      "The updaters chain against the latest queued state: 5 -> 4 -> 3.",
  },

  // -------- Guess the Output - Hard (30) --------
  {
    id: "output-061",
    title: "Mixed direct and functional updates",
    difficulty: "Hard",
    prompt:
      "Starting from 0, what does the UI show after setCount(count + 1); setCount((c) => c + 1); setCount((c) => c + 1);?",
    code: `setCount(count + 1);\nsetCount((c) => c + 1);\nsetCount((c) => c + 1);`,
    expectedOutput:
      "3.",
    explanation:
      "The direct update queues the snapshot-based value 1. The two functional updaters then apply to the latest queued state (1 -> 2 -> 3).",
  },
  {
    id: "output-062",
    title: "Timer cleanup on dependency change",
    difficulty: "Hard",
    prompt:
      "If query changes while a 5-second timer is pending, does the old timer still call setResults?",
    code: `useEffect(() => {\n  const id = setTimeout(() => setResults(fetch(query)), 5000);\n  return () => clearTimeout(id);\n}, [query]);`,
    expectedOutput:
      "No; cleanup clears the old timer when query changes.",
    explanation:
      "React runs the cleanup (clearTimeout) before starting the new effect, so the superseded timer never fires.",
  },
  {
    id: "output-063",
    title: "Async setState after unmount is guarded",
    difficulty: "Hard",
    prompt:
      "Does setData run after unmount?",
    code: `useEffect(() => {\n  let active = true;\n  fetchData().then((d) => { if (active) setData(d); });\n  return () => { active = false; };\n}, []);`,
    expectedOutput:
      "No.",
    explanation:
      "Cleanup sets active to false, so the resolved promise skips the state update.",
  },
  {
    id: "output-064",
    title: "useMemo object dependency recomputes every render",
    difficulty: "Hard",
    prompt:
      "Does the memoized value recompute on every render?",
    code: `const value = useMemo(() => compute(config), [config]); // config = { a: 1 } defined inline in render`,
    expectedOutput:
      "Yes.",
    explanation:
      "The inline config object is a new reference each render, so the dependency check always fails.",
  },
  {
    id: "output-065",
    title: "Stale closure in useCallback",
    difficulty: "Hard",
    prompt:
      "What count does the callback save if it was created when count was 0 and count is now 5?",
    code: `const save = useCallback(() => api.save(count), []);`,
    expectedOutput:
      "0.",
    explanation:
      "The empty dependency array closes over the initial count (0); the callback never sees updates.",
  },
  {
    id: "output-066",
    title: "Memoized context consumer skips unrelated changes",
    difficulty: "Hard",
    prompt:
      "Does ConsumerB re-render when only user changes if ConsumerB only reads theme?",
    code: `<Ctx.Provider value={{ user, theme }}>{children}</Ctx.Provider>`,
    expectedOutput:
      "No.",
    explanation:
      "React.memo consumers re-render only when the props they actually use change; reading only theme means user changes are ignored.",
  },
  {
    id: "output-067",
    title: "Promise.all fails fast",
    difficulty: "Hard",
    prompt:
      "What happens if one of three promises in Promise.all rejects?",
    code: `Promise.all([p1, p2, p3]);`,
    expectedOutput:
      "The whole Promise.all rejects with the first rejection reason.",
    explanation:
      "Promise.all fails fast: any rejection rejects the aggregate promise immediately.",
  },
  {
    id: "output-068",
    title: "try/catch around await",
    difficulty: "Hard",
    prompt:
      "Is the caught error logged?",
    code: `try { await fetchBad(); } catch (e) { console.log(e.message); }`,
    expectedOutput:
      "Yes, the rejection reason is logged.",
    explanation:
      "await propagates the rejection into the try/catch, where it can be handled.",
  },
  {
    id: "output-069",
    title: "setTimeout reads committed state after batched update",
    difficulty: "Hard",
    prompt:
      "Starting from 0, what does the timeout log after setCount(1); setCount(2); setTimeout(() => console.log(count), 0);?",
    code: `setCount(1);\nsetCount(2);\nsetTimeout(() => console.log(count), 0);`,
    expectedOutput:
      "0.",
    explanation:
      "count in the closure is the current render's snapshot (0); the timeout runs later but still closes over that snapshot.",
  },
  {
    id: "output-070",
    title: "Layout effect before paint, effect after",
    difficulty: "Hard",
    prompt:
      "What is the order of logs after a state update triggers commit?",
    code: `useLayoutEffect(() => console.log("layout"));\nuseEffect(() => console.log("effect"));`,
    expectedOutput:
      "layout, effect",
    explanation:
      "useLayoutEffect runs synchronously after DOM mutations and before paint; useEffect runs after paint.",
  },
  {
    id: "output-071",
    title: "Strict Mode render double-invocation",
    difficulty: "Hard",
    prompt:
      "How many times does the component body log during the initial mount in development Strict Mode?",
    code: `function Comp() {\n  console.log("render");\n  return null;\n}`,
    expectedOutput:
      "Twice.",
    explanation:
      "Strict Mode in development intentionally invokes render functions twice to detect side effects during render.",
  },
  {
    id: "output-072",
    title: "Batching across multiple async ticks",
    difficulty: "Hard",
    prompt:
      "Starting from 0, how many renders result from these updates spread across awaits?",
    code: `await delay(0); setCount(c => c + 1);\nawait delay(0); setCount(c => c + 1);`,
    expectedOutput:
      "Two renders (React 19 batches within a single discrete handler tick, but separate awaits are separate ticks).",
    explanation:
      "Automatic batching groups updates within the same logical event-handler tick; separate await points are separate ticks, so each update renders separately.",
  },
  {
    id: "output-073",
    title: "Key change remounts and resets state",
    difficulty: "Hard",
    prompt:
      "Does the input lose its text when user.id changes from 1 to 2?",
    code: `<input key={user.id} defaultValue={user.name} />`,
    expectedOutput:
      "Yes.",
    explanation:
      "Changing the key forces React to unmount the old input and mount a new one, resetting its local state.",
  },
  {
    id: "output-074",
    title: "Truthy object in conditional rendering",
    difficulty: "Hard",
    prompt:
      "What renders when settings is {}?",
    code: `{settings && <Panel />}`,
    expectedOutput:
      "Panel renders.",
    explanation:
      "An empty object is truthy, so the && expression evaluates to <Panel />, which renders.",
  },
  {
    id: "output-075",
    title: "Array reduce with initial value",
    difficulty: "Hard",
    prompt:
      "What is logged?",
    code: `console.log([1, 2, 3].reduce((acc, x) => acc + x, 0));`,
    expectedOutput:
      "6",
    explanation:
      "reduce accumulates starting from the initial value 0: 0+1+2+3 = 6.",
  },
  {
    id: "output-076",
    title: "Ref latest pattern in an interval",
    difficulty: "Hard",
    prompt:
      "After value changes to 5, what does the running interval log?",
    code: `const latest = useRef(value); latest.current = value;\nsetInterval(() => console.log(latest.current), 1000);`,
    expectedOutput:
      "5.",
    explanation:
      "The interval callback reads latest.current, which is kept in sync, so it logs the current value rather than a stale closure.",
  },
  {
    id: "output-077",
    title: "React 19 batching outside handlers",
    difficulty: "Hard",
    prompt:
      "Starting from 0, what does the UI show after the promise resolves and both setters run?",
    code: `await delay(0);\nsetCount(1);\nsetCount(2);`,
    expectedOutput:
      "2.",
    explanation:
      "React 19 automatically batches updates outside event handlers too, so both updates flush in one render with the final value 2.",
  },
  {
    id: "output-078",
    title: "AbortController aborts an in-flight fetch",
    difficulty: "Hard",
    prompt:
      "Does the second setData run if the component unmounts before the fetch resolves?",
    code: `useEffect(() => {\n  const ctrl = new AbortController();\n  fetch(url, { signal: ctrl.signal }).then(setData);\n  return () => ctrl.abort();\n}, [url]);`,
    expectedOutput:
      "No.",
    explanation:
      "Cleanup aborts the fetch, so its promise rejects and setData never runs.",
  },
  {
    id: "output-079",
    title: "Stable useCallback dependency",
    difficulty: "Hard",
    prompt:
      "Does the effect re-run when parent re-renders if handler is useCallback(() => ..., [])?",
    code: `useEffect(() => { source.on("change", handler); }, [handler]);`,
    expectedOutput:
      "No.",
    explanation:
      "The handler reference is stable, so the effect dependency does not change and the effect does not re-run.",
  },
  {
    id: "output-080",
    title: "Promise.then is a microtask",
    difficulty: "Hard",
    prompt:
      "What is the order of logs?",
    code: `setTimeout(() => console.log("timeout"), 0);\nPromise.resolve().then(() => console.log("then"));\nconsole.log("sync");`,
    expectedOutput:
      "sync, then, timeout",
    explanation:
      "Synchronous code runs first, the then callback is a microtask, and the timeout is a macrotask scheduled after microtasks.",
  },
  {
    id: "output-081",
    title: "Inline function prop defeats memo",
    difficulty: "Hard",
    prompt:
      "Does MemoChild re-render when Parent re-renders?",
    code: `<MemoChild onChange={(e) => handle(e)} />`,
    expectedOutput:
      "Yes.",
    explanation:
      "The inline arrow is a new reference each render, so React.memo detects a prop change and re-renders.",
  },
  {
    id: "output-082",
    title: "Missing useMemo dependency yields stale data",
    difficulty: "Hard",
    prompt:
      "If sortBy changes, does sorted recompute?",
    code: `const sorted = useMemo(() => items.sort((a, b) => a[sortBy] - b[sortBy]), [items]);`,
    expectedOutput:
      "No.",
    explanation:
      "sortBy is read inside the memo but missing from dependencies, so the stale sort is reused.",
  },
  {
    id: "output-083",
    title: "Nullish coalescing with zero",
    difficulty: "Hard",
    prompt:
      "What is logged?",
    code: `const count = 0;\nconsole.log(count ?? 100);`,
    expectedOutput:
      "0",
    explanation:
      "0 is not null or undefined, so ?? returns 0, not the fallback.",
  },
  {
    id: "output-084",
    title: "Optional chaining on undefined",
    difficulty: "Hard",
    prompt:
      "What is logged?",
    code: `const data = undefined;\nconsole.log(data?.items?.length);`,
    expectedOutput:
      "undefined",
    explanation:
      "?. short-circuits at the first undefined and returns undefined.",
  },
  {
    id: "output-085",
    title: "Array reduce without initial value",
    difficulty: "Hard",
    prompt:
      "What is logged for an empty array?",
    code: `console.log([].reduce((acc, x) => acc + x));`,
    expectedOutput:
      "It throws a TypeError (reduce of empty array with no initial value).",
    explanation:
      "reduce with no initial value uses the first element as the accumulator; on an empty array there is none, so it throws.",
  },
  {
    id: "output-086",
    title: "Object spread versus functional state",
    difficulty: "Hard",
    prompt:
      "Starting from { a: 1 }, what is the result of setState({ ...state, a: 2 }); setState({ ...state, b: 3 });?",
    code: `setState({ ...state, a: 2 });\nsetState({ ...state, b: 3 });`,
    expectedOutput:
      "{ a: 2 } (the b update is lost).",
    explanation:
      "Both direct updates read the same state snapshot, so the second overwrites the first's change to a. Use functional updaters to merge sequentially.",
  },
  {
    id: "output-087",
    title: "useLayoutEffect is synchronous",
    difficulty: "Hard",
    prompt:
      "Does the DOM measurement run before the browser paints?",
    code: `useLayoutEffect(() => measure(ref.current), []);`,
    expectedOutput:
      "Yes.",
    explanation:
      "useLayoutEffect runs synchronously immediately after DOM mutations and before the browser paints.",
  },
  {
    id: "output-088",
    title: "Strict Mode cleanup-before-setup on re-mount",
    difficulty: "Hard",
    prompt:
      "What is the order when the dependency changes from \"a\" to \"b\" in development Strict Mode?",
    code: `useEffect(() => {\n  console.log(\"setup\", query);\n  return () => console.log(\"cleanup\", query);\n}, [query]);`,
    expectedOutput:
      "setup a, cleanup a, setup b (per mount cycle; Strict Mode may repeat mount/unmount cycles in dev).",
    explanation:
      "On dependency change, React runs the old cleanup then the new setup. Strict Mode repeats this cycle to test cleanup logic.",
  },
  {
    id: "output-089",
    title: "Microtask queue drains before the next macrotask",
    difficulty: "Hard",
    prompt:
      "What is the order?",
    code: `setTimeout(() => console.log("t1"), 0);\nPromise.resolve().then(() => {\n  console.log("m1");\n  Promise.resolve().then(() => console.log("m2"));\n});`,
    expectedOutput:
      "m1, m2, t1",
    explanation:
      "All queued microtasks (including ones queued by other microtasks) drain before the macrotask t1 runs.",
  },
  {
    id: "output-090",
    title: "Sequential awaits in an async function",
    difficulty: "Hard",
    prompt:
      "Approximately when does \"done\" log?",
    code: `async function demo() {\n  await delay(50);\n  await delay(50);\n  console.log("done");\n}\ndemo();`,
    expectedOutput:
      "About 100ms after demo() is called.",
    explanation:
      "Sequential awaits wait one after another; 50 + 50 = 100ms total before done logs.",
  },
];
