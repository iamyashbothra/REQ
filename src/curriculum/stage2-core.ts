import type { Stage } from './types'

export const stage2: Stage = {
  id: 'core-react',
  name: 'Core React',
  shortName: 'Core React',
  kanji: '技',
  beltName: 'Ochre',
  beltColor: '#9f6c28',
  intro:
    'Master core hooks, unidirectional state flow, component composition, and accessible form handling.',
  levelLabel: 'Level 02 · Core',
  topics: [
    {
      id: 'core-hooks',
      title: 'Core Hooks',
      summary:
        'Build a rigorous mental model for React 19 state, effects, refs, context, reducers, and reusable custom hooks.',
      lessons: [
        {
          id: 'use-state',
          title: 'useState & State Snapshots',
          level: 'Core',
          readTime: '16 min',
          summary:
            'Understand how useState persists values across renders, batches updates, and snapshots state per render.',
          prerequisites: ['functional-components', 'event-handling', 'state-fundamentals'],
          related: ['immutable-updates', 'use-reducer', 'preserving-resetting-state'],
          interactive: 'counter',
          quick: {
            explanation:
              'useState declares local component state that survives re-renders and triggers a new render whenever its value changes under Object.is comparison.',
            whatItMeans:
              'Calling const [count, setCount] = useState(0) reserves a persistent slot on the component fiber and returns the current render snapshot plus a stable setter function.',
            whyItExists:
              'Plain local variables reset on every function call and cannot tell React to update the DOM. useState gives function components durable memory tied to React scheduling.',
            whereUsed:
              'Counters, toggles, active tabs, open/closed modals, controlled input values, and lightweight client-side UI flags.',
            example: {
              title: 'Functional updater vs snapshot value',
              language: 'tsx',
              code: `import { useState } from 'react'

export function StepCounter() {
  const [count, setCount] = useState(0)

  function incrementByThree() {
    setCount((prev) => prev + 1)
    setCount((prev) => prev + 1)
    setCount((prev) => prev + 1)
  }

  return (
    <div className="flex items-center gap-3">
      <button onClick={incrementByThree}>+3</button>
      <output aria-live="polite">{count}</output>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  )
}`,
              explanation:
                'Passing updater functions (prev => prev + 1) queues three chained transitions against the pending state rather than reading the stale count snapshot three times.',
            },
          },
          deep: {
            overview: [
              'A state variable is not a mutable local variable that React updates in place. When React renders a component, it gives that function a snapshot of props and state for that particular render. Every event handler created during the render closes over that snapshot. Calling the setter requests a future render with a new state value; it does not rewrite the variable or the handler that is already running. This explains why `console.log(count)` after `setCount(count + 1)` still logs the old count, and why a timeout callback can intentionally retain the value from the render that created it.',
              'A setter accepts either a replacement value or an updater function. A replacement such as `setCount(count + 1)` is calculated immediately from the current render snapshot. If several updates to the same state are queued before React renders, those replacements can all be based on the same old value. An updater such as `setCount(previous => previous + 1)` is processed against the pending value produced by earlier queued updates. Use this form when the next value depends on previous state or when an asynchronous callback may outlive the render snapshot it captured.',
              'React batches related updates so the user does not see intermediate half-updated UI. With the modern root API in React 18 and later, updates from event handlers and many other sources are batched by default; updates from separate intentional user events are still processed separately. Batching changes when React renders and commits, not the arithmetic rules of a setter. The setter queues work, and the UI reflects the processed result in a later render.',
              'State belongs to a mounted component instance at a position in the rendered tree. Calling the same component function in two positions creates two independent state instances. Removing a component discards its state; changing its key or type can reset the identity. Hooks must run in a consistent order so React can associate each call with the corresponding state cell. The public rule is to call hooks at the top level of a component or custom hook, not conditionally or in a loop.',
              'The initial state argument is used when the component instance is initialized; later renders ignore that argument. Passing `useState(expensiveCalculation())` still calls the calculation each time JavaScript evaluates the component. Passing the function itself, `useState(expensiveCalculation)`, lets React call it to obtain the initial state. Initializers must be pure, and development Strict Mode may call them twice to reveal accidental side effects. A lazy initializer avoids repeated computation, but it does not make browser-only storage access safe during server rendering or hydration.',
              'Choose state based on whether a value changes the rendered UI and who needs to coordinate it. Use state for visible values such as an open panel, form draft, or selected tab. Keep an imperative timer id or DOM node in a ref, and derive cheap values such as a filtered count from existing state during render. As transitions become more interdependent, a reducer can make the transitions easier to name and test; `useState` remains appropriate for independent values and small local objects.',
            ],
            internals: [
              'React associates hook state with the identity of a component in its rendered tree. Internally, the reconciler stores hook data on Fiber structures and matches successive hook calls by their order. This implementation detail explains the top-level hook rule, but application code should rely on the public rule rather than reading Fiber fields; the internal representation may change.',
              'Calling a setter enqueues an update for React to process. During a render, React calculates the next state by applying queued replacements or updater functions in order, then evaluates the component with that result. An updater function must be pure because React can invoke it more than once in development and may restart render work. The setter itself has a stable identity for that mounted component, so including it in an effect dependency list is safe even though it is usually unnecessary.',
              'React compares the resulting state to the current state with `Object.is`. If the values are identical, React can skip committing a change and often skip rendering descendants; it may still call the component before deciding to bail out. Mutating an object and passing the same reference can therefore make a real data change look unchanged. For objects and arrays, create new references along the changed path.',
              'Batching groups updates so React can render a consistent result. It does not promise a particular number of component function calls: development checks, suspended or interrupted work, and other scheduled updates can affect call counts. Code should not depend on a setter synchronously changing the DOM or on render functions running exactly once.',
              'The render snapshot also explains stale closures. A callback created by one render retains that render’s variables even after a later render exists. Functional updaters solve state transitions that depend on the latest queued value, but they do not refresh every captured prop or state value in a callback. For effects and long-lived subscriptions, choose dependencies or a dedicated latest-value pattern deliberately rather than using functional updaters as a general closure fix.',
            ],
            examples: [
              {
                title: 'Lazy initialization from storage',
                language: 'tsx',
                code: `import { useState } from 'react'

type Density = 'compact' | 'comfortable'

function readInitialDensity(): Density {
  if (typeof window === 'undefined') return 'comfortable'
  const saved = window.localStorage.getItem('ui-density')
  return saved === 'compact' ? 'compact' : 'comfortable'
}

export function DensityToggle() {
  // Passed as a function reference, not readInitialDensity()
  const [density, setDensity] = useState<Density>(readInitialDensity)

  function toggle() {
    const next: Density = density === 'compact' ? 'comfortable' : 'compact'
    setDensity(next)
    window.localStorage.setItem('ui-density', next)
  }

  return (
    <button onClick={toggle}>
      Density: {density}
    </button>
  )
}`,
                explanation:
                  'Passing the function reference prevents localStorage reads and parsing logic from running on every subsequent render.',
                walkthrough: [
                  'useState(readInitialDensity) calls the initializer only during the initial mount render (or twice in Strict Mode development checks).',
                  'This example assumes a client-only render. The default returned on a server would differ from a saved browser preference, so directly reading localStorage in a server-rendered initializer can produce a hydration mismatch. Use a server-readable preference or apply the browser preference after hydration.',
                  'The click handler computes the next value from its render snapshot and persists it as an event side effect. A functional updater is reserved for state transitions that need the latest queued value; updater functions themselves stay pure.',
                ],
              },
              {
                title: 'Storing pure transitions with functional updaters',
                language: 'tsx',
                code: `import { useState } from 'react'

interface TimerState {
  seconds: number
  running: boolean
}

export function LapControls() {
  const [timer, setTimer] = useState<TimerState>({ seconds: 0, running: false })

  function addPenaltyAndPause() {
    setTimer((prev) => ({
      seconds: prev.seconds + 10,
      running: false,
    }))
  }

  function tick() {
    setTimer((prev) => (prev.running ? { ...prev, seconds: prev.seconds + 1 } : prev))
  }

  return (
    <div className="flex gap-2">
      <button onClick={() => setTimer((prev) => ({ ...prev, running: !prev.running }))}>
        {timer.running ? 'Pause' : 'Start'}
      </button>
      <button onClick={tick}>Tick (+1s if running)</button>
      <button onClick={addPenaltyAndPause}>+10s &amp; Pause</button>
      <span>{timer.seconds}s</span>
    </div>
  )
}`,
                explanation:
                  'Because updater functions receive the latest pending state, tick returns the exact same object reference (prev) when paused, allowing React to bail out cleanly via Object.is.',
                walkthrough: [
                  'Returning prev unchanged when !prev.running triggers Object.is bailout and avoids a wasted re-render.',
                  'Spreading ...prev in the running branch preserves unrelated fields while producing a new object reference.',
                  'Every updater function stays pure and idempotent so React Strict Mode double-invocation in development produces identical output.',
                ],
              },
              {
                title: 'Controlled quantity input with derived checkout values',
                language: 'tsx',
                code: `import { useState } from 'react'

const unitPrice = 24

export function QuantityPicker() {
  const [quantity, setQuantity] = useState(1)
  const [notice, setNotice] = useState('')
  const subtotal = unitPrice * quantity

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(\`Added \${quantity} item(s) for $\${subtotal.toFixed(2)}\`)
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="quantity">Quantity</label>
      <input
        id="quantity"
        type="number"
        min={1}
        max={10}
        value={quantity}
        onChange={(event) => {
          const next = Number(event.currentTarget.value)
          if (Number.isInteger(next) && next >= 1 && next <= 10) setQuantity(next)
        }}
      />
      <p>Subtotal: \${subtotal.toFixed(2)}</p>
      <button type="submit">Add to cart</button>
      <output aria-live="polite">{notice}</output>
    </form>
  )
}`,
                explanation:
                  'The input quantity and submission notice are local state because the user changes them. The subtotal is derived from quantity and unit price, so it cannot drift out of sync with the selected amount.',
                walkthrough: [
                  'The controlled input reads quantity from state and reports a candidate value through onChange.',
                  'The handler validates the candidate before storing it, so the state remains inside the product’s allowed quantity range.',
                  'subtotal is recalculated during render instead of being copied into its own state variable.',
                  'The submit handler reads the quantity snapshot from the render that created it and updates the announcement state.',
                  'A production checkout should validate quantity again on the server; client state is for interaction, not a trust boundary.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Reading state immediately after calling its setter',
                wrong: `function handleClick() {
  setCount(count + 1)
  console.log(count) // Still logs the old snapshot
}`,
                right: `function handleClick() {
  const nextCount = count + 1
  setCount(nextCount)
  console.log(nextCount)
}`,
                why: 'State behaves like a const snapshot for the active render. The setter queues the next render rather than mutating count in place.',
              },
              {
                title: 'Calling an expensive initializer directly instead of passing a function',
                wrong: `const [items, setItems] = useState(parseHugeCsv(rawData))`,
                right: `const [items, setItems] = useState(() => parseHugeCsv(rawData))`,
                why: 'JavaScript evaluates function arguments before calling useState. Even though React discards the value after mount, the CPU work still runs on every render.',
              },
              {
                title: 'Putting side effects inside the updater callback',
                wrong: `setCount((prev) => {
  analytics.track('increment', prev + 1)
  return prev + 1
})`,
                right: `function handleIncrement() {
  const next = count + 1
  setCount(next)
  analytics.track('increment', next)
}`,
                why: 'Updater functions must be pure. React invokes them twice in Strict Mode development and may replay them when rebasing concurrent transitions.',
              },
            ],
            bestPractices: [
              'Keep state minimal: never duplicate values that can be computed directly from existing props or state during render.',
              'Use functional updaters (prev => ...) whenever the next state depends on the previous state, especially inside async callbacks or batched sequences.',
              'Group closely coupled fields into a single object only when they usually update together; split independent state values into separate useState calls.',
              'Pass a lazy initializer function (() => ...) for non-trivial initial state computations.',
              'Treat state snapshots as immutable and avoid triggering side effects inside state updaters.',
              'Choose an owner based on who needs to coordinate a value; keep high-frequency local interaction state low in the tree when possible.',
              'Use a reducer when named actions and interdependent transitions become easier to reason about than several setters, rather than because an object has multiple fields.',
              'Handle asynchronous results with request identity, cancellation, or another explicit stale-response policy; functional updaters only solve transitions based on prior state.',
              'Treat local state as a view-level source, not as persistence or a security boundary. Save to a server or storage through explicit event/effect logic as appropriate.',
            ],
            realWorld: [
              'Feature drawers, tooltips, disclosure panels, and ephemeral client-side selection toggles in design-system primitives.',
              'Optimistic UI flags and inline edit drafts scoped to a single table row or card.',
              'Pagination cursor or client-side filter controls when URL persistence is unnecessary.',
              'A cart quantity picker uses local state for the currently selected amount and derives the line subtotal; the server validates stock and price when the order is submitted.',
              'A message composer keeps its draft in state so keystrokes update the controlled text area and a later event can submit the exact visible draft.',
            ],
            performance:
              'useState updates are inexpensive, and Object.is bailout skips work when the next value equals the previous value. However, React still runs the component body once more in edge cases (the eager-state bailout applies when there are no pending updates and the setter runs in an event handler). Lift or push state down to the lowest common owner so frequent updates (like hover coordinates or typing) do not re-render heavy sibling trees.',
            whenToUse: {
              use: [
                'Simple, independent UI values such as booleans, numbers, strings, or small flat objects.',
                'State that belongs strictly to one component or a shallow parent-child pair.',
              ],
              avoid: [
                'Complex state machines with many interdependent transitions (prefer useReducer).',
                'Values that do not affect rendered output, such as timer IDs or DOM nodes (prefer useRef).',
                'Derived data that can be computed synchronously from props or other state.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React require hooks to be called unconditionally at the top level?',
                a: 'React stores hooks as a linked list on the component Fiber without names or keys. On each render, React advances a cursor node-by-node in call order. Conditional calls shift the cursor and pair a hook call with the wrong state slot.',
              },
              {
                q: 'What is the difference between setCount(count + 1) and setCount(c => c + 1)?',
                a: 'setCount(count + 1) computes a replacement value from the current render snapshot, so calling it three times queues the same value three times. setCount(c => c + 1) queues an updater function that receives the latest accumulated pending state in the queue.',
              },
              {
                q: 'When does React bail out of re-rendering after a useState call?',
                a: 'React compares the new state with the previous state using Object.is. If they are identical, React skips committing DOM changes and generally skips re-rendering the component and its children (note that on a fresh state transition with no children rendered yet, React may run the component itself once before bailing out on descendants).',
              },
              {
                q: 'Why does calling a setter not change a state variable in the current handler?',
                a: 'The handler belongs to a render and closes over that render’s immutable snapshot. The setter enqueues an update, and React supplies the new value when it renders again. Code that needs a computed immediate result can calculate that result in a local variable, while functional updaters are useful for queued transitions based on pending state.',
              },
              {
                q: 'When should you use an initializer function with useState?',
                a: 'When producing the initial value is meaningfully expensive, pass the initializer function itself so React calls it during initialization instead of recomputing its result on every component invocation. Keep the initializer pure, and consider server-rendering differences if it reads browser-only storage.',
              },
              {
                q: 'Does automatic batching mean React updates state immediately after every set call?',
                a: 'No. A setter queues work, and React batches related updates before rendering and committing a consistent result. The current handler still reads its original snapshot. Batching also does not span separate intentional events such as two distinct clicks.',
              },
            ],
            insights: [
              'If you find yourself writing const [x, setX] where setX always runs immediately alongside setY and setZ, those fields likely represent a single state transition and belong in one object or a reducer.',
              'Storing a function inside useState requires wrapping it in another function: useState(() => myFn), because passing myFn directly treats it as a lazy initializer.',
              'With a modern React root, React 18 and later batch updates from event handlers and many other sources, including promises and timers. Batching is not a promise to combine unrelated future events; use flushSync only when a specific integration requires the DOM to commit synchronously.',
              'State is associated with a component’s tree identity, so moving a component to another position or changing its key can reset state even when its source code is unchanged.',
              'A lazy initializer prevents repeated computation of an initial value; it is not a persistence mechanism and should not perform writes or other side effects.',
              'A state snapshot is a feature, not a race condition. It makes event behavior repeatable; when a callback needs a current queued state transition, use an updater or redesign the callback’s lifecycle.',
            ],
            practiceScenarios: [
              {
                title: 'A delayed save finishes after the user edits again',
                challenge:
                  'A profile editor saves the current display name after the user pauses typing for 500 ms. The user types “Mika”, then quickly changes it to “Mina”. The first request responds last and the UI briefly shows stale saved data.',
                prompt:
                  'Would a functional state updater alone prevent the stale response? Decide what state should represent the draft and saved value, and how the request lifecycle should reject or handle out-of-order results.',
                solution:
                  'A functional updater only receives the latest pending React state for that state variable; it does not tell an old network response whether it is still relevant. Keep the editable draft and confirmed server value conceptually separate if both matter, and associate each save with a request id or cancellation policy. When a response arrives, apply it only if it still corresponds to the latest draft/request. The input should continue to display the user’s current draft while requests are in flight.',
                tradeoffs: [
                  'AbortController can cancel a prior fetch when the server/client transport supports cancellation, but an aborted client request does not guarantee the server did no work.',
                  'A monotonically increasing request token is useful when cancellation is unavailable or a response may still arrive after abort.',
                  'Debouncing reduces request volume but introduces delay and does not itself order responses or guarantee the final save succeeded.',
                  'Expose saving and error states accessibly so the user can distinguish an unsaved draft from a confirmed value.',
                ],
              },
            ],
          },
          docs: [
            { label: 'useState API Reference', url: 'https://react.dev/reference/react/useState' },
            { label: 'State as a Snapshot', url: 'https://react.dev/learn/state-as-a-snapshot' },
            {
              label: 'Queueing a Series of State Updates',
              url: 'https://react.dev/learn/queueing-a-series-of-state-updates',
            },
          ],
        },
        {
          id: 'immutable-updates',
          title: 'Updating Objects & Arrays Immutably',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Replace nested objects and arrays with new references so React detects changes reliably and preserves predictable rendering.',
          prerequisites: ['use-state', 'pure-rendering-basics'],
          related: ['use-reducer', 'lists-and-keys', 'preserving-resetting-state'],
          quick: {
            explanation:
              'Never mutate objects or arrays stored in React state. Instead, construct shallow copies along the updated path using spread syntax, map, filter, or slice.',
            whatItMeans:
              'React checks state equality by reference using Object.is. Mutating a property inside an existing object keeps the same reference, so React assumes nothing changed and skips the re-render.',
            whyItExists:
              'Immutability enables fast O(1) reference equality checks, reliable memoization, undo/redo history stacks, and safe concurrent rendering where React can pause or discard in-progress renders.',
            whereUsed:
              'Editing nested profile forms, toggling checklist items, inserting/reordering rows in tables, and managing multi-item shopping carts or filters.',
            example: {
              title: 'Immutable object and array update helpers',
              language: 'tsx',
              code: `import { useState } from 'react'

interface Task {
  id: string
  title: string
  done: boolean
}

export function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', title: 'Audit keyboard focus', done: false },
    { id: '2', title: 'Write reducer tests', done: true },
  ])

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    )
  }

  function removeTask(id: string) {
    setTasks((prev) => prev.filter((task) => task.id !== id))
  }

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          <label>
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => toggleTask(task.id)}
            />
            {task.title}
          </label>
          <button onClick={() => removeTask(task.id)}>Delete</button>
        </li>
      ))}
    </ul>
  )
}`,
              explanation:
                'map returns a new array and creates a new object only for the toggled task; untouched task objects retain their original references.',
            },
          },
          deep: {
            overview: [
              'In JavaScript, objects and arrays are mutable reference types. When you push onto a state array or reassign state.user.name, the variable reference stays identical. React compares the previous state reference to the next using Object.is, sees true, and refuses to re-render—or worse, leaves stale UI that diverges from underlying data.',
              'Structural sharing is the key principle behind immutable updates. You only need to clone the containers along the path from the root down to the property that changed. Sibling branches keep their existing memory references, keeping copies fast and making React.memo or dependency checks effective.',
              'Modern JavaScript provides clean immutable array methods—toSorted(), toReversed(), toSpliced(), and with()—alongside classic spread, map, and filter. These eliminate the accidental mutation traps of sort(), reverse(), and splice().',
            ],
            internals: [
              'React uses Object.is(oldState, newState) to detect changes across useState, useReducer, useMemo, useCallback, and React.memo. Deep recursive comparison would be prohibitively slow on large UI trees and would break referential predictability.',
              'When you mutate an object that is also referenced by a memoized child component or a previous render snapshot, you corrupt React time-slicing guarantees. During a concurrent render or Strict Mode double-render, the component sees partially mutated state from a discarded render attempt.',
              'Keeping untouched siblings referentially equal lets downstream consumers skip work. For example, replacing only task #3 in a 500-item list keeps the other 499 object references identical so memoized row components do not re-render.',
            ],
            examples: [
              {
                title: 'Updating deeply nested settings with structural sharing',
                language: 'tsx',
                code: `import { useState } from 'react'

interface Preferences {
  profile: { name: string; role: string }
  notifications: { email: boolean; digest: 'daily' | 'weekly' }
}

export function PreferencesPanel() {
  const [prefs, setPrefs] = useState<Preferences>({
    profile: { name: 'Aoi', role: 'Maintainer' },
    notifications: { email: true, digest: 'weekly' },
  })

  function setDigest(digest: 'daily' | 'weekly') {
    setPrefs((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        digest,
      },
    }))
  }

  return (
    <select
      value={prefs.notifications.digest}
      onChange={(e) => setDigest(e.target.value as 'daily' | 'weekly')}
    >
      <option value="daily">Daily</option>
      <option value="weekly">Weekly</option>
    </select>
  )
}`,
                explanation:
                  'Only the root prefs object and notifications branch are recreated; prefs.profile retains its exact memory reference.',
                walkthrough: [
                  'Spreading ...prev copies top-level keys shallowly.',
                  'Overriding notifications with { ...prev.notifications, digest } creates a fresh nested object so child components watching prefs.notifications re-render.',
                  'prefs.profile stays referentially identical, allowing a memoized ProfileSection receiving prefs.profile to bail out.',
                ],
              },
              {
                title: 'Non-mutating sorting and item replacement',
                language: 'tsx',
                code: `import { useState } from 'react'

interface ScoreEntry {
  id: string
  player: string
  points: number
}

export function Leaderboard() {
  const [entries, setEntries] = useState<ScoreEntry[]>([
    { id: 'a', player: 'Mina', points: 42 },
    { id: 'b', player: 'Ken', points: 58 },
  ])

  function awardPoint(id: string) {
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, points: entry.points + 1 } : entry,
      ),
    )
  }

  function sortDescending() {
    setEntries((prev) => [...prev].sort((a, b) => b.points - a.points))
  }

  return (
    <div>
      <button onClick={sortDescending}>Sort high to low</button>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>
            {entry.player}: {entry.points}{' '}
            <button onClick={() => awardPoint(entry.id)}>+1</button>
          </li>
        ))}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Cloning with [...prev] before calling sort() (or using ES2023 prev.toSorted()) avoids mutating the existing state array in place.',
                walkthrough: [
                  'Array.prototype.sort mutates the array it is called on; calling it on prev directly breaks immutability.',
                  '[...prev].sort(...) allocates a new outer array without mutating prev or cloning unchanged item objects.',
                  'For targeted updates across deeply nested state trees, flat normalized maps (Record<string, Entity>) or Immer (use-immer) eliminate repetitive spread pyramids.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Mutating arrays with push, splice, or sort',
                wrong: `function addTag(tag: string) {
  tags.push(tag)
  setTags(tags)
}`,
                right: `function addTag(tag: string) {
  setTags((prev) => [...prev, tag])
}`,
                why: 'push returns the new length and leaves tags pointing to the same array reference. Object.is(prev, tags) evaluates to true and React skips updating the DOM.',
              },
              {
                title: 'Assuming object spread is a deep clone',
                wrong: `function updateCity(city: string) {
  const next = { ...user }
  next.address.city = city
  setUser(next)
}`,
                right: `function updateCity(city: string) {
  setUser((prev) => ({
    ...prev,
    address: { ...prev.address, city },
  }))
}`,
                why: 'Spread only copies one level deep. next.address still points to the same nested object as user.address, silently mutating previous state snapshots.',
              },
              {
                title: 'Storing mutated Map or Set instances',
                wrong: `function select(id: string) {
  selectedIds.add(id)
  setSelectedIds(selectedIds)
}`,
                right: `function select(id: string) {
  setSelectedIds((prev) => {
    const next = new Set(prev)
    next.add(id)
    return next
  })
}`,
                why: 'Set and Map are mutable collections; adding an entry does not create a new reference unless you clone the collection with new Set(prev).',
              },
            ],
            bestPractices: [
              'Flatten deeply nested state shapes (store normalized entities by ID plus an array of IDs) to make immutable updates one line long.',
              'Use spread syntax for shallow copies, map for updating items, filter for removals, and [...arr].sort() or toSorted() for ordering.',
              'Reach for Immer when state updates legitimately span 4+ levels of nesting and manual spreads become error-prone.',
              'Never call mutating methods directly on props or state values before cloning them.',
            ],
            realWorld: [
              'Drag-and-drop Kanban columns updating task order and column membership without mutating sibling columns.',
              'Undo/redo editors (canvas, spreadsheet, form builders) that push immutable state snapshots onto a history stack.',
              'Normalized client caches storing entities keyed by ID for instant row updates across tables and detail drawers.',
            ],
            performance:
              'Shallow copying an array of 100 items takes microseconds in modern JS engines, and structural sharing avoids duplicating the objects inside it. Only deep cloning (like structuredClone or JSON.parse(JSON.stringify(...))) creates real overhead and destroys reference equality for untouched sibling components.',
            whenToUse: {
              use: [
                'Every object, array, Map, or Set placed into React state, reducer state, or context values.',
                'Any transformation over props inside render before passing derived arrays downstream.',
              ],
              avoid: [
                'Replacing entire arrays with JSON.parse(JSON.stringify(x))—it strips Dates/Maps/functions and breaks structural sharing.',
                'Creating deeply nested state when a normalized flat structure works cleanly.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does shallow cloning still matter for React performance?',
                a: 'Because of structural sharing: cloning only the path to the modified field preserves identical references for untouched sibling objects and arrays. Memoized children and hooks comparing references via Object.is can immediately skip work.',
              },
              {
                q: 'What happens if you mutate a nested object inside a state object that also has a top-level spread?',
                a: 'The top-level component may re-render because the root reference changed, but any memoized child receiving that nested object sees the same reference and skips updating—plus Strict Mode and undo history snapshots become corrupted.',
              },
            ],
            insights: [
              'If your immutable updates require more than two levels of object spreads, redesigning the state shape into a flat lookup table is almost always cleaner than reaching for a cloning library.',
              'structuredClone is handy for intentionally creating an isolated draft copy on edit open, not for every keystroke update.',
            ],
          },
          docs: [
            {
              label: 'Updating Objects in State',
              url: 'https://react.dev/learn/updating-objects-in-state',
            },
            {
              label: 'Updating Arrays in State',
              url: 'https://react.dev/learn/updating-arrays-in-state',
            },
          ],
        },
        {
          id: 'use-effect',
          title: 'useEffect & Synchronization',
          level: 'Core',
          readTime: '11 min',
          summary:
            'Synchronize React components with external systems—subscriptions, timers, DOM APIs, and fetches—using accurate dependencies and cleanup functions.',
          prerequisites: ['use-state', 'pure-rendering-basics'],
          related: ['you-might-not-need-effect', 'lifecycle-concepts', 'use-effect-event'],
          quick: {
            explanation:
              'useEffect lets a component step outside pure rendering to synchronize with an external system (browser APIs, sockets, timers, non-React widgets) and clean up when dependencies change or the component unmounts.',
            whatItMeans:
              'An Effect runs after React commits DOM changes to the screen. Its dependency array declares which reactive values the synchronization depends on, and its optional return function tears down the previous synchronization.',
            whyItExists:
              'Rendering must stay pure and interruptible. Side effects like subscribing to matchMedia, managing AbortControllers, or starting intervals belong outside render so React can safely schedule and clean them up.',
            whereUsed:
              'Subscribing to WebSockets or window events, syncing document.title, driving third-party DOM widgets (maps, charts), and abortable client-side data fetching when no framework loader is available.',
            example: {
              title: 'Subscribing to a media query with cleanup',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react'

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)

    function handleChange(event: MediaQueryListEvent) {
      setReduced(event.matches)
    }

    query.addEventListener('change', handleChange)
    return () => {
      query.removeEventListener('change', handleChange)
    }
  }, [])

  return reduced
}`,
              explanation:
                'The effect connects to the browser matchMedia system once, updates state when preferences change, and removes the listener on unmount to prevent leaks.',
            },
          },
          deep: {
            overview: [
              'Think of useEffect in terms of synchronization, not lifecycle events like "mount" or "update". Each effect describes how to start synchronizing with an external system using the current render values and how to stop synchronizing in its cleanup function.',
              'Whenever any reactive value inside the dependency array changes between renders, React first runs the previous effect cleanup with the old render closure, then runs the new effect body with the new render closure. When the component unmounts, React executes the final cleanup.',
              'Because Effects are strictly for synchronizing with outside systems, React Strict Mode in development intentionally runs mount -> cleanup -> remount once. If an effect breaks when run twice, it is missing proper cleanup logic (such as aborting a fetch or removing an event listener).',
            ],
            internals: [
              'useEffect runs after commit. React often lets the browser paint first, but interaction-driven Effects may run before paint. Use useLayoutEffect when a measurement must complete before the browser paints.',
              'React compares each item in the dependency array against the previous render array using Object.is. An empty array [] means zero reactive dependencies, so the effect only starts on mount and cleans up on unmount. Omitting the dependency array entirely re-runs cleanup and setup after every committed render.',
              'During fiber commit, React collects passive effect fibers into a list on the Fiber root. After commit completes, passive cleanups execute first for affected fibers across the tree, and then passive effect setups run. This ordering guarantees that old subscriptions tear down before new ones attach.',
            ],
            examples: [
              {
                title: 'Abortable fetch preventing race conditions',
                language: 'tsx',
                code: `import { useEffect, useState } from 'react'

interface PackageSummary {
  name: string
  version: string
}

export function PackageBadge({ pkgName }: { pkgName: string }) {
  const [data, setData] = useState<PackageSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setError(null)

    async function load() {
      try {
        const res = await fetch(\`/api/packages/\${encodeURIComponent(pkgName)}\`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`)
        const json = (await res.json()) as PackageSummary
        setData(json)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Request failed')
      }
    }

    load()
    return () => controller.abort()
  }, [pkgName])

  if (error) return <span role="alert">{error}</span>
  if (!data) return <span>Loading...</span>
  return (
    <span>
      {data.name}@{data.version}
    </span>
  )
}`,
                explanation:
                  'Returning () => controller.abort() cancels stale in-flight requests when pkgName changes rapidly or the component unmounts, eliminating out-of-order response races.',
                walkthrough: [
                  'If pkgName switches from "react" to "vite" before the first fetch resolves, React runs cleanup and aborts the "react" request.',
                  'The catch block ignores AbortError so cancelled requests do not flash an error state.',
                  'Note that in production apps, prefer a dedicated data-fetching library (TanStack Query, SWR) or framework loader for caching, deduplication, and retries.',
                ],
              },
              {
                title: 'Synchronizing a non-React timer with cleanup',
                language: 'tsx',
                code: `import { useEffect, useState } from 'react'

export function AutoDismissToast({
  message,
  durationMs = 4000,
  onDismiss,
}: {
  message: string
  durationMs?: number
  onDismiss: () => void
}) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const id = window.setTimeout(onDismiss, durationMs)
    return () => window.clearTimeout(id)
  }, [paused, durationMs, onDismiss])

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {message}
    </div>
  )
}`,
                explanation:
                  'Every reactive value referenced inside the effect is listed in dependencies, and clearing the timeout prevents firing after pause or unmount.',
                walkthrough: [
                  'Hovering sets paused = true, which runs the cleanup (clearing the active timeout) and returns early.',
                  'Leaving hover sets paused = false, restarting the synchronization cleanly.',
                  'Because onDismiss is in the dependency array, callers should stabilize it with useCallback (or in modern React, read non-reactive event logic via useEffectEvent) so unrelated parent re-renders do not reset the timer.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Suppressing exhaustive-deps to silence stale closures',
                wrong: `useEffect(() => {
  const id = setInterval(() => {
    setCount(count + step) // step and count stay frozen forever
  }, 1000)
  return () => clearInterval(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [])`,
                right: `useEffect(() => {
  const id = setInterval(() => {
    setCount((prev) => prev + step)
  }, 1000)
  return () => clearInterval(id)
}, [step])`,
                why: 'Hiding dependencies traps the effect inside its mount-time closure. Using a functional updater removes count as a dependency, and declaring step lets React re-sync cleanly when step changes.',
              },
              {
                title: 'Missing cleanup on event listeners or fetches',
                wrong: `useEffect(() => {
  window.addEventListener('resize', onResize)
}, [onResize])`,
                right: `useEffect(() => {
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}, [onResize])`,
                why: 'Without cleanup, every re-sync stacks another duplicate listener in memory, causing leaked handlers and repeated executions.',
              },
              {
                title: 'Defining an object or function inside render and putting it in deps',
                wrong: `const options = { roomId }
useEffect(() => {
  const conn = connect(options)
  return () => conn.disconnect()
}, [options])`,
                right: `useEffect(() => {
  const conn = connect({ roomId })
  return () => conn.disconnect()
}, [roomId])`,
                why: 'options is a brand new object reference on every render, causing the effect to disconnect and reconnect on every single render even when roomId is unchanged.',
              },
            ],
            bestPractices: [
              'Always return a cleanup function for timers, event listeners, WebSockets, Observers, and AbortControllers.',
              'Keep each useEffect focused on one independent synchronization concern rather than bundling unrelated logic into a single giant effect.',
              'Move object/function literals created from reactive props inside the effect body so dependencies remain primitive values.',
              'Treat the eslint-plugin-react-hooks exhaustive-deps rule as a bug detector; rewrite the code rather than disabling the rule.',
              'Respect React Strict Mode double-effect runs in development—they expose real missing cleanup bugs.',
            ],
            realWorld: [
              'Attaching ResizeObserver or IntersectionObserver instances to measure elements or trigger lazy loading.',
              'Connecting and reconnecting a live WebSocket or EventSource when the active channel ID changes.',
              'Synchronizing theme classes or document.title with React state inside the browser document.',
            ],
            performance:
              'Passive Effects often run after paint, but interaction-driven Effects may run before paint. Avoid expensive synchronous work in either case. However, calling setState synchronously inside an effect forces a second render pass and visual flash. If a value can be computed during render, remove the effect entirely.',
            whenToUse: {
              use: [
                'Synchronizing with browser APIs, network subscriptions, timers, or imperative third-party libraries.',
                'Running cleanup automatically when a component leaves the tree or its target resource changes.',
              ],
              avoid: [
                'Transforming props or state into derived values (compute during render instead).',
                'Handling user-triggered actions like form submits or button clicks (use event handlers).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React Strict Mode run useEffect twice in development?',
                a: 'React immediately runs mount -> cleanup -> setup again to verify that your effect is resilient to remounting and properly tears down subscriptions, timers, or requests. This does not happen in production builds.',
              },
              {
                q: 'When does useEffect cleanup run relative to the next render?',
                a: 'After the new render commits to the DOM and before the new effect body runs, cleanup executes using the closure values captured during the previous render.',
              },
              {
                q: 'How is an effect async function properly written inside useEffect?',
                a: 'The effect callback itself cannot be async because async functions return a Promise instead of a cleanup function. Define an inner async function and call it inside the effect, keeping the returned cleanup synchronous.',
              },
            ],
            insights: [
              'If you write a useEffect that only calls setState and touches no external system, that is almost always a design flaw—read the next lesson on replacing unnecessary effects.',
              'Whenever an effect reads a value that should NOT re-trigger synchronization (like a logging theme inside a chat connection), check whether useEffectEvent fits instead of disabling lint.',
            ],
          },
          docs: [
            { label: 'useEffect API Reference', url: 'https://react.dev/reference/react/useEffect' },
            {
              label: 'Synchronizing with Effects',
              url: 'https://react.dev/learn/synchronizing-with-effects',
            },
            {
              label: 'Lifecycle of Reactive Effects',
              url: 'https://react.dev/learn/lifecycle-of-reactive-effects',
            },
          ],
        },
        {
          id: 'you-might-not-need-effect',
          title: 'You Might Not Need an Effect',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Eliminate redundant state-syncing effects, stale renders, and effect chains by computing values during render and moving actions into event handlers.',
          prerequisites: ['use-effect', 'use-state', 'pure-rendering-basics'],
          related: ['preserving-resetting-state', 'lifting-state-up', 'custom-hooks'],
          quick: {
            explanation:
              'If there is no external system involved, you usually do not need useEffect. Derived data belongs in render, user actions belong in event handlers, and resetting a component on prop change belongs to a key.',
            whatItMeans:
              'Every unnecessary effect causes an extra commit-and-re-render pass, briefly paints stale UI, and creates tangled chains of state updates that are hard to trace.',
            whyItExists:
              'Developers coming from imperative or older React lifecycle patterns instinctively reach for useEffect to "react" to prop changes. React 19 documentation emphasizes pure calculation during render instead.',
            whereUsed:
              'Filtering/sorting lists, computing form totals, resetting editors when switching selected items, and sending analytics events on clicks or submits.',
            example: {
              title: 'Deriving filtered data directly during render',
              language: 'tsx',
              code: `import { useState } from 'react'

interface Item {
  id: string
  name: string
  inStock: boolean
}

export function InventoryList({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('')
  const [onlyInStock, setOnlyInStock] = useState(false)

  // Computed during render — zero extra state, zero useEffect
  const normalized = query.trim().toLowerCase()
  const visibleItems = items.filter((item) => {
    if (onlyInStock && !item.inStock) return false
    return item.name.toLowerCase().includes(normalized)
  })

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter items"
      />
      <label>
        <input
          type="checkbox"
          checked={onlyInStock}
          onChange={(e) => setOnlyInStock(e.target.checked)}
        />
        In stock only
      </label>
      <p>{visibleItems.length} matching items</p>
    </div>
  )
}`,
              explanation:
                'Computing visibleItems synchronously keeps state minimal and guarantees the rendered count can never fall out of sync with items, query, or onlyInStock.',
            },
          },
          deep: {
            overview: [
              'Most bugs involving useEffect share one root cause: using Effects to orchestrate internal React data flow instead of talking to an external system. When you compute filteredItems inside an Effect and call setFilteredItems, React first renders with stale filteredItems, commits to the DOM, fires the Effect, sets state, and immediately renders the entire subtree a second time.',
              'Removing redundant Effects simplifies components dramatically. Derived strings, totals, and filtered arrays can be computed inline during render (wrapping genuinely expensive work in useMemo). Resetting local draft state when an entity ID changes is solved declaratively with key={entityId} on the child component.',
              'Ask one diagnostic question before typing useEffect: "Why does this code need to run?" If the answer is "because the user clicked/submitted something", put it in the event handler. If the answer is "because the component was displayed with these props", compute it during render. Only if the answer is "to stay synchronized with an external system" does useEffect belong.',
            ],
            internals: [
              'When an Effect calls setState synchronously after commit, React marks the Fiber dirty and schedules an immediate follow-up render pass before returning control to the user. In chained Effects (Effect A sets state B, Effect B sets state C), a single prop change triggers three or four cascaded render/commit cycles.',
              'By contrast, passing a key prop such as <CommentEditor key={postId} postId={postId} /> instructs React reconciliation to unmount the old Fiber and mount a fresh Fiber with clean initial state in a single pass—no stale draft ever flashes on screen.',
              'Reading external browser stores (like navigator.onLine or localStorage across tabs) is better handled with useSyncExternalStore than ad-hoc useEffect + useState pairs, because useSyncExternalStore prevents tearing during concurrent renders and supports server rendering snapshots cleanly.',
            ],
            examples: [
              {
                title: 'Resetting component state with key instead of an Effect',
                language: 'tsx',
                code: `import { useState } from 'react'

interface User {
  id: string
  bio: string
}

export function ProfileEditorPage({ user }: { user: User }) {
  // Changing user.id gives React a new component identity and resets draft automatically
  return <BioEditor key={user.id} initialBio={user.bio} />
}

function BioEditor({ initialBio }: { initialBio: string }) {
  const [draft, setDraft] = useState(initialBio)

  return (
    <textarea
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      aria-label="Edit biography"
    />
  )
}`,
                explanation:
                  'Using key={user.id} eliminates the useEffect(() => setDraft(user.bio), [user]) pattern and prevents briefly showing the previous user bio.',
                walkthrough: [
                  'When user.id changes from "u1" to "u2", React discards the old BioEditor Fiber and mounts a new one initialized with user.bio.',
                  'Zero double-render occurs because draft starts with the correct value on the very first render.',
                  'Local focus, scroll position, and any nested child state inside BioEditor also reset cleanly.',
                ],
              },
              {
                title: 'Moving user-triggered side effects into event handlers',
                language: 'tsx',
                code: `import { useState } from 'react'

interface Product {
  id: string
  name: string
}

export function ProductCard({
  product,
  onAddToCart,
  onNotify,
}: {
  product: Product
  onAddToCart: (id: string) => void
  onNotify: (msg: string) => void
}) {
  const [justAdded, setJustAdded] = useState(false)

  function handleBuyClick() {
    onAddToCart(product.id)
    onNotify(\`Added \${product.name} to cart\`)
    setJustAdded(true)
  }

  return (
    <button onClick={handleBuyClick}>
      {justAdded ? 'Added!' : 'Add to cart'}
    </button>
  )
}`,
                explanation:
                  'Firing notifications and analytics inside handleBuyClick ensures they run exactly when the user clicks—not accidentally again if the page refreshes or re-mounts with state persisted.',
                walkthrough: [
                  'Event handlers know *why* the update happened; Effects only know *what* state changed after the fact.',
                  'Putting onNotify inside a useEffect watching isInCart would falsely fire a toast when loading a page with pre-existing cart items.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Chaining Effects together to derive sequential state',
                wrong: `useEffect(() => {
  if (card?.isGold) setGoldCount((c) => c + 1)
}, [card])

useEffect(() => {
  if (goldCount >= 3) setRound((r) => r + 1)
}, [goldCount])`,
                right: `function handlePlayCard(nextCard: { isGold: boolean }) {
  const nextGoldCount = nextCard.isGold ? goldCount + 1 : goldCount
  setGoldCount(nextGoldCount)
  if (nextGoldCount >= 3) {
    setRound((r) => r + 1)
    setGoldCount(0)
  }
}`,
                why: 'Chained Effects multiply render passes and obscure state invariants. Calculating the next state directly inside the event handler updates everything in one atomic batch.',
              },
              {
                title: 'Mirroring props into state via useEffect',
                wrong: `const [fullName, setFullName] = useState('')
useEffect(() => {
  setFullName(\`\${firstName} \${lastName}\`)
}, [firstName, lastName])`,
                right: `const fullName = \`\${firstName} \${lastName}\``,
                why: 'Duplicating props into state forces an extra render every time props change and introduces transient stale frames.',
              },
              {
                title: 'Sending POST requests from useEffect when a button was clicked',
                wrong: `useEffect(() => {
  if (submitted) postOrder(order)
}, [submitted, order])`,
                right: `async function handleSubmit() {
  await postOrder(order)
  setSubmitted(true)
}`,
                why: 'POST requests belong to the specific user interaction (or a React 19 Form Action), not to passive rendering synchronization.',
              },
            ],
            bestPractices: [
              'Compute derived state synchronously during render; reserve useMemo strictly for demonstrably expensive calculations.',
              'Use a key prop on a child component to reset all its local state when switching entities.',
              'Keep imperative actions triggered by clicks, drags, or submits inside event handlers rather than watching boolean flags in Effects.',
              'Use useSyncExternalStore when subscribing to external mutable stores outside React.',
              'Share common logic between event handlers via plain helper functions, not via Effects.',
            ],
            realWorld: [
              'Searchable/sortable data tables that derive filtered rows inline from query + sort state.',
              'Master-detail editors (email drafts, issue editors) keyed by selected item ID to eliminate cross-record state leaks.',
              'Checkout flows firing analytics and payment requests directly inside submit handlers or Form Actions.',
            ],
            performance:
              'Eliminating redundant state-sync Effects cuts render counts in half immediately—often the highest-ROI performance win in real React codebases—without adding a single useMemo or React.memo.',
            whenToUse: {
              use: [
                'Whenever reviewing or refactoring components that contain useEffect hooks calling setState.',
                'When designing state shapes for derived totals, filters, selection drafts, or multi-step forms.',
              ],
              avoid: [
                'Do not force derived calculation during render if the value comes from an external non-React subscription (use useEffect or useSyncExternalStore).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the performance and UX cost of deriving state inside useEffect?',
                a: 'React renders and paints the component once with stale derived state, then executes the effect, calls setState, and re-renders the entire subtree a second time. This wastes CPU work and can cause visible flicker.',
              },
              {
                q: 'How do you reset a child component state when a prop like userId changes without using useEffect?',
                a: 'Pass key={userId} to the child component. When the key changes, React unmounts the previous instance and mounts a fresh instance with clean initial state in a single pass.',
              },
            ],
            insights: [
              'The single cleanest rule of thumb for React hooks: Effects synchronize *outward* to external systems, never *inward* between two pieces of React state.',
              'If you still need to notify a parent component when something happens, invoke the parent callback inside the same event handler where you call setState.',
            ],
          },
          docs: [
            {
              label: 'You Might Not Need an Effect',
              url: 'https://react.dev/learn/you-might-not-need-an-effect',
            },
            {
              label: 'useSyncExternalStore API Reference',
              url: 'https://react.dev/reference/react/useSyncExternalStore',
            },
          ],
        },
        {
          id: 'use-ref',
          title: 'useRef: Mutable Boxes & DOM Handles',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Persist mutable values across renders without triggering re-renders, and reference live DOM nodes safely using React 19 ref props.',
          prerequisites: ['use-state', 'use-effect'],
          related: ['use-imperative-handle-ref-prop', 'layout-insertion-effects', 'controlled-uncontrolled'],
          quick: {
            explanation:
              'useRef returns a plain mutable object { current: initialValue } that persists for the full lifetime of a component. Updating ref.current never triggers a re-render.',
            whatItMeans:
              'A ref is an escape hatch for information a component needs to remember across renders that does NOT influence rendered JSX output—such as timeout IDs, previous measurements, or DOM elements.',
            whyItExists:
              'Local variables reset every render, while useState triggers a re-render on every change. useRef bridges the gap by offering persistent mutable storage invisible to React render scheduling.',
            whereUsed:
              'Focusing inputs, scrolling elements into view, storing interval/requestAnimationFrame IDs, holding third-party chart instances, and tracking callback refs.',
            example: {
              title: 'Focusing an input via React 19 ref prop',
              language: 'tsx',
              code: `import { useRef } from 'react'

export function SearchBar() {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleShortcutClick() {
    inputRef.current?.focus()
    inputRef.current?.select()
  }

  return (
    <div className="flex gap-2">
      <input ref={inputRef} type="search" placeholder="Search docs..." />
      <button type="button" onClick={handleShortcutClick}>
        Focus search
      </button>
    </div>
  )
}`,
              explanation:
                'React attaches the mounted <input> DOM node to inputRef.current after commit and resets it back to null when the element unmounts.',
            },
          },
          deep: {
            overview: [
              'Every call to useRef(initialValue) returns the exact same { current } object identity across all re-renders of that component instance. Reading or mutating ref.current is synchronous and immediate—unlike state snapshots—which makes it ideal for imperative handles and timer bookkeeping.',
              'React 19 simplifies ref passing between components: function components now accept ref as a regular prop directly, eliminating the need for forwardRef in new code. React 19 also supports returning a cleanup function directly from callback refs (ref={(node) => { ...; return () => cleanup() }}).',
              'The golden rule of refs is never to read or write ref.current during render (except lazy one-time initialization). Because mutating a ref does not notify React, reading it in render breaks purity and can produce inconsistent UI across concurrent renders.',
            ],
            internals: [
              'Under the hood, useRef is a minimal hook stored on the Fiber memoizedState linked list. During mount, React allocates { current: initialValue } once; on subsequent renders, it returns that exact same object reference without creating any update queue.',
              'For DOM refs, React sets ref.current during the commit mutation phase once the host DOM node exists, and sets it back to null (or calls the callback ref cleanup function introduced in React 19) right before detaching the node on unmount.',
              'Because TypeScript 5.x with React 19 types distinguishes nullable DOM refs (useRef<HTMLInputElement>(null) -> RefObject<HTMLInputElement | null>), always guard accesses with optional chaining (?.) inside event handlers and Effects.',
            ],
            examples: [
              {
                title: 'Passing ref as a regular prop in React 19',
                language: 'tsx',
                code: `import { useRef, type Ref } from 'react'

interface TextFieldProps {
  label: string
  ref?: Ref<HTMLInputElement>
}

// No forwardRef wrapper needed in React 19
function TextField({ label, ref }: TextFieldProps) {
  return (
    <label className="flex flex-col gap-1">
      <span>{label}</span>
      <input ref={ref} type="text" />
    </label>
  )
}

export function InviteForm() {
  const emailRef = useRef<HTMLInputElement>(null)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!emailRef.current?.value.trim()) {
          emailRef.current?.focus()
        }
      }}
    >
      <TextField label="Email address" ref={emailRef} />
      <button type="submit">Send invite</button>
    </form>
  )
}`,
                explanation:
                  'In React 19, ref is simply an ordinary prop you destructure and forward to an underlying host element.',
                walkthrough: [
                  'Older React 18 codebases used forwardRef((props, ref) => ...); React 19 deprecates needing that wrapper for standard function components.',
                  'Typing ref?: Ref<HTMLInputElement> accepts both RefObject and callback refs cleanly.',
                ],
              },
              {
                title: 'Storing an active timeout ID without re-rendering',
                language: 'tsx',
                code: `import { useRef, useState } from 'react'

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  async function handleCopy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = window.setTimeout(() => {
      setCopied(false)
      timeoutRef.current = null
    }, 2000)
  }

  return (
    <button type="button" onClick={handleCopy}>
      {copied ? 'Copied' : 'Copy link'}
    </button>
  )
}`,
                explanation:
                  'timeoutRef keeps the latest timer ID across rapid repeated clicks so the previous timeout can be cleared before scheduling a new one.',
                walkthrough: [
                  'Updating timeoutRef.current does not cause an unnecessary re-render.',
                  'Rapid double-clicks clear the first timer so "Copied" stays visible for a full 2 seconds after the last click.',
                  'For components that can unmount mid-timeout, pair this with a cleanup useEffect that calls window.clearTimeout(timeoutRef.current).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using useRef for values that should update the UI',
                wrong: `function Counter() {
  const countRef = useRef(0)
  return <button onClick={() => countRef.current++}>{countRef.current}</button>
}`,
                right: `function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount((c) => c + 1)}>{count}</button>
}`,
                why: 'Mutating countRef.current never schedules a re-render, so the displayed button text stays stuck at 0 forever.',
              },
              {
                title: 'Reading or writing ref.current during render',
                wrong: `function BadComponent() {
  const renderCount = useRef(0)
  renderCount.current += 1
  return <span>Rendered {renderCount.current} times</span>
}`,
                right: `// Keep render pure; mutate refs only inside event handlers or Effects.`,
                why: 'React may render a component multiple times before committing (especially in Strict Mode or Concurrent rendering). Mutating refs during render produces corrupted counts and tearing.',
              },
            ],
            bestPractices: [
              'Only touch ref.current inside event handlers, useEffect, useLayoutEffect, or callback refs—never during render (except lazy initialization guards).',
              'Use React 19 direct ref props in new components instead of forwardRef.',
              'Use callback refs with React 19 cleanup returns when managing observers or dynamic lists of DOM nodes (Map<id, HTMLElement>).',
              'Pair DOM manipulation refs with semantic accessibility attributes (e.g., move focus cleanly after closing dialogs or on invalid submit).',
            ],
            realWorld: [
              'Programmatic focus management in accessible modals, command palettes, and comboboxes.',
              'Mounting imperative canvas/WebGL/map libraries (Chart.js, Mapbox, Monaco) onto a host div.',
              'Tracking debounce timers, AbortControllers, or animation frame handles without re-render churn.',
            ],
            performance:
              'useRef reads and writes are plain JavaScript property accesses with zero scheduler overhead. Using refs for high-frequency values (like requestAnimationFrame progress or scroll deltas applied directly to CSS transforms) keeps React completely out of the 60fps hot loop.',
            whenToUse: {
              use: [
                'DOM element handles for focus, scrolling, text selection, or measurements.',
                'Mutable instance variables like timer IDs, AbortControllers, or previous scroll positions.',
              ],
              avoid: [
                'Any value displayed directly in JSX (use useState).',
                'Replacing controlled inputs solely to avoid typing a state hook when validation or live formatting is required.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the fundamental difference between useRef and a variable declared outside the component?',
                a: 'A module-level variable is shared across every mounted instance of the component, causing collisions. A ref created with useRef belongs strictly to one component instance and is garbage-collected when that instance unmounts.',
              },
              {
                q: 'What changed about refs in React 19?',
                a: 'Function components accept ref directly as a regular prop without forwardRef, and callback refs can return a cleanup function that React runs automatically when the element unmounts or the callback changes.',
              },
            ],
            insights: [
              'If you need to initialize a heavy class instance inside a ref once, guard against re-creation with if (ref.current === null) ref.current = new HeavyInstance() rather than passing new HeavyInstance() directly as the argument to useRef.',
              'When exposing only limited imperative methods (like focus() and reset()) to a parent, combine the React 19 ref prop with useImperativeHandle.',
            ],
          },
          docs: [
            { label: 'useRef API Reference', url: 'https://react.dev/reference/react/useRef' },
            {
              label: 'Manipulating the DOM with Refs',
              url: 'https://react.dev/learn/manipulating-the-dom-with-refs',
            },
            {
              label: 'React 19 Release Notes (ref as prop)',
              url: 'https://react.dev/blog/2024/12/05/react-19',
            },
          ],
        },
        {
          id: 'use-context',
          title: 'useContext & Dependency Injection',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Share theme, locale, authentication, and scoped UI state deeply through the component tree without prop drilling using React 19 Context syntax.',
          prerequisites: ['use-state', 'children-composition-basics', 'props-defaults'],
          related: ['reducer-with-context', 'component-composition', 'use-reducer'],
          interactive: 'context-theme',
          quick: {
            explanation:
              'Context lets a parent component provide a value to any descendant beneath it regardless of depth. In React 19, you render <MyContext value={...}> directly as a provider.',
            whatItMeans:
              'createContext defines a typed channel, rendering <Context value={val}> binds a value for that subtree, and useContext(Context) reads the nearest ancestor value above the calling component.',
            whyItExists:
              'Passing shared concerns like theme, locale, or current user through five or six intermediate layout components ("prop drilling") clutters APIs and couples unrelated layers.',
            whereUsed:
              'App themes, internationalization (i18n), authenticated user sessions, active routing context, and compound UI components (Tabs, Accordion, Select).',
            example: {
              title: 'React 19 Context provider syntax',
              language: 'tsx',
              code: `import { createContext, useContext, useState, type ReactNode } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  // React 19: render <ThemeContext value={...}> directly (older code uses <ThemeContext.Provider>)
  return (
    <ThemeContext value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext>
  )
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) {
    throw new Error('useTheme must be used inside <ThemeProvider>')
  }
  return value
}`,
              explanation:
                'React 19 lets you render <ThemeContext value={...}> directly while preserving full backwards compatibility with legacy <ThemeContext.Provider>.',
            },
          },
          deep: {
            overview: [
              'Context is React built-in dependency injection mechanism. A provider defines a value for its entire subtree—and nested providers for the same context override the value for their own descendants, allowing you to nest a dark sidebar inside a light main canvas naturally.',
              'Wrapping createContext and useContext behind a dedicated custom hook (like useTheme) gives you runtime guarantees and clean TypeScript narrowing: initializing context with null and throwing a descriptive error if read outside a provider eliminates silent undefined bugs.',
              'Notice that Context is NOT a global state manager by itself. It does not own or update state—it merely transports values provided by useState or useReducer above it in the tree. For simple 1–2 level sharing, passing props or composing children is often simpler and easier to trace.',
            ],
            internals: [
              'When a context provider renders with a new value that fails Object.is(prevValue, nextValue), React walks down its subtree (even bypassing React.memo boundaries) to find every Fiber registered as a consumer of that context and schedules those consumers to re-render.',
              'Because React compares the context value reference via Object.is, passing a freshly created object literal like value={{ theme, toggleTheme }} re-renders every consumer whenever the provider component re-renders for *any* reason—even unrelated parent state changes. Memoizing the value object with useMemo (or splitting state and dispatch into separate contexts) prevents spurious broadcasts.',
              'React 19 also introduces use(Context), a new API that—unlike useContext—can be called conditionally inside if blocks or loops while reading the same nearest ancestor provider.',
            ],
            examples: [
              {
                title: 'Memoizing context value and scoping updates',
                language: 'tsx',
                code: `import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

interface LocaleContextValue {
  locale: 'en' | 'ja'
  setLocale: (next: 'en' | 'ja') => void
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<'en' | 'ja'>('en')
  const setLocale = useCallback((next: 'en' | 'ja') => setLocaleState(next), [])

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale])

  return <LocaleContext value={value}>{children}</LocaleContext>
}

export function LocaleSwitch() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('LocaleSwitch requires LocaleProvider')

  return (
    <button onClick={() => ctx.setLocale(ctx.locale === 'en' ? 'ja' : 'en')}>
      Language: {ctx.locale.toUpperCase()}
    </button>
  )
}`,
                explanation:
                  'Memoizing value keeps its object reference stable when LocaleProvider re-renders for unrelated parent changes, preventing unnecessary consumer updates.',
                walkthrough: [
                  'useCallback stabilizes setLocale (though setLocaleState directly from useState is already stable).',
                  'useMemo only allocates a new context object when locale actually changes.',
                  'Consumers receive updated context immediately when locale flips from "en" to "ja", and bail out otherwise.',
                ],
              },
              {
                title: 'Compound component coordination via scoped context',
                language: 'tsx',
                code: `import { createContext, useContext, useState, type ReactNode } from 'react'

interface TabsContextValue {
  activeId: string
  setActiveId: (id: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

export function Tabs({ defaultId, children }: { defaultId: string; children: ReactNode }) {
  const [activeId, setActiveId] = useState(defaultId)
  return (
    <TabsContext value={{ activeId, setActiveId }}>
      <div role="tablist">{children}</div>
    </TabsContext>
  )
}

export function TabTrigger({ id, children }: { id: string; children: ReactNode }) {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error('TabTrigger must be rendered inside Tabs')
  const isActive = ctx.activeId === id

  return (
    <button
      role="tab"
      aria-selected={isActive}
      onClick={() => ctx.setActiveId(id)}
    >
      {children}
    </button>
  )
}`,
                explanation:
                  'Each <Tabs> instance creates its own isolated provider scope so multiple independent tab groups can coexist on the same page cleanly.',
                walkthrough: [
                  'Because state lives inside Tabs and flows via TabsContext, consumers can arrange TabTrigger inside arbitrary layout wrappers.',
                  'Throwing an explicit error if ctx is null fails fast during development if a developer misplaces TabTrigger.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Putting fast-changing unrelated state into one giant AppContext',
                wrong: `<AppContext value={{ user, theme, searchText, mousePosition }}>
  {children}
</AppContext>`,
                right: `// Split by change frequency:
<AuthContext value={user}>
  <ThemeContext value={theme}>
    {children}
  </ThemeContext>
</AuthContext>`,
                why: 'Every consumer of AppContext re-renders whenever ANY field changes. Moving mousePosition into the same context as user causes the entire app to re-render on every pointer move.',
              },
              {
                title: 'Using context to avoid passing props 1 or 2 levels down',
                wrong: `// Wrapping a single Card in CardTitleContext just to avoid title={title}`,
                right: `<Card><CardHeader title={title} /></Card>`,
                why: 'Overusing context hides data flow and couples reusable components to invisible ambient providers. Prefer explicit props or children composition first.',
              },
              {
                title: 'Forgetting React.memo cannot block context updates',
                wrong: `const HeavyChild = memo(function HeavyChild() {
  const { count } = useContext(AppContext)
  return <div>{count}</div>
})`,
                right: `// Split the context so HeavyChild only consumes the slice it reads, or read count in a wrapper and pass it as a prop.`,
                why: 'Context updates pierce directly through memo boundaries for every component that calls useContext on the changed context.',
              },
            ],
            bestPractices: [
              'Use React 19 <MyContext value={...}> shorthand in new code; recognize <MyContext.Provider value={...}> when maintaining older React codebases.',
              'Split contexts by update frequency and concern (e.g., AuthContext vs ThemeContext vs State/Dispatch split).',
              'Export a custom consumer hook (e.g., useAuth) that narrows null and throws a helpful error when used outside the provider.',
              'Memoize object context values with useMemo when the provider component can re-render independently of the context state.',
              'Before reaching for Context, verify whether passing JSX via children composition eliminates the prop drilling cleanly.',
            ],
            realWorld: [
              'Design-system themes, density tokens, and RTL direction flags consumed by hundreds of leaf primitives.',
              'Compound components (Menu, Dialog, Tabs, Combobox) sharing internal state without exposing noisy props.',
              'Authenticated user session and permission helpers scoped near the root of an app shell.',
            ],
            performance:
              'Context itself has negligible read cost, but broad context updates trigger re-renders across every consuming component—even through React.memo. Splitting high-frequency values from low-frequency values and separating state from dispatch keeps update blast radius minimal.',
            whenToUse: {
              use: [
                'Truly cross-cutting data needed by many components at arbitrary tree depths.',
                'Scoped coordination between parent and child compound components.',
              ],
              avoid: [
                'Passing data one or two levels down (prefer explicit props or children).',
                'High-frequency state updates (scroll position, drag coordinates, fast live feeds) consumed selectively across large subtrees—consider an external store (Zustand / useSyncExternalStore).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between React 19 Context syntax and legacy Context syntax?',
                a: 'In React 19 you can render <ThemeContext value="dark"> directly instead of <ThemeContext.Provider value="dark">. The legacy .Provider property still works for backwards compatibility.',
              },
              {
                q: 'Does React.memo prevent a component from re-rendering when a context it consumes changes?',
                a: 'No. React.memo only skips re-renders caused by unchanged parent props. If a component calls useContext on a context whose value changed under Object.is, React still re-renders that component.',
              },
              {
                q: 'How does React 19 use(Context) differ from useContext(Context)?',
                a: 'Unlike useContext, use(Context) can be called conditionally inside if statements, loops, and after early returns, while still subscribing to the nearest ancestor provider.',
              },
            ],
            insights: [
              'Splitting state and dispatch into two separate contexts lets action-only components (like an "Add to cart" button) avoid re-rendering whenever the cart items array updates.',
              'Remember that passing children through a provider wrapper (<ThemeProvider><App /></ThemeProvider>) does NOT re-render <App /> automatically when ThemeProvider state updates—only actual context consumers re-render.',
            ],
          },
          docs: [
            { label: 'useContext API Reference', url: 'https://react.dev/reference/react/useContext' },
            {
              label: 'Passing Data Deeply with Context',
              url: 'https://react.dev/learn/passing-data-deeply-with-context',
            },
            { label: 'use API Reference (React 19)', url: 'https://react.dev/reference/react/use' },
          ],
        },
        {
          id: 'use-reducer',
          title: 'useReducer & Explicit State Machines',
          level: 'Core',
          readTime: '10 min',
          summary:
            'Centralize complex, interdependent state transitions into a pure, testable reducer function driven by typed discriminated-union actions.',
          prerequisites: ['use-state', 'immutable-updates'],
          related: ['reducer-with-context', 'use-context', 'custom-hooks'],
          interactive: 'reducer-cart',
          quick: {
            explanation:
              'useReducer manages state by passing dispatched action objects to a pure reducer function (state, action) => nextState.',
            whatItMeans:
              'Instead of scattering multiple setState calls across event handlers to describe *how* to update fields, event handlers dispatch descriptive events describing *what happened* (e.g., { type: "item_added" }).',
            whyItExists:
              'When state contains several related fields or invariants (loading/error/data, undo stacks, shopping carts), coordinating updates inside a single pure reducer prevents impossible states and makes logic straightforward to unit-test without rendering React.',
            whereUsed:
              'Shopping carts, multi-step wizards, async fetch state machines, filter toolbars with interdependent controls, and local undo/redo editors.',
            example: {
              title: 'Typed shopping cart reducer',
              language: 'tsx',
              code: `import { useReducer } from 'react'

interface CartItem {
  id: string
  name: string
  qty: number
}

type CartAction =
  | { type: 'added'; id: string; name: string }
  | { type: 'decremented'; id: string }
  | { type: 'cleared' }

function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'added': {
      const existing = state.find((item) => item.id === action.id)
      if (existing) {
        return state.map((item) =>
          item.id === action.id ? { ...item, qty: item.qty + 1 } : item,
        )
      }
      return [...state, { id: action.id, name: action.name, qty: 1 }]
    }
    case 'decremented':
      return state
        .map((item) => (item.id === action.id ? { ...item, qty: item.qty - 1 } : item))
        .filter((item) => item.qty > 0)
    case 'cleared':
      return []
  }
}

export function MiniCart() {
  const [items, dispatch] = useReducer(cartReducer, [])

  return (
    <div>
      <button onClick={() => dispatch({ type: 'added', id: 'mug', name: 'Ceramic Mug' })}>
        Add mug
      </button>
      <button onClick={() => dispatch({ type: 'cleared' })}>Clear</button>
      <p>Total units: {items.reduce((sum, item) => sum + item.qty, 0)}</p>
    </div>
  )
}`,
              explanation:
                'Every cart invariant (incrementing duplicates, removing items at qty 0, clearing) lives in one pure, exhaustively typed function.',
            },
          },
          deep: {
            overview: [
              'useReducer separates *what happened* (actions dispatched from UI interactions) from *how state changes* (pure transition rules in the reducer). In TypeScript, modeling actions as a discriminated union guarantees every branch is checked exhaustively at compile time.',
              'Because the reducer is just a plain function taking (state, action) and returning nextState, you can import it directly into a unit test runner and verify edge cases in milliseconds—with no DOM, no rendering, and no mocking.',
              'A third optional initializer argument—useReducer(reducer, initialArg, init)—lets you lazily compute complex initial state only once on mount, mirroring the lazy initializer pattern of useState.',
            ],
            internals: [
              'Internally in React, useState and useReducer share the exact same fiber hook queue implementation; in fact, useState is essentially a specialized useReducer built around a basicStateReducer.',
              'The dispatch function returned by useReducer has a guaranteed stable identity for the lifetime of the mounted component. Passing dispatch down through props or Context never invalidates React.memo checks or Effect dependencies.',
              'Returning the exact same state reference from a reducer case (return state) signals no change; React compares with Object.is and bails out of re-rendering.',
            ],
            examples: [
              {
                title: 'Impossible-state-proof async state machine',
                language: 'tsx',
                code: `import { useReducer } from 'react'

type LoadState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string }

type LoadAction<T> =
  | { type: 'start' }
  | { type: 'resolve'; data: T }
  | { type: 'reject'; message: string }

function loadReducer<T>(state: LoadState<T>, action: LoadAction<T>): LoadState<T> {
  switch (action.type) {
    case 'start':
      return { status: 'loading' }
    case 'resolve':
      return state.status === 'loading' ? { status: 'success', data: action.data } : state
    case 'reject':
      return state.status === 'loading' ? { status: 'error', message: action.message } : state
  }
}

export function StatusBanner() {
  const [state, dispatch] = useReducer(loadReducer<string>, { status: 'idle' })

  return (
    <div>
      <button onClick={() => dispatch({ type: 'start' })}>Start</button>
      <button onClick={() => dispatch({ type: 'resolve', data: 'Ready' })}>Finish</button>
      <span>State: {state.status}</span>
    </div>
  )
}`,
                explanation:
                  'Using a discriminated union eliminates impossible combinations like isLoading: true alongside error: "Timeout", and guarding on state.status ignores stale resolutions.',
                walkthrough: [
                  'Separate boolean flags allow 2^n combinations, most of which are invalid; a discriminated union enforces valid states only.',
                  'If a late resolve arrives after the state is no longer loading, returning state avoids corrupting UI and bails out cleanly.',
                ],
              },
              {
                title: 'Lazy initialization with the 3rd useReducer argument',
                language: 'tsx',
                code: `import { useReducer } from 'react'

interface TodoState {
  items: string[]
  draft: string
}

type Action =
  | { type: 'draft_changed'; value: string }
  | { type: 'submitted' }

function initTodos(seedText: string): TodoState {
  return {
    items: seedText.split(',').map((s) => s.trim()).filter(Boolean),
    draft: '',
  }
}

function todoReducer(state: TodoState, action: Action): TodoState {
  switch (action.type) {
    case 'draft_changed':
      return { ...state, draft: action.value }
    case 'submitted': {
      const trimmed = state.draft.trim()
      if (!trimmed) return state
      return { items: [...state.items, trimmed], draft: '' }
    }
  }
}

export function SeededTodos({ seed }: { seed: string }) {
  const [state, dispatch] = useReducer(todoReducer, seed, initTodos)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        dispatch({ type: 'submitted' })
      }}
    >
      <input
        value={state.draft}
        onChange={(e) => dispatch({ type: 'draft_changed', value: e.target.value })}
      />
      <ul>
        {state.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </form>
  )
}`,
                explanation:
                  'Passing initTodos as the third argument ensures string splitting runs once on mount rather than on every re-render.',
                walkthrough: [
                  'Passing initTodos(seed) as the second argument would execute on every render even though React ignores the return value after mount.',
                  'Passing initTodos as the third argument lets React call it lazily with seed during mount only.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Mutating state directly inside a reducer case',
                wrong: `case 'added':
  state.items.push(action.item)
  return state`,
                right: `case 'added':
  return { ...state, items: [...state.items, action.item] }`,
                why: 'Returning the mutated state object keeps the exact same Object.is reference, so React ignores the update completely.',
              },
              {
                title: 'Performing side effects (fetch, localStorage, alert) inside the reducer',
                wrong: `case 'saved':
  fetch('/api/save', { method: 'POST', body: JSON.stringify(state) })
  return { ...state, saving: true }`,
                right: `// Dispatch state transitions from event handlers; perform fetch in the event handler or Effect.`,
                why: 'Reducers must be pure functions. React Strict Mode calls reducers twice in development to expose impure side effects.',
              },
            ],
            bestPractices: [
              'Name action types after past-tense user events ("item_added", "filter_reset") rather than low-level setters ("set_items").',
              'Use TypeScript discriminated unions for both action types and multi-phase state objects.',
              'Keep reducers completely pure and immutable; return the exact state parameter when an action is a no-op.',
              'Export the reducer function so complex transition logic can be unit-tested independently of React.',
              'Pass a lazy init function as the third argument when building initial state is non-trivial.',
            ],
            realWorld: [
              'Shopping carts with coupons, quantity rules, shipping thresholds, and stock caps.',
              'Multi-step onboarding or checkout wizards with back/next validation and draft recovery.',
              'Interactive filter bars combining search text, tags, sort order, and page cursors inside one coherent state machine.',
            ],
            performance:
              'Passing a single stable dispatch callback down deep trees avoids creating and passing half a dozen separate event-handler props that invalidate memoized children.',
            whenToUse: {
              use: [
                'Multiple interdependent state fields that frequently change together.',
                'State transitions with invariants that benefit from pure unit testing.',
                'When combined with Context to scale state cleanly across a feature subtree.',
              ],
              avoid: [
                'Single independent values like a boolean modal toggle or text input (useState is clearer).',
                'Remote server cache state that belongs in a query library or server loader.',
              ],
            },
            interviewQuestions: [
              {
                q: 'When should you prefer useReducer over multiple useState calls?',
                a: 'When state updates depend on multiple previous fields, enforce invariants across transitions, or would benefit from naming domain events clearly and unit-testing the transition logic outside components.',
              },
              {
                q: 'Why is the dispatch function safe to pass through Context or omit from Effect dependencies?',
                a: 'React guarantees that dispatch keeps a stable function identity for the entire lifetime of the mounted component fiber.',
              },
            ],
            insights: [
              'Combining useReducer with two Contexts (one for state, one for dispatch) gives you a clean, zero-dependency feature store right inside React.',
              'Never write a catch-all setter action like { type: "set_field", key, value } for everything—if you need that, you lose the invariant safety that makes reducers worthwhile.',
            ],
          },
          docs: [
            { label: 'useReducer API Reference', url: 'https://react.dev/reference/react/useReducer' },
            {
              label: 'Extracting State Logic into a Reducer',
              url: 'https://react.dev/learn/extracting-state-logic-into-a-reducer',
            },
          ],
        },
        {
          id: 'custom-hooks',
          title: 'Custom Hooks',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Extract stateful logic, subscriptions, and effect lifecycles into composable use* functions that share behavior—never state—across components.',
          prerequisites: ['use-state', 'use-effect', 'use-ref'],
          related: ['custom-hook-patterns', 'use-effect', 'component-composition'],
          quick: {
            explanation:
              'A custom hook is a JavaScript function whose name starts with "use" and that calls other React hooks inside it, letting you reuse stateful logic cleanly across components.',
            whatItMeans:
              'Each component that calls a custom hook gets its own completely isolated state and effect instances. Only the *logic* is shared, not the stored data.',
            whyItExists:
              'Without custom hooks, reusing effects or stateful patterns requires awkward render props or higher-order components that create deep wrapper trees.',
            whereUsed:
              'Debounced values, media queries, online/offline status, keyboard shortcuts, pagination controls, clipboard actions, and feature-specific domain hooks.',
            example: {
              title: 'Reusable useDebouncedValue hook',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react'

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(id)
  }, [value, delayMs])

  return debounced
}`,
              explanation:
                'Any search input can call const debouncedQuery = useDebouncedValue(query, 250) without duplicating timer setup and cleanup boilerplate.',
            },
          },
          deep: {
            overview: [
              'Custom hooks are the primary abstraction for sharing stateful behavior in modern React. By naming the function with a leading "use" prefix (like useOnlineStatus or useMediaQuery), React linters and developers immediately know the function obeys the Rules of Hooks.',
              'Crucially, calling the same custom hook in two sibling components produces two completely independent sets of state slots and Effects—it is mathematically identical to inlining the hook calls directly inside each component body.',
              'The strongest custom hooks hide messy low-level synchronization (addEventListener, ResizeObserver, AbortController) behind a small, declarative, domain-oriented API. Avoid creating vague "lifecycle wrapper" hooks like useMount or useLifeCycle—they obscure data flow and bypass React dependency checking.',
            ],
            internals: [
              'React has no special runtime concept of a "custom hook." When a component invokes useDebouncedValue, its inner useState and useEffect calls simply append nodes to the *calling component* Fiber memoizedState linked list in execution order.',
              'This explains why custom hooks must also follow the Rules of Hooks: calling a custom hook conditionally shifts the Fiber hook cursor for everything called afterward in the parent component.',
              'If a custom hook returns an event handler or helper function, keep it consistent across renders (or document clearly if consumers pass it into Effects). Returning a tuple ([value, toggle]) works nicely for 2-item APIs that callers rename freely; returning an object ({ data, error, retry }) scales better for 3+ items.',
            ],
            examples: [
              {
                title: 'Subscribing safely to browser online status with useSyncExternalStore',
                language: 'tsx',
                code: `import { useSyncExternalStore } from 'react'

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true, // server snapshot
  )
}`,
                explanation:
                  'Encapsulating useSyncExternalStore inside useOnlineStatus gives every consumer a tear-free, SSR-safe boolean in a single line.',
                walkthrough: [
                  'subscribeOnline is defined at module scope so its reference never changes between renders.',
                  'The third argument provides the server-render snapshot (true) to prevent hydration mismatches.',
                  'Consumers simply call const isOnline = useOnlineStatus() with zero effect boilerplate.',
                ],
              },
              {
                title: 'Domain hook encapsulating toggle and keyboard Escape',
                language: 'tsx',
                code: `import { useCallback, useEffect, useState } from 'react'

export function useDisclosure(initialOpen = false) {
  const [isOpen, setIsOpen] = useState(initialOpen)

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen((prev) => !prev), [])

  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, close])

  return { isOpen, open, close, toggle }
}`,
                explanation:
                  'useDisclosure combines state, stable control helpers, and conditional Escape key handling into one ergonomic primitive for modals, drawers, and popovers.',
                walkthrough: [
                  'The Escape listener is only attached while isOpen is true, keeping closed components completely idle.',
                  'open, close, and toggle use useCallback with empty deps so consumers can safely pass them to memoized children.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Omitting the "use" prefix on a function that calls hooks',
                wrong: `function fetchUser(id: string) {
  const [user, setUser] = useState(null)
  // ...
}`,
                right: `function useUser(id: string) {
  const [user, setUser] = useState(null)
  // ...
}`,
                why: 'Without the "use" prefix, eslint-plugin-react-hooks cannot verify Rules of Hooks compliance for either the helper or its callers.',
              },
              {
                title: 'Thinking a custom hook shares state between two components',
                wrong: `// ComponentA and ComponentB both call useCart() expecting identical items`,
                right: `// Lift shared state to a common parent or Context provider, then read it inside useCart().`,
                why: 'Custom hooks share logic only. Each call site gets its own independent Fiber state slots.',
              },
              {
                title: 'Hiding generic lifecycle wrappers like useMount(fn)',
                wrong: `function useMount(fn: () => void) {
  useEffect(() => {
    fn()
  }, [])
}`,
                right: `// Write concrete, purpose-named hooks like useDocumentTitle(title) or useEventListener(...)`,
                why: 'Generic lifecycle wrappers defeat exhaustive-deps analysis and silently trap stale closures inside fn.',
              },
            ],
            bestPractices: [
              'Always prefix custom hooks with "use" followed by a capital letter.',
              'Name hooks after their domain purpose (useScrollPosition, useDebouncedValue) rather than mechanical wrappers (useMount).',
              'If a function does not call any React hooks, make it a plain utility function without the "use" prefix.',
              'Keep hook return values predictable and well-typed (tuple for 2 renameable values, object for 3+ named fields).',
              'Pair external browser subscriptions inside custom hooks with useSyncExternalStore when SSR or concurrent tearing matters.',
            ],
            realWorld: [
              'Shared design-system hooks (useDisclosure, useMediaQuery, useFocusTrap, useClickOutside).',
              'Browser capability hooks (useOnlineStatus, useLocalStorage, usePrefersReducedMotion).',
              'Feature hooks grouping a reducer, selectors, and async commands for clean thin UI components.',
            ],
            performance:
              'Extracting a custom hook adds zero runtime overhead compared to calling the same hooks directly in the component. Watch out for returning unmemoized objects or functions when consumers place them directly inside dependency arrays or memoized props.',
            whenToUse: {
              use: [
                'When two or more components duplicate the same hook/effect orchestration.',
                'To separate complex synchronization logic from readable JSX rendering inside a single large component.',
              ],
              avoid: [
                'Pure calculations or formatters that call no hooks (write normal functions).',
                'When the abstraction only wraps a single trivial useState without meaningful domain invariants.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Does calling a custom hook in two different components share state between them?',
                a: 'No. Every call executes within the caller Fiber and allocates its own independent state and effect nodes. To share actual state across components, lift it up or provide it through Context or an external store.',
              },
              {
                q: 'Why must custom hooks start with "use"?',
                a: 'It is a strict React convention used by both developers and static analysis tools (eslint-plugin-react-hooks) to recognize that the function may call hooks internally and enforce the Rules of Hooks.',
              },
            ],
            insights: [
              'A great test of a custom hook is asking: "Can I explain what it synchronizes with in one short sentence?" If not, split it into smaller, composable hooks.',
              'Custom hooks make your code easier to read even when used in only one component, by turning 40 lines of event-listener plumbing into a single named line.',
            ],
          },
          docs: [
            {
              label: 'Reusing Logic with Custom Hooks',
              url: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
            },
          ],
        },
      ],
    },
    {
      id: 'component-state-flow',
      title: 'Component Architecture & State Flow',
      summary:
        'Design clean component boundaries, unidirectional data flow, composition APIs, and predictable reconciliation identities.',
      lessons: [
        {
          id: 'lifecycle-concepts',
          title: 'Component Lifecycle & Effect Mental Model',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Understand mounting, updating, committing, and unmounting in modern React 19—and why Effects model synchronization rather than class lifecycle callbacks.',
          prerequisites: ['use-effect', 'pure-rendering-basics'],
          related: ['preserving-resetting-state', 'reconciliation-diffing', 'layout-insertion-effects'],
          quick: {
            explanation:
              'Every component goes through three phases—render (pure calculation), commit (applying DOM changes), and cleanup/effect synchronization—repeated across mount, updates, and unmount.',
            whatItMeans:
              'Instead of thinking in class methods (componentDidMount, componentDidUpdate, componentWillUnmount), modern React groups each external synchronization and its teardown together inside one useEffect.',
            whyItExists:
              'Class lifecycle methods forced developers to split one subscription across three disconnected methods, causing frequent mismatches and memory leaks when props updated.',
            whereUsed:
              'Debugging unexpected re-mounts, timing DOM measurements, understanding why Strict Mode invokes renders/Effects twice, and reasoning about animation enter/exit timing.',
            example: {
              title: 'Render -> Commit -> Passive Effect execution order',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react'

export function LifecycleTrace({ label }: { label: string }) {
  const [count, setCount] = useState(0)

  console.log('1. Render phase (pure):', label, count)

  useEffect(() => {
    console.log('2. Passive Effect setup:', label, count)
    return () => {
      console.log('3. Effect cleanup (before re-sync or unmount):', label, count)
    }
  }, [label, count])

  return (
    <button onClick={() => setCount((c) => c + 1)}>
      {label}: {count}
    </button>
  )
}`,
              explanation:
                'The component body runs purely during render; after React commits DOM nodes and the browser paints, useEffect setup runs. On updates, previous cleanup runs before the next setup.',
            },
          },
          deep: {
            overview: [
              'In modern React, a component lifecycle begins when React renders it into the tree for the first time (mount), continues as React re-renders it in response to changed props, state, or context (update), and ends when React removes its node from the tree (unmount).',
              'Crucially, "render" and "commit" are distinct phases. During the render phase, React calls your function component to produce a virtual element tree—it may pause, abort, or repeat this phase without touching the DOM. During the commit phase, React synchronously applies minimal mutations to the real DOM, updates refs, runs useLayoutEffect, and then yields so the browser can paint before running passive useEffect hooks.',
              'Class lifecycle APIs treated mounting and updating as fundamentally different events, encouraging missed cleanup bugs on prop changes. Thinking of an Effect as a self-contained start/stop synchronization loop unifies mount, update, and unmount automatically.',
            ],
            internals: [
              'React builds a work-in-progress Fiber tree during the render phase (reconciliation). Because no visible DOM mutations occur during render, React 19 concurrent features (like Transitions and Suspense) can pause or discard work safely.',
              'Once reconciliation finishes, React executes the commit phase synchronously in three sub-phases: before-mutation (reading snapshots like scroll offset), mutation (inserting/updating/removing DOM nodes and detaching old refs), and layout (attaching new refs and executing useLayoutEffect synchronously before paint).',
              'Passive Effects (useEffect) run after commit. React often lets the browser paint first, but the timing can vary, especially for interaction-driven updates. Cleanups always execute using the previous render closure values before the new setup runs.',
            ],
            examples: [
              {
                title: 'Comparing useLayoutEffect vs useEffect timing',
                language: 'tsx',
                code: `import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function MeasuredTooltip({ text }: { text: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  // Runs synchronously after DOM mutation, BEFORE browser paints
  useLayoutEffect(() => {
    if (boxRef.current) {
      setHeight(boxRef.current.getBoundingClientRect().height)
    }
  }, [text])

  // Runs asynchronously AFTER browser paints
  useEffect(() => {
    document.title = \`Tooltip height: \${Math.round(height)}px\`
  }, [height])

  return (
    <div ref={boxRef}>
      <p>{text}</p>
      <small>Measured height: {Math.round(height)}px</small>
    </div>
  )
}`,
                explanation:
                  'useLayoutEffect prevents visual flicker when adjusting layout directly from DOM measurements; useEffect handles external synchronization after commit, with paint timing dependent on the update.',
                walkthrough: [
                  'If height were measured inside useEffect, the browser could briefly paint "0px" before jumping to the measured height.',
                  'useLayoutEffect blocks paint briefly—reserve it strictly for DOM layout measurements and scroll/position adjustments.',
                ],
              },
              {
                title: 'Keeping mount/update/unmount symmetrical in one Effect',
                language: 'tsx',
                code: `import { useEffect } from 'react'

interface ChatConnection {
  connect: () => void
  disconnect: () => void
}

declare function createConnection(roomId: string): ChatConnection

export function ChatRoom({ roomId }: { roomId: string }) {
  useEffect(() => {
    const connection = createConnection(roomId)
    connection.connect()
    return () => {
      connection.disconnect()
    }
  }, [roomId])

  return <p>Connected to room: {roomId}</p>
}`,
                explanation:
                  'A single Effect handles mounting into room A, switching to room B (disconnect A -> connect B), and unmounting (disconnect B).',
                walkthrough: [
                  'In class components, forgetting to handle roomId changes inside componentDidUpdate was a classic bug.',
                  'With useEffect, start and stop live together and re-run cleanly whenever roomId changes.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Treating useEffect([], ...) as identical to componentDidMount without cleanup',
                wrong: `useEffect(() => {
  const socket = new WebSocket(url)
  // Missing return () => socket.close()
}, [])`,
                right: `useEffect(() => {
  const socket = new WebSocket(url)
  return () => socket.close()
}, [url])`,
                why: 'In React Strict Mode (and whenever a route unmounts or url changes), missing cleanup leaks sockets and attaches duplicate handlers.',
              },
              {
                title: 'Assuming every render commits DOM changes',
                wrong: `function Logger({ value }: { value: number }) {
  analytics.send(value) // Fires even for discarded concurrent renders!
  return <span>{value}</span>
}`,
                right: `function Logger({ value }: { value: number }) {
  // Put external writes inside event handlers or Effects
  return <span>{value}</span>
}`,
                why: 'Rendering can execute multiple times or be abandoned during Transitions or Suspense. Only the commit phase represents what actually reached the screen.',
              },
            ],
            bestPractices: [
              'Always think in start/stop synchronization loops rather than mount/update/unmount callbacks.',
              'Keep the render phase completely pure so React can run it safely multiple times.',
              'Use useEffect by default; reach for useLayoutEffect only when synchronous DOM measurement must happen before browser paint.',
              'Remember that parent effects run *after* child effects (bottom-up execution) during commit.',
            ],
            realWorld: [
              'Measuring popover/tooltip anchor geometry in useLayoutEffect to prevent off-screen flicker.',
              'Debugging double-invocation logs in Strict Mode to verify resource teardown.',
              'Coordinating focus restoration when a dialog unmounts and returns focus to its trigger button.',
            ],
            performance:
              'Heavy computation inside useLayoutEffect directly delays frame painting and hurts INP/responsiveness. Keep layout effects tiny and move all logging, network calls, and subscriptions into passive useEffect hooks or event handlers.',
            whenToUse: {
              use: [
                'When reasoning about execution order between render, refs, layout effects, browser paint, and passive effects.',
                'When migrating legacy class lifecycle methods (componentDidMount/Update/Unmount) into hooks.',
              ],
              avoid: [
                'Do not replicate class lifecycle methods mechanically with useMount or ref flags like isFirstRender—redesign around state and synchronization.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the execution order between child and parent useEffect hooks on mount?',
                a: 'Bottom-up: child component Effects run before parent component Effects, ensuring DOM nodes in children are already initialized when parent effects execute.',
              },
              {
                q: 'What is the difference between the render phase and the commit phase?',
                a: 'The render phase invokes component functions purely to diff the next UI tree and can be paused or aborted by React. The commit phase synchronously writes changes to the real DOM, updates refs, and triggers layout effects.',
              },
            ],
            insights: [
              'A component mounting is not the same thing as a component re-rendering. Mounting allocates a fresh Fiber and initial state; re-rendering reuses the existing Fiber and updates it in place.',
              'If you feel tempted to write an isMounted ref to guard setState inside async callbacks, you almost certainly need an AbortController or cleanup ignore flag instead.',
            ],
          },
          docs: [
            {
              label: 'Lifecycle of Reactive Effects',
              url: 'https://react.dev/learn/lifecycle-of-reactive-effects',
            },
            { label: 'Render and Commit', url: 'https://react.dev/learn/render-and-commit' },
          ],
        },
        {
          id: 'lifting-state-up',
          title: 'Lifting State Up & Single Source of Truth',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Coordinate sibling components cleanly by moving shared state to their lowest common ancestor and passing data down with callbacks up.',
          prerequisites: ['use-state', 'props-defaults', 'event-handling'],
          related: ['component-composition', 'use-context', 'you-might-not-need-effect'],
          quick: {
            explanation:
              'When two sibling components need to reflect or modify the same changing data, remove duplicate state from the children and move it to their closest common parent.',
            whatItMeans:
              'The parent becomes the single source of truth: it passes the current value down as props and passes updater callbacks down so children can request changes.',
            whyItExists:
              'Duplicated state across siblings drifts out of sync easily and forces fragile imperative syncing via Effects.',
            whereUsed:
              'Synchronized search bar and results list, accordion panels where only one item opens at a time, temperature/unit converters, and filterable dashboards.',
            example: {
              title: 'Controlled accordion group sharing activeIndex',
              language: 'tsx',
              code: `import { useState } from 'react'

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>('shipping')

  return (
    <div className="space-y-2">
      <AccordionPanel
        title="Shipping"
        isOpen={openId === 'shipping'}
        onToggle={() => setOpenId(openId === 'shipping' ? null : 'shipping')}
      >
        Orders ship within 2 business days.
      </AccordionPanel>
      <AccordionPanel
        title="Returns"
        isOpen={openId === 'returns'}
        onToggle={() => setOpenId(openId === 'returns' ? null : 'returns')}
      >
        Free returns within 30 days.
      </AccordionPanel>
    </div>
  )
}

function AccordionPanel({
  title,
  isOpen,
  onToggle,
  children,
}: {
  title: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <section>
      <button aria-expanded={isOpen} onClick={onToggle}>
        {title}
      </button>
      {isOpen && <p>{children}</p>}
    </section>
  )
}`,
              explanation:
                'Moving openId up to FaqAccordion guarantees at most one panel is open at any moment without panels needing to talk to each other directly.',
            },
          },
          deep: {
            overview: [
              'React enforces unidirectional data flow: state flows downward as props, and user intents flow upward through callback functions. When two sibling components must stay synchronized, lifting state to their nearest common parent is the fundamental React pattern.',
              'Each piece of application state should have a single source of truth. Rather than storing celsius in one input and fahrenheit in another and synchronizing them with Effects, store one canonical value (or value + active unit) and derive the other during render.',
              'Lifting state up also pairs naturally with controlled vs uncontrolled component design: lifting makes a child "controlled" by its parent, giving the parent full authority to enforce invariants, disable actions, or reset values.',
            ],
            internals: [
              'When state lifts higher in the component tree, every update to that state re-renders the owner component and—by default—its descendants. This makes finding the *lowest* common ancestor essential.',
              'If you lift state all the way to App unnecessarily, every keystroke in a filter box re-renders the header, sidebar, and footer. Keep state co-located as close to its consumers as possible, or use children composition so expensive sibling subtrees remain unchanged element references.',
            ],
            examples: [
              {
                title: 'Derived currency converter with one source of truth',
                language: 'tsx',
                code: `import { useState } from 'react'

const RATE_USD_TO_EUR = 0.92

export function CurrencyConverter() {
  const [state, setState] = useState<{ amount: string; currency: 'USD' | 'EUR' }>({
    amount: '100',
    currency: 'USD',
  })

  const parsed = Number.parseFloat(state.amount)
  const isValid = Number.isFinite(parsed)

  const usd =
    !isValid ? '' : state.currency === 'USD' ? state.amount : (parsed / RATE_USD_TO_EUR).toFixed(2)
  const eur =
    !isValid ? '' : state.currency === 'EUR' ? state.amount : (parsed * RATE_USD_TO_EUR).toFixed(2)

  return (
    <div className="flex gap-4">
      <label>
        USD
        <input
          value={usd}
          onChange={(e) => setState({ amount: e.target.value, currency: 'USD' })}
        />
      </label>
      <label>
        EUR
        <input
          value={eur}
          onChange={(e) => setState({ amount: e.target.value, currency: 'EUR' })}
        />
      </label>
    </div>
  )
}`,
                explanation:
                  'Storing only the last-edited amount and currency prevents rounding drift and keeps both inputs permanently consistent.',
                walkthrough: [
                  'Typing into USD immediately recomputes EUR during the same render pass.',
                  'Empty or invalid strings propagate cleanly without NaN flashes.',
                ],
              },
              {
                title: 'Supporting both uncontrolled and controlled selection patterns',
                language: 'tsx',
                code: `import { useState } from 'react'

interface FilterChipsProps {
  options: string[]
  value?: string
  defaultValue?: string
  onChange?: (next: string) => void
}

export function FilterChips({
  options,
  value,
  defaultValue = options[0] ?? '',
  onChange,
}: FilterChipsProps) {
  const [internal, setInternal] = useState(defaultValue)
  const isControlled = value !== undefined
  const active = isControlled ? value : internal

  function select(option: string) {
    if (!isControlled) setInternal(option)
    onChange?.(option)
  }

  return (
    <div role="group" aria-label="Filter options">
      {options.map((option) => (
        <button
          key={option}
          aria-pressed={active === option}
          onClick={() => select(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}`,
                explanation:
                  'A component can work standalone (uncontrolled) with internal state or let a parent lift state up cleanly via value + onChange.',
                walkthrough: [
                  'Check value !== undefined once; never switch a component between uncontrolled and controlled mid-lifecycle.',
                  'Wait: remember to document that switching value from undefined to a string after mount is unsupported.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Keeping duplicate copies of the same state in parent and child',
                wrong: `function Child({ initialPrice }: { initialPrice: number }) {
  const [price, setPrice] = useState(initialPrice)
  // Drifts whenever parent updates initialPrice
}`,
                right: `function Child({ price, onPriceChange }: { price: number; onPriceChange: (p: number) => void }) {
  return <input type="number" value={price} onChange={(e) => onPriceChange(Number(e.target.value))} />
}`,
                why: 'useState only reads initialPrice on mount. Subsequent updates from the parent are silently ignored unless you either lift state fully or intentionally reset with key.',
              },
              {
                title: 'Lifting state higher than necessary',
                wrong: `// Putting a modal search box string inside root App state`,
                right: `// Keep searchQuery inside the SearchModal component itself`,
                why: 'Hoisting local UI state to the root causes widespread unrelated re-renders and bloats top-level components.',
              },
            ],
            bestPractices: [
              'Lift state only to the *lowest* common ancestor that needs it—co-locate everything else locally.',
              'Keep one canonical source of truth and derive secondary representations during render.',
              'Name callback props after user intents (onSelect, onToggle, onFilterChange) rather than internal setter names (setActiveId).',
              'If lifted state needs to traverse 4+ intermediate components, consider children composition first, then Context.',
            ],
            realWorld: [
              'Coordinated map viewport + sidebar listing panel showing synchronized bounds and hovered pins.',
              'Multi-pane code editors where clicking a file tree node updates the active tab bar and editor view.',
              'Dashboard date-range pickers driving multiple chart cards from one shared range state.',
            ],
            performance:
              'Lifting state expands the re-render subtree whenever that state updates. Mitigate unnecessary work by pushing non-shared interactive state back down or passing unchanged heavy sections via children props.',
            whenToUse: {
              use: [
                'When two or more components must stay synchronized around one piece of changing data.',
                'When a parent needs to inspect, validate, or reset a child component state.',
              ],
              avoid: [
                'When state is only ever read and changed inside one component (keep it local).',
                'When lifting across an entire deep application causes awkward prop drilling (consider Context or composition).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is "unidirectional data flow" in React and why is it beneficial?',
                a: 'State flows strictly down the component tree via props, and changes flow back up via callback invocations. This makes debugging predictable because every piece of state has a single clear owner responsible for updating it.',
              },
              {
                q: 'How do you fix prop drilling without immediately introducing a global store?',
                a: 'First try component composition (passing ready-rendered JSX via children or slot props) so intermediate layers do not need to touch the data. If many components at different depths still need it, reach for React Context.',
              },
            ],
            insights: [
              'When designing a reusable library component, think carefully about which state should remain internal (hover, focus) vs be liftable (open, value, sort).',
              'You can always push state *back down* later—co-location is easier to maintain than premature centralization.',
            ],
          },
          docs: [
            {
              label: 'Sharing State Between Components',
              url: 'https://react.dev/learn/sharing-state-between-components',
            },
            { label: 'Thinking in React', url: 'https://react.dev/learn/thinking-in-react' },
          ],
        },
        {
          id: 'component-composition',
          title: 'Component Composition & Slot Patterns',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Eliminate prop bloat and unnecessary re-renders by composing specialized components through children, named JSX slots, and wrapper boundaries.',
          prerequisites: ['children-composition-basics', 'props-defaults', 'lifting-state-up'],
          related: ['use-context', 'preserving-resetting-state', 'functional-components'],
          quick: {
            explanation:
              'React favors composition over inheritance. Instead of configuring a monolithic component with dozens of boolean and data props, pass JSX directly via children or named slot props.',
            whatItMeans:
              'A layout or container component defines *where* content goes and how it behaves visually, while its caller decides *what* components render inside.',
            whyItExists:
              'Over-configured components accumulate brittle conditional flags (showAvatar, hideFooter, badgeVariant), trigger wide prop drilling, and prevent tree-shaking or performance bailouts.',
            whereUsed:
              'Page shells, cards, modals, dialogs, data-table cells, toolbars, and moving fast-changing state down into isolated wrapper components.',
            example: {
              title: 'Slot-based card layout vs monolithic props',
              language: 'tsx',
              code: `import type { ReactNode } from 'react'

interface PanelProps {
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function Panel({ header, footer, children }: PanelProps) {
  return (
    <article className="rounded-lg border">
      {header && <header className="border-b px-4 py-3">{header}</header>}
      <div className="px-4 py-4">{children}</div>
      {footer && <footer className="border-t px-4 py-3">{footer}</footer>}
    </article>
  )
}

export function BillingPanel() {
  return (
    <Panel
      header={<h2>Monthly Invoice</h2>}
      footer={<button type="button">Download PDF</button>}
    >
      <p>Your next charge is scheduled for the 1st of the month.</p>
    </Panel>
  )
}`,
              explanation:
                'Named JSX slot props (header, footer) keep Panel flexible for any markup without adding dozens of title, subtitle, buttonLabel, and icon props.',
            },
          },
          deep: {
            overview: [
              'Composition is React superpower for keeping component APIs small and resilient. When a wrapper component accepts children (or named ReactNode slots like sidebar, toolbar, actions), the parent constructs those elements directly and passes them in. The intermediate wrapper never needs to know what props those inner components depend on.',
              'This also provides a surprising performance optimization often called "children as props": when a stateful wrapper updates its own state (for example, scroll position or hover styling), React sees that props.children is the exact same element object reference created by the parent on the previous render, so React automatically skips re-rendering the entire children subtree—without React.memo!',
              'Prefer explicit specialization and composition over class inheritance or mega-components controlled by 25 optional flags. A <ConfirmDialog> built on top of <Dialog> is far clearer than <Dialog isConfirm showCancel hideIcon tone="danger">.',
            ],
            internals: [
              'During reconciliation, React checks oldElement === newElement before descending into a child Fiber. When a parent renders <ScrollTracker><HeavyChart /></ScrollTracker>, the <HeavyChart /> React element object is created by the parent, not by ScrollTracker.',
              'When ScrollTracker calls setScrollY(y), ScrollTracker re-renders, while the parent does not. ScrollTracker receives the exact same props.children element reference, so React hits the element-identity fast path and bails out of re-rendering HeavyChart completely.',
              'Slot props behave identically: any ReactNode prop created higher in the tree preserves its reference while the slot host component re-renders internally.',
            ],
            examples: [
              {
                title: 'Using children-as-props to skip re-rendering heavy subtrees',
                language: 'tsx',
                code: `import { useState, type ReactNode } from 'react'

function ColorHoverFrame({ children }: { children: ReactNode }) {
  const [hue, setHue] = useState(210)

  return (
    <div
      onPointerMove={(e) => setHue(Math.round((e.clientX / 800) * 360) % 360)}
      style={{ border: \`2px solid hsl(\${hue} 70% 50%)\`, padding: 16 }}
    >
      {children}
    </div>
  )
}

function ExpensiveReport() {
  // Never re-renders when pointer moves across ColorHoverFrame
  return <p>Static 10,000-row analytical summary</p>
}

export function DashboardSection() {
  return (
    <ColorHoverFrame>
      <ExpensiveReport />
    </ColorHoverFrame>
  )
}`,
                explanation:
                  'Because ExpensiveReport is instantiated in DashboardSection and passed as children, pointer updates inside ColorHoverFrame leave ExpensiveReport completely untouched.',
                walkthrough: [
                  'If ExpensiveReport were rendered directly inside ColorHoverFrame JSX instead of passed as children, every pointer move would re-render it.',
                  'Zero React.memo or useMemo needed—structural composition gives the bailout naturally.',
                ],
              },
              {
                title: 'Eliminating prop drilling via JSX composition',
                language: 'tsx',
                code: `import type { ReactNode } from 'react'

function AppShell({ topBar, sidebar, children }: { topBar: ReactNode; sidebar: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[240px_1fr]">
      <header className="col-span-2">{topBar}</header>
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  )
}

export function WorkspacePage({ userName, onSignOut }: { userName: string; onSignOut: () => void }) {
  return (
    <AppShell
      topBar={
        <div>
          <span>{userName}</span>
          <button onClick={onSignOut}>Sign out</button>
        </div>
      }
      sidebar={<nav>Projects</nav>}
    >
      <h1>Dashboard</h1>
    </AppShell>
  )
}`,
                explanation:
                  'AppShell never accepts userName or onSignOut props—it stays a pure layout component completely decoupled from authentication.',
                walkthrough: [
                  'WorkspacePage owns the data and constructs the header markup directly.',
                  'AppShell can be reused on public marketing pages with zero unused auth props.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Building a "boolean soup" mega-component',
                wrong: `<Modal title="Delete" showClose hasDangerButton confirmText="Delete" hideCancel onConfirm={del} />`,
                right: `<Modal>
  <ModalHeader title="Delete item?" />
  <ModalBody>This action cannot be undone.</ModalBody>
  <ModalFooter>
    <button onClick={del}>Delete</button>
  </ModalFooter>
</Modal>`,
                why: 'Flag-heavy components explode with conflicting combinations and require modifying the shared component for every new layout tweak.',
              },
              {
                title: 'Defining components inside another component body',
                wrong: `function Outer() {
  function Inner() {
    return <input />
  }
  return <Inner />
}`,
                right: `function Inner() {
  return <input />
}

function Outer() {
  return <Inner />
}`,
                why: 'Declaring Inner inside Outer creates a brand-new function reference every render, forcing React to unmount and remount Inner (losing focus and state) on every single update.',
              },
            ],
            bestPractices: [
              'Start with children and named ReactNode slots before inventing configuration flags.',
              'Keep layout shells decoupled from domain data so they stay reusable and testable.',
              'Move fast-changing UI state (hover, scroll, resize) into wrapper components that accept expensive trees as children.',
              'Never declare component functions inside another component render function.',
            ],
            realWorld: [
              'Accessible UI primitive libraries (Radix UI, React Aria, Base UI) built around composable subcomponents.',
              'Next.js/React Server Component boundaries where interactive client wrappers receive server-rendered trees as children.',
              'Dashboard shell layouts wrapping independent feature slots.',
            ],
            performance:
              'Composition is often the single cleanest React performance optimization available: lifting JSX creation up and keeping state down preserves element references automatically, preventing cascading re-renders without memoization boilerplate.',
            whenToUse: {
              use: [
                'Layout containers, cards, modals, drawers, and design-system primitives.',
                'Eliminating intermediate prop drilling across 2–4 layers.',
                'Isolating frequent state changes from expensive sibling subtrees.',
              ],
              avoid: [
                'When a strict uniform API must enforce identical formatting across 50 call sites (e.g., an automated form field generator).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does passing <HeavyChild /> as children prevent it from re-rendering when the wrapper state changes?',
                a: 'The element object for <HeavyChild /> is created in the outer parent component, not the wrapper. When only the wrapper re-renders, props.children holds the exact same object reference, so React skips reconciling that child.',
              },
              {
                q: 'What happens if you define a child component function inside a parent component?',
                a: 'Every parent render creates a new component type identity. React sees oldType !== newType, unmounts the entire child subtree, destroys its state and DOM focus, and mounts it again from scratch.',
              },
            ],
            insights: [
              'The exact same children-as-props pattern is what enables passing React Server Components *inside* Client Components—the client wrapper only receives serialized element children without bundling their code.',
              'Before adding Context to solve prop drilling, check whether moving a small JSX snippet up one component eliminates the props altogether.',
            ],
          },
          docs: [
            {
              label: 'Passing JSX as Children',
              url: 'https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children',
            },
            {
              label: 'Thinking in React',
              url: 'https://react.dev/learn/thinking-in-react',
            },
          ],
        },
        {
          id: 'preserving-resetting-state',
          title: 'Preserving & Resetting State with Keys',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Control exactly when React preserves or destroys component state by mastering tree position identity and explicit key props.',
          prerequisites: ['lists-and-keys', 'conditional-rendering', 'component-composition'],
          related: ['reconciliation-diffing', 'you-might-not-need-effect', 'component-composition'],
          interactive: 'key-reorder',
          quick: {
            explanation:
              'React ties state to a component position in the rendered UI tree—not to its JSX tag name alone. Changing a component type, moving its position, or changing its key resets its state completely.',
            whatItMeans:
              'Same component type at the same position + same key = state preserved. Different type OR different key = old Fiber unmounted, new Fiber mounted with fresh initial state.',
            whyItExists:
              'Deterministic identity lets React preserve focus, scroll offsets, and form drafts across updates, while giving developers a declarative one-line switch (key) to wipe state cleanly.',
            whereUsed:
              'Dynamic lists, switching between chat conversations or user profiles, resetting form drafts on record change, and conditionally swapping sibling views.',
            example: {
              title: 'Using key to isolate and reset state per recipient',
              language: 'tsx',
              code: `import { useState } from 'react'

interface Contact {
  id: string
  name: string
}

export function Messenger({ contacts }: { contacts: Contact[] }) {
  const [selected, setSelected] = useState(contacts[0])

  return (
    <div>
      <div>
        {contacts.map((c) => (
          <button key={c.id} onClick={() => setSelected(c)}>
            {c.name}
          </button>
        ))}
      </div>
      {/* Switching selected.id resets the draft cleanly */}
      <ChatDraft key={selected.id} contactName={selected.name} />
    </div>
  )
}

function ChatDraft({ contactName }: { contactName: string }) {
  const [text, setText] = useState('')
  return (
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      placeholder={\`Message \${contactName}...\`}
    />
  )
}`,
              explanation:
                'Without key={selected.id}, switching contacts would keep the previous recipient draft typed inside the textarea.',
            },
          },
          deep: {
            overview: [
              'State does not live inside a JSX object; it lives inside the React Fiber tree at a specific position. When your component returns a new UI tree, React matches each element against the previous tree at the same parent position and child slot.',
              'If the element keeps the same component type and key, React reuses the existing Fiber and preserves all of its hooks and DOM state—even if props changed. If the element switches type (e.g., <section> to <div>) or changes key, React destroys the entire subtree at that slot and mounts a fresh one.',
              'This explains two famous React behaviors: (1) why swapping between two branches like {isPlayerA ? <Counter name="A" /> : <Counter name="B" />} unexpectedly keeps the exact same counter score unless you add distinct keys, and (2) why using array index as a key corrupts row inputs and checkboxes whenever a list is sorted, filtered, or prepended.',
            ],
            internals: [
              'During reconciliation, React compares prevFiber.elementType === nextElement.type && prevFiber.key === nextElement.key. When both match, React clones the Fiber and keeps memoizedState intact. When either differs, React flags the old Fiber for Deletion and mounts a brand-new Fiber subtree.',
              'Keys do not need to be globally unique across the entire application—they only need to be unique among immediate siblings under the same parent container.',
              'Using key={Math.random()} or crypto.randomUUID() inline during render guarantees a key mismatch on every single render, forcing complete unmount/remount thrashing of the subtree and DOM nodes.',
            ],
            examples: [
              {
                title: 'Same position with different keys resets state reliably',
                language: 'tsx',
                code: `import { useState } from 'react'

export function ScoreSwitcher() {
  const [isPlayerA, setIsPlayerA] = useState(true)

  return (
    <div>
      {isPlayerA ? (
        <ScoreBox key="player-a" name="Alice" />
      ) : (
        <ScoreBox key="player-b" name="Bob" />
      )}
      <button onClick={() => setIsPlayerA((prev) => !prev)}>
        Switch player
      </button>
    </div>
  )
}

function ScoreBox({ name }: { name: string }) {
  const [score, setScore] = useState(0)
  return (
    <button onClick={() => setScore((s) => s + 1)}>
      {name}: {score}
    </button>
  )
}`,
                explanation:
                  'Adding key="player-a" and key="player-b" tells React these are distinct component instances even though both render ScoreBox at the exact same slot.',
                walkthrough: [
                  'Without keys, Alice score of 5 would silently transfer to Bob on toggle.',
                  'With distinct keys, toggling unmounts Alice ScoreBox and mounts a fresh Bob ScoreBox starting at 0.',
                ],
              },
              {
                title: 'Preserving row identity across list reordering',
                language: 'tsx',
                code: `import { useState } from 'react'

interface Row {
  id: string
  label: string
}

export function ReorderableChecklist() {
  const [rows, setRows] = useState<Row[]>([
    { id: 'r1', label: 'First step' },
    { id: 'r2', label: 'Second step' },
  ])

  function reverseRows() {
    setRows((prev) => [...prev].reverse())
  }

  return (
    <div>
      <button onClick={reverseRows}>Reverse order</button>
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <span>{row.label}</span>
            <input type="text" placeholder="Note..." />
          </li>
        ))}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Using stable row.id keys ensures each uncontrolled <input> note moves physically alongside its matching row label when reversed.',
                walkthrough: [
                  'If key={index} were used, reversing the list would swap the labels while leaving every typed note stranded in the wrong row.',
                  'Stable database or domain IDs keep DOM nodes, focus, and React state tightly bound to the real item.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using array index as key on dynamic or reorderable lists',
                wrong: `{items.map((item, index) => (
  <EditableRow key={index} item={item} />
))}`,
                right: `{items.map((item) => (
  <EditableRow key={item.id} item={item} />
))}`,
                why: 'When items are inserted at the top, filtered, or sorted, indices shift and React pairs existing row state/input values with the wrong data records.',
              },
              {
                title: 'Generating random keys during render',
                wrong: `{items.map((item) => (
  <Row key={Math.random()} item={item} />
))}`,
                right: `{items.map((item) => (
  <Row key={item.id} item={item} />
))}`,
                why: 'Every render produces brand-new keys, causing React to destroy and recreate every DOM node and lose focus/animations on every update.',
              },
              {
                title: 'Expecting a key prop to be readable inside the child component',
                wrong: `function Row({ key, name }: { key: string; name: string }) {
  return <span>{key}: {name}</span>
}`,
                right: `function Row({ id, name }: { id: string; name: string }) {
  return <span>{id}: {name}</span>
}`,
                why: 'React consumes key internally for reconciliation and strips it from props. Pass id explicitly if the component needs to read it.',
              },
            ],
            bestPractices: [
              'Always assign stable, unique data IDs as keys for dynamic, sorted, filtered, or editable lists.',
              'Use explicit key={entityId} on detail/editor components to reset all internal state cleanly without useEffect.',
              'Avoid wrapping conditional branches in different HTML containers accidentally when you *want* to preserve state.',
              'Keep index keys strictly for immutable, static lists that never reorder, insert, or delete items.',
            ],
            realWorld: [
              'Chat apps resetting message drafts and scroll state cleanly when switching channels.',
              'Form wizards resetting validation errors when editing a different database record.',
              'Reorderable Kanban cards, playlists, and editable spreadsheets preserving inline focus across moves.',
            ],
            performance:
              'Stable keys allow React to move existing DOM nodes rather than destroying and recreating entire subtrees. Unstable keys (like Math.random() or index shifts) force expensive full remounts and reset CSS transitions and browser focus.',
            whenToUse: {
              use: [
                'Every rendered list item from .map().',
                'Whenever you intentionally want to wipe all state inside a component when an entity or mode switches.',
              ],
              avoid: [
                'Do not force a key change on a subtree simply to patch over a missing Effect dependency or stale derived state.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React preserve state when swapping between two identical components in a ternary?',
                a: 'React matches elements by tree position, component type, and key. Both branches render the same component type at the same slot with no key difference, so React reuses the Fiber and only updates props.',
              },
              {
                q: 'Is array index *ever* acceptable as a key?',
                a: 'Yes—only when the list is completely static, never reordered, never filtered, and items are never inserted or removed except possibly appended at the end, and items have no internal mutable state.',
              },
            ],
            insights: [
              'If you want to keep drafts alive *per recipient* instead of wiping them on switch, lift a draftsMap: Record<id, string> into the parent component instead of relying on unmount/remount.',
              'Remember that changing a key also resets DOM-level state like <input> text, <video> playback position, scrollTop, and active CSS transitions.',
            ],
          },
          docs: [
            {
              label: 'Preserving and Resetting State',
              url: 'https://react.dev/learn/preserving-and-resetting-state',
            },
            { label: 'Rendering Lists', url: 'https://react.dev/learn/rendering-lists' },
          ],
        },
      ],
    },
    {
      id: 'forms-and-input',
      title: 'Forms & User Input',
      summary:
        'Build responsive, validated, accessible forms using controlled inputs, uncontrolled refs, and React 19 Form Actions.',
      lessons: [
        {
          id: 'controlled-uncontrolled',
          title: 'Controlled vs Uncontrolled Inputs',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Choose intentionally between React-driven controlled inputs and DOM-driven uncontrolled inputs (FormData / refs) for every form scenario.',
          prerequisites: ['use-state', 'use-ref', 'event-handling'],
          related: ['form-validation', 'react-19-form-actions', 'lifting-state-up'],
          interactive: 'controlled-input',
          quick: {
            explanation:
              'A controlled input derives its displayed value from React state (value + onChange). An uncontrolled input lets the browser DOM hold its own value, read on submit via FormData or a ref.',
            whatItMeans:
              'Controlled inputs keep React as the single source of truth on every keystroke; uncontrolled inputs keep the DOM lightweight and read values only when needed (such as form submission).',
            whyItExists:
              'Instant formatting, conditional submit buttons, and synchronized UI need keystroke-level control, while simple multi-field forms can use native FormData and React 19 Form Actions without a state update on every keystroke.',
            whereUsed:
              'Controlled: search boxes, OTP/masking inputs, live character counters, dependent dropdowns. Uncontrolled: long login/settings forms, file inputs (<input type="file">), and Form Action submissions.',
            example: {
              title: 'Side-by-side controlled and uncontrolled fields',
              language: 'tsx',
              code: `import { useState, type FormEvent } from 'react'

export function NewsletterForm() {
  // Controlled: needed for live character count
  const [note, setNote] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '') // Uncontrolled DOM value
    console.log({ email, note })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block">
        Email (uncontrolled)
        <input name="email" type="email" defaultValue="" required />
      </label>
      <label className="block">
        Note ({note.length}/120)
        <input
          name="note"
          value={note}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <button type="submit">Subscribe</button>
    </form>
  )
}`,
              explanation:
                'You can freely mix uncontrolled inputs (for simple fields) with controlled inputs (for fields requiring live UI feedback) inside the same form.',
            },
          },
          deep: {
            overview: [
              'In plain HTML, form controls (<input>, <textarea>, <select>) maintain their own mutable state inside the DOM. Passing defaultValue sets the starting text while leaving subsequent edits to the browser—this is an uncontrolled input. Reading values via new FormData(event.currentTarget) on submit avoids re-rendering on every keystroke.',
              'Passing value={state} paired with onChange={(e) => setState(e.target.value)} turns the control into a controlled input. React actively pushes the displayed value to the DOM on every render, allowing you to intercept, normalize, mask, or synchronize keystrokes immediately.',
              'Note that <input type="file" /> is always uncontrolled in React because browsers forbid scripts from programmatically setting a file input value for security reasons. Always read files from event.target.files, a ref, or FormData.',
            ],
            internals: [
              'When React detects value on an <input>, it attaches internal value tracking so that if an onChange handler rejects or transforms a character (e.g., stripping non-digits), React immediately restores the DOM node value to match state.',
              'Switching an input between undefined (uncontrolled) and a string (controlled) during its lifetime triggers a React warning because the ownership contract flipped mid-mount. Initialize controlled string state to "" instead of undefined or null.',
              'React 19 Form Actions (<form action={fn}>) strongly encourage uncontrolled named inputs paired with native FormData for server and client mutations, automatically resetting uncontrolled fields on successful action completion.',
            ],
            examples: [
              {
                title: 'Controlled input with instant uppercase normalization',
                language: 'tsx',
                code: `import { useState } from 'react'

export function PromoCodeInput() {
  const [code, setCode] = useState('')

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const cleaned = event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    setCode(cleaned)
  }

  return (
    <label>
      Promo code
      <input
        type="text"
        value={code}
        onChange={handleChange}
        placeholder="SAVE-20"
      />
      <small>{code.length >= 5 ? 'Ready to apply' : 'Enter at least 5 characters'}</small>
    </label>
  )
}`,
                explanation:
                  'Controlled state enforces uppercase formatting and strips disallowed characters immediately on every keystroke while driving live helper text.',
                walkthrough: [
                  'code starts as "" so the input is controlled from its very first render.',
                  'Every disallowed keystroke is ignored cleanly because React overwrites the DOM value with cleaned state.',
                ],
              },
              {
                title: 'Uncontrolled checkbox, radio, and select via defaultValue/defaultChecked',
                language: 'tsx',
                code: `import type { FormEvent } from 'react'

export function QuickFilterForm({ onApply }: { onApply: (data: { role: string; active: boolean }) => void }) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onApply({
      role: String(formData.get('role') ?? 'all'),
      active: formData.get('active') === 'on',
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      <select name="role" defaultValue="all">
        <option value="all">All roles</option>
        <option value="admin">Admins</option>
        <option value="member">Members</option>
      </select>
      <label>
        <input name="active" type="checkbox" defaultChecked />
        Active only
      </label>
      <button type="submit">Apply</button>
    </form>
  )
}`,
                explanation:
                  'defaultValue and defaultChecked initialize uncontrolled controls without needing a single useState hook.',
                walkthrough: [
                  'Unchecked checkboxes are omitted from FormData, so comparing formData.get("active") === "on" handles both states cleanly.',
                  'For full Form Actions integration in React 19, replace onSubmit + preventDefault with action={formAction}.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Passing value without an onChange handler',
                wrong: `<input type="text" value={user.name} />`,
                right: `<input type="text" defaultValue={user.name} /> // or add onChange`,
                why: 'Without onChange (or readOnly), React locks the DOM value to user.name so typing into the input does nothing.',
              },
              {
                title: 'Initializing controlled state as undefined',
                wrong: `const [name, setName] = useState<string | undefined>(undefined)
return <input value={name} onChange={(e) => setName(e.target.value)} />`,
                right: `const [name, setName] = useState('')
return <input value={name} onChange={(e) => setName(e.target.value)} />`,
                why: 'On mount the input is uncontrolled (value={undefined}); on the first keystroke it becomes controlled (value="a"), triggering a React warning.',
              },
            ],
            bestPractices: [
              'Default to uncontrolled inputs with FormData (and React 19 Form Actions) when values are only needed on submit.',
              'Use controlled inputs when you need live masking, formatting, instant validation, character counters, or cross-field dependencies.',
              'Always initialize controlled text inputs with "" and checkboxes with false (never undefined).',
              'Use React checked prop (not value) for checkboxes and defaultChecked for uncontrolled checkboxes.',
            ],
            realWorld: [
              'Checkout shipping forms using uncontrolled FormData fields paired with a controlled card-number masker.',
              'Instant command-palette search inputs driven by controlled state.',
              'Avatar/attachment uploaders reading always-uncontrolled <input type="file">.',
            ],
            performance:
              'On large forms with 40+ inputs, uncontrolled fields eliminate per-keystroke re-renders across the entire form component. If you need both live validation and minimal re-renders on massive forms, isolate controlled fields into small child components or use a library like React Hook Form.',
            whenToUse: {
              use: [
                'Controlled: real-time search, formatting, cross-field computed previews, disabled states tied to live validity.',
                'Uncontrolled: standard CRUD forms, file uploads, and React 19 Form Actions.',
              ],
              avoid: [
                'Never attempt to pass value={file} to <input type="file">.',
                'Never mix value and defaultValue on the same element.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React warn when switching an input from uncontrolled to controlled?',
                a: 'Passing value={undefined} treats the input as DOM-owned on mount, whereas later passing value="text" switches ownership to React. React expects one consistent ownership model for the element lifetime.',
              },
              {
                q: 'Which HTML input element is always uncontrolled in React?',
                a: '<input type="file" />, because browser security rules prevent JavaScript from assigning its value programmatically.',
              },
            ],
            insights: [
              'Modern React 19 tilts back toward uncontrolled native HTML forms via <form action={fn}> and FormData—giving you progressive enhancement, simpler code, and fewer keystroke re-renders.',
              'To reset an uncontrolled form programmatically inside a classic onSubmit handler, call event.currentTarget.reset() or bump a key prop on the <form>.',
            ],
          },
          docs: [
            { label: '<input> API Reference', url: 'https://react.dev/reference/react-dom/components/input' },
            { label: '<form> API Reference', url: 'https://react.dev/reference/react-dom/components/form' },
          ],
        },
        {
          id: 'form-validation',
          title: 'Form Validation UX & Strategies',
          level: 'Core',
          readTime: '9 min',
          summary:
            'Combine native HTML5 constraints, accessible blur/submit validation timing, and schema validation (e.g. Zod) without frustrating users mid-typing.',
          prerequisites: ['controlled-uncontrolled', 'use-state'],
          related: ['react-19-form-actions', 'accessible-complex-forms', 'use-id-accessibility'],
          quick: {
            explanation:
              'Good form validation balances immediate clarity with restraint: avoid yelling errors on the very first keystroke—validate on submit or blur, then clear errors as the user fixes them ("reward early, punish late").',
            whatItMeans:
              'Track both field values/errors and whether a field has been touched or submitted. Keep server validation authoritative, and mirror constraints on the client for fast feedback.',
            whyItExists:
              'Client-side validation reduces wasted round trips and helps users fix mistakes quickly, while server-side validation remains mandatory for security and data integrity.',
            whereUsed:
              'Account signup, password rules, checkout billing addresses, API configuration screens, and inline spreadsheet/table editing.',
            example: {
              title: 'Touched-field + submit validation UX',
              language: 'tsx',
              code: `import { useState, type FormEvent } from 'react'

interface Errors {
  email?: string
  password?: string
}

function validate(email: string, password: string): Errors {
  const errors: Errors = {}
  if (!email.includes('@')) errors.email = 'Enter a valid email address.'
  if (password.length < 8) errors.password = 'Password must be at least 8 characters.'
  return errors
}

export function SignupForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [submitted, setSubmitted] = useState(false)

  const errors = validate(email, password)
  const showEmailError = (touched.email || submitted) && errors.email
  const showPasswordError = (touched.password || submitted) && errors.password

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0) return
    console.log('Valid submission:', { email })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="signup-email">Email</label>
        <input
          id="signup-email"
          type="email"
          value={email}
          aria-invalid={Boolean(showEmailError)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          onChange={(e) => setEmail(e.target.value)}
        />
        {showEmailError && <p role="alert">{showEmailError}</p>}
      </div>
      <div>
        <label htmlFor="signup-password">Password</label>
        <input
          id="signup-password"
          type="password"
          value={password}
          aria-invalid={Boolean(showPasswordError)}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          onChange={(e) => setPassword(e.target.value)}
        />
        {showPasswordError && <p role="alert">{showPasswordError}</p>}
      </div>
      <button type="submit">Create account</button>
    </form>
  )
}`,
              explanation:
                'Errors are derived synchronously during render from current values, revealed only after blur or submit, and disappear the moment the input becomes valid.',
            },
          },
          deep: {
            overview: [
              'Validation is a UX design problem as much as a technical one. Showing "Invalid email" the millisecond a user types "a" feels hostile. Instead, follow the "reward early, punish late" rule: show errors after blur or submission, then re-evaluate on every keystroke so the error vanishes immediately when fixed.',
              'Deriving field errors synchronously from current form values during render ensures errors can never go stale. Only keep `touched` or `submitted` booleans in state—never duplicate `errors` into a separate useState synchronized via useEffect.',
              'Adding noValidate on <form> disables inconsistent browser popup bubbles when you want custom accessible inline messages, while preserving semantic HTML attributes (type="email", required, minLength, autoComplete) for mobile keyboards, autofill, and assistive tech.',
            ],
            internals: [
              'Remember that client-side validation is strictly a usability enhancement—attackers and stale clients can bypass it entirely. Always re-validate the exact same constraints on the server and map server-returned field errors back onto the form UI.',
              'Shared schema libraries (like Zod or Valibot) allow one canonical schema definition to generate TypeScript types, validate client input before submission, and verify incoming payloads on the server.',
              'When multiple fields fail on submit, moving focus to the first invalid control (or to an error summary linking to each invalid field) ensures keyboard and screen-reader users never miss why submission stopped.',
            ],
            examples: [
              {
                title: 'Pure field-error helper reusable on client and server',
                language: 'tsx',
                code: `interface ProfilePayload {
  username: string
  website: string
}

export function validateProfile(data: ProfilePayload): Partial<Record<keyof ProfilePayload, string>> {
  const errors: Partial<Record<keyof ProfilePayload, string>> = {}
  const username = data.username.trim()

  if (!/^[a-z0-9_-]{3,24}$/i.test(username)) {
    errors.username = 'Use 3–24 letters, numbers, hyphens, or underscores.'
  }

  if (data.website.trim()) {
    try {
      const parsed = new URL(data.website)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.website = 'Website must start with http:// or https://.'
      }
    } catch {
      errors.website = 'Enter a complete URL including https://.'
    }
  }

  return errors
}`,
                explanation:
                  'A pure validator returning keyed field errors keeps validation logic deterministic, unit-testable, and safe to reuse across client and server.',
                walkthrough: [
                  'Validating URL protocol explicitly rejects dangerous schemes like javascript: URLs.',
                  'Empty optional fields pass cleanly without false errors.',
                ],
              },
              {
                title: 'Password strength feedback without premature errors',
                language: 'tsx',
                code: `import { useState } from 'react'

const RULES = [
  { id: 'len', label: 'At least 10 characters', test: (s: string) => s.length >= 10 },
  { id: 'num', label: 'Includes a number', test: (s: string) => /\\d/.test(s) },
  { id: 'sym', label: 'Includes a symbol', test: (s: string) => /[^A-Za-z0-9]/.test(s) },
]

export function PasswordChecklist() {
  const [value, setValue] = useState('')

  return (
    <div>
      <label htmlFor="new-pw">New password</label>
      <input
        id="new-pw"
        type="password"
        autoComplete="new-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <ul>
        {RULES.map((rule) => {
          const ok = rule.test(value)
          return (
            <li key={rule.id} aria-live="off">
              {ok ? '✓' : '○'} {rule.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Proactive requirement checklists guide users positively before submission instead of showing red error banners while typing.',
                walkthrough: [
                  'autoComplete="new-password" cooperates with password managers.',
                  'Check marks flip synchronously during render as rules pass.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Disabling the submit button silently when the form is invalid',
                wrong: `<button type="submit" disabled={!isValid}>Submit</button>`,
                right: `<button type="submit" aria-disabled={isPending}>Submit</button>`,
                why: 'Silently disabled buttons give zero explanation of *which* hidden field is blocking submission—especially frustrating for keyboard and screen-reader users. Let users submit and surface clear inline errors.',
              },
              {
                title: 'Trusting client validation without server checks',
                wrong: `// Only checking price > 0 in the browser form handler`,
                right: `// Re-validate every constraint on the server and return structured fieldErrors`,
                why: 'Anyone can send raw HTTP requests directly to an API endpoint. Client validation is UX; server validation is security.',
              },
              {
                title: 'Syncing validation errors inside useEffect',
                wrong: `useEffect(() => {
  setErrors(validate(values))
}, [values])`,
                right: `const errors = validate(values)`,
                why: 'Storing derived errors in state forces an extra render pass on every keystroke and lets stale error messages flash briefly.',
              },
            ],
            bestPractices: [
              'Validate on blur or submit first, then re-validate on change so fixed errors clear immediately.',
              'Keep semantic HTML attributes (type, inputMode, autoComplete, required) even when adding noValidate for custom inline error UI.',
              'Derive validation errors synchronously during render instead of storing them in separate state synced via useEffect.',
              'Always pair client checks with authoritative server-side validation and display returned field errors inline.',
            ],
            realWorld: [
              'Signup and onboarding flows combining inline blur checks with async username-availability checks.',
              'Checkout forms matching server-side payment/address rejections directly to the offending field.',
              'Enterprise data forms sharing one Zod schema across React frontend and Node/Edge API handlers.',
            ],
            performance:
              'Running lightweight regex/string checks synchronously during render takes microseconds. Debounce *network-based* async validation (like username uniqueness checks) and cancel stale requests with AbortController.',
            whenToUse: {
              use: [
                'Every user-editable form collecting structured input.',
                'When sharing validation rules cleanly between frontend UX and backend APIs.',
              ],
              avoid: [
                'Do not run expensive remote uniqueness checks on every single keystroke without debouncing.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why do UX engineers avoid disabling the submit button until a form is valid?',
                a: 'A disabled button cannot explain why the form fails, hides errors from users who skip a field, and can prevent keyboard users from triggering validation feedback. Letting submit run and highlighting/focusing the first invalid field is far clearer.',
              },
              {
                q: 'What does adding noValidate to a <form> do?',
                a: 'It stops the browser from displaying native validation tooltip popups so your app can render accessible, consistent custom error messages instead, while leaving attributes like type="email" and inputMode intact.',
              },
            ],
            insights: [
              'Prefer pairing HTML inputMode="numeric" with type="text" for codes like ZIP or OTP rather than type="number"—type="number" adds accidental scroll-wheel changes and strips leading zeros.',
              'For server-driven validation in React 19, return { fieldErrors, values } directly from your Form Action using useActionState so errors survive cleanly with zero manual try/catch plumbing.',
            ],
          },
          docs: [
            {
              label: 'useActionState API Reference',
              url: 'https://react.dev/reference/react/useActionState',
            },
            {
              label: 'MDN Client-Side Form Validation',
              url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation',
            },
          ],
        },
        {
          id: 'react-19-form-actions',
          title: 'React 19 Form Actions, useActionState & useFormStatus',
          level: 'Core',
          readTime: '11 min',
          summary:
            'Handle async form submissions declaratively with <form action={fn}>, track returned state and pending status via useActionState, and build reusable submit buttons with useFormStatus.',
          prerequisites: ['controlled-uncontrolled', 'form-validation', 'use-state'],
          related: ['server-actions', 'optimistic-updates', 'accessible-complex-forms'],
          quick: {
            explanation:
              'React 19 lets you pass async functions directly to <form action={fn}>. Combined with useActionState (from react) and useFormStatus (from react-dom), React automatically manages pending states, FormData delivery, transitions, and form resets.',
            whatItMeans:
              'Instead of writing event.preventDefault(), manual isLoading booleans, and try/catch error state inside onSubmit, you write one async action (prevState, formData) => nextState.',
            whyItExists:
              'Traditional React forms duplicated boilerplate across every screen and did not integrate natively with Transitions, optimistic UI, or progressive enhancement.',
            whereUsed:
              'Login/signup forms, settings updates, comment boxes, search submissions, and mutations powered by either client APIs or Server Functions.',
            example: {
              title: 'React 19 Form Action with useActionState and useFormStatus',
              language: 'tsx',
              code: `import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

interface InviteState {
  status: 'idle' | 'error' | 'success'
  message: string
}

async function inviteMember(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const email = String(formData.get('email') ?? '').trim()
  if (!email.includes('@')) {
    return { status: 'error', message: 'Please enter a valid email address.' }
  }
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { status: 'success', message: \`Invitation sent to \${email}.\` }
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Sending...' : 'Send invite'}
    </button>
  )
}

export function InviteMemberForm() {
  const [state, formAction] = useActionState<InviteState, FormData>(inviteMember, {
    status: 'idle',
    message: '',
  })

  return (
    <form action={formAction} className="space-y-3">
      <label className="block">
        Email
        <input name="email" type="email" required />
      </label>
      <SubmitButton />
      {state.message && (
        <p role={state.status === 'error' ? 'alert' : 'status'}>{state.message}</p>
      )}
    </form>
  )
}`,
              explanation:
                'useActionState runs inviteMember inside a React Transition, passes the returned state back into state, and SubmitButton reads pending automatically from the parent <form> via useFormStatus.',
            },
          },
          deep: {
            overview: [
              'In React 19, <form action={fn}> accepts a function directly—whether an async client handler or a Server Function. React intercepts the native submit event automatically, constructs a FormData instance from named inputs, executes the action inside a Transition, and resets uncontrolled fields once the action completes successfully.',
              'useActionState (imported from "react", replacing the older canary useFormState hook) wraps an action function with signature (prevState, formData) => nextState. It returns a three-element tuple: [state, formAction, isPending]. You can pass formAction straight into <form action={formAction}> or into a button formAction={...}.',
              'useFormStatus (imported from "react-dom") gives deeply nested child components—such as a reusable design-system <SubmitButton>—access to { pending, data, method, action } of their closest ancestor <form>. Crucially, it only reads status of a *parent* <form>, never a <form> rendered inside the same component.',
            ],
            internals: [
              'When <form action={fn}> submits, React wraps the invocation in startTransition automatically. Because the submission is a Transition, the browser stays responsive while the async work runs, and multiple rapid state updates resolve together cleanly.',
              'After an async action resolves, React automatically resets uncontrolled inputs inside the form—meaning if a validation error occurs, you should echo the submitted values back inside the returned state (and set defaultValue={state.values?.email}) so users do not lose what they typed.',
              'Notice the package split: useActionState lives in "react" because it manages state transitions generally, while useFormStatus lives in "react-dom" because it reads DOM <form> submission context provided by the DOM renderer.',
            ],
            examples: [
              {
                title: 'Preserving user input on validation error using returned state',
                language: 'tsx',
                code: `import { useActionState } from 'react'

interface FeedbackState {
  error: string | null
  saved: boolean
  values: { title: string; details: string }
}

const initialState: FeedbackState = {
  error: null,
  saved: false,
  values: { title: '', details: '' },
}

async function saveFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const title = String(formData.get('title') ?? '').trim()
  const details = String(formData.get('details') ?? '').trim()

  if (title.length < 4) {
    return {
      error: 'Title must be at least 4 characters.',
      saved: false,
      values: { title, details },
    }
  }

  await new Promise((r) => setTimeout(r, 400))
  return { error: null, saved: true, values: { title: '', details: '' } }
}

export function FeedbackForm() {
  const [state, formAction, isPending] = useActionState(saveFeedback, initialState)

  return (
    <form action={formAction} className="space-y-3">
      <input name="title" defaultValue={state.values.title} placeholder="Short title" />
      <textarea name="details" defaultValue={state.values.details} placeholder="Details" />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving...' : 'Submit feedback'}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.saved && <p role="status">Thanks—feedback saved.</p>}
    </form>
  )
}`,
                explanation:
                  'Returning values in FeedbackState restores what the user typed after React automatically resets the uncontrolled form on action completion.',
                walkthrough: [
                  'useActionState third return item (isPending) can be used directly inside the form component itself when a separate child SubmitButton is unnecessary.',
                  'On success, returning empty strings in values clears the inputs cleanly.',
                ],
              },
              {
                title: 'Multiple actions in one form using button formAction',
                language: 'tsx',
                code: `import { useActionState } from 'react'

type DraftState = { message: string }

async function handleDraftAction(_prev: DraftState, formData: FormData): Promise<DraftState> {
  const intent = String(formData.get('intent') ?? 'save')
  const title = String(formData.get('title') ?? '').trim()

  if (intent === 'publish' && !title) {
    return { message: 'Add a title before publishing.' }
  }

  return {
    message: intent === 'publish' ? 'Published article!' : 'Saved draft.',
  }
}

export function ArticleActionsForm() {
  const [state, formAction, isPending] = useActionState(handleDraftAction, { message: '' })

  return (
    <form action={formAction} className="space-y-2">
      <input name="title" placeholder="Article title" />
      <div className="flex gap-2">
        <button type="submit" name="intent" value="save" disabled={isPending}>
          Save draft
        </button>
        <button type="submit" name="intent" value="publish" disabled={isPending}>
          Publish
        </button>
      </div>
      {state.message && <p role="status">{state.message}</p>}
    </form>
  )
}`,
                explanation:
                  'Named submit buttons pass their value directly in FormData (formData.get("intent")), letting one action handle Save vs Publish cleanly.',
                walkthrough: [
                  'Using name="intent" value="save" / value="publish" works identically with keyboard Enter submission and progressive enhancement.',
                  'Alternatively, separate buttons can pass their own functions directly via the button formAction={fn} prop.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling useFormStatus inside the same component that renders <form>',
                wrong: `function MyForm() {
  const { pending } = useFormStatus() // Always false!
  return (
    <form action={save}>
      <button disabled={pending}>Save</button>
    </form>
  )
}`,
                right: `function SubmitBtn() {
  const { pending } = useFormStatus()
  return <button disabled={pending}>Save</button>
}

function MyForm() {
  return (
    <form action={save}>
      <SubmitBtn />
    </form>
  )
}`,
                why: 'useFormStatus reads context provided by an *ancestor* <form> element above the calling component—it cannot see a <form> returned by itself.',
              },
              {
                title: 'Importing deprecated useFormState instead of useActionState',
                wrong: `import { useFormState } from 'react-dom'`,
                right: `import { useActionState } from 'react'`,
                why: 'In React 19 stable, useFormState was renamed to useActionState, moved to "react", and gained the third isPending return value.',
              },
              {
                title: 'Forgetting the first prevState parameter in the action passed to useActionState',
                wrong: `async function save(formData: FormData) { /* wrong signature! */ }`,
                right: `async function save(_prevState: State, formData: FormData) { /* right */ }`,
                why: 'useActionState always passes previous state as the first argument and FormData as the second. Omitting prevState breaks both TypeScript and runtime behavior.',
              },
            ],
            bestPractices: [
              'Import useActionState from "react" and useFormStatus from "react-dom".',
              'Extract reusable submit buttons into child components calling useFormStatus() to read pending automatically.',
              'Echo submitted field values back on validation failure when using uncontrolled inputs so React auto-reset does not wipe user typing.',
              'Pair Form Actions with useOptimistic when instant pre-confirmation UI feedback enhances perceived speed.',
              'Announce returned error messages with role="alert" and success confirmations with role="status".',
            ],
            realWorld: [
              'Login, registration, and password-reset flows with clean pending/error transitions.',
              'Design-system <SubmitButton> primitives dropped inside any form without manual isSubmitting props.',
              'Progressive-enhancement Server Function forms inside React 19 frameworks (Next.js App Router, React Router 7).',
            ],
            performance:
              'Because Form Actions run as React Transitions over uncontrolled native FormData inputs, typing never triggers per-keystroke re-renders and pending updates keep the UI responsive while the async request resolves.',
            whenToUse: {
              use: [
                'Almost all new React 19 forms performing async create/update/delete mutations.',
                'Any form benefiting from built-in pending states, automatic Transitions, or Server Functions.',
              ],
              avoid: [
                'Real-time client-only controls without submission semantics (such as live canvas sliders or drag-and-drop tools).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does useFormStatus always return pending: false when called inside the component containing <form>?',
                a: 'useFormStatus subscribes to form context provided by a *parent* <form> element above the component in the tree. You must extract the button (or status indicator) into a child component rendered inside <form>.',
              },
              {
                q: 'Where are useActionState and useFormStatus imported from in React 19?',
                a: 'useActionState is imported from "react" (replacing the older useFormState) and returns [state, formAction, isPending]. useFormStatus is imported from "react-dom".',
              },
              {
                q: 'What happens to uncontrolled inputs after a React 19 <form action={fn}> completes?',
                a: 'React automatically resets uncontrolled fields inside the form upon action completion. To preserve typed values when validation fails, return them in the action state and bind defaultValue.',
              },
            ],
            insights: [
              'Notice that useActionState actions do not require event.preventDefault()—React handles cancellation automatically when you pass a function to action={...}.',
              'Because useActionState accepts any async function, you can adopt React 19 Form Actions in a pure client-side Vite SPA right away—Server Components are not required.',
            ],
          },
          docs: [
            {
              label: 'useActionState API Reference',
              url: 'https://react.dev/reference/react/useActionState',
            },
            {
              label: 'useFormStatus API Reference',
              url: 'https://react.dev/reference/react-dom/hooks/useFormStatus',
            },
            {
              label: '<form> API Reference',
              url: 'https://react.dev/reference/react-dom/components/form',
            },
          ],
        },
        {
          id: 'accessible-complex-forms',
          title: 'Accessible Complex Forms',
          level: 'Core',
          readTime: '10 min',
          summary:
            'Make multi-section forms usable for keyboard and screen-reader users with useId, fieldsets, aria-describedby, aria-invalid, and focus management.',
          prerequisites: ['form-validation', 'use-ref', 'controlled-uncontrolled'],
          related: ['use-id-accessibility', 'react-19-form-actions', 'form-validation'],
          quick: {
            explanation:
              'Accessible forms associate every input with a visible label, group related controls with fieldset/legend, wire hints and errors via aria-describedby, and guide focus directly to errors on failed submit.',
            whatItMeans:
              'Screen readers, switch controls, and keyboard-only users rely on explicit DOM relationships (htmlFor/id, aria-invalid, aria-describedby, role="alert") rather than visual layout proximity.',
            whyItExists:
              'Placeholder text disappears on typing, unlabeled inputs read only as "edit text", and silent validation failures trap assistive-technology users without knowing what broke.',
            whereUsed:
              'Checkout flows, account settings, multi-step onboarding forms, radio/checkbox groups, and accessible component libraries.',
            example: {
              title: 'Accessible input wiring with useId and aria-describedby',
              language: 'tsx',
              code: `import { useId } from 'react'

interface AccessibleFieldProps {
  label: string
  hint?: string
  error?: string
  name: string
  type?: string
}

export function AccessibleField({
  label,
  hint,
  error,
  name,
  type = 'text',
}: AccessibleFieldProps) {
  const id = useId()
  const hintId = hint ? \`\${id}-hint\` : undefined
  const errorId = error ? \`\${id}-error\` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-1">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {hint && <p id={hintId}>{hint}</p>}
      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}`,
              explanation:
                'useId generates stable, SSR-safe IDs so multiple instances of AccessibleField on the same page never collide, linking label, hint, and error programmatically.',
            },
          },
          deep: {
            overview: [
              'Accessibility starts with native HTML semantics. Every form control needs an explicit <label htmlFor={id}> (or wrapping <label>) so clicking the label focuses the input and screen readers announce its purpose. Related radio buttons and checkboxes belong inside a <fieldset> with a descriptive <legend>.',
              'Because reusable React field components can appear multiple times on one page (for instance, Billing Address and Shipping Address), never hardcode static strings like id="zip". Call React useId() once per component instance and derive child IDs (${id}-hint, ${id}-error) from that prefix.',
              'For complex multi-field forms, include an accessible error summary at the top of the form on invalid submit and move focus to it (or to the first invalid field). That way screen-reader and keyboard users immediately hear what needs attention and can jump straight to each field via anchor links.',
            ],
            internals: [
              'useId produces unique opaque string IDs guaranteed to match identically between server-rendered HTML and client hydration—avoiding hydration mismatches that Math.random() causes. Do NOT use useId() for list key props; keys come from data IDs.',
              'When an input carries aria-describedby="hint-id error-id", screen readers concatenate and announce both descriptions in order right after the label and role. Setting aria-invalid="true" instructs assistive tech to announce the control state as invalid.',
              'Keep live region announcements (role="alert" or aria-live="polite") purposeful: announce submit-time summaries or field errors once rather than attaching aria-live="assertive" to every single keystroke.',
            ],
            examples: [
              {
                title: 'Accessible radio group with fieldset and legend',
                language: 'tsx',
                code: `import { useId } from 'react'

type ShippingSpeed = 'standard' | 'express'

export function ShippingOptions({
  value,
  onChange,
}: {
  value: ShippingSpeed
  onChange: (next: ShippingSpeed) => void
}) {
  const groupName = useId()

  return (
    <fieldset>
      <legend>Shipping speed</legend>
      <label>
        <input
          type="radio"
          name={groupName}
          value="standard"
          checked={value === 'standard'}
          onChange={() => onChange('standard')}
        />
        Standard (3–5 business days, free)
      </label>
      <label>
        <input
          type="radio"
          name={groupName}
          value="express"
          checked={value === 'express'}
          onChange={() => onChange('express')}
        />
        Express (next day, $18)
      </label>
    </fieldset>
  )
}`,
                explanation:
                  'Using <fieldset>, <legend>, and a unique name from useId() lets keyboard users navigate the group with arrow keys while screen readers announce the question before each choice.',
                walkthrough: [
                  'Without <legend>, a screen reader reaching "Standard" lacks context about what the radio buttons select.',
                  'Scoping name={groupName} prevents two ShippingOptions instances on one page from interfering with each other.',
                ],
              },
              {
                title: 'Focusable error summary on failed submission',
                language: 'tsx',
                code: `import { useRef, useState, type FormEvent } from 'react'

interface FieldError {
  id: string
  message: string
}

export function CheckoutForm() {
  const summaryRef = useRef<HTMLDivElement>(null)
  const [errors, setErrors] = useState<FieldError[]>([])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const nextErrors: FieldError[] = []

    if (!String(data.get('fullName') ?? '').trim()) {
      nextErrors.push({ id: 'checkout-name', message: 'Enter your full name.' })
    }
    if (!String(data.get('email') ?? '').includes('@')) {
      nextErrors.push({ id: 'checkout-email', message: 'Enter a valid email address.' })
    }

    setErrors(nextErrors)
    if (nextErrors.length > 0) {
      // Defer focus until after the error summary mounts in the DOM
      queueMicrotask(() => summaryRef.current?.focus())
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {errors.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" aria-labelledby="err-heading">
          <h2 id="err-heading">Fix {errors.length} error(s) before continuing:</h2>
          <ul>
            {errors.map((err) => (
              <li key={err.id}>
                <a href={\`#\${err.id}\`}>{err.message}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label htmlFor="checkout-name">Full name</label>
        <input id="checkout-name" name="fullName" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="checkout-email">Email</label>
        <input id="checkout-email" name="email" type="email" autoComplete="email" />
      </div>
      <button type="submit">Place order</button>
    </form>
  )
}`,
                explanation:
                  'Focusing a tabIndex={-1} error summary box containing anchor links to each invalid input creates the gold-standard GOV.UK/W3C accessible submission pattern.',
                walkthrough: [
                  'tabIndex={-1} makes the container programmatically focusable without adding an extra stop to normal Tab navigation.',
                  'Wait: in React, calling summaryRef.current?.focus() inside a useEffect keyed on an error counter is even safer than queueMicrotask across concurrent transitions.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using placeholder text instead of a <label>',
                wrong: `<input type="email" placeholder="Work email" />`,
                right: `<label htmlFor={id}>Work email</label>
<input id={id} type="email" placeholder="name@company.com" />`,
                why: 'Placeholders disappear the moment users type, have poor contrast by default, and are not reliably announced as accessible names.',
              },
              {
                title: 'Hardcoding static IDs inside reusable form components',
                wrong: `function AddressFields() {
  return <input id="zip-code" /> // Collides when rendered twice!
}`,
                right: `function AddressFields() {
  const id = useId()
  return <input id={\`\${id}-zip\`} />
}`,
                why: 'Duplicate IDs in the DOM break label click focus and cause aria-describedby to point to the wrong input description.',
              },
              {
                title: 'Communicating errors with color alone',
                wrong: `<input style={{ borderColor: hasError ? 'red' : 'gray' }} />`,
                right: `<input aria-invalid={hasError} aria-describedby={errorId} />
{hasError && <p id={errorId} role="alert">Required field</p>}`,
                why: 'Color-blind users and screen readers cannot perceive a red border without explicit text, icons, and ARIA state.',
              },
            ],
            bestPractices: [
              'Always associate every input with a visible <label> connected via useId().',
              'Wrap related radio and checkbox controls inside <fieldset> and <legend>.',
              'Connect helper hints and inline error messages with aria-describedby and mark invalid inputs with aria-invalid={true}.',
              'Set accurate autoComplete attributes (email, given-name, shipping postal-code, one-time-code) to support autofill and password managers.',
              'Ensure the entire form can be completed and errors resolved using only Tab, Shift+Tab, Space, Arrow keys, and Enter.',
            ],
            realWorld: [
              'Public-sector, healthcare, and enterprise checkout forms meeting WCAG 2.2 AA compliance.',
              'Design-system FormField wrapper primitives that guarantee label/hint/error wiring automatically.',
              'Multi-step wizards moving focus cleanly to the new step heading whenever the step advances.',
            ],
            performance:
              'useId and semantic HTML attributes carry zero runtime performance overhead. Accessibility comes primarily from correct DOM structure and intentional focus flow rather than extra JavaScript.',
            whenToUse: {
              use: [
                'Every form shipped to real users—especially multi-field, validated, or reusable forms.',
              ],
              avoid: [
                'Never add redundant ARIA roles (like role="textbox" on <input>) that duplicate native HTML semantics.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why should you use useId() instead of Math.random() for label htmlFor/id pairing?',
                a: 'Math.random() generates different values on the server and client during SSR, causing hydration mismatches. useId() produces deterministic IDs consistent across server and client while remaining unique per mounted instance.',
              },
              {
                q: 'What is the role of aria-describedby vs aria-labelledby on a form input?',
                a: 'aria-labelledby provides the primary accessible name of the control (usually handled natively by <label htmlFor>). aria-describedby attaches supplementary context such as formatting hints or validation error messages.',
              },
            ],
            insights: [
              'Building a single reusable <FormField> wrapper using useId() guarantees accessibility consistency across an entire application so individual feature authors never forget aria-describedby.',
              'Always test complex forms once with only your keyboard (no mouse/trackpad) and once with a screen reader (VoiceOver on macOS or NVDA on Windows)—broken focus loops reveal themselves within seconds.',
            ],
          },
          docs: [
            { label: 'useId API Reference', url: 'https://react.dev/reference/react/useId' },
            {
              label: 'WAI-ARIA Forms Tutorial',
              url: 'https://www.w3.org/WAI/tutorials/forms/',
            },
          ],
        },
      ],
    },
  ],
}
