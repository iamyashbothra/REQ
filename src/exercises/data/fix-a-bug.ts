import type { ExerciseQuestion } from "../types";

export const fixBugQuestions: ExerciseQuestion[] = [
  {
    id: "fix-001",
    title: "Zero renders instead of an empty badge",
    difficulty: "Easy",
    prompt:
      "A badge should disappear when count is 0, but a visible zero is shown instead. What is wrong with this expression and how should it be fixed?",
    code: `{count && <span className="badge">{count}</span>}`,
    solution: `{count > 0 && <span className="badge">{count}</span>}`,
    expectedOutput:
      "When count is 0, nothing is rendered. When count is greater than 0, the badge shows the count.",
    explanation:
      "The && operator returns its left operand when it is falsy. Since 0 is falsy, React renders the number 0 itself. Replacing the check with count > 0 makes the expression return false for zero, so React renders nothing.",
  },
  {
    id: "fix-002",
    title: "Adding an item breaks the list",
    difficulty: "Easy",
    prompt:
      "Calling addItem turns the list state into a number and existing items behave unpredictably. What is wrong with this update?",
    code: `setItems(items.push(newItem));`,
    solution: `setItems((current) => [...current, newItem]);`,
    expectedOutput:
      "The new item is appended and state remains an array of items.",
    explanation:
      "Array.push mutates the existing array and returns its new length, so setItems receives a number. State must never be mutated directly. Using a functional updater with spread creates a new array.",
  },
  {
    id: "fix-003",
    title: "The search field will not accept typing",
    difficulty: "Easy",
    prompt:
      "This input displays the query but React warns that a value prop was supplied without an onChange handler. How should it work as a controlled input?",
    code: `<input value={query} />`,
    solution: `<input value={query} onChange={(event) => setQuery(event.target.value)} />`,
    expectedOutput:
      "The user can type into the input and query updates with each keystroke.",
    explanation:
      "A value prop makes the input controlled, so React expects onChange to keep the value in sync. Without it the input is read-only. Attach an onChange handler that updates the same state.",
  },
  {
    id: "fix-004",
    title: "A request runs after every render",
    difficulty: "Easy",
    prompt:
      "A component fetches data inside an effect with no dependency list, so a state update triggers another request in a loop. What should the effect track?",
    code: `useEffect(() => { loadResults(query); });`,
    solution: `useEffect(() => { loadResults(query); }, [query]);`,
    expectedOutput:
      "The request runs once on mount and again only when query changes.",
    explanation:
      "An effect with no dependency list runs after every commit. Including [query] scopes it to run only when that reactive value changes, breaking the loop.",
  },
  {
    id: "fix-005",
    title: "State object is mutated directly",
    difficulty: "Easy",
    prompt:
      "Editing a field does not re-render the UI because the state object is mutated in place. How should the update be written?",
    code: `const user = { ...profile }; user.name = value; setProfile(user);`,
    solution: `setProfile((current) => ({ ...current, name: value }));`,
    expectedOutput:
      "Changing a field produces a new object and React re-renders with the updated name.",
    explanation:
      "Spreading into a new const then mutating still mutates the same underlying object reference if profile is the state, so React may not detect a change. Always return a new object from the updater.",
  },
  {
    id: "fix-006",
    title: "The click handler runs on render instead of on click",
    difficulty: "Easy",
    prompt:
      "The alert fires as soon as the component renders rather than when the button is clicked. What is wrong?",
    code: `<button onClick={handleAlert()}>Alert</button>`,
    solution: `<button onClick={handleAlert}>Alert</button>`,
    expectedOutput:
      "The alert only appears when the user clicks the button.",
    explanation:
      "onClick={handleAlert()} calls the function during render and assigns its return value (undefined) as the handler. Pass the function reference itself: onClick={handleAlert}.",
  },
  {
    id: "fix-007",
    title: "A conditional zero is rendered as visible text",
    difficulty: "Easy",
    prompt:
      "When total is 0, the text '0 items' appears even though nothing should show. What condition should be used?",
    code: `{total && <p>{total} items</p>}`,
    solution: `{total > 0 && <p>{total} items</p>}`,
    expectedOutput:
      "Nothing renders when total is 0; the message renders only when total is greater than 0.",
    explanation:
      "0 is falsy, but React still renders the number 0 when the left side of && evaluates to 0. total > 0 returns false for zero, so nothing renders.",
  },
  {
    id: "fix-008",
    title: "List items are missing React keys",
    difficulty: "Easy",
    prompt:
      "A map over items renders without keys, so React warns and may reuse DOM nodes incorrectly. How should each item be keyed?",
    code: `items.map((item) => <li>{item.name}</li>)`,
    solution: `items.map((item) => <li key={item.id}>{item.name}</li>)`,
    expectedOutput:
      "Each list item has a stable, unique key so React can track identities across renders.",
    explanation:
      "React uses keys to match elements between renders. Without keys (or with array index as key when the list reorders), state and DOM can get mismatched. Use a stable unique id such as item.id.",
  },
  {
    id: "fix-009",
    title: "Submitting the form refreshes the page",
    difficulty: "Easy",
    prompt:
      "Clicking submit sends the request but the page immediately reloads, losing the entered data. What is missing?",
    code: `<form onSubmit={handleSubmit}>...</form>`,
    solution: `<form onSubmit={(event) => { event.preventDefault(); handleSubmit(); }}>{...}</form>`,
    expectedOutput:
      "The form submits via the handler without a full page reload.",
    explanation:
      "A native form submission causes a browser navigation. Calling event.preventDefault() stops the default action so the React handler owns the submission.",
  },
  {
    id: "fix-010",
    title: "State never reflects updated props",
    difficulty: "Easy",
    prompt:
      "The input is seeded from initialValue but keeps showing the old value when the parent passes a new initialValue. Why?",
    code: `const [value, setValue] = useState(props.initialValue);`,
    solution: `const [value, setValue] = useState(props.initialValue);
 useEffect(() => { setValue(props.initialValue); }, [props.initialValue]);`,
    expectedOutput:
      "The input resets to the new initialValue whenever the prop changes.",
    explanation:
      "useState only reads its initial argument on the first render. Later renders ignore it. Sync the prop into state with an effect keyed on the prop when resetting is required.",
  },
  {
    id: "fix-011",
    title: "Direct state mutation after spread",
    difficulty: "Easy",
    prompt:
      "Pushing into a copied array and calling setState does not change the UI. What is wrong?",
    code: `const copy = items; copy.push(item); setItems(copy);`,
    solution: `setItems((current) => [...current, item]);`,
    expectedOutput:
      "The appended item appears in the rendered list.",
    explanation:
      "const copy = items does not copy the array; both names point to the same reference. Mutating it mutates state directly, which React may not detect. Create a new array instead.",
  },
  {
    id: "fix-012",
    title: "Value and defaultValue fight on an input",
    difficulty: "Easy",
    prompt:
      "The input shows the initial value but ignores programmatic changes to value because defaultValue is also set. Which one should be used?",
    code: `<input defaultValue={initial} value={value} onChange={...} />`,
    solution: `<input value={value} onChange={...} />`,
    expectedOutput:
      "The input is fully controlled and displays value.",
    explanation:
      "defaultValue only sets the uncontrolled initial value. Combining it with value creates a conflict. Use value with onChange for a controlled input, or defaultValue alone for an uncontrolled one.",
  },
  {
    id: "fix-013",
    title: "Effect reads a stale value because it has no dependencies",
    difficulty: "Easy",
    prompt:
      "The effect logs the old query after every render because it never re-subscribes to the current value. How should it be written?",
    code: `useEffect(() => { console.log(query); });`,
    solution: `useEffect(() => { console.log(query); }, [query]);`,
    expectedOutput:
      "The effect logs the current query whenever it changes.",
    explanation:
      "Without a dependency list the effect runs after every render but still closes over each render's snapshot; adding [query] makes it re-run explicitly when query changes.",
  },
  {
    id: "fix-014",
    title: "A ref value is read as if it triggers re-renders",
    difficulty: "Easy",
    prompt:
      "Changing ref.current does not update the UI, so the displayed value stays stale. What should be used instead?",
    code: `const count = useRef(0); ... <p>{count.current}</p> count.current = count.current + 1;`,
    solution: `const [count, setCount] = useState(0); ... <p>{count}</p> setCount(count + 1);`,
    expectedOutput:
      "Updating the value triggers a re-render and the UI shows the new count.",
    explanation:
      "useRef holds a mutable value that does not trigger re-renders when changed. Use useState when the value should be reflected in the UI.",
  },
  {
    id: "fix-015",
    title: "Handler result is passed instead of the handler",
    difficulty: "Easy",
    prompt:
      "The confirmation dialog opens immediately on mount instead of when the button is clicked. What is the mistake?",
    code: `<button onClick={confirmDelete()}>Delete</button>`,
    solution: `<button onClick={confirmDelete}>Delete</button>`,
    expectedOutput:
      "The dialog opens only when the user clicks Delete.",
    explanation:
      "confirmDelete() executes during render. Pass the function reference without calling it: onClick={confirmDelete}.",
  },
  {
    id: "fix-016",
    title: "Inactive tab still renders its content",
    difficulty: "Easy",
    prompt:
      "The inactive panel is still mounted because the condition uses a truthy string. How should visibility be controlled?",
    code: `{activeTab === "settings" && <SettingsPanel />}`,
    solution: `{activeTab === "settings" ? <SettingsPanel /> : null}`,
    expectedOutput:
      "Only the active tab's panel is rendered; inactive panels are null.",
    explanation:
      "The && pattern is fine here, but a ternary returning null makes the intent explicit and guarantees nothing renders for other tabs. Either works; use a ternary when an explicit fallback is clearer.",
  },
  {
    id: "fix-017",
    title: "List reorders scramble item state",
    difficulty: "Easy",
    prompt:
      "Using the array index as the key causes typed text to jump between items when the list is sorted. What key should be used?",
    code: `items.map((item, index) => <input key={index} defaultValue={item.text} />)`,
    solution: `items.map((item) => <input key={item.id} defaultValue={item.text} />)`,
    expectedOutput:
      "Input state stays attached to the correct item after sorting.",
    explanation:
      "Array index keys break when items move positions because React associates state with the key, not the item. A stable unique id keeps state with its item.",
  },
  {
    id: "fix-018",
    title: "Search submits and clears the field",
    difficulty: "Easy",
    prompt:
      "Pressing Enter in the search input submits the parent form and clears the field. How can the search run without a reload?",
    code: `<form onSubmit={runSearch}><input ... /></form>`,
    solution: `<form onSubmit={(e) => { e.preventDefault(); runSearch(); }}><input ... /></form>`,
    expectedOutput:
      "The search runs and the page stays on the current view.",
    explanation:
      "The form's default submit action reloads the page. preventDefault() stops it so the React search handler can run.",
  },
  {
    id: "fix-019",
    title: "Nested state object is mutated",
    difficulty: "Easy",
    prompt:
      "Updating preferences.theme does not re-render because the state object is mutated in place. How should it be updated?",
    code: `const next = settings; next.theme = "dark"; setSettings(next);`,
    solution: `setSettings((current) => ({ ...current, theme: "dark" }));`,
    expectedOutput:
      "A new settings object is created and the theme change renders.",
    explanation:
      "const next = settings shares the same reference, so mutating next mutates state directly. Build a new object with spread so React detects the change.",
  },
  {
    id: "fix-020",
    title: "Expensive initializer runs on every render",
    difficulty: "Easy",
    prompt:
      "useState(parseLarge(raw)) re-parses the data on every render even though state only needs it once. How should initialization be deferred?",
    code: `const [data, setData] = useState(parseLarge(raw));`,
    solution: `const [data, setData] = useState(() => parseLarge(raw));`,
    expectedOutput:
      "parseLarge runs only once on the initial render.",
    explanation:
      "Passing a value to useState evaluates it every render. Passing a function runs it only during the initial render.",
  },
  {
    id: "fix-021",
    title: "Reading state immediately after setState",
    difficulty: "Easy",
    prompt:
      "After setCount(count + 1), logging count still shows the old value. Why, and how should the new value be observed?",
    code: `setCount(count + 1); console.log(count);`,
    solution: `setCount(count + 1); console.log(count + 1); // or use useEffect to observe the committed value`,
    expectedOutput:
      "count in the current render is the old snapshot; the new value is visible on the next render.",
    explanation:
      "State updates are asynchronous and do not mutate the local variable. The current render's count is a snapshot; read the queued result in the next render or an effect.",
  },
  {
    id: "fix-022",
    title: "Checkbox reads value instead of checked",
    difficulty: "Easy",
    prompt:
      "The checkbox always reports 'on' instead of true/false because the handler reads event.target.value. What property should be used?",
    code: `onChange={(e) => setChecked(e.target.value)}`,
    solution: `onChange={(e) => setChecked(e.target.checked)}`,
    expectedOutput:
      "setChecked receives a boolean reflecting whether the box is checked.",
    explanation:
      "Checkboxes expose their state through checked, not value. value returns the attribute string ('on' by default).",
  },
  {
    id: "fix-023",
    title: "Conditional component renders undefined",
    difficulty: "Easy",
    prompt:
      "When show is false the component renders the word undefined instead of nothing. How should the fallback be written?",
    code: `{show && <Panel />}`,
    solution: `{show ? <Panel /> : null}`,
    expectedOutput:
      "Nothing renders when show is false.",
    explanation:
      "If show is a non-boolean falsy value such as 0 or '', React renders that value. A ternary returning null guarantees no output.",
  },
  {
    id: "fix-024",
    title: "Component returns nothing",
    difficulty: "Easy",
    prompt:
      "The component renders nothing because the function body lacks a return statement. How should it be fixed?",
    code: `function Welcome() { <h1>Hello</h1>; }`,
    solution: `function Welcome() { return <h1>Hello</h1>; }`,
    expectedOutput:
      "The heading renders.",
    explanation:
      "A function component must return JSX (or null). Without return, the function returns undefined and nothing renders.",
  },
  {
    id: "fix-025",
    title: "Effect dependency omitted causes stale fetch",
    difficulty: "Easy",
    prompt:
      "The effect fetches based on userId but does not list it, so after userId changes the old request result is used. What dependency is missing?",
    code: `useEffect(() => { fetchUser(userId); }, []);`,
    solution: `useEffect(() => { fetchUser(userId); }, [userId]);`,
    expectedOutput:
      "The effect re-runs whenever userId changes.",
    explanation:
      "An empty dependency array runs the effect once and closes over the initial userId. List every reactive value the effect reads.",
  },
  {
    id: "fix-026",
    title: "Controlled select ignores programmatic value changes",
    difficulty: "Easy",
    prompt:
      "The select displays the first option even when value is set to another option. What prop is missing?",
    code: `<select onChange={...}><option value="a">A</option></select>`,
    solution: `<select value={value} onChange={...}>...</select>`,
    expectedOutput:
      "The select displays the option matching value.",
    explanation:
      "A controlled select needs a value prop matching one of its option values. Without it the select is uncontrolled and shows its own selected state.",
  },
  {
    id: "fix-027",
    title: "State updated with non-functional setState in a loop",
    difficulty: "Easy",
    prompt:
      "Three rapid setCount(count + 1) calls only increment once because each reads the same snapshot. How should they be written?",
    code: `setCount(count + 1); setCount(count + 1); setCount(count + 1);`,
    solution: `setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1);`,
    expectedOutput:
      "Count increases by 3.",
    explanation:
      "Non-functional updates read the current render's snapshot, so all three queue the same value. Functional updaters chain off each other.",
  },
  {
    id: "fix-028",
    title: "Splice mutates state array",
    difficulty: "Easy",
    prompt:
      "Removing an item with splice changes the array in place and React does not re-render. How should removal be done?",
    code: `items.splice(index, 1); setItems(items);`,
    solution: `setItems((current) => current.filter((_, i) => i !== index));`,
    expectedOutput:
      "The item at index is removed from a new array and the UI updates.",
    explanation:
      "splice mutates the existing array and returns removed elements, leaving state unchanged by reference. filter creates a new array.",
  },
  {
    id: "fix-029",
    title: "Submit handler is not attached to the form",
    difficulty: "Easy",
    prompt:
      "Pressing Enter does nothing because onSubmit is placed on a div instead of the form element. Where should it go?",
    code: `<div onSubmit={handleSubmit}><form>...</form></div>`,
    solution: `<form onSubmit={handleSubmit}>...</form>`,
    expectedOutput:
      "Submitting the form triggers handleSubmit.",
    explanation:
      "onSubmit only works on form elements (or elements that submit forms). Move it onto the <form> tag.",
  },
  {
    id: "fix-030",
    title: "Children are accepted but never rendered",
    difficulty: "Easy",
    prompt:
      "A wrapper component receives children but renders nothing, so nested content disappears. How should it render them?",
    code: `function Wrapper({ children }) { return null; }`,
    solution: `function Wrapper({ children }) { return <div className="wrapper">{children}</div>; }`,
    expectedOutput:
      "The passed children render inside the wrapper.",
    explanation:
      "children is a regular prop; it must be included in the returned JSX to be rendered.",
  },

  // -------- Fix a Bug - Medium (30) --------
  {
    id: "fix-031",
    title: "useEffect dependency missing causes infinite refetch loop",
    difficulty: "Medium",
    prompt:
      "The component fetches data, stores it in state, and the effect depends on that state, triggering another fetch forever. How should the loop be broken?",
    code: `useEffect(() => { fetchData().then(setData); }, [data]);`,
    solution: `useEffect(() => { fetchData().then(setData); }, [endpoint]);`,
    expectedOutput:
      "The fetch runs on mount and when endpoint changes, not on every data update.",
    explanation:
      "Depending on data (the result of the fetch) creates a loop: fetch updates data, data re-runs the effect, which fetches again. Depend on inputs such as endpoint, not outputs.",
  },
  {
    id: "fix-032",
    title: "Timer set up but never cleaned up",
    difficulty: "Medium",
    prompt:
      "An interval keeps running after the component unmounts and updates state on an unmounted component. How should it be cleaned up?",
    code: `useEffect(() => { setInterval(tick, 1000); }, []);`,
    solution: `useEffect(() => { const id = setInterval(tick, 1000); return () => clearInterval(id); }, []);`,
    expectedOutput:
      "The interval stops when the component unmounts.",
    explanation:
      "Effects that start subscriptions must return a cleanup function. React runs it on unmount and before re-running the effect.",
  },
  {
    id: "fix-033",
    title: "Stale closure in an event handler",
    difficulty: "Medium",
    prompt:
      "A delayed alert shows the value from the first render instead of the value when the button was clicked. What captures the current value?",
    code: `setTimeout(() => alert(value), 1000);`,
    solution: `setTimeout(() => alert(value), 1000); // with value in deps if in effect, or read ref.current in handler`,
    expectedOutput:
      "The alert shows the value at the time of the click.",
    explanation:
      "A closure captures the render's snapshot. For async reads after render, keep the value in a ref or pass it as an argument so the callback reads the latest value.",
  },
  {
    id: "fix-034",
    title: "useMemo dependency list is incomplete",
    difficulty: "Medium",
    prompt:
      "The memoized value uses filterText but it is not in the dependency array, so it never recomputes when filterText changes. What is missing?",
    code: `const visible = useMemo(() => items.filter(i => i.name.includes(filterText)), [items]);`,
    solution: `const visible = useMemo(() => items.filter(i => i.name.includes(filterText)), [items, filterText]);`,
    expectedOutput:
      "The filtered list recomputes whenever items or filterText changes.",
    explanation:
      "Every value read inside useMemo must be listed in its dependencies, or the memoized value becomes stale.",
  },
  {
    id: "fix-035",
    title: "Inline object prop breaks memo",
    difficulty: "Medium",
    prompt:
      "A memoized child re-renders every time because its options prop is a new object literal each render. How should it be stabilized?",
    code: `<Child options={{ theme, language }} />`,
    solution: `const options = useMemo(() => ({ theme, language }), [theme, language]); <Child options={options} />`,
    expectedOutput:
      "The child only re-renders when theme or language actually change.",
    explanation:
      "React.memo shallow-compares props; a new object literal is a new reference every render, so the comparison fails. Memoize the object.",
  },
  {
    id: "fix-036",
    title: "useCallback is redeclared inline every render",
    difficulty: "Medium",
    prompt:
      "The callback passed to a memoized child changes every render because useCallback has an empty dependency array but reads count. What is wrong?",
    code: `const onClick = useCallback(() => setCount(count + 1), []);`,
    solution: `const onClick = useCallback(() => setCount((c) => c + 1), []);`,
    expectedOutput:
      "The callback is stable and increments correctly via the functional updater.",
    explanation:
      "An empty dependency array closes over the initial count. Use a functional state updater so the callback does not depend on count at all.",
  },
  {
    id: "fix-037",
    title: "useRef used for value that must render",
    difficulty: "Medium",
    prompt:
      "A counter stored in a ref increments but the display never changes. What should be used?",
    code: `const counter = useRef(0); counter.current += 1; <p>{counter.current}</p>`,
    solution: `const [counter, setCounter] = useState(0); setCounter(c => c + 1); <p>{counter}</p>`,
    expectedOutput:
      "Each increment re-renders and shows the new value.",
    explanation:
      "Refs do not trigger re-renders. State does.",
  },
  {
    id: "fix-038",
    title: "Context provider value causes all consumers to re-render",
    difficulty: "Medium",
    prompt:
      "Every component consuming the context re-renders on every state change because the provider value is a new object each render. How should it be memoized?",
    code: `<Ctx.Provider value={{ user, setUser }}>{children}</Ctx.Provider>`,
    solution: `const value = useMemo(() => ({ user, setUser }), [user]); <Ctx.Provider value={value}>{children}</Ctx.Provider>`,
    expectedOutput:
      "Only consumers whose used context values changed re-render.",
    explanation:
      "Context consumers re-render when the provider value reference changes. Memoize the value so it stays stable unless its contents change.",
  },
  {
    id: "fix-039",
    title: "Event handler passed as inline arrow breaks child memo",
    difficulty: "Medium",
    prompt:
      "A memoized list item re-renders whenever the parent renders because onRemove is a new arrow function each time. How should it be stabilized?",
    code: `<Item onRemove={() => removeItem(id)} />`,
    solution: `const onRemove = useCallback(() => removeItem(id), [id]); <Item onRemove={onRemove} />`,
    expectedOutput:
      "The item re-renders only when id or its own props change.",
    explanation:
      "Inline arrow functions create a new reference each render, defeating React.memo. useCallback keeps the reference stable.",
  },
  {
    id: "fix-040",
    title: "State update inside effect without dependency guard",
    difficulty: "Medium",
    prompt:
      "The effect sets state on every render because it updates state without conditioning on the fetched value changing. How should it be guarded?",
    code: `useEffect(() => { fetchData().then((data) => setState(data)); }, []);`,
    solution: `useEffect(() => { fetchData().then((data) => { if (data !== state) setState(data); }); }, []);`,
    expectedOutput:
      "State only changes when the fetched data actually differs.",
    explanation:
      "Unconditional setState in an effect causes extra renders and can loop if the effect depends on that state. Compare before setting.",
  },
  {
    id: "fix-041",
    title: "Derived state not kept in sync with props",
    difficulty: "Medium",
    prompt:
      "The internal copy of a prop goes stale when the prop updates because it is only initialized once. How should it be resynced?",
    code: `const [copy, setCopy] = useState(props.value);`,
    solution: `useEffect(() => { setCopy(props.value); }, [props.value]);`,
    expectedOutput:
      "The copy tracks the prop after the initial render.",
    explanation:
      "useState initial value is ignored after mount. An effect keyed on the prop resynchronizes the derived state.",
  },
  {
    id: "fix-042",
    title: "AbortController not used for in-flight fetch",
    difficulty: "Medium",
    prompt:
      "Changing the query starts a new request but the previous one can still set state after unmount, causing a warning. How should requests be cancelled?",
    code: `useEffect(() { fetch(query).then(setData); }, [query]);`,
    solution: `useEffect(() => { const ctrl = new AbortController(); fetch(query, { signal: ctrl.signal }).then(setData); return () => ctrl.abort(); }, [query]);`,
    expectedOutput:
      "Stale responses are aborted and cannot set state on an unmounted component.",
    explanation:
      "AbortController signals the fetch to terminate when the query changes or the component unmounts, preventing stale state updates.",
  },
  {
    id: "fix-043",
    title: "Custom hook returns stale value because effect deps are wrong",
    difficulty: "Medium",
    prompt:
      "A hook that subscribes to a value never re-subscribes after the source changes because the dependency array omits it. What dependency is missing?",
    code: `useEffect(() => { const sub = source.subscribe(setValue); return () => sub.unsubscribe(); }, []);`,
    solution: `... , [source]);`,
    expectedOutput:
      "The hook re-subscribes whenever source changes.",
    explanation:
      "Effects must list every reactive value they read so React re-runs them and re-establishes subscriptions.",
  },
  {
    id: "fix-044",
    title: "Reducer action mutates the state",
    difficulty: "Medium",
    prompt:
      "The reducer pushes into state.items directly, so React does not detect the change and the UI stays stale. How should it return state?",
    code: `case 'ADD': state.items.push(action.item); return state;`,
    solution: `case 'ADD': return { ...state, items: [...state.items, action.item] };`,
    expectedOutput:
      "A new state object with a new items array is returned and the UI updates.",
    explanation:
      "Reducers must be pure and return new state. Mutating the draft state prevents change detection.",
  },
  {
    id: "fix-045",
    title: "useLayoutEffect runs before DOM and causes flicker",
    difficulty: "Medium",
    prompt:
      "A measurement effect runs synchronously and forces a layout thrash. When should DOM measurements be taken?",
    code: `useLayoutEffect(() => { measure(ref.current); }, []);`,
    solution: `useEffect(() => { measure(ref.current); }, []);`,
    expectedOutput:
      "Measurement happens after paint without blocking rendering.",
    explanation:
      "useLayoutEffect runs synchronously after DOM mutations and can block the browser paint. Use useEffect for non-urgent measurements.",
  },
  {
    id: "fix-046",
    title: "Form state not reset after successful submit",
    difficulty: "Medium",
    prompt:
      "After submitting, the form keeps showing the previous values. How should it be reset?",
    code: `onSubmit={async (e) => { e.preventDefault(); await api.save(data); }}`,
    solution: `onSubmit={async (e) => { e.preventDefault(); await api.save(data); reset(); }}`,
    expectedOutput:
      "The form clears after a successful save.",
    explanation:
      "Calling the form's reset function (from useForm or useState setters) clears the controlled values after the action completes.",
  },
  {
    id: "fix-047",
    title: "Key based on a value that changes",
    difficulty: "Medium",
    prompt:
      "Keying items on a sortable field causes components to remount and lose local state when the list reorders. What should the key be?",
    code: `items.map((item) => <Row key={item.title} ... />)`,
    solution: `items.map((item) => <Row key={item.id} ... />)`,
    expectedOutput:
      "Rows keep their local state across reorders.",
    explanation:
      "Keys must be stable identities. A field that changes or is used for sorting should not be the key; use a database id.",
  },
  {
    id: "fix-048",
    title: "Async state update after component unmount",
    difficulty: "Medium",
    prompt:
      "A promise resolves after unmount and setState warns about an update on an unmounted component. How should it be guarded?",
    code: `useEffect(() => { fetchData().then(setData); }, []);`,
    solution: `useEffect(() => { let active = true; fetchData().then((d) => { if (active) setData(d); }); return () => { active = false; }; }, []);`,
    expectedOutput:
      "State is only set if the component is still mounted.",
    explanation:
      "A mounted flag (or AbortController) prevents setState after unmount.",
  },
  {
    id: "fix-049",
    title: "useState initializer reads a prop that changes",
    difficulty: "Medium",
    prompt:
      "The internal state is seeded from defaultPage but ignores later changes to defaultPage. How should it sync?",
    code: `const [page, setPage] = useState(props.defaultPage);`,
    solution: `useEffect(() => { setPage(props.defaultPage); }, [props.defaultPage]);`,
    expectedOutput:
      "The page resets whenever defaultPage changes.",
    explanation:
      "useState reads its initializer only once. Sync changes with an effect when the prop is meant to reset the state.",
  },
  {
    id: "fix-050",
    title: "Event handler attached to wrong element",
    difficulty: "Medium",
    prompt:
      "Clicking the inner button does nothing because onClick is on the wrapper div and the button stops propagation. Where should the handler go?",
    code: `<div onClick={handleClick}><button>Click</button></div>`,
    solution: `<button onClick={handleClick}>Click</button>`,
    expectedOutput:
      "Clicking the button triggers handleClick.",
    explanation:
      "Place event handlers on the element that receives the interaction, or account for propagation and target.",
  },
  {
    id: "fix-051",
    title: "State update uses the wrong variable name",
    difficulty: "Medium",
    prompt:
      "setQuery is called but the input is bound to search, so typing does nothing. How should they be aligned?",
    code: `const [query, setQuery] = useState(""); <input value={search} onChange={(e) => setQuery(e.target.value)} />`,
    solution: `const [search, setSearch] = useState(""); <input value={search} onChange={(e) => setSearch(e.target.value)} />`,
    expectedOutput:
      "Typing updates the state bound to the input.",
    explanation:
      "The state read by value and the state written by onChange must be the same variable.",
  },
  {
    id: "fix-052",
    title: "Multiple effects race on the same state",
    difficulty: "Medium",
    prompt:
      "Two effects both set status based on different async results, and the slower one overwrites the newer result. How should updates be ordered?",
    code: `// effect A sets status('done'); effect B sets status('done') later`,
    solution: `// Track request identity or sequence; only set state for the latest request, or combine into one effect.`,
    expectedOutput:
      "The final status reflects the most recent completed request.",
    explanation:
      "Race between concurrent async updates must be resolved by ignoring stale results (e.g., request ids or AbortController).",
  },
  {
    id: "fix-053",
    title: "useMemo with object dependency recreated each render",
    difficulty: "Medium",
    prompt:
      "The memo depends on config, which is a new object every render, so the memo never actually caches. How should config be stabilized?",
    code: `const result = useMemo(() => compute(config), [config]); // config = { a: 1 } inline`,
    solution: `const config = useMemo(() => ({ a: 1 }), []); const result = useMemo(() => compute(config), [config]);`,
    expectedOutput:
      "The memo recomputes only when config's real values change.",
    explanation:
      "Inline object dependencies defeat memoization because they are new references each render. Memoize the dependency first.",
  },
  {
    id: "fix-054",
    title: "Array filter mutates via reference bug",
    difficulty: "Medium",
    prompt:
      "Removing an item assigns the result of filter back to the same state variable without setState, so nothing changes. How should it be written?",
    code: `items = items.filter(i => i.id !== id);`,
    solution: `setItems((current) => current.filter(i => i.id !== id));`,
    expectedOutput:
      "The item is removed and the UI re-renders.",
    explanation:
      "Reassigning a local variable does not update React state. Use the state setter with the new array.",
  },
  {
    id: "fix-055",
    title: "Missing return in arrow-function map",
    difficulty: "Medium",
    prompt:
      "The list renders nothing because the map callback uses a block body without return. How should it be fixed?",
    code: `items.map((item) => { <li key={item.id}>{item.name}</li>; })`,
    solution: `items.map((item) => <li key={item.id}>{item.name}</li>)`,
    expectedOutput:
      "Each item renders as a list element.",
    explanation:
      "A block-bodied arrow function requires an explicit return. Omit the braces for an implicit JSX return.",
  },
  {
    id: "fix-056",
    title: "useEffect subscribes but cleanup unsubscribes the wrong handler",
    difficulty: "Medium",
    prompt:
      "The subscription handler passed to cleanup is a new function, so the old handler stays subscribed and duplicates callbacks. How should it be fixed?",
    code: `useEffect(() => { const handler = () => ...; source.on('change', handler); return () => source.off('change', () => ...); }, []);`,
    solution: `useEffect(() => { const handler = () => ...; source.on('change', handler); return () => source.off('change', handler); }, []);`,
    expectedOutput:
      "Cleanup removes the exact handler that was added.",
    explanation:
      "Event unsubscribe must reference the same function instance that was subscribed.",
  },
  {
    id: "fix-057",
    title: "Conditional rendering with short-circuit on an object",
    difficulty: "Medium",
    prompt:
      "An empty object is truthy, so {settings && <Panel />} renders the panel even when settings is empty. How should emptiness be checked?",
    code: `{settings && <Panel />}`,
    solution: `{settings && Object.keys(settings).length > 0 && <Panel />}`,
    expectedOutput:
      "The panel only renders when settings has entries.",
    explanation:
      "Objects are always truthy even when empty. Check the actual condition such as key count.",
  },
  {
    id: "fix-058",
    title: "useState with lazy initializer ignored on updates",
    difficulty: "Medium",
    prompt:
      "The lazy initializer reads props.seed but subsequent prop changes do not reset state. How should resets be handled?",
    code: `const [value, setValue] = useState(() => props.seed);`,
    solution: `useEffect(() => { setValue(props.seed); }, [props.seed]);`,
    expectedOutput:
      "Value resets to the new seed when it changes.",
    explanation:
      "Lazy initializers run once. Use an effect to reseed when the prop changes.",
  },
  {
    id: "fix-059",
    title: "Controlled component warns when value becomes undefined",
    difficulty: "Medium",
    prompt:
      "Switching mode makes value undefined and React warns the input switches between controlled and uncontrolled. How should it be stabilized?",
    code: `<input value={value} onChange={...} />`,
    solution: `<input value={value ?? ""} onChange={...} />`,
    expectedOutput:
      "The input stays controlled with an empty string when value is undefined.",
    explanation:
      "Provide a fallback so the value prop is never undefined while onChange is present.",
  },
  {
    id: "fix-060",
    title: "A Promise is not awaited in an effect",
    difficulty: "Medium",
    prompt:
      "The effect starts a fetch but does not await it, so cleanup runs before the response arrives and setState may target an unmounted component. How should it be structured?",
    code: `useEffect(() => { fetchData().then(setData); }, []);`,
    solution: `useEffect(() => { let active = true; (async () => { const data = await fetchData(); if (active) setData(data); })(); return () => { active = false; }; }, []);`,
    expectedOutput:
      "State is only updated if still mounted after the await.",
    explanation:
      "Await the async work inside an async IIFE and guard with a mounted flag in cleanup.",
  },

  // -------- Fix a Bug - Hard (30) --------
  {
    id: "fix-061",
    title: "Concurrent rapid searches race and show stale results",
    difficulty: "Hard",
    prompt:
      "Typing quickly fires several searches; the slowest response arrives last and overwrites newer results. How should only the latest request win?",
    code: `useEffect(() => { fetchResults(query).then(setResults); }, [query]);`,
    solution: `useEffect(() => { let active = true; fetchResults(query).then((r) => { if (active) setResults(r); }); return () => { active = false; }; }, [query]);`,
    expectedOutput:
      "Only the most recent query's results are shown.",
    explanation:
      "A mounted flag per effect run discards responses from superseded searches.",
  },
  {
    id: "fix-062",
    title: "State update in useLayoutEffect causes infinite loop",
    difficulty: "Hard",
    prompt:
      "A layout effect measures a ref and sets state, which re-renders and runs the effect again forever. How should it be guarded?",
    code: `useLayoutEffect(() => { setWidth(ref.current.offsetWidth); }, []);`,
    solution: `useLayoutEffect(() => { const w = ref.current.offsetWidth; if (width !== w) setWidth(w); }, [ref.current]);`,
    expectedOutput:
      "State updates only when the measured value actually changes.",
    explanation:
      "Compare before setting state so the effect does not re-run endlessly.",
  },
  {
    id: "fix-063",
    title: "Context value identity change triggers mass re-renders",
    difficulty: "Hard",
    prompt:
      "A deeply nested tree re-renders on every provider update because the value object is recreated each render. How should it be isolated?",
    code: `<ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>`,
    solution: `const value = useMemo(() => ({ theme, toggle }), [theme]); <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>`,
    expectedOutput:
      "Consumers re-render only when theme changes.",
    explanation:
      "useMemo stabilizes the context value reference so React.memo consumers skip unnecessary renders.",
  },
  {
    id: "fix-064",
    title: "useCallback dependency omitted causes stale handler in child",
    difficulty: "Hard",
    prompt:
      "A memoized child receives an onSave callback that closes over an old draft because useCallback deps exclude draft. What is the fix?",
    code: `const onSave = useCallback(() => save(draft), []);`,
    solution: `const onSave = useCallback(() => save(draft), [draft]); // or use a ref to latest draft`,
    expectedOutput:
      "The callback saves the current draft.",
    explanation:
      "Every value read in a useCallback must be in its dependency array, or the callback is stale.",
  },
  {
    id: "fix-065",
    title: "Infinite re-render from state set during render",
    difficulty: "Hard",
    prompt:
      "The component calls setState directly during render to normalize a prop, causing a loop. Where should normalization happen?",
    code: `function Comp({ value }) { setNormalized(value); return ...; }`,
    solution: `function Comp({ value }) { return ...; } // derive during render: const normalized = normalize(value);`,
    explanation:
      "Never call setState during render. Derive values during render or use an effect keyed on the prop.",
  },
  {
    id: "fix-066",
    title: "Keyed list with index key loses focus on reorder",
    difficulty: "Hard",
    prompt:
      "An input inside each row loses focus when items are reordered because keys are array indices. What key preserves focus?",
    code: `rows.map((row, i) => <Input key={i} />)`,
    solution: `rows.map((row) => <Input key={row.id} />)`,
    expectedOutput:
      "Focus stays on the same logical row after reordering.",
    explanation:
      "Stable identity keys preserve component instances and their DOM focus across reorders.",
  },
  {
    id: "fix-067",
    title: "useRef not synchronized with latest value in interval",
    difficulty: "Hard",
    prompt:
      "An interval callback reads a stale value because it closes over the initial render. How can it always read the latest?",
    code: `setInterval(() => doWork(value), 1000);`,
    solution: `const latest = useRef(value); latest.current = value; setInterval(() => doWork(latest.current), 1000);`,
    expectedOutput:
      "The interval always operates on the current value.",
    explanation:
      "A ref holding the latest value lets long-lived callbacks read current state without being recreated.",
  },
  {
    id: "fix-068",
    title: "Reducer returns mutated state causing silent UI freeze",
    difficulty: "Hard",
    prompt:
      "The reducer mutates state.items with splice and returns the same reference, so React bails out and the UI never updates. How should it be immutable?",
    code: `case 'REMOVE': state.items.splice(i, 1); return state;`,
    solution: `case 'REMOVE': return { ...state, items: state.items.filter((_, idx) => idx !== i) };`,
    expectedOutput:
      "A new state reference is returned and the list updates.",
    explanation:
      "Reducers must never mutate incoming state; return a new object/array.",
  },
  {
    id: "fix-069",
    title: "Two useEffects fight over the same state",
    difficulty: "Hard",
    prompt:
      "One effect resets status to 'idle' while another sets 'loading', producing flicker. How should the lifecycle be consolidated?",
    code: `// effect A: setStatus('idle'); effect B: setStatus('loading')`,
    solution: `// Use one effect or a state machine that sets status once per transition.`,
    expectedOutput:
      "Status transitions cleanly without competing effects.",
    explanation:
      "Competing effects create non-deterministic state. Consolidate related updates into a single effect or reducer.",
  },
  {
    id: "fix-070",
    title: "Custom hook effect runs too often due to recreated function dependency",
    difficulty: "Hard",
    prompt:
      "The hook passes an inline function as a dependency, so the effect re-runs every render. How should it be stabilized?",
    code: `useEffect(() { ... }, [() => {}]);`,
    solution: `const handler = useCallback(() => { ... }, []); useEffect(() => { ... }, [handler]);`,
    expectedOutput:
      "The effect runs only when its real dependencies change.",
    explanation:
      "Inline function dependencies are new references every render. Memoize them with useCallback.",
  },
  {
    id: "fix-071",
    title: "AbortController cleanup missing in data-fetching hook",
    difficulty: "Hard",
    prompt:
      "Unmounting while a fetch is in flight still sets state because there is no cancellation. How should the hook cancel?",
    code: `useEffect(() => { fetch(url).then(setData); }, [url]);`,
    solution: `useEffect(() => { const ctrl = new AbortController(); fetch(url, { signal: ctrl.signal }).then(setData); return () => ctrl.abort(); }, [url]);`,
    expectedOutput:
      "In-flight requests abort on unmount or url change.",
    explanation:
      "AbortController prevents stale responses from updating unmounted components.",
  },
  {
    id: "fix-072",
    title: "useMemo dependency is a prop that is an array recreated by parent",
    difficulty: "Hard",
    prompt:
      "The memo recomputes every render because the parent passes a new options array each time, even when contents are identical. How should it be stabilized?",
    code: `const result = useMemo(() => process(options), [options]); // parent: <Child options={[...]} />`,
    solution: `// Memoize options in the parent: const options = useMemo(() => [...], [deps]);`,
    expectedOutput:
      "The child memo only recomputes when options' contents change.",
    explanation:
      "Reference equality on array props defeats memoization; the producer must stabilize the reference.",
  },
  {
    id: "fix-073",
    title: "State initialized from prop but never reset on key change",
    difficulty: "Hard",
    prompt:
      "A form keeps stale values when the user id prop changes because state is only seeded once. How should React remount the state?",
    code: `<Form defaultValues={user} />`,
    solution: `<Form key={user.id} defaultValues={user} />`,
    expectedOutput:
      "Changing user.id remounts the form with fresh state.",
    explanation:
      "A key forces React to unmount and remount the component, resetting its internal state.",
  },
  {
    id: "fix-074",
    title: "Event handler in useEffect dependency causes loops",
    difficulty: "Hard",
    prompt:
      "An effect depends on an inline handler that changes every render, so the subscription is re-established constantly. How should it be stabilized?",
    code: `useEffect(() => { source.on('change', handler); return () => source.off('change', handler); }, [handler]);`,
    solution: `const handler = useCallback((value) => { ... }, []); useEffect(() => { ... }, [handler]);`,
    expectedOutput:
      "The subscription is stable and only tears down on unmount.",
    explanation:
      "useCallback keeps the handler reference stable so the effect dependency does not churn.",
  },
  {
    id: "fix-075",
    title: "Multiple setState calls in an event handler are batched but derived logic reads stale state",
    difficulty: "Hard",
    prompt:
      "Two setState calls in a handler batch correctly, but a subsequent calculation uses the pre-update values. How should the final state be computed?",
    code: `setA(a + 1); setB(b + 1); compute(a, b);`,
    solution: `setA(a + 1); setB(b + 1); compute(a + 1, b + 1); // or compute from the next state in an effect`,
    expectedOutput:
      "Derived logic uses the anticipated next state values.",
    explanation:
      "Batched updates do not mutate local variables; compute from the intended next values.",
  },
  {
    id: "fix-076",
    title: "useEffect cleanup race with async setState",
    difficulty: "Hard",
    prompt:
      "An effect starts an async task and cleanup sets cancelled = true, but the task reads cancelled before it is set due to ordering. How should cancellation be sequenced?",
    code: `// cleanup runs after task reads flag`,
    solution: `// Set the flag synchronously in cleanup; the async task checks it before setState.`,
    expectedOutput:
      "The task aborts its state update when cleanup has run.",
    explanation:
      "Cleanup must synchronously mark cancellation so the async continuation observes it.",
  },
  {
    id: "fix-077",
    title: "useRef callback ref not re-attached when inline",
    difficulty: "Hard",
    prompt:
      "A callback ref defined inline is called with null then the element on every render, causing effect re-runs. How should it be stabilized?",
    code: `<div ref={(el) => { measure(el); }} />`,
    solution: `const ref = useCallback((el) => { if (el) measure(el); }, []); <div ref={ref} />`,
    expectedOutput:
      "The ref callback is stable and measures once per element.",
    explanation:
      "Inline callback refs are new functions each render, so React detaches and re-attaches them. useCallback prevents the churn.",
  },
  {
    id: "fix-078",
    title: "Derived state from props causes one render lag",
    difficulty: "Hard",
    prompt:
      "The copy of a prop lags one render behind because it is updated in an effect after render. When should derived state be computed during render instead?",
    code: `useEffect(() => setCopy(props.value), [props.value]);`,
    solution: `const copy = derive(props.value); // compute during render`,
    explanation:
      "When the derivation is pure, compute it during render to avoid a lag; reserve useEffect for non-pure synchronization.",
  },
  {
    id: "fix-079",
    title: "Fetch effect depends on a state that it updates, creating a loop",
    difficulty: "Hard",
    prompt:
      "The effect fetches based on page and sets data, but also depends on data, refetching whenever data arrives. What should the dependency be?",
    code: `useEffect(() => { fetchPage(page).then(setData); }, [page, data]);`,
    solution: `useEffect(() => { fetchPage(page).then(setData); }, [page]);`,
    expectedOutput:
      "Refetch only when page changes, not when data arrives.",
    explanation:
      "Effects should depend on inputs, not outputs they produce.",
  },
  {
    id: "fix-080",
    title: "useImperativeHandle expose unstable functions",
    difficulty: "Hard",
    prompt:
      "A forwarded ref exposes inline functions that change every render, causing parent effects depending on them to re-run. How should they be stabilized?",
    code: `useImperativeHandle(ref, () => ({ focus: () => inputRef.current.focus() }));`,
    solution: `useImperativeHandle(ref, () => ({ focus: useCallback(() => inputRef.current.focus(), []) }), []);`,
    expectedOutput:
      "Exposed handles are stable references.",
    explanation:
      "Memoize imperative handles so consumers see stable APIs.",
  },
  {
    id: "fix-081",
    title: "State updater function ignores previous state and loses updates",
    difficulty: "Hard",
    prompt:
      "Rapid increments use setCount(count + 1) and lose updates because they read the same snapshot. How should they chain?",
    code: `setCount(count + 1);`,
    solution: `setCount((prev) => prev + 1);`,
    expectedOutput:
      "Each increment applies to the latest queued state.",
    explanation:
      "Functional updaters receive the most recent state and are applied in sequence.",
  },
  {
    id: "fix-082",
    title: "Event listener added in effect but removed with wrong target",
    difficulty: "Hard",
    prompt:
      "A global keydown listener is attached to window but cleanup removes it from document, so it leaks. How should it be cleaned?",
    code: `useEffect(() => { window.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey); }, []);`,
    solution: `return () => window.removeEventListener('keydown', onKey);`,
    expectedOutput:
      "The listener is removed from the same object it was added to.",
    explanation:
      "Add and remove event listeners on the same target.",
  },
  {
    id: "fix-083",
    title: "Memoized component receives new function props from parent",
    difficulty: "Hard",
    prompt:
      "A memoized child re-renders because the parent passes new inline function props each render. How should the parent stabilize them?",
    code: `<Child onChange={(e) => handleChange(e)} onSave={() => handleSave()} />`,
    solution: `const onChange = useCallback(handleChange, []); const onSave = useCallback(handleSave, []); <Child onChange={onChange} onSave={onSave} />`,
    expectedOutput:
      "The child skips renders when its data props are unchanged.",
    explanation:
      "Function props must be memoized with useCallback for React.memo to work.",
  },
  {
    id: "fix-084",
    title: "useDeferredValue not used for blocking input",
    difficulty: "Hard",
    prompt:
      "Typing in a large-list search is laggy because every keystroke re-renders the full list synchronously. How should the list render be deferred?",
    code: `const filtered = items.filter(i => i.includes(query)); <List items={filtered} />`,
    solution: `const deferredQuery = useDeferredValue(query); const filtered = items.filter(i => i.includes(deferredQuery));`,
    expectedOutput:
      "The input stays responsive while the list catches up.",
    explanation:
      "useDeferredValue lets the re-render of the expensive list be deferred behind the input update.",
  },
  {
    id: "fix-085",
    title: "startTransition not used for urgent vs non-urgent updates",
    difficulty: "Hard",
    prompt:
      "Setting the filter runs the expensive list re-render synchronously, blocking the input. How should the filter update be deferred?",
    code: `setFilter(value); setResults(filter(value));`,
    solution: `setFilter(value); startTransition(() => setResults(filter(value)));`,
    expectedOutput:
      "The input stays immediate while results update as a transition.",
    explanation:
      "startTransition marks the results update as non-urgent so it does not block discrete input.",
  },
  {
    id: "fix-086",
    title: "Stale closure in a custom hook subscription",
    difficulty: "Hard",
    prompt:
      "A hook returns a callback that reads an old options value because the effect capturing options does not re-subscribe. How should it capture the latest?",
    code: `useEffect(() => { sub.on('change', () => handler(options)); }, [options]);`,
    solution: `const latest = useRef(options); latest.current = options; sub.on('change', () => handler(latest.current));`,
    explanation:
      "A ref holding the latest value lets the stable subscription callback read current options.",
  },
  {
    id: "fix-087",
    title: "Promise chain setState after unmount with no guard",
    difficulty: "Hard",
    prompt:
      "A multi-step promise (fetch then transform then set) updates state after the component unmounts. How should each step be guarded?",
    code: `fetch(url).then(r => r.json()).then(setData);`,
    solution: `let active = true; fetch(url).then(r => r.json()).then((d) => { if (active) setData(d); }); return () => { active = false; };`,
    expectedOutput:
      "No setState occurs after unmount.",
    explanation:
      "A single mounted flag checked before the final setState covers the whole chain.",
  },
  {
    id: "fix-088",
    title: "Context provider conditionally renders, losing state",
    difficulty: "Hard",
    prompt:
      "The provider is wrapped in a conditional so context state resets when the condition toggles. How should it stay mounted?",
    code: `{show && <Ctx.Provider value={...}>{children}</Ctx.Provider>}`,
    solution: `// Keep the provider always mounted and conditionally render children instead.`,
    explanation:
      "Conditionally mounting a provider unmounts its subtree and resets all context state.",
  },
  {
    id: "fix-089",
    title: "useEffect dependency array includes an object recreated each render",
    difficulty: "Hard",
    prompt:
      "Including an inline config object in deps causes the effect to run every render. How should it be stabilized?",
    code: `useEffect(() => { ... }, [{ a: 1 }]);`,
    solution: `const config = useMemo(() => ({ a: 1 }), []); useEffect(() => { ... }, [config]);`,
    expectedOutput:
      "The effect runs only when config's real dependencies change.",
    explanation:
      "Object dependencies are compared by reference; memoize them first.",
  },
  {
    id: "fix-090",
    title: "Complex state split across multiple useState calls that must stay consistent",
    difficulty: "Hard",
    prompt:
      "Loading, data, and error are separate states and can end up inconsistent (loading true with data present). How should they be unified?",
    code: `const [loading, setLoading] = useState(false); const [data, setData] = useState(); const [error, setError] = useState();`,
    solution: `const [state, setState] = useReducer(reducer, { status: 'idle', data: null, error: null });`,
    expectedOutput:
      "Status, data, and error always transition together consistently.",
    explanation:
      "useReducer keeps related fields in a single state atom so transitions are atomic and consistent.",
  },
];
