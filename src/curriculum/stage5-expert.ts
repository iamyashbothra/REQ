import type { Stage } from './types'

export const stage5: Stage = {
  id: 'expert-engineering',
  name: 'Expert Engineering',
  shortName: 'Expert',
  kanji: '匠',
  beltName: 'Crimson',
  beltColor: '#a03224',
  intro:
    'Engineer high-scale React systems—Scheduler lanes, state ecosystems, Server Components, profiling, design systems, and security.',
  levelLabel: 'Level 05 · Expert',
  topics: [
    {
      id: 'deep-internals',
      title: 'Deep Internals & Scheduling',
      summary:
        'Master React’s 31-bit lane priority model, Scheduler min-heap yielding, automatic batching, tearing prevention, and React 19.2 state-preserving <Activity> boundaries.',
      lessons: [
        {
          id: 'lanes-scheduler',
          title: 'Lanes & the React Scheduler',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Understand how React encodes update priorities in 31-bit lane bitmasks, prevents starvation via expiration times, and yields to the browser using Scheduler’s min-heap and MessageChannel macrotasks.',
          prerequisites: ['fiber-architecture', 'concurrent-rendering', 'use-transition'],
          related: ['batching-tearing', 'use-deferred-value', 'profiling-flamegraphs'],
          quick: {
            explanation:
              'React replaces simple integer priorities with a 31-bit bitmask called Lanes. Each lane represents a priority band (Sync, InputContinuous, Default, Transition, Idle). Bitwise operations let React merge batches, pick the highest-priority subset to render, skip lower-priority updates without losing them, and expire starved work. Beneath the reconciler, the Scheduler package stores tasks in two min-heaps and yields to the main thread every ~5ms via MessageChannel so input events and paints stay responsive.',
            whatItMeans:
              'Every state update gets tagged with one or more lane bits. React always works on the lowest set bit (highest priority), can interrupt a Transition render for a Sync click, and later resumes or replays the skipped Transition lane.',
            whyItExists:
              'A single scalar expirationTime could not group arbitrary subsets of updates or separate IO suspense retries from CPU-bound transitions. Lanes enable fine-grained batching, entanglement (e.g., dependent state updates committing together), and starvation-free concurrent scheduling.',
            whereUsed:
              'Every React 18/19 app uses lanes implicitly. You steer lane assignment explicitly with flushSync (SyncLane), startTransition/useTransition (TransitionLanes), Suspense retries (RetryLanes), and continuous event listeners like scroll or mousemove (InputContinuousLane).',
            example: {
              title: 'Steering Lane Priority from User Interactions',
              language: 'tsx',
              code: `import { startTransition, useState } from 'react'
import { flushSync } from 'react-dom'

export function CommandPalette({ items }: { items: string[] }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(items)

  function handleQueryChange(next: string) {
    // Sync/Input lane: updates the text box immediately before heavy filtering
    setQuery(next)

    // TransitionLane: interruptible by subsequent keystrokes
    startTransition(() => {
      const filtered = items.filter((item) =>
        item.toLowerCase().includes(next.toLowerCase())
      )
      setResults(filtered)
    })
  }

  function handleJumpToTop() {
    // SyncLane: forces immediate commit so DOM measurement reads fresh layout
    flushSync(() => {
      setQuery('')
      setResults(items)
    })
    window.scrollTo({ top: 0 })
  }

  return (
    <div>
      <input
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        placeholder="Filter commands..."
      />
      <button onClick={handleJumpToTop}>Reset &amp; Scroll Top</button>
      <ul>
        {results.slice(0, 50).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}`,
              explanation:
                'Separate updates inside one event handler can carry distinct lanes: keystroke echo commits promptly while the expensive filter runs on an interruptible TransitionLane.',
            },
          },
          deep: {
            overview: [
              'React’s concurrent architecture splits scheduling into two cooperating subsystems. Inside react-reconciler, Lanes form a 31-bit integer bitmask (31 rather than 32 because JavaScript bitwise operators treat integers as signed 32-bit values, keeping lane masks positive). Each Fiber stores `lanes` (pending work on this fiber) and `childLanes` (pending work anywhere in its subtree), allowing React to bail out of untouched branches in O(1) via `(childLanes & renderLanes) === NoLanes`.',
              'Inside the standalone `scheduler` package, tasks are decoupled from React trees. The reconciler schedules a single work callback at a Scheduler priority level (Immediate, UserBlocking, Normal, Low, Idle). Scheduler maintains a `taskQueue` min-heap sorted by `expirationTime` (ready tasks) and a `timerQueue` min-heap sorted by `startTime` (delayed tasks).',
              'Because the lowest bit in two’s complement is isolated via `lanes & -lanes`, selecting the highest-priority lane or checking lane overlap takes a single CPU instruction. This makes priority propagation up the Fiber return chain fast even in trees with tens of thousands of nodes.',
            ],
            internals: [
              'Lane priority order (from highest/least-significant bit to lowest): `SyncLane` (0b...0010, discrete events like click/keydown), `InputContinuousLane` (scroll, pointermove, wheel), `DefaultLane` (setTimeout, network promise resolutions, standard updates), 16 `TransitionLanes` (allocated round-robin so independent transitions do not accidentally block each other), `RetryLanes` (Suspense wake-ups), `SelectiveHydrationLane`, `IdleLane`, and `OffscreenLane`.',
              'During `ensureRootIsScheduled`, React inspects `root.pendingLanes`, marks any lane whose expiration time has passed into `root.expiredLanes` (preventing perpetual starvation by repeated keystrokes—transitions expire after ~5s, normal lanes ~250ms, continuous ~250ms), and picks the next lane set via `getNextLanes`. Sync work flushes in a microtask (`queueMicrotask` or `scheduleMicrotask`); concurrent work schedules through `Scheduler.scheduleCallback`.',
              'Scheduler yields cooperatively inside `workLoopConcurrent`: between units of fiber work, React calls `shouldYieldToHost()`. Historically this compares `performance.now() - startTime >= frameInterval` (default 5ms), optionally consulting `navigator.scheduling.isInputPending()`. When yielding, Scheduler posts a message on a `MessageChannel` port rather than `setTimeout(fn, 0)` (which Chromium clamps to 4ms after nested calls) or `requestAnimationFrame` (which fires at display refresh boundaries and stalls in background tabs). In `requestAnimationFrame`, React would lose budget after layout/paint; `MessageChannel` schedules a clean macrotask right after the browser processes pending input and paint.',
            ],
            examples: [
              {
                title: 'Bitwise Lane Operations Mental Model (from ReactFiberLane)',
                language: 'ts',
                code: `const NoLanes = 0b00000000
const SyncLane = 0b00000010
const InputContinuousLane = 0b00001000
const DefaultLane = 0b00100000
const TransitionLane1 = 0b01000000
const TransitionLane2 = 0b10000000

// Combine pending lanes with bitwise OR
let pendingLanes = DefaultLane | TransitionLane1

// Pick highest-priority lane (lowest set bit) via two's complement
function getHighestPriorityLane(lanes: number): number {
  return lanes & -lanes
}

// Check if a fiber or subtree has work in the active renderLanes
function includesSomeLane(a: number, b: number): boolean {
  return (a & b) !== NoLanes
}

// Mark a lane finished by clearing its bits
function removeLanes(set: number, subset: number): number {
  return set & ~subset
}

// Example trace:
const nextRender = getHighestPriorityLane(pendingLanes) // DefaultLane (32)
const shouldVisitSubtree = includesSomeLane(TransitionLane1, nextRender) // false -> bail out!
pendingLanes = removeLanes(pendingLanes, nextRender) // TransitionLane1 remains queued

console.log({ nextRender, shouldVisitSubtree, pendingLanes })`,
                explanation:
                  'React uses the exact bitwise identities above to track pending work, rebase skipped updates, and clear finished lanes without allocating arrays or sets during reconciliation.',
                walkthrough: [
                  '`lanes & -lanes` isolates the rightmost set bit in O(1), returning the highest-priority pending lane.',
                  'Subtree bailout checks `(fiber.childLanes & renderLanes) !== 0`; if false, React clones the fiber pointer and skips the entire branch.',
                  'After a DefaultLane render commits, `removeLanes` clears only DefaultLane bits—TransitionLane1 remains pending and will be scheduled next.',
                  'When a lower-priority update is skipped and later resumed, its update object stays in the fiber update queue so final state matches causal order (rebasing).',
                ],
              },
              {
                title: 'Cooperative Yielding with a MessageChannel Min-Loop',
                language: 'ts',
                code: `interface ScheduledTask {
  id: number
  expirationTime: number
  callback: () => boolean | void
}

const FRAME_YIELD_MS = 5
const taskQueue: ScheduledTask[] = []
let startTime = 0
let isHostCallbackScheduled = false

const channel = new MessageChannel()
const port = channel.port2

channel.port1.onmessage = () => {
  isHostCallbackScheduled = false
  startTime = performance.now()

  // Sort by expirationTime ascending (real Scheduler uses a binary min-heap)
  taskQueue.sort((a, b) => a.expirationTime - b.expirationTime)

  while (taskQueue.length > 0) {
    const task = taskQueue[0]
    const didExpire = task.expirationTime <= performance.now()
    if (!didExpire && performance.now() - startTime >= FRAME_YIELD_MS) {
      // Yield to browser so input events & paint can run
      break
    }
    const continuation = task.callback()
    if (!continuation) {
      taskQueue.shift()
    }
  }

  if (taskQueue.length > 0) {
    requestHostCallback()
  }
}

function requestHostCallback() {
  if (!isHostCallbackScheduled) {
    isHostCallbackScheduled = true
    port.postMessage(null)
  }
}

export function scheduleWork(timeoutMs: number, callback: () => boolean | void) {
  taskQueue.push({
    id: Math.random(),
    expirationTime: performance.now() + timeoutMs,
    callback,
  })
  requestHostCallback()
}`,
                explanation:
                  'A minimal reproduction of how React’s Scheduler avoids blocking the main thread while still respecting expiration deadlines.',
                walkthrough: [
                  '`MessageChannel` posts a fresh macrotask immediately after the current frame’s rendering pipeline, avoiding `setTimeout` 4ms nested clamping.',
                  'Each slice runs up to `FRAME_YIELD_MS` (5ms); if more work remains and it has not expired, the loop breaks and re-schedules itself.',
                  'If `task.expirationTime <= performance.now()`, the task is forced to finish synchronously so low-priority work cannot starve forever.',
                  'Real React replaces `taskQueue.sort` with an O(log n) binary min-heap (`push`, `peek`, `pop`) plus a second `timerQueue` for delayed callbacks.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling startTransition around controlled text input state',
                wrong: `startTransition(() => {
  setSearchInput(e.target.value)
  setFilteredRows(filterRows(data, e.target.value))
})`,
                right: `setSearchInput(e.target.value)
startTransition(() => {
  setFilteredRows(filterRows(data, e.target.value))
})`,
                why: 'Controlled inputs must update synchronously inside the event lane; deferring the input value to a TransitionLane makes typing feel laggy and can drop cursor position or trigger IME glitches.',
              },
              {
                title: 'Assuming a single long component render can be sliced in half',
                wrong: `function HeavyChart({ rows }: { rows: Row[] }) {
  // 80ms synchronous loop inside one component body
  const points = computeExpensiveLayout(rows)
  return <svg>{points.map(renderPoint)}</svg>
}`,
                right: `function HeavyChart({ rows }: { rows: Row[] }) {
  // Split work into memoized child fibers OR offload math to a Web Worker
  return (
    <svg>
      {rows.map((row) => (
        <ChartSegment key={row.id} row={row} />
      ))}
    </svg>
  )
}`,
                why: 'Scheduler only yields between fiber units of work inside `workLoopConcurrent`. A single synchronous function taking 80ms blocks the main thread regardless of TransitionLane.',
              },
              {
                title: 'Overusing flushSync to "fix" stale state',
                wrong: `function addItem(item: Item) {
  flushSync(() => setItems((prev) => [...prev, item]))
  flushSync(() => setCount((c) => c + 1))
}`,
                right: `function addItem(item: Item) {
  setItems((prev) => [...prev, item])
  setCount((c) => c + 1)
}`,
                why: 'Each `flushSync` forces a synchronous commit and layout work, destroying batching, preempting in-flight transitions, and risking O(n) jank inside loops or third-party callbacks.',
              },
            ],
            bestPractices: [
              'Keep individual component render functions small (< 1ms) so concurrent yielding actually has fiber boundaries where it can pause.',
              'Offload multi-millisecond numeric loops (sorting 50k items, graph layout, CSV parsing) to a Web Worker or pre-index data structures—transitions cannot interrupt pure JS inside one fiber.',
              'Assign `flushSync` strictly to imperative DOM measurements/scroll positions or non-React widget bridges where the DOM must be updated before the next line runs.',
              'Never assume render phase runs once per state change; concurrent lanes may render, discard, and replay a component multiple times before committing.',
              'Use React DevTools Profiler with lane debugging (or `react-devtools` Scheduling Timeline) to inspect which lane triggered an unexpected sync fallback.',
            ],
            realWorld: [
              'IDE/code-search palettes (VS Code-style web apps) keep keystroke echoing in Discrete SyncLane while firing fuzzy search updates in TransitionLane so typing stays at 60fps even while matching 100k symbols.',
              'Analytics dashboards with heavy cross-filtering wrap filter state changes in `startTransition` so users can rapidly toggle multiple facets without waiting for intermediate chart commits.',
              'Streaming SSR selective hydration assigns `SelectiveHydrationLane` to Suspense boundaries and dynamically promotes a boundary to `SyncLane` the instant a user clicks inside it.',
            ],
            performance:
              'React’s default 5ms slice leaves ~11ms within a 16.6ms 60Hz frame for browser input handling, style/layout, and paint. However, yielding carries overhead (extra micro/macrotask switches and abandoned work when interrupted). Measure with CPU throttling (4×/6×) rather than assuming transitions automatically speed up total wall-clock throughput—they optimize responsiveness (INP), not total CPU time.',
            whenToUse: {
              use: [
                'Diagnosing poor INP caused by long renders triggered by filtering, tab switching, or route navigation.',
                'Separating urgent UI feedback (input value, button press state) from non-urgent derived subtrees.',
                'Understanding why Suspense fallbacks, transitions, or third-party store updates commit in an unexpected order.',
              ],
              avoid: [
                'Trying to optimize a pure JS algorithm (JSON.parse, large regex) with startTransition instead of moving work off the main thread.',
                'Manually replicating lane bitmasks in application state when React’s own transition/deferred primitives express intent cleanly.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React use a 31-bit bitmask (Lanes) instead of a single numeric priority or expiration timestamp?',
                a: 'A single timestamp couples priority with batch membership: you cannot easily group two unrelated updates or exclude a slow Suspense retry lane without blocking everything behind it. Bitmasks let React represent arbitrary sets of concurrent updates, check overlap or bail out subtrees in O(1) bitwise ops, isolate the highest-priority lane via `lanes & -lanes`, and entangle lanes whose state must commit atomically. 31 bits avoids the sign bit of JavaScript’s signed 32-bit bitwise operations.',
              },
              {
                q: 'Why does React Scheduler prefer MessageChannel over setTimeout(0) and requestAnimationFrame?',
                a: '`setTimeout(fn, 0)` gets clamped to ~4ms after 5 nested calls in browsers, wasting huge frame budget across multiple yield slices. `requestAnimationFrame` only fires before the next paint (tied to display refresh rate, e.g. 60Hz/120Hz), runs at inconsistent points relative to input/paint, and stops firing in background tabs. `MessageChannel` schedules a macrotask immediately after the browser processes pending input and rendering, with no 4ms clamp and consistent execution even when hidden.',
              },
              {
                q: 'What prevents a low-priority TransitionLane from starving forever if a user types continuously?',
                a: 'Every pending lane is assigned an expiration time via `markStarvedLanesAsExpired`. If the current clock passes a lane’s expiration deadline (roughly 5 seconds for transitions, 250ms for normal/continuous lanes), React copies those bits into `root.expiredLanes` and forces `getNextLanes` to render them synchronously (uninterruptibly) on the next pass, guaranteeing eventual forward progress.',
              },
            ],
            insights: [
              'Concurrent rendering does not make JavaScript faster—it makes heavy rendering interruptible, trading slightly more total CPU work (abandoned renders + scheduler hops) for dramatically lower Input Delay and INP.',
              'React’s `Transitions` actually use 16 distinct `TransitionLanes` allocated round-robin so two overlapping transitions can theoretically resolve independently, though React still batches updates that share identical priority bands and entangles transitions suspended on the same cache/ping.',
              'Under `react-reconciler`, `renderWithHooks` runs identically in sync and concurrent modes; the only difference is whether `workLoopSync` loops `while (workInProgress !== null)` or `workLoopConcurrent` checks `&& !shouldYield()`.',
            ],
          },
          docs: [
            {
              label: 'React Docs: startTransition',
              url: 'https://react.dev/reference/react/startTransition',
            },
            {
              label: 'React Docs: flushSync',
              url: 'https://react.dev/reference/react-dom/flushSync',
            },
            {
              label: 'React Source: ReactFiberLane.js',
              url: 'https://github.com/facebook/react/blob/main/packages/react-reconciler/src/ReactFiberLane.js',
            },
          ],
        },
        {
          id: 'batching-tearing',
          title: 'Automatic Batching, flushSync & Tearing',
          level: 'Expert',
          readTime: '12 min',
          summary:
            'Trace how React 18+ batches updates across async boundaries, when flushSync intentionally breaks batching, and how external mutable stores suffer visual tearing under concurrent rendering.',
          prerequisites: ['concurrent-rendering', 'use-sync-external-store'],
          related: ['lanes-scheduler', 'zustand', 'jotai'],
          quick: {
            explanation:
              'In React 18+, automatic batching groups state updates originating from event handlers, promises, `setTimeout`, and native DOM listeners into a single re-render—unless you explicitly opt out with `flushSync`. Meanwhile, concurrent rendering introduces a subtle hazard for external mutable stores: if the store mutates mid-render while React yielded between fibers, two components in the same commit can display different snapshots of the same data ("tearing"). `useSyncExternalStore` prevents tearing by detecting mid-render mutations and forcing a synchronous re-render.',
            whatItMeans:
              'Multiple `setState` calls inside an `async` callback trigger one commit instead of N renders. External stores must subscribe through `useSyncExternalStore` so React can guarantee a consistent snapshot across the entire rendered tree.',
            whyItExists:
              'Pre-18 React only batched inside synthetic React event handlers, causing cascading half-updated renders after `fetch().then(...)`. Concurrent yielding exposed a race condition where mutable external sources change between rendering fiber A and fiber B.',
            whereUsed:
              'Every async state transition in React 18/19 benefits from automatic batching. Libraries like Redux, Zustand, Jotai, and TanStack Query rely on `useSyncExternalStore` under the hood to stay tear-free.',
            example: {
              title: 'Automatic Batching vs flushSync vs Tear-Free Store Read',
              language: 'tsx',
              code: `import { useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

// Minimal external mutable store
let price = 100
const listeners = new Set<() => void>()
const priceStore = {
  getSnapshot: () => price,
  subscribe: (cb: () => void) => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  setPrice: (next: number) => {
    price = next
    listeners.forEach((cb) => cb())
  },
}

export function OrderTicker() {
  const [status, setStatus] = useState('idle')
  const [updatedAt, setUpdatedAt] = useState(0)
  const livePrice = useSyncExternalStore(
    priceStore.subscribe,
    priceStore.getSnapshot,
    priceStore.getSnapshot // SSR snapshot
  )

  async function refresh() {
    await Promise.resolve()
    // React 18+: automatically batched into ONE render
    setStatus('synced')
    setUpdatedAt(Date.now())
  }

  function printImmediate() {
    // Intentionally breaks batching so DOM has 'printing' before window.print()
    flushSync(() => setStatus('printing'))
    window.print()
  }

  return (
    <div>
      <p>Price: \${livePrice}</p>
      <p>
        {status} @ {updatedAt}
      </p>
      <button onClick={refresh}>Refresh</button>
      <button onClick={printImmediate}>Print</button>
    </div>
  )
}`,
              explanation:
                'Async updates batch automatically into one commit, `flushSync` forces immediate DOM synchronization when talking to imperative browser APIs, and `useSyncExternalStore` prevents tearing against external mutations.',
            },
          },
          deep: {
            overview: [
              'Before React 18, batching relied on a boolean flag (`isBatchingEventUpdates`) set only around React’s synthetic event system. Once execution crossed an `await`, `setTimeout`, or native `addEventListener`, the flag was false, so calling `setCount(1); setFlag(true)` flushed two full commits and briefly exposed inconsistent intermediate UI.',
              'React 18+ replaced that boolean with lane-based scheduling through `ensureRootIsScheduled`, which schedules a microtask for `SyncLane` updates instead of flushing synchronously on each `setState`. Consequently, updates inside promises, intervals, animation frames, and native listeners are automatically batched as long as they occur in the same JS turn before the microtask drains.',
              'However, batching only protects React-owned state (`useState`/`useReducer`). React keeps versioned snapshots inside Fiber update queues so every fiber in a concurrent render sees a consistent view of React state. External mutable objects (global singletons, Redux stores, `window.innerWidth`, WebSocket caches) live outside React’s Fiber queues—if they mutate while React yields during a concurrent render, earlier fibers hold value V1 while later fibers read V2, causing UI tearing.',
            ],
            internals: [
              'Notice an important subtlety: in an `async` function, updates *between* two `await` statements run in the same microtask turn and batch together; updates *separated* by an `await` run in separate microtask turns and commit separately (React cannot predict what happens after an arbitrary `await`).',
              '`flushSync(fn)` temporarily sets the reconciler’s update priority context to `SyncLane` and calls `flushSyncCallbacks()` in its `finally` block. That commits all pending Sync updates immediately—including running layout effects synchronously—so imperative calls right after `flushSync` see updated DOM nodes. Calling `flushSync` inside a lifecycle method or render triggers a warning and risks double-commits.',
              '`useSyncExternalStore` prevents tearing through two checks. During the render phase, React records `{ value: getSnapshot(), getSnapshot }` on the fiber’s hook list (`mountSyncExternalStore`). In `commitMutationEffects` (and passively after commit in `subscribeToStore`), React checks `Object.is(cachedValue, getSnapshot())`. If the external store changed while rendering yielded, React marks a sync lane update (`scheduleUpdateOnFiber` with `SyncLane`) and immediately restarts the render synchronously so the whole tree commits with a single consistent snapshot. The trade-off: subscribing to a rapidly mutating external store forces concurrent transitions reading it to de-opt back to synchronous rendering when a mutation collides mid-render.',
            ],
            examples: [
              {
                title: 'Demonstrating Why Naive External Store Subscriptions Tear',
                language: 'tsx',
                code: `import { useEffect, useState, useSyncExternalStore } from 'react'

// Shared mutable external state (e.g., high-frequency telemetry)
const counter = { value: 0 }
const subs = new Set<() => void>()
setInterval(() => {
  counter.value += 1
  subs.forEach((fn) => fn())
}, 50)

// UNSAFE in concurrent mode: reads mutable global directly during render
function UnsafeRead() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const onChange = () => setTick((t) => t + 1)
    subs.add(onChange)
    return () => { subs.delete(onChange) }
  }, [])

  // During a yielded transition, Fiber A may see value=10, Fiber B value=11
  return <span>Unsafe: {counter.value}</span>
}

// SAFE: React detects mid-render mutation and restarts synchronously
function SafeRead() {
  const value = useSyncExternalStore(
    (onStoreChange) => {
      subs.add(onStoreChange)
      return () => { subs.delete(onStoreChange) }
    },
    () => counter.value,
    () => 0
  )
  return <span>Safe: {value}</span>
}`,
                explanation:
                  'Reading a mutable variable directly during render gives no tearing protection when React yields between sibling fibers. `useSyncExternalStore` compares snapshots before commit and guarantees consistency.',
                walkthrough: [
                  'If `UnsafeRead` is rendered in two slow components under `startTransition`, the 50ms interval can fire while React yields between them.',
                  'The first component commits `10` and the second commits `11` on the exact same screen—classic visual tearing.',
                  '`SafeRead` stores the snapshot read at render time and re-checks `Object.is(prev, next)` during commit.',
                  'If `getSnapshot()` changed, React aborts committing the torn tree and synchronously re-renders both siblings with `11`.',
                ],
              },
              {
                title: 'Memoizing getSnapshot to Avoid Infinite Re-Render Loops',
                language: 'tsx',
                code: `import { useSyncExternalStore } from 'react'

interface StoreState {
  user: { id: string; role: string }
  theme: 'light' | 'dark'
}

let state: StoreState = { user: { id: 'u1', role: 'admin' }, theme: 'dark' }
const listeners = new Set<() => void>()

const store = {
  subscribe: (cb: () => void) => {
    listeners.add(cb)
    return () => { listeners.delete(cb) }
  },
  getState: () => state,
}

// WRONG: returns a fresh object reference every call -> Object.is always false -> infinite loop!
// const getUserBad = () => ({ ...store.getState().user })

// RIGHT: return stable reference (or primitive), or cache derived snapshot
let lastUserRef = store.getState().user
let lastDerived = \`\${lastUserRef.id}:\${lastUserRef.role}\`

function getStableUserLabel(): string {
  const currentUser = store.getState().user
  if (currentUser !== lastUserRef) {
    lastUserRef = currentUser
    lastDerived = \`\${currentUser.id}:\${currentUser.role}\`
  }
  return lastDerived
}

export function UserBadge() {
  const label = useSyncExternalStore(
    store.subscribe,
    getStableUserLabel,
    () => 'guest'
  )
  return <span>{label}</span>
}`,
                explanation:
                  'React checks `Object.is(prevSnapshot, nextSnapshot)` after every render. Returning a newly allocated object/array from `getSnapshot` guarantees an infinite loop ("The result of getSnapshot should be cached").',
                walkthrough: [
                  '`getSnapshot` must be pure, synchronous, and referentially stable when underlying store data has not changed.',
                  'Returning a primitive string/number avoids allocation altogether when selecting scalar fields.',
                  'When deriving objects or arrays, cache the last input reference and previous derived output (the exact pattern used by Zustand’s `useShallow` and Redux’s `createSelector`).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Expecting updates separated by await to batch together',
                wrong: `async function submit() {
  setSaving(true)
  const res = await saveOrder()
  setSaving(false)     // Separate turn from setSaving(true)
  await logAudit(res)
  setToast('Saved!')   // Third separate render!
}`,
                right: `async function submit() {
  setSaving(true)
  const res = await saveOrder()
  // Group independent final state updates after the last await
  await logAudit(res)
  setSaving(false)
  setToast('Saved!')
}`,
                why: 'Automatic batching only groups updates executed within the same JS task/microtask turn. Every `await` yields control so React flushes pending SyncLane microtasks before resuming.',
              },
              {
                title: 'Wrapping non-React libraries in useState + useEffect instead of useSyncExternalStore',
                wrong: `function useWindowWidth() {
  const [w, setW] = useState(window.innerWidth)
  useEffect(() => {
    const onResize = () => setW(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return w
}`,
                right: `function useWindowWidth() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('resize', cb)
      return () => window.removeEventListener('resize', cb)
    },
    () => window.innerWidth,
    () => 1280
  )
}`,
                why: 'The `useEffect` version misses mutations between initial render and effect attachment, tears under concurrent rendering, and causes hydration mismatch flicker without a dedicated `getServerSnapshot`.',
              },
            ],
            bestPractices: [
              'Let automatic batching run naturally; never bundle unrelated fields into a giant single state object solely to "prevent extra renders" in React 18+.',
              'Always supply the third argument (`getServerSnapshot`) to `useSyncExternalStore` in SSR/RSC apps to eliminate hydration mismatch errors.',
              'Remember that `useSyncExternalStore` opts affected subtrees out of non-blocking concurrent transitions whenever the store mutates during render—keep high-frequency mutable stores granularly subscribed.',
              'Audit `flushSync` usage in code reviews: prefer `useLayoutEffect` or `ref` callbacks whenever possible before reaching for `flushSync`.',
            ],
            realWorld: [
              'Form wizards validating multiple async rules can commit `errors`, `isValid`, and `summary` in a single flash-free render once validation promises resolve.',
              'Financial order-book apps use `useSyncExternalStore` with memoized row selectors so bid/ask prices across a summary bar and detail panel never display mismatched ticks.',
              'Rich text editors / drag-and-drop libraries invoke `flushSync` only when reading post-update DOM bounding boxes (`getBoundingClientRect`) or focusing a newly mounted portal node.',
            ],
            performance:
              'Automatic batching cuts redundant renders and reconciliation work in async-heavy flows by 2×–5×. Conversely, `useSyncExternalStore` trades concurrency for consistency: when a subscribed external store updates during a Transition render, React falls back to synchronous rendering for the entire tree to guarantee no tearing.',
            whenToUse: {
              use: [
                '`useSyncExternalStore` whenever subscribing React to any mutable source outside React state (browser APIs, external state libs, WebSocket registries).',
                '`flushSync` only for rare imperative DOM/browser API coupling (scroll anchoring, `window.print()`, third-party widget layout sync).',
              ],
              avoid: [
                'Wrapping pure `useState` updates in `flushSync` inside loops or data-fetching callbacks.',
                'Storing rapidly mutating external values in `useSyncExternalStore` without granular selectors—if a parent subscribes to the root object, every tick de-opts the whole subtree from transitions.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is UI tearing in concurrent React, and why doesn’t useState suffer from it?',
                a: 'Tearing occurs when different components in the same rendered frame display different versions of the same underlying state. React-owned state (`useState`/`useReducer`) is stored inside Fiber update queues scoped to the active render lane, so even if React yields and later resumes, every fiber reads a consistent snapshot. External mutable stores sit outside React, so a mutation during a yield lets earlier fibers render V1 and later fibers render V2 unless guarded by `useSyncExternalStore`.',
              },
              {
                q: 'How does useSyncExternalStore actually prevent tearing, and what is its concurrency trade-off?',
                a: 'During render, React caches the return value of `getSnapshot()`. Before committing, it calls `getSnapshot()` again and checks `Object.is`. If the external value changed mid-render, React throws away the concurrent render and re-renders synchronously on `SyncLane`. The trade-off is that external stores cannot be safely branched/forked like React transitions—a colliding store mutation disables time-slicing for that update.',
              },
              {
                q: 'Why does React 18 automatically batch inside setTimeout while React 17 did not?',
                a: 'React 17 gated batching with an execution-context flag toggled only inside synthetic event handlers. React 18 moved batching into the lane scheduler (`ensureRootIsScheduled`): updates scheduled from anywhere (promises, timers, native listeners) queue onto the root’s pending lanes and flush together in a microtask or Scheduler macrotask.',
              },
            ],
            insights: [
              'Even `React.StrictMode` doesn’t catch tearing bugs directly unless you combine `startTransition` with an external timer/mutation—using `useSyncExternalStore` is a structural guarantee rather than a heuristic.',
              'If you truly need transition-compatible shared state (forkable UI branches where a pending transition shows stale state while the urgent view shows new state), React’s own `useState`/`useReducer` + Context—or React 19’s `use()` with promises—supports concurrent branching, whereas `useSyncExternalStore` intentionally does not.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useSyncExternalStore',
              url: 'https://react.dev/reference/react/useSyncExternalStore',
            },
            {
              label: 'React Docs: Queueing a Series of State Updates',
              url: 'https://react.dev/learn/queueing-a-series-of-state-updates',
            },
            {
              label: 'React Docs: flushSync',
              url: 'https://react.dev/reference/react-dom/flushSync',
            },
          ],
        },
        {
          id: 'activity-component',
          title: 'React 19.2 <Activity> Component',
          level: 'Expert',
          readTime: '11 min',
          summary:
            'Preserve React and DOM state across hidden tabs, pause effects cleanly when inactive, and pre-render offscreen routes at lower priority with React 19.2’s <Activity mode="visible" | "hidden">.',
          prerequisites: ['lanes-scheduler', 'suspense-boundaries'],
          related: ['profiling-flamegraphs', 'memory-leaks-debugging', 'nextjs-app-router'],
          quick: {
            explanation:
              '`<Activity>` (stabilized in React 19.2, formerly the experimental `<Offscreen>` API) lets you hide parts of your UI without unmounting them. When `mode="hidden"`, React applies `display: none` to the DOM subtree, destroys/cleans up active Effects (pausing timers, subscriptions, and media playback), preserves all React component state and DOM state (scroll offsets, input values, focus drafts), and renders updates inside the hidden tree at lower background priority (`OffscreenLane`).',
            whatItMeans:
              'Instead of conditional rendering (`{isOpen && <Panel />}` which wipes state on close) or CSS-only hiding (`className="hidden"` which keeps effects firing and wastes CPU), `<Activity>` gives you preserved state *and* paused side effects.',
            whyItExists:
              'Apps with tabs, multi-step drawers, chat threads, or pre-rendered next routes constantly faced a lose-lose trade-off: unmount and lose scroll/draft state, or hide with CSS and leak subscriptions, video playback, and eager re-renders.',
            whereUsed:
              'Tabbed workspaces, sidebars/drawers with unsaved filter inputs, master-detail views, and framework-level route pre-rendering (prefetching the next route into a hidden `<Activity>` tree).',
            example: {
              title: 'State-Preserving Tabs with <Activity>',
              language: 'tsx',
              code: `import { Activity, useState } from 'react'
import { AnalyticsTab } from './AnalyticsTab'
import { DraftEditorTab } from './DraftEditorTab'

export function WorkspaceTabs() {
  const [activeTab, setActiveTab] = useState<'analytics' | 'editor'>('analytics')

  return (
    <div>
      <nav role="tablist" aria-label="Workspace sections">
        <button
          role="tab"
          aria-selected={activeTab === 'analytics'}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'editor'}
          onClick={() => setActiveTab('editor')}
        >
          Draft Editor
        </button>
      </nav>

      {/* Hidden tab keeps React state & DOM input/scroll, but cleans up Effects */}
      <Activity mode={activeTab === 'analytics' ? 'visible' : 'hidden'}>
        <AnalyticsTab />
      </Activity>

      <Activity mode={activeTab === 'editor' ? 'visible' : 'hidden'}>
        <DraftEditorTab />
      </Activity>
    </div>
  )
}`,
              explanation:
                'Switching away from `AnalyticsTab` preserves its filters and scroll position while automatically running its effect cleanup (e.g., pausing polling intervals). Switching back restores DOM visibility and re-runs effects.',
            },
          },
          deep: {
            overview: [
              'Historically, React developers had two flawed strategies for toggling UI views. Unmounting (`{tab === "a" && <TabA />}`) frees memory and stops Effects cleanly, but destroys all local state (`useState`, uncontrolled inputs, scroll positions, expanded accordions). CSS hiding (`style={{ display: tab === "a" ? "block" : "none" }}`) preserves state, but keeps Effects alive—meaning polling intervals continue hitting APIs, `ResizeObserver` callbacks fire on invisible DOM, `<video>` keeps playing, and parent state updates eagerly re-render hidden panels.',
              'React 19.2’s `<Activity mode="visible" | "hidden">` introduces a third lifecycle state directly into Fiber reconciliation. Hidden trees stay mounted in the Fiber tree and DOM (with `display: none !important` applied to host elements), preserving both React hook state and native browser DOM state.',
              'Crucially, hiding an `<Activity>` disconnects its Effects (calling every `useEffect` and `useLayoutEffect` cleanup function) and defers re-renders inside the hidden subtree to low background priority (`OffscreenLane`), so visible interactions remain completely responsive.',
            ],
            internals: [
              'Under the hood, `<Activity>` renders an `OffscreenComponent` fiber with an internal `visibility` flag. When `mode` transitions from `"visible"` to `"hidden"`, React runs the commit-phase unmount path for Effects *only* (skipping `state` teardown and DOM node removal), disconnects `ref` callbacks (running React 19 ref cleanup functions where defined), and applies `display: none` to all top-level host instances inside the boundary.',
              'When `mode` switches back to `"visible"`, React clears `display: none`, re-attaches `ref`s, and re-runs `useLayoutEffect` and `useEffect` setup functions using the preserved state—identical to how React StrictMode’s double-effect cycle validates effect resilience! Any updates that queued on the hidden tree while invisible were tagged low priority and catch up lazily when the main thread is idle or immediately upon becoming visible.',
              'For pre-rendering, mounting `<Activity mode="hidden"><NextRoute /></Activity>` before navigation lets React render the subtree and even trigger `<Suspense>` data fetches during idle slices without affecting the currently visible page’s layout, paint, or active Effects.',
            ],
            examples: [
              {
                title: 'Pre-Rendering a Likely Next View Without Blocking Interaction',
                language: 'tsx',
                code: `import { Activity, Suspense, useState } from 'react'
import { SettingsPanel } from './SettingsPanel'
import { Dashboard } from './Dashboard'

export function AppShell() {
  const [view, setView] = useState<'dashboard' | 'settings'>('dashboard')

  return (
    <div className="shell">
      <header>
        <button onClick={() => setView('dashboard')}>Dashboard</button>
        <button onClick={() => setView('settings')}>Settings</button>
      </header>

      <Activity mode={view === 'dashboard' ? 'visible' : 'hidden'}>
        <Dashboard />
      </Activity>

      {/* Pre-rendered in background at lower priority; effects stay paused until opened */}
      <Activity mode={view === 'settings' ? 'visible' : 'hidden'}>
        <Suspense fallback={<p>Loading settings...</p>}>
          <SettingsPanel />
        </Suspense>
      </Activity>
    </div>
  )
}`,
                explanation:
                  'Mounting `SettingsPanel` inside a hidden `<Activity>` warms up its Fiber tree and Suspense data before the user clicks Settings, turning navigation into a near-instant visibility flip.',
                walkthrough: [
                  'While `view === "dashboard"`, `SettingsPanel` renders at background priority without slowing down dashboard interactions.',
                  'If `SettingsPanel` triggers data fetching via a Suspense-enabled library or `use()`, data starts downloading ahead of time.',
                  'Because its Effects do not mount while hidden, analytics page-view events inside `useEffect` will not falsely fire before the user navigates there.',
                  'Notice: use `useEffect` (not render-time side effects) for page-view tracking or auto-focus so pre-rendered hidden trees stay silent until visible.',
                ],
              },
              {
                title: 'Handling Non-Effect DOM Side Effects (Audio/Video & Focus)',
                language: 'tsx',
                code: `import { Activity, useEffect, useRef } from 'react'

function VideoLesson({ src, active }: { src: string; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return

    // Runs when becoming visible; cleanup runs when <Activity> hides
    return () => {
      el.pause()
    }
  }, [])

  return (
    <Activity mode={active ? 'visible' : 'hidden'}>
      <article>
        <video ref={videoRef} src={src} controls />
        <textarea placeholder="Lesson notes (preserved across tabs)" />
      </article>
    </Activity>
  )
}`,
                explanation:
                  '`display: none` alone does NOT pause `<video>` or `<audio>` playback in browsers. Pairing an effect cleanup with `<Activity>` guarantees playback pauses when hidden while preserving timestamp and textarea drafts.',
                walkthrough: [
                  'When `active` flips to `false`, `<Activity>` invokes the effect cleanup and calls `el.pause()`.',
                  'Because the `<video>` DOM node stays mounted, `el.currentTime` and buffered frames remain intact.',
                  'The `<textarea>` retains both typed text and caret state without needing controlled React state.',
                  'Warning: `useRef` cleanup callbacks in React 19 also re-run on hide/show transitions, keeping imperative observers clean.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Assuming Effects with empty deps [] run only once ever',
                wrong: `useEffect(() => {
  // Assumes this only mounts once per component lifetime
  analytics.track('TabOpened', { tabId })
  // No cleanup; fine for mount-only analytics? Actually fires again on every re-show!
}, [])`,
                right: `useEffect(() => {
  const start = performance.now()
  analytics.track('TabVisible', { tabId })
  return () => {
    analytics.track('TabHidden', {
      tabId,
      dwellMs: performance.now() - start,
    })
  }
}, [tabId])`,
                why: 'Inside `<Activity>`, Effects clean up every time `mode` switches to `"hidden"` and re-run every time `mode` switches back to `"visible"`. Design Effects to represent *visibility lifetime*, not just Fiber allocation.',
              },
              {
                title: 'Keeping dozens of heavy hidden trees mounted indefinitely',
                wrong: `{openDocuments.map((doc) => (
  <Activity key={doc.id} mode={doc.id === activeId ? 'visible' : 'hidden'}>
    <HeavyCanvasDocument doc={doc} />
  </Activity>
))}`,
                right: `// Keep an LRU window of the N most recently viewed documents in <Activity>
{recentDocs.map((doc) => (
  <Activity key={doc.id} mode={doc.id === activeId ? 'visible' : 'hidden'}>
    <HeavyCanvasDocument doc={doc} />
  </Activity>
))}`,
                why: 'Hidden `<Activity>` trees retain all Fiber nodes, JS closures, and DOM elements in RAM. Unbounded retention causes steady memory growth in long-running SPA sessions.',
              },
            ],
            bestPractices: [
              'Bound the number of hidden `<Activity>` instances (e.g., LRU cache of last 3–5 tabs/routes) to balance instant restoration against memory footprint.',
              'Explicitly pause imperative DOM resources (`<video>`, `<audio>`, WebGL loops, WebRTC tracks) inside effect cleanup functions because `display: none` does not stop media playback.',
              'Test components inside `<StrictMode>` early—StrictMode’s simulated remounts verify the exact setup/cleanup symmetry `<Activity>` relies on.',
              'Keep `<Activity>` wrapping meaningful UI regions rather than wrapping tiny individual elements (note: hidden DOM nodes still exist in the DOM tree and CSS selectors).',
              'Verify CSS layout assumptions: React sets `display: none !important` on direct host children when hidden, and text-only children lack a host wrapper to hide—wrap text nodes in an element.',
            ],
            realWorld: [
              'Support-desk consoles keep the last 3–5 customer ticket tabs inside `<Activity>` so agents can jump back without losing reply drafts, filter state, or scroll position, while background polling pauses cleanly.',
              'Next.js and React Router-style frameworks use `<Activity>` internally to preserve previous route UI state during back/forward navigation and pre-render prefetched links.',
              'Multi-pane SaaS sidebars keep complex filter builders hidden inside `<Activity>` so toggling the drawer off doesn’t reset collapsed tree nodes or half-entered range sliders.',
            ],
            performance:
              'Switching `<Activity>` from `hidden` to `visible` skips full component mounting and DOM creation—often saving 30–200ms on complex views—while background priority ensures hidden updates do not steal frame budget from active interactions. The memory cost is retained Fiber + DOM nodes, so evict stale tabs in memory-constrained or long-lived apps.',
            whenToUse: {
              use: [
                'Tabs, side drawers, and split-view panes where users expect draft inputs, scroll positions, and expanded states to survive toggling.',
                'Pre-rendering a high-probability next view or route so navigation feels instant.',
                'Replacing CSS-only `display: none` hacks that currently keep timers, subscriptions, or observers running offscreen.',
              ],
              avoid: [
                'Modals or forms that *should* reset cleanly on close (prefer conditional mounting or resetting with a `key`).',
                'Unbounded lists of opened documents where retaining all DOM nodes would bloat RAM.',
                'Components containing third-party libraries that break when Effects detach/re-attach without full DOM unmount.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does React 19.2 <Activity mode="hidden"> differ from CSS display: none and from unmounting?',
                a: 'Unmounting destroys React state, DOM state, and Effects. CSS `display: none` preserves React and DOM state, but keeps Effects active and still renders updates at normal priority. `<Activity mode="hidden">` combines the best of both: it keeps React and DOM state intact via `display: none`, unmounts/cleans up Effects so background work pauses, and deprioritizes updates inside the hidden tree.',
              },
              {
                q: 'What subtle bugs appear when migrating an existing component into <Activity>?',
                a: 'First, Effects that assumed "run once on mount" now run on every hide→show cycle, potentially duplicating analytics events or breaking non-idempotent initializers. Second, DOM-only side effects like `<video>`/`<audio>` playback keep running under `display: none` unless explicitly paused in effect cleanup. Third, memory grows if too many hidden trees stay mounted without eviction.',
              },
            ],
            insights: [
              '`<Activity>` was formerly known as `<Offscreen>` during years of React labs work; exposing only `"visible"` and `"hidden"` modes keeps the mental model clear while leaving room for future modes (like `"prerender"`).',
              'Because `<Activity>` retains DOM nodes, `document.querySelector` and CSS nth-child selectors still see hidden siblings—avoid fragile positional DOM queries across sibling `<Activity>` boundaries.',
              'Pairing `<Activity>` with `<Suspense>` allows pre-rendered hidden content to suspend quietly without displaying a spinner over the currently visible view.',
            ],
          },
          docs: [
            {
              label: 'React Docs: <Activity>',
              url: 'https://react.dev/reference/react/Activity',
            },
            {
              label: 'React 19.2 Release Notes',
              url: 'https://react.dev/blog/2025/10/01/react-19-2',
            },
          ],
        },
      ],
    },
    {
      id: 'state-ecosystems',
      title: 'Advanced State & Server State',
      summary:
        'Choose the right state layer across local UI, shared UI, URL, forms, and server cache—and master Redux Toolkit, Zustand, Jotai, TanStack Query, and optimistic update rollback semantics.',
      lessons: [
        {
          id: 'state-architecture-decisions',
          title: 'State Architecture Decision Matrix',
          level: 'Expert',
          readTime: '12 min',
          summary:
            'Classify state by ownership, lifetime, and sync requirements so you never shove server caches into Redux, filter queries into useState, or transient drag coordinates into React Context.',
          prerequisites: ['use-reducer', 'reducer-with-context', 'safe-data-fetching'],
          related: ['redux-toolkit', 'zustand', 'jotai', 'tanstack-query'],
          quick: {
            explanation:
              'Most React architecture pain comes from putting the wrong *kind* of state in the wrong tool. Split every piece of state into five distinct buckets: (1) Local UI (`useState`/`useReducer`), (2) URL state (search params/route segments), (3) Form state (uncontrolled DOM, React 19 actions, or RHF), (4) Server cache (TanStack Query/RTK Query/RSC), and (5) Shared client UI state (Zustand, Jotai, Redux Toolkit, or Context). Each bucket has a different source of truth, cache lifetime, and sharing requirement.',
            whatItMeans:
              'Instead of asking "which state library should our company use?", ask "who owns this piece of state, should it survive a reload/share link, and how often does it change?"',
            whyItExists:
              'Treating server responses as client store state forces teams to hand-roll deduplication, stale-while-revalidate, retries, pagination, and optimistic rollback—poorly. Treating shareable filters as `useState` breaks back/forward navigation and copy-pasted links.',
            whereUsed:
              'Every production React app architecture review, RFC, or refactor moving off a bloated global store.',
            example: {
              title: 'Right-Sizing Five State Buckets in One Feature',
              language: 'tsx',
              code: `import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

export function IssueTrackerPage({
  urlFilters,
  updateUrlFilters,
}: {
  urlFilters: { status: string; page: number }
  updateUrlFilters: (patch: Partial<{ status: string; page: number }>) => void
}) {
  // 1. Local UI state: ephemeral, single component subtree
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // 2. Server cache: asynchronous, remote source of truth, stale-while-revalidate
  const { data, isFetching } = useQuery({
    queryKey: ['issues', urlFilters],
    queryFn: () => fetchIssues(urlFilters),
  })

  // 3. URL state (urlFilters prop): shareable, survives reload, back/forward works
  return (
    <section>
      <select
        value={urlFilters.status}
        onChange={(e) => updateUrlFilters({ status: e.target.value, page: 1 })}
      >
        <option value="open">Open</option>
        <option value="closed">Closed</option>
      </select>

      {isFetching && <span aria-live="polite">Refreshing…</span>}
      <IssueTable
        rows={data?.items ?? []}
        selectedIds={selectedIds}
        onToggle={(id) =>
          setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
          )
        }
      />
    </section>
  )
}`,
              explanation:
                'Filters belong in the URL, fetched issues belong in the server cache keyed by those URL filters, and ephemeral checkbox selection belongs in local `useState`.',
            },
          },
          deep: {
            overview: [
              'In mature React codebases, global client state shrinks dramatically once you recognize that 70–85% of what teams historically kept in Redux was actually **remote server cache** or **URL state**. Server state is fundamentally different from client state: it is owned remotely, can become stale without user action, needs request deduplication across components, and requires explicit cache eviction and retry policies.',
              'URL state (path segments + query parameters) is another underused tier. Search queries, active tabs, sort order, pagination, and date ranges should almost always live in the URL so users can bookmark, share links, and navigate with the browser back button without losing context.',
              'What remains—true shared client UI state (multi-pane layout docking, active modal queue, undo/redo editor history, unsaved workspace preferences, optimistic client drafts)—is usually small, synchronous, and straightforward to model with the right tool matched to update frequency and team constraints.',
            ],
            internals: [
              'Decision criteria matrix:\n1. **Local UI** (`useState` / `useReducer`): single widget, dies on unmount, zero duplication needed.\n2. **URL state** (Router search params, `nuqs`): shareable/bookmarkable, serializable, low update frequency (debounce typing before `replaceState` so history stack isn’t polluted).\n3. **Form state** (React 19 Form Actions, React Hook Form, TanStack Form): dirty tracking, field-level validation, uncontrolled DOM performance on large forms.\n4. **Server cache** (TanStack Query, RTK Query, SWR, or RSC fetch/revalidation): async, shared across routes, staleness/GC, background refetching, mutation invalidation.\n5. **Shared Client State**:\n   - **React Context + useReducer**: low-frequency dependency injection (theme, auth session snapshot, locale, compound component coordination). Beware: every consumer re-renders when context value reference changes.\n   - **Zustand**: lightweight imperative + selector-subscribed store, great for decoupled UI stores and non-React integration (canvas, audio, WebSockets).\n   - **Jotai**: atomic bottom-up graph with derived/async atoms, excels at fine-grained reactive dependency graphs (spreadsheets, node editors, design tools).\n   - **Redux Toolkit**: strict action/event auditability, complex cross-slice workflows, undo/redo time-travel, large-team conventions, normalized entity tables, and RTK Query built in.',
              'Watch out for **derived state duplication** across boundaries. The classic anti-pattern is copying a React Query response into Zustand/Redux inside a `useEffect`, which creates two conflicting sources of truth, an extra render frame of stale data, and subtle staleness bugs when background refetches occur.',
              'Another structural trap is **Context propagation latency**. Context is *dependency injection*, not a reactive selector store—putting frequently updated objects (mouse position, filter keystrokes, toast countdowns) at the root forces every calling subtree to re-render unless split into state/dispatch contexts or replaced with an external selector store (Zustand/Jotai/RTK).',
            ],
            examples: [
              {
                title: 'Eliminating Sync Effects Between Server Cache and Client State',
                language: 'tsx',
                code: `import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

interface Project {
  id: string
  name: string
  starred: boolean
}

// BAD: duplicating server data into local state via useEffect
// const [projects, setProjects] = useState<Project[]>([])
// useEffect(() => { if (data) setProjects(data) }, [data])

// GOOD: derive view state directly from the single server cache source
export function ProjectPicker() {
  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: () => fetch('/api/projects').then((r) => r.json()),
  })

  // Store only the user's local selection ID — NOT a copy of the Project object
  const [activeId, setActiveId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const visibleProjects = useMemo(
    () =>
      projects.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [projects, search]
  )

  const activeProject = projects.find((p) => p.id === activeId) ?? null

  return (
    <div>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search projects..."
      />
      {visibleProjects.map((p) => (
        <button key={p.id} onClick={() => setActiveId(p.id)}>
          {p.name}
        </button>
      ))}
      {activeProject && <footer>Active: {activeProject.name}</footer>}
    </div>
  )
}`,
                explanation:
                  'Storing only `activeId` locally guarantees that when a background refetch updates `activeProject.name`, the UI immediately reflects the server truth without stale copied objects.',
                walkthrough: [
                  'Keep foreign entities normalized by storing only IDs in local/client state and resolving full records from the server cache.',
                  'Compute filtered lists during render (with `useMemo` only if profiling shows it matters or React Compiler is absent).',
                  'No `useEffect` sync means zero cascading extra renders and zero risk of overwriting fresh server data with stale client copies.',
                ],
              },
              {
                title: 'Splitting State and Dispatch Contexts for Zero-Cost Triggers',
                language: 'tsx',
                code: `import { createContext, useContext, useReducer, type ReactNode } from 'react'

type DrawerState = { open: boolean; tab: 'info' | 'activity' }
type DrawerAction =
  | { type: 'OPEN'; tab: 'info' | 'activity' }
  | { type: 'CLOSE' }

const DrawerStateCtx = createContext<DrawerState | null>(null)
const DrawerDispatchCtx = createContext<React.Dispatch<DrawerAction> | null>(null)

function reducer(state: DrawerState, action: DrawerAction): DrawerState {
  switch (action.type) {
    case 'OPEN':
      return { open: true, tab: action.tab }
    case 'CLOSE':
      return { ...state, open: false }
  }
}

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { open: false, tab: 'info' })
  return (
    <DrawerDispatchCtx value={dispatch}>
      <DrawerStateCtx value={state}>{children}</DrawerStateCtx>
    </DrawerDispatchCtx>
  )
}

export function useDrawerDispatch() {
  const ctx = useContext(DrawerDispatchCtx)
  if (!ctx) throw new Error('useDrawerDispatch requires DrawerProvider')
  return ctx
}

export function useDrawerState() {
  const ctx = useContext(DrawerStateCtx)
  if (!ctx) throw new Error('useDrawerState requires DrawerProvider')
  return ctx
}`,
                explanation:
                  'Because `dispatch` from `useReducer` has a guaranteed stable identity across renders, components that only trigger `OPEN`/`CLOSE` never re-render when `state` changes. (Uses React 19 direct `<Context value={...}>` syntax.)',
                walkthrough: [
                  'Action-only buttons consume `useDrawerDispatch()` and stay completely idle when the drawer toggles.',
                  'Only the drawer panel itself consumes `useDrawerState()`.',
                  'This often removes the need for an external library when state is simple and scoped to a single feature boundary.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using React Context for high-frequency shared state',
                wrong: `<MouseProvider value={{ x, y }}>
  <EntireDashboard />
</MouseProvider>`,
                right: `// Use a Zustand store, Jotai atom, or CSS custom properties updated via ref
ref.current?.style.setProperty('--cursor-x', \`\${x}px\`)`,
                why: 'Context has no built-in selector subscription. Updating `{ x, y }` at 60Hz re-renders every consumer subtree on every animation frame, destroying responsiveness.',
              },
              {
                title: 'Putting ephemeral UI state into the URL with pushState on every keystroke',
                wrong: `onChange={(e) => navigate(\`?q=\${e.target.value}\`)}`,
                right: `// Keep immediate input in local state; debounce URL sync with replace: true
const syncUrl = useDebouncedCallback((q: string) => {
  navigate(\`?q=\${encodeURIComponent(q)}\`, { replace: true })
}, 250)`,
                why: 'Pushing a history entry per character breaks the user’s Back button (requiring 20 clicks to leave the page) and triggers router loader/query refetches on every keystroke.',
              },
            ],
            bestPractices: [
              'Default to colocating state as low as possible; lift only when siblings truly need synchronization.',
              'Treat server state separately from client UI state—pick one server cache (TanStack Query, RTK Query, or RSC) and ban ad-hoc `useEffect` fetching for core routes.',
              'Store entity *IDs* in client/URL state and look up entity *objects* from the server cache so data never diverges.',
              'Document a one-page state ownership policy in the repo README so every engineer puts filters in URLs, API data in the query cache, and modals in local/UI store.',
            ],
            realWorld: [
              'E-commerce catalogs put facet filters, sort, and page in the URL, product listings in TanStack Query, cart mutation state in optimistic server cache (or guest Zustand store synced on login), and dropdown open booleans in local `useState`.',
              'Figma/Linear-class collaborative tools run local optimistic canvas geometry in an external mutable store / Jotai graph with `useSyncExternalStore` selectors, while persisting document metadata and permissions via a server cache.',
            ],
            performance:
              'Eliminating root-level Context churn and redundant `useEffect` state syncing is typically the highest-ROI architectural optimization in React apps—often cutting total render counts by 50–80% with zero micro-memoization hacks.',
            whenToUse: {
              use: [
                'Design reviews and RFCs for new features or greenfield React apps.',
                'Auditing legacy Redux stores where >60% of reducers just mirror REST endpoints.',
              ],
              avoid: [
                'Enforcing a single library dogmatically for every state type (e.g. putting `<input>` drafts in Redux or API pagination caches in Context).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why is server state considered fundamentally different from client UI state?',
                a: 'Client state is synchronous, owned solely by the current browser tab, always fresh, and trivially resettable. Server state is asynchronous, owned remotely (other users/tabs can change it), needs deduplication across parallel mounts, requires staleness/invalidation/garbage-collection strategies, and must gracefully handle loading, error, retry, and optimistic rollback.',
              },
              {
                q: 'When would you choose Redux Toolkit over Zustand or Jotai for a 40-engineer frontend org?',
                a: 'Redux Toolkit shines when teams need strong architectural guardrails (standardized slices, unidirectional action logs), complex cross-domain workflows/listeners, strict TypeScript state-machine patterns, time-travel/audit debugging in Sentry/DevTools, or want RTK Query bundled cleanly with client state in one cohesive API.',
              },
            ],
            insights: [
              'In React Server Component architectures (Next.js App Router), the URL often becomes the *primary* communication channel between Client controls and Server data queries, eliminating entire layers of client caching.',
              'If removing a state library doesn’t make deleting a feature harder, the state belonged locally in that feature folder all along.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Managing State',
              url: 'https://react.dev/learn/managing-state',
            },
            {
              label: 'TanStack Query: Does This Replace Redux?',
              url: 'https://tanstack.com/query/latest/docs/framework/react/guides/does-this-replace-client-state',
            },
          ],
        },
        {
          id: 'redux-toolkit',
          title: 'Redux Toolkit in Production',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Build scalable, predictable Redux architectures with createSlice + Immer, memoized Reselect selectors, normalized createEntityAdapter tables, listener middleware, and RTK Query.',
          prerequisites: ['state-architecture-decisions', 'use-reducer'],
          related: ['zustand', 'tanstack-query', 'optimistic-updates'],
          quick: {
            explanation:
              'Redux Toolkit (RTK) eliminates legacy Redux boilerplate while keeping its core strengths: deterministic unidirectional updates, action audit logs, and strong team conventions. `createSlice` bundles reducers and typed action creators powered by Immer (write mutable syntax, get structural immutability), `createEntityAdapter` manages normalized O(1) lookup tables, `createSelector` (Reselect) memoizes derived computations, and RTK Query provides integrated server caching with tag-based invalidation.',
            whatItMeans:
              'Every state change is described as a serializable action dispatched through pure slice reducers, allowing exact replay, time-travel debugging, and strict separation of state logic from React components.',
            whyItExists:
              'Legacy Redux required hand-writing action type constants, immutable spread pyramids, manual thunk wiring, and ad-hoc cache code. RTK standardizes the entire stack with safe defaults (serializability checks, immutability checks, DevTools).',
            whereUsed:
              'Large multi-team enterprise apps, complex client editors (undo/redo, multi-pane rules engines), offline-first workflows, and apps needing strict Sentry/telemetry action breadcrumbs.',
            example: {
              title: 'Normalized Slice with createEntityAdapter & Memoized Selector',
              language: 'ts',
              code: `import {
  createEntityAdapter,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit'

interface Task {
  id: string
  title: string
  status: 'todo' | 'done'
  priority: number
}

const tasksAdapter = createEntityAdapter<Task>({
  sortComparer: (a, b) => b.priority - a.priority,
})

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: tasksAdapter.getInitialState({ filter: 'all' as 'all' | 'todo' | 'done' }),
  reducers: {
    taskAdded: tasksAdapter.addOne,
    tasksReceived: tasksAdapter.setAll,
    taskToggled(state, action: PayloadAction<string>) {
      const task = state.entities[action.payload]
      if (task) {
        // Immer draft allows safe direct mutation inside createSlice
        task.status = task.status === 'todo' ? 'done' : 'todo'
      }
    },
    filterChanged(state, action: PayloadAction<'all' | 'todo' | 'done'>) {
      state.filter = action.payload
    },
  },
})

export const { taskAdded, tasksReceived, taskToggled, filterChanged } =
  tasksSlice.actions

type RootState = { tasks: ReturnType<typeof tasksSlice.reducer> }

const baseSelectors = tasksAdapter.getSelectors<RootState>((s) => s.tasks)

export const selectFilteredTasks = createSelector(
  [baseSelectors.selectAll, (s: RootState) => s.tasks.filter],
  (tasks, filter) =>
    filter === 'all' ? tasks : tasks.filter((t) => t.status === filter)
)

export default tasksSlice.reducer`,
              explanation:
                'Normalized `{ ids, entities }` tables give O(1) updates by ID, while `createSelector` ensures components only re-render when the actual filtered array reference changes.',
            },
          },
          deep: {
            overview: [
              'Redux’s enduring engineering strength at scale is its **predictable event log**: UI components emit intent (`dispatch(orderSubmitted(...))`), middleware can intercept or react to side effects (`createListenerMiddleware`), and pure reducers compute the next immutable snapshot. In production incident debugging, attaching the last 20 dispatched actions to a Sentry error report frequently makes impossible-to-reproduce bugs immediately obvious.',
              'Modern RTK consolidates best practices into cohesive primitives: `configureStore` wires DevTools and dev-only invariant checks (catching accidental mutations and non-serializable values like `Date` or functions); `createSlice` uses Immer drafts to avoid deeply nested spread errors; `createEntityAdapter` prevents O(n) array scans on updates.',
              'For server state inside Redux apps, **RTK Query** (`createApi`) replaces hand-written `createAsyncThunk` loading/error boilerplate with automatic deduplication, polling, streaming updates (`onCacheEntryAdded`), optimistic patches (`updateQueryData`), and declarative cache invalidation via `providesTags` / `invalidatesTags`.',
            ],
            internals: [
              '**Immer Proxy mechanics**: Inside a `createSlice` reducer, `state` is an ES Proxy wrapping the current immutable snapshot. Writes record copy-on-write patches; once the reducer exits, Immer finalizes a brand-new root object while preserving structural sharing (`===`) for untouched branches. Two classic pitfalls: (1) either *mutate* the draft OR *return* a new value—never both, and (2) `console.log(state)` inside a reducer prints a Proxy; wrap with `current(state)` to inspect safely.',
              '**Reselect v5 memoization trap**: By default, `createSelector` uses a cache size of **1** (`lruMemoize` with `maxSize: 1`). If a selector takes a dynamic prop (`selectTaskById(state, id)`) and is shared across 50 row components in one render pass, every row passes a different `id`, thrashing the single cache slot and guaranteeing 0% hit rate. Either use `selectById` directly, create a per-component selector factory via `useMemo(() => makeSelectTask(), [])`, or use Reselect’s `lruMemoize` / `weakMapMemoize` with explicit cache bounds.',
              '**Redux + React 18/19 subscriptions**: `react-redux` v8+ uses `useSyncExternalStore` internally. Every `dispatch` notifies subscribers synchronously; each `useSelector` runs its selector and skips re-rendering only if `equalityFn(prevResult, nextResult)` is true (default `===`). Returning a freshly filtered/mapped array from an unmemoized `useSelector` triggers a re-render on *every single store action anywhere in the app*.',
            ],
            examples: [
              {
                title: 'RTK Query API Slice with Tag Invalidation',
                language: 'ts',
                code: `import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

interface Invoice {
  id: string
  amount: number
  paid: boolean
}

export const billingApi = createApi({
  reducerPath: 'billingApi',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Invoice'],
  endpoints: (build) => ({
    getInvoices: build.query<Invoice[], void>({
      query: () => '/invoices',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Invoice' as const, id })),
              { type: 'Invoice', id: 'LIST' },
            ]
          : [{ type: 'Invoice', id: 'LIST' }],
    }),
    markInvoicePaid: build.mutation<Invoice, string>({
      query: (id) => ({
        url: \`/invoices/\${id}/pay\`,
        method: 'POST',
      }),
      // Invalidates only the affected invoice + list summary
      invalidatesTags: (_res, _err, id) => [
        { type: 'Invoice', id },
        { type: 'Invoice', id: 'LIST' },
      ],
    }),
  }),
})

export const { useGetInvoicesQuery, useMarkInvoicePaidMutation } = billingApi`,
                explanation:
                  'RTK Query auto-generates hooks, manages cache lifecycles, deduplicates concurrent calls to `/invoices`, and refetches automatically when `markInvoicePaid` succeeds.',
                walkthrough: [
                  '`providesTags` tags both individual invoice IDs and a synthetic `LIST` tag so mutations can invalidate precisely.',
                  'Under the hood, RTK Query stores cache entries inside the Redux store itself, so they remain visible in Redux DevTools alongside client slices.',
                  'Combine with `keepUnusedDataFor` (seconds) to tune garbage collection of inactive subscriptions.',
                ],
              },
              {
                title: 'Reactive Side Effects with createListenerMiddleware',
                language: 'ts',
                code: `import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { taskAdded, taskToggled, filterChanged } from './tasksSlice'

export const listenerMiddleware = createListenerMiddleware()

listenerMiddleware.startListening({
  matcher: isAnyOf(taskAdded, taskToggled, filterChanged),
  effect: async (action, listenerApi) => {
    // Cancel any previous pending save from rapid clicks (built-in debounce!)
    listenerApi.cancelActiveListeners()
    await listenerApi.delay(400)

    const state = listenerApi.getState() as { tasks: unknown }
    await fetch('/api/tasks/sync-preferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trigger: action.type, snapshot: state.tasks }),
    })
  },
})`,
                explanation:
                  '`createListenerMiddleware` replaces heavy redux-saga boilerplate for 90% of reactive workflows—debouncing, cancellation, cross-slice reactions, and toast notifications—with zero generator syntax.',
                walkthrough: [
                  '`cancelActiveListeners()` aborts prior in-flight delays automatically when new matching actions fire rapidly.',
                  'Prefer listeners over `useEffect` watchers when a side effect belongs to domain logic regardless of which component is mounted.',
                  'Prepend `listenerMiddleware.middleware` inside `configureStore` middleware config so it executes synchronously after matching actions.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Returning a new array/object directly from useSelector',
                wrong: `const doneTasks = useSelector((state) =>
  state.tasks.all.filter((t) => t.status === 'done')
)`,
                right: `const doneTasks = useSelector(selectDoneTasks) // Memoized with createSelector`,
                why: '`.filter()` allocates a new array reference on every store update—even unrelated UI slice updates—forcing React-Redux (`Object.is`) to re-render the component every time.',
              },
              {
                title: 'Sharing a single createSelector instance across parameterized list items',
                wrong: `const selectItemWithStats = createSelector(
  [(s) => s.items, (_s, id: string) => id],
  (items, id) => expensiveCompute(items[id])
)
// Called by 100 sibling <Row id={id} /> components -> cache size 1 thrashes 100% of the time!`,
                right: `// Factory per component instance OR weakMapMemoize / direct O(1) lookup
const makeSelectItemWithStats = () =>
  createSelector(
    [(s: RootState, id: string) => s.items.entities[id]],
    (item) => (item ? expensiveCompute(item) : null)
  )`,
                why: 'Reselect defaults to cache size 1; alternating `id` arguments invalidate the previous entry on every single row render, making memoization slower than no memoization.',
              },
              {
                title: 'Writing a switch statement reducer with manual spread copies in RTK',
                wrong: `case 'SET_NAME':
  return { ...state, user: { ...state.user, profile: { ...state.user.profile, name: action.payload } } }`,
                right: `setName(state, action: PayloadAction<string>) {
  state.user.profile.name = action.payload
}`,
                why: 'RTK slices already include Immer. Hand-written spread pyramids clutter diffs, increase typo bugs, and miss type-safe action inference.',
              },
            ],
            bestPractices: [
              'Export pre-typed `useAppDispatch` and `useAppSelector` hooks once and enforce them via ESLint so components never import raw untyped `react-redux` hooks.',
              'Keep server responses inside RTK Query (or TanStack Query) rather than writing manual `createAsyncThunk` + `loading/error` flags for standard CRUD endpoints.',
              'Normalize collections larger than ~100 items with `createEntityAdapter` to avoid O(n) updates and simplify cross-entity lookups.',
              'Never put class instances, DOM nodes, Promises, or functions inside Redux state—keep state strictly JSON-serializable for DevTools and persistence.',
            ],
            realWorld: [
              'Fintech and healthcare dashboards with strict auditability requirements log sanitized Redux action streams to observability tooling to reconstruct exact state transitions leading to UI bugs.',
              'Multi-step rule builders and spreadsheet apps combine normalized RTK slices with `redux-undo` or Immer patch arrays (`produceWithPatches`) for reliable undo/redo stacks.',
            ],
            performance:
              'Redux’s `dispatch` notifies all active subscribers in O(subscribers), executing every mounted `useSelector`. On huge pages (1,000+ subscribed rows), keep selectors strictly O(1) property lookups (or normalized ID lookups) and avoid creating fresh closures/objects in selectors. For ultra-high-frequency 60fps updates (e.g., canvas drag coordinates), bypass Redux or batch commits on pointer-up.',
            whenToUse: {
              use: [
                'Medium-to-large teams that benefit from standardized conventions, DevTools time-travel, and strong state/effect separation.',
                'Apps with complex client state invariants, undo/redo, or cross-slice reactive workflows.',
                'Projects already adopting RTK Query for cohesive client + server caching.',
              ],
              avoid: [
                'Small apps or prototypes where `useState` + TanStack Query covers everything cleanly.',
                'High-frequency animation/canvas state (60–120Hz mutations) where Immer proxy overhead and global subscriber sweeps add unnecessary GC pressure.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does Immer work inside createSlice, and what happens if you both mutate the draft AND return a value?',
                a: 'Immer wraps the current state in a Proxy draft, tracks mutations on copy-on-write branches, and produces a structurally shared immutable object when the reducer finishes. If you both mutate the draft and return a new value (other than `undefined`), Immer throws an explicit error because it cannot reconcile whether you intended the mutated draft or the replacement return value.',
              },
              {
                q: 'Why can createSelector actually degrade performance if misused with parameterized arguments?',
                a: 'Reselect’s default memoization keeps only the single most recent argument tuple. When multiple mounted instances call the same selector with different IDs during one render, each call evicts the last entry—resulting in a 0% cache hit rate plus equality-check overhead. Fix by reading direct `entities[id]`, using a per-instance selector factory via `useMemo`, or passing a multi-entry memoizer like `weakMapMemoize` / `lruMemoize`.',
              },
              {
                q: 'How does RTK Query compare to TanStack Query?',
                a: 'Both handle request deduplication, staleness, polling, optimistic updates, and cache invalidation. RTK Query integrates directly into Redux DevTools/middleware, offers OpenAPI/GraphQL codegen, and uses declarative tag invalidation—ideal if you already use Redux. TanStack Query is framework-agnostic/store-independent, offers slightly richer query ergonomics (suspense integration, infinite queries, structural sharing defaults, smaller standalone footprint), and pairs nicely with Zustand/Jotai/Context.',
              },
            ],
            insights: [
              'In `react-redux` with `useSelector`, every subscriber runs in top-down order; if a parent selects an object and unmounts a child, `react-redux` handles the "zombie child" problem by tracking subscription trees rather than naive flat listener arrays.',
              'Always configure `selector` identity stability: in React 19 dev mode, `useSyncExternalStore` and RTK’s `devModeChecks.identityFunctionCheck` actively warn you if a selector returns a brand-new reference for identical input state.',
            ],
          },
          docs: [
            {
              label: 'Redux Toolkit Official Docs',
              url: 'https://redux-toolkit.js.org/usage/usage-guide',
            },
            {
              label: 'RTK Query Overview',
              url: 'https://redux-toolkit.js.org/rtk-query/overview',
            },
            {
              label: 'Reselect Memoization & Cache Sizing',
              url: 'https://reselect.js.org/api/createSelector',
            },
          ],
        },
        {
          id: 'zustand',
          title: 'Zustand: Minimal Stores at Scale',
          level: 'Expert',
          readTime: '11 min',
          summary:
            'Engineer crisp, zero-provider client stores with granular selectors, useShallow object picking, transient non-React subscriptions, modular slice composition, and SSR-safe store factories.',
          prerequisites: ['state-architecture-decisions', 'batching-tearing'],
          related: ['redux-toolkit', 'jotai', 'use-sync-external-store'],
          quick: {
            explanation:
              'Zustand is a tiny external store (~1–3KB) built around a single closure (`set`, `get`, `subscribe`) and React’s `useSyncExternalStore`. Components subscribe to exact slices via selectors (`useStore((s) => s.count)`), avoiding Context provider nesting and unrelated re-renders. For multi-field selections use `useShallow`; for 60fps imperative updates (canvas, audio, scroll) use transient `useStore.subscribe(...)` outside React’s render loop.',
            whatItMeans:
              'A Zustand store is just plain JS state plus updater actions. React components subscribe to whatever slice they read, and non-React code (WebSocket handlers, WebGL loops, Axios interceptors) can read/write the same store via `getState()` / `setState()`.',
            whyItExists:
              'Many apps need shared client UI state without Redux’s boilerplate or Context’s provider-tree re-render blasts. Zustand keeps ergonomics minimal while still supporting middleware (`persist`, `devtools`, `immer`, `subscribeWithSelector`).',
            whereUsed:
              'Workspace/editor UI state, modals/toasts, feature flags, audio/canvas/3D apps (pairs natively with Three.js/React Three Fiber), and modern apps using TanStack Query for server state.',
            example: {
              title: 'Granular Selectors & useShallow in Zustand',
              language: 'tsx',
              code: `import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'

interface LayoutStore {
  sidebarOpen: boolean
  panelWidth: number
  theme: 'light' | 'dark'
  toggleSidebar: () => void
  setPanelWidth: (width: number) => void
}

export const useLayoutStore = create<LayoutStore>((set) => ({
  sidebarOpen: true,
  panelWidth: 320,
  theme: 'dark',
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setPanelWidth: (width) => set({ panelWidth: Math.max(200, width) }),
}))

export function SidebarControls() {
  // useShallow compares top-level properties to prevent re-renders when theme changes
  const { sidebarOpen, toggleSidebar } = useLayoutStore(
    useShallow((s) => ({
      sidebarOpen: s.sidebarOpen,
      toggleSidebar: s.toggleSidebar,
    }))
  )

  return (
    <button onClick={toggleSidebar}>
      {sidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
    </button>
  )
}`,
              explanation:
                'Without `useShallow`, returning `{ sidebarOpen, toggleSidebar }` allocates a fresh object every store update and triggers an infinite loop or redundant re-renders in Zustand v5.',
            },
          },
          deep: {
            overview: [
              'Zustand’s API hides remarkable architectural elegance. Calling `create((set, get) => ...)` creates a vanilla store (`createStore`) holding a single state reference and a `Set` of listener functions, then wraps it in a React hook calling `useSyncExternalStore`. Because the store lives outside the React tree, components never need a top-level `<Provider>`—though you **should** wrap a per-request store in Context when doing SSR to avoid leaking state across concurrent users!',
              'In **Zustand v5**, `useShallow` is mandatory whenever a selector returns a newly constructed object or array (v5 dropped the optional custom equality parameter from the main `useStore` hook to align directly with `useSyncExternalStore` snapshot semantics, preventing subtle torn/infinite-loop warnings).',
              'For large applications, Zustand scales cleanly through two patterns: **slices pattern** (splitting a store into domain creator functions composed into one store with full TS inference) and **transient updates** (mutating refs/DOM directly inside `store.subscribe(selector, listener)` without triggering any React renders during 60fps interactions).',
            ],
            internals: [
              'Calling `set(partial)` performs a shallow merge (`Object.assign({}, state, nextState)`), keeping top-level action references untouched when only data fields change. Passing `true` as the second arg (`set(nextState, true)`) replaces the entire object—useful for store reset, dangerous if you accidentally wipe action functions.',
              'The **SSR Cross-Request Pollution Hazard**: A module-level singleton (`export const useStore = create(...)`) is shared across *every HTTP request* inside a single Node.js server process! If a Server Component or SSR pass writes user A’s profile/cart into a module singleton, user B’s concurrent SSR request can read user A’s data. In Next.js / SSR apps, always instantiate Zustand stores via `createStore` (vanilla) inside a `useRef` within a client `<StoreProvider>` initialized per request.',
              'With `subscribeWithSelector` middleware, Zustand allows attaching targeted listeners outside React that only fire when a derived slice changes (`useStore.subscribe((s) => s.zoom, (zoom) => canvas.setZoom(zoom))`), keeping high-frequency updates completely outside reconciliation.',
            ],
            examples: [
              {
                title: 'Transient 60fps Updates Outside React’s Render Cycle',
                language: 'tsx',
                code: `import { useEffect, useRef } from 'react'
import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

interface ViewportStore {
  scrollY: number
  setScrollY: (y: number) => void
}

export const useViewportStore = create<ViewportStore>()(
  subscribeWithSelector((set) => ({
    scrollY: 0,
    setScrollY: (scrollY) => set({ scrollY }),
  }))
)

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    // Subscribes directly to scrollY mutations; component NEVER re-renders on scroll!
    return useViewportStore.subscribe(
      (s) => s.scrollY,
      (y) => {
        if (barRef.current) {
          const pct = Math.min(1, y / 2000)
          barRef.current.style.transform = \`scaleX(\${pct})\`
        }
      }
    )
  }, [])

  return (
    <div
      ref={barRef}
      style={{ transformOrigin: 'left', transform: 'scaleX(0)' }}
      className="h-1 bg-red-600"
    />
  )
}`,
                explanation:
                  'Using `subscribeWithSelector` lets imperative DOM transforms or WebGL scenes track rapid store changes at 120fps with zero React component re-renders.',
                walkthrough: [
                  'Note the curried `create<ViewportStore>()(...)` TypeScript syntax required when applying Zustand middleware.',
                  '`ScrollProgressBar` renders once on mount; scrolling mutates `barRef.current.style.transform` on the compositor thread.',
                  'Cleanup returned by `useViewportStore.subscribe` automatically unsubscribes on unmount.',
                ],
              },
              {
                title: 'SSR-Safe Per-Request Zustand Store via Context',
                language: 'tsx',
                code: `import { createContext, useContext, useRef, type ReactNode } from 'react'
import { createStore, useStore } from 'zustand'

interface CartState {
  itemCount: number
  increment: () => void
}

type CartStoreApi = ReturnType<typeof createCartStore>

function createCartStore(initialCount: number) {
  return createStore<CartState>((set) => ({
    itemCount: initialCount,
    increment: () => set((s) => ({ itemCount: s.itemCount + 1 })),
  }))
}

const CartStoreContext = createContext<CartStoreApi | null>(null)

export function CartStoreProvider({
  initialCount,
  children,
}: {
  initialCount: number
  children: ReactNode
}) {
  // Created once per mounted tree / SSR request — zero cross-request leakage!
  const storeRef = useRef<CartStoreApi | null>(null)
  if (!storeRef.current) {
    storeRef.current = createCartStore(initialCount)
  }

  return (
    <CartStoreContext value={storeRef.current}>
      {children}
    </CartStoreContext>
  )
}

export function useCartStore<T>(selector: (state: CartState) => T): T {
  const store = useContext(CartStoreContext)
  if (!store) throw new Error('Missing CartStoreProvider')
  return useStore(store, selector)
}`,
                explanation:
                  'Wrapping a vanilla `createStore` inside a Context ensures every SSR request and every isolated widget/test gets its own fresh store instance while retaining Zustand’s granular selector performance.',
                walkthrough: [
                  'Context only holds the *store API object reference* (which never changes), so Context itself never triggers re-renders.',
                  'Components read slices via `useStore(store, selector)`, preserving fine-grained subscriptions.',
                  'This pattern also makes component unit testing trivial—just render with a fresh `CartStoreProvider` with zero global mock leakage between tests.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Selecting the entire store state with no selector',
                wrong: `const { sidebarOpen } = useLayoutStore()`,
                right: `const sidebarOpen = useLayoutStore((s) => s.sidebarOpen)`,
                why: 'Calling `useLayoutStore()` with no selector subscribes the component to the *entire* store object, re-rendering on every unrelated field change.',
              },
              {
                title: 'Using module-level global stores for user-specific SSR data',
                wrong: `// Module singleton in Next.js App Router
export const useUserStore = create(() => ({ user: null as User | null }))
// Populated during SSR -> leaks User A into User B's HTML!`,
                right: `// Instantiate per-request with createStore + Context provider, or fetch user in Server Components`,
                why: 'A Node.js server handles concurrent requests inside the same module scope. Mutating a global singleton during SSR is a critical cross-user data leak vulnerability.',
              },
              {
                title: 'Forgetting persist hydration mismatch in SSR',
                wrong: `const theme = usePrefsStore((s) => s.theme)
return <html className={theme}>...</html> // Server renders 'light', client rehydrates 'dark' -> hydration error!`,
                right: `// Read localStorage only after mount OR pass cookie/header from SSR; use skipHydration if manually rehydrating`,
                why: 'Zustand’s `persist` middleware reads `localStorage` synchronously on client creation when available, causing server HTML and initial client DOM to mismatch.',
              },
            ],
            bestPractices: [
              'Always pass a selector to `useStore`—never destructure the whole store unless the component truly displays every field.',
              'Expose custom atomic hooks (`export const useSidebarOpen = () => useLayoutStore((s) => s.sidebarOpen)`) instead of exporting the raw store hook everywhere, preventing accidental whole-store subscriptions.',
              'Keep actions colocated inside the store OR export standalone functions calling `store.setState(...)` (actions never change identity, so subscribing to actions alone never re-renders).',
              'Use `useStore.getState()` inside event handlers/callbacks when you only need a snapshot on click—avoids subscribing the component to that slice at all.',
              'Add `devtools(..., { name: "LayoutStore" })` in dev so every `set(patch, false, "layout/toggleSidebar")` appears cleanly in Redux DevTools.',
            ],
            realWorld: [
              'React Three Fiber / 3D configurators store camera, material, and selection state in Zustand so `useFrame` loops read `getState()` directly without re-rendering React UI overlays.',
              'Multi-pane IDE/design tools keep command palette state, split-pane ratios, and active tool modes in sliced Zustand stores while delegating backend persistence to TanStack Query.',
            ],
            performance:
              'Minimal overhead (~2KB gzipped, zero Context traversal, zero Immer proxy unless opted in). Because subscriptions rely on `useSyncExternalStore`, remember that rapidly mutating values read during concurrent `startTransition` renders can fall back to synchronous rendering—use `subscribeWithSelector` for 60fps imperative visuals.',
            whenToUse: {
              use: [
                'Global or feature-scoped client UI state where Redux feels unnecessarily heavy.',
                'Interfacing between React UI and non-React subsystems (WebSockets, audio engines, Canvas/WebGL, browser extensions).',
                'Teams pairing TanStack Query (server state) with a tiny, ergonomic client store.',
              ],
              avoid: [
                'Using Zustand as a manual REST/GraphQL cache (use TanStack Query / RTK Query instead).',
                'Huge interdependent derived computation graphs where dozens of cells depend on one another (Jotai’s atom graph shines more naturally there).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why can a module-level Zustand store cause a security incident in Next.js or SSR apps?',
                a: 'Node.js evaluates module top-level code once per server instance and shares module singletons across all incoming HTTP requests. If user-specific data is written into a module-level Zustand store during SSR, concurrent requests from other users can observe that stale data in rendered HTML. Fix by creating the store per request inside a Context provider using vanilla `createStore`.',
              },
              {
                q: 'What is the difference between reading state via useStore((s) => s.count) and useStore.getState().count?',
                a: '`useStore(selector)` subscribes the component through `useSyncExternalStore` so the component re-renders whenever the selected slice changes. `useStore.getState()` performs a one-off imperative read with zero subscription—ideal inside event handlers, timers, or non-React modules, but never during render if the UI needs to react to updates.',
              },
            ],
            insights: [
              'If a Zustand selector creates an object with `useShallow`, it only checks *one level* deep (`Object.is` on top-level keys). Nested object mutations require returning flat fields or separate scalar selectors.',
              'You can write a single `store.setState` action that updates nested state cleanly by opting into `immer` middleware on just the complex slice—keeping hot simple slices proxy-free.',
            ],
          },
          docs: [
            {
              label: 'Zustand Documentation',
              url: 'https://zustand.docs.pmnd.rs/getting-started/introduction',
            },
            {
              label: 'Zustand: Preventing Rerenders with useShallow',
              url: 'https://zustand.docs.pmnd.rs/guides/prevent-rerenders-with-use-shallow',
            },
            {
              label: 'Zustand: Setup with Next.js (SSR Safety)',
              url: 'https://zustand.docs.pmnd.rs/guides/nextjs',
            },
          ],
        },
        {
          id: 'jotai',
          title: 'Jotai: Atomic Dependency Graphs',
          level: 'Expert',
          readTime: '11 min',
          summary:
            'Model fine-grained reactive UI state bottom-up with primitive, derived, and async atoms, isolate subtrees cleanly via Provider scoping, and avoid Context re-render waterfalls.',
          prerequisites: ['state-architecture-decisions', 'suspense-boundaries'],
          related: ['zustand', 'redux-toolkit', 'tanstack-query'],
          quick: {
            explanation:
              'Jotai models state **bottom-up** like Excel cells (atoms) instead of **top-down** like one monolithic store object (Redux/Zustand). You define small primitive atoms (`atom(0)`), compose pure derived atoms (`atom((get) => get(a) + get(b))`), and even define async atoms that integrate directly with `<Suspense>`. Only components subscribed to an atom—or a derived atom depending on it—re-render when it changes, eliminating manual selectors and Context waterfalls.',
            whatItMeans:
              'Atoms are lightweight configuration descriptors (keys), not the values themselves. Actual values live inside a `WeakMap` inside Jotai’s store (either the default store or a scoped `<Provider>`).',
            whyItExists:
              'In dynamic graph-like UIs (spreadsheet grids, visual node editors, multi-filter analytics builders), top-down stores force every selector to carefully guard object references and suffer awkward coupling across unrelated fields. Atomic graphs propagate updates along exact dependency edges automatically.',
            whereUsed:
              'Canvas/design tools (e.g., diagram editors, vector inspectors), complex multi-step calculators/forms with interlocking derived fields, and apps wanting fine-grained Suspense-native client state.',
            example: {
              title: 'Primitive, Derived & Write-Only Action Atoms',
              language: 'tsx',
              code: `import { atom, useAtom, useAtomValue, useSetAtom } from 'jotai'

interface LineItem {
  id: string
  price: number
  qty: number
}

// Primitive atoms
const itemsAtom = atom<LineItem[]>([
  { id: '1', price: 25, qty: 2 },
  { id: '2', price: 40, qty: 1 },
])
const taxRateAtom = atom(0.08)

// Derived read-only atoms — dependency edges tracked automatically!
const subtotalAtom = atom((get) =>
  get(itemsAtom).reduce((sum, item) => sum + item.price * item.qty, 0)
)
const totalAtom = atom((get) => get(subtotalAtom) * (1 + get(taxRateAtom)))

// Write-only atom: encapsulates update logic without subscribing readers
const addItemAtom = atom(null, (get, set, item: LineItem) => {
  set(itemsAtom, [...get(itemsAtom), item])
})

export function OrderSummary() {
  const total = useAtomValue(totalAtom)
  const [taxRate, setTaxRate] = useAtom(taxRateAtom)
  const addItem = useSetAtom(addItemAtom)

  return (
    <div>
      <label>
        Tax Rate:{' '}
        <input
          type="number"
          step="0.01"
          value={taxRate}
          onChange={(e) => setTaxRate(Number(e.target.value))}
        />
      </label>
      <p>Total: \${total.toFixed(2)}</p>
      <button onClick={() => addItem({ id: crypto.randomUUID(), price: 15, qty: 1 })}>
        Add \$15 Item
      </button>
    </div>
  )
}`,
              explanation:
                'Every call to `get(otherAtom)` inside a derived atom dynamically registers a dependency edge. Updating `taxRateAtom` recomputes `totalAtom` without re-evaluating `subtotalAtom`.',
            },
          },
          deep: {
            overview: [
              'Top-down stores (Redux, Zustand) start with a root object and use *selectors* to carve slices back down. Bottom-up atomic libraries (Jotai, Recoil’s spiritual successor) invert the model: state starts as isolated primitive atoms that are composed upward into derived read/write graphs.',
              'Crucially, creating `const countAtom = atom(0)` allocates **no mutable global state**. An atom object is merely a config/key; values reside inside a Jotai `store` backed by a `WeakMap<Atom, AtomState>`. When an atom is no longer mounted or referenced, its value is automatically garbage-collected—a massive win for dynamic UIs with ephemeral cards, tabs, or canvas nodes.',
              'Because derived atoms execute lazily and memoize by dependency values, you rarely need `useMemo` or `createSelector` across shared features. If `nodeA` changes, Jotai walks only the outgoing dependent edges of `nodeA` (diamond dependencies settle consistently without glitches).',
            ],
            internals: [
              '**Dynamic dependency tracking**: Unlike static dependency arrays, `get()` inside a derived atom tracks dependencies *at runtime*. If an atom writes `if (get(flagAtom)) return get(aAtom); return get(bAtom)`, toggling `flagAtom` unsubscribes from `aAtom` and subscribes to `bAtom` automatically—no wasted recomputations for inactive branches.',
              '**Provider scoping & SSR**: With no `<Provider>`, Jotai uses a shared default store (convenient for client SPAs, unsafe for user-specific SSR data). Wrapping a subtree in `<Provider>` creates an isolated store instance—meaning you can mount two completely independent copies of a complex widget (e.g., two SQL query editors side by side) reusing the exact same atom definitions with zero ID namespacing collisions!',
              '**Async atoms & Suspense**: An atom whose read function returns a Promise integrates natively with `<Suspense>` and React Error Boundaries. When a dependency changes, Jotai re-runs the async read function; components reading it suspend until resolved (or use `loadable()` from `jotai/utils` if you prefer explicit `{ state: "loading" | "hasData" | "hasError" }` unions). Beware waterfalls: reading two independent async atoms sequentially with `await get(a); await get(b)` runs serially; kick off both with `Promise.all([get(a), get(b)])`.',
            ],
            examples: [
              {
                title: 'Provider Isolation for Reusable Complex Subtrees',
                language: 'tsx',
                code: `import { Provider, atom, useAtom } from 'jotai'
import { useHydrateAtoms } from 'jotai/utils'

const queryTextAtom = atom('SELECT * FROM users;')

function HydrateEditor({ initialQuery, children }: { initialQuery: string; children: React.ReactNode }) {
  useHydrateAtoms([[queryTextAtom, initialQuery]])
  return children
}

function SqlPane() {
  const [sql, setSql] = useAtom(queryTextAtom)
  return <textarea value={sql} onChange={(e) => setSql(e.target.value)} />
}

export function DualSqlWorkbench() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Provider>
        <HydrateEditor initialQuery="SELECT id, email FROM users LIMIT 10;">
          <SqlPane />
        </HydrateEditor>
      </Provider>

      <Provider>
        <HydrateEditor initialQuery="SELECT count(*) FROM orders;">
          <SqlPane />
        </HydrateEditor>
      </Provider>
    </div>
  )
}`,
                explanation:
                  'Both panes share the exact same `queryTextAtom` definition yet maintain totally isolated state trees thanks to `<Provider>` scoping.',
                walkthrough: [
                  'Typing in the left `<SqlPane>` never triggers a render or state update in the right pane.',
                  '`useHydrateAtoms` seeds initial values synchronously on first render (ideal for SSR/RSC props passed into client islands).',
                  'Each `<Provider>` creates an independent `createStore()` instance garbage-collected when the subtree unmounts.',
                ],
              },
              {
                title: 'Preventing Render Cascades in Large Lists with splitAtom',
                language: 'tsx',
                code: `import { atom, useAtom } from 'jotai'
import { splitAtom } from 'jotai/utils'
import type { PrimitiveAtom } from 'jotai'

interface Field {
  id: string
  label: string
  value: string
}

const fieldsAtom = atom<Field[]>([
  { id: 'f1', label: 'First Name', value: 'Ada' },
  { id: 'f2', label: 'Last Name', value: 'Lovelace' },
])

// Creates an array of individual PrimitiveAtom<Field> references
const fieldAtomsAtom = splitAtom(fieldsAtom, (f) => f.id)

function FieldRow({ fieldAtom }: { fieldAtom: PrimitiveAtom<Field> }) {
  const [field, setField] = useAtom(fieldAtom)
  return (
    <label>
      {field.label}
      <input
        value={field.value}
        onChange={(e) => setField({ ...field, value: e.target.value })}
      />
    </label>
  )
}

export function DynamicForm() {
  const [fieldAtoms] = useAtom(fieldAtomsAtom)
  return (
    <form>
      {fieldAtoms.map((fieldAtom) => (
        <FieldRow key={\`\${fieldAtom}\`} fieldAtom={fieldAtom} />
      ))}
    </form>
  )
}`,
                explanation:
                  '`splitAtom` projects an array atom into individual per-item atoms so editing row 1 re-renders *only* row 1—not the other 99 sibling rows.',
                walkthrough: [
                  'Passing a `keyExtractor` (`(f) => f.id`) stabilizes each item’s atom identity across array insertions and reorders.',
                  'Each `FieldRow` subscribes strictly to its own `fieldAtom`; sibling rows remain completely untouched.',
                  'Writing back through `setField` still updates the parent `fieldsAtom` cleanly as a single source of truth.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Creating atoms inside a component body without memoization',
                wrong: `function Counter({ initial }: { initial: number }) {
  // Brand-new atom reference EVERY render -> resets state & leaks subscriptions!
  const countAtom = atom(initial)
  const [count, setCount] = useAtom(countAtom)
  return <button onClick={() => setCount((c) => c + 1)}>{count}</button>
}`,
                right: `// Define atoms at module scope, OR wrap dynamic derived atoms in useMemo(() => atom(...), [id])
const baseCountAtom = atom(0)`,
                why: 'Because Jotai keys store entries by atom object identity inside a `WeakMap`, recreating `atom()` during render produces a brand-new state entry on every single render.',
              },
              {
                title: 'Sequential awaits causing async atom waterfalls',
                wrong: `const dashboardAtom = atom(async (get) => {
  const user = await get(userAtom)       // Waits 300ms...
  const metrics = await get(metricsAtom) // Only THEN starts 300ms fetch!
  return { user, metrics }
})`,
                right: `const dashboardAtom = atom(async (get) => {
  const [user, metrics] = await Promise.all([get(userAtom), get(metricsAtom)])
  return { user, metrics }
})`,
                why: 'Awaiting `get(userAtom)` before calling `get(metricsAtom)` serializes independent async requests into a 600ms waterfall instead of 300ms in parallel.',
              },
            ],
            bestPractices: [
              'Prefer `useAtomValue` / `useSetAtom` when a component only reads or only writes—calling `useAtom` in a button that only triggers writes causes unnecessary re-renders.',
              'Keep server API caching in TanStack Query (or `jotai-tanstack-query`) instead of hand-rolling retry/invalidation logic inside async atoms.',
              'Use `atomFamily` cautiously for dynamic keyed atoms—always implement eviction/cleanup (`remove()`) to prevent unbounded memory growth.',
              'Always wrap SSR-hydrated subtrees in `<Provider>` with `useHydrateAtoms` so state never leaks across server requests.',
            ],
            realWorld: [
              'Visual diagramming/whiteboard apps assign per-node style/geometry atoms so dragging one node updates only connected edges and the inspector panel—never the whole canvas tree.',
              'Complex financial calculators compose dozens of interdependent tax, amortization, and currency-conversion derived atoms without maintaining fragile `useEffect` sync chains.',
            ],
            performance:
              'Jotai excels at fine-grained update propagation in wide, deeply connected graphs—updating a single leaf atom skips unrelated trees entirely without hand-writing `React.memo` or `useSelector` equality checks. The trade-off vs Zustand is slightly more indirection when inspecting the whole global state snapshot (mitigated with `jotai-devtools`).',
            whenToUse: {
              use: [
                'Dynamic, highly interconnected UI state (node editors, spreadsheets, filter builders, form builders).',
                'Reusable multi-instance widgets that need isolated state trees via `<Provider>`.',
                'Replacing deeply nested React Context trees that suffer from re-render cascades.',
              ],
              avoid: [
                'Teams requiring a single serialized global action log for compliance/replay debugging (Redux Toolkit fits better).',
                'Non-React imperative engines needing simple `getState()`/`setState()` outside components (Zustand is slightly more direct).',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does Jotai differ structurally from Zustand and Redux?',
                a: 'Redux and Zustand are top-down: one root state object accessed via selectors. Jotai is bottom-up: independent primitive atoms composed into a directed acyclic dependency graph. Atoms themselves hold no data—values live in a `WeakMap` inside a store/`<Provider>`, enabling automatic garbage collection and per-subtree isolation without renaming keys.',
              },
              {
                q: 'How do you avoid memory leaks when using atomFamily for dynamic IDs?',
                a: '`atomFamily` caches created atoms internally in a `Map`. If IDs are unbounded (e.g., search queries or infinite-scroll records), the cache grows forever. You must either call `myFamily.remove(param)` on unmount/eviction or configure `setShouldRemove` with an expiry/LRU rule.',
              },
            ],
            insights: [
              'Unlike Redux’s single action timeline, Jotai’s `WeakMap` storage means atoms have zero global registration cost—importing an atom doesn’t bloat your store until a component actually mounts it.',
              'In `jotai-tanstack-query`, `atomWithQuery` gives you the best of both worlds: server-state lifecycle semantics from TanStack Query combined with atomic downstream composition in Jotai.',
            ],
          },
          docs: [
            {
              label: 'Jotai Core Concepts',
              url: 'https://jotai.org/docs/core/atom',
            },
            {
              label: 'Jotai Utils: splitAtom & useHydrateAtoms',
              url: 'https://jotai.org/docs/utilities/utils',
            },
            {
              label: 'Jotai: Avoiding Async Waterfalls',
              url: 'https://jotai.org/docs/guides/async',
            },
          ],
        },
        {
          id: 'tanstack-query',
          title: 'TanStack Query Internals & Caching',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Master deterministic query keys, staleTime vs gcTime lifecycles, surgical cache invalidation, structural sharing, background refetch deduplication, and prefetching strategies.',
          prerequisites: ['state-architecture-decisions', 'safe-data-fetching'],
          related: ['optimistic-updates', 'advanced-caching-signals', 'redux-toolkit'],
          quick: {
            explanation:
              'TanStack Query is an async server-state manager—not merely a `fetch` wrapper. It deduplicates simultaneous requests sharing a `queryKey`, serves cached data instantly while revalidating in the background (stale-while-revalidate), preserves object references via structural sharing so unchanged subtrees don’t re-render, and separates *freshness* (`staleTime`) from *memory retention* (`gcTime`).',
            whatItMeans:
              '`staleTime` controls how long cached data is considered *fresh* (no background refetch on mount/focus). `gcTime` (formerly `cacheTime`) controls how long *inactive* (zero mounted observers) cached data stays in RAM before garbage collection.',
            whyItExists:
              'Hand-rolling `useEffect` + `fetch` fails silently on race conditions, duplicate component requests, stale tab refocuses, pagination flicker, retries, and cache invalidation after mutations.',
            whereUsed:
              'Virtually every SPA or hybrid React app fetching REST/GraphQL/tRPC data—including client islands inside Next.js/Remix apps alongside SSR prefetching.',
            example: {
              title: 'Query Key Factory, staleTime vs gcTime & Prefetching',
              language: 'tsx',
              code: `import { useQuery, useQueryClient } from '@tanstack/react-query'

export const issueKeys = {
  all: ['issues'] as const,
  lists: () => [...issueKeys.all, 'list'] as const,
  list: (filters: { status: string; page: number }) =>
    [...issueKeys.lists(), filters] as const,
  details: () => [...issueKeys.all, 'detail'] as const,
  detail: (id: string) => [...issueKeys.details(), id] as const,
}

async function fetchIssue(id: string) {
  const res = await fetch(\`/api/issues/\${id}\`)
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`)
  return res.json() as Promise<{ id: string; title: string; body: string }>
}

export function IssueRow({ id, title }: { id: string; title: string }) {
  const queryClient = useQueryClient()

  function handleHover() {
    // Prefetch only if missing or stale; cached data stays warm for 5 min
    queryClient.prefetchQuery({
      queryKey: issueKeys.detail(id),
      queryFn: () => fetchIssue(id),
      staleTime: 60_000,
    })
  }

  return (
    <a href={\`/issues/\${id}\`} onMouseEnter={handleHover}>
      {title}
    </a>
  )
}

export function IssueDetail({ id }: { id: string }) {
  const { data } = useQuery({
    queryKey: issueKeys.detail(id),
    queryFn: ({ signal }) => fetchIssue(id), // Pass signal for auto-cancellation
    staleTime: 60_000,       // Fresh for 1 min: zero redundant refetches on revisit
    gcTime: 5 * 60_000,      // Kept in RAM for 5 min after last observer unmounts
  })

  return <h1>{data?.title}</h1>
}`,
              explanation:
                'Hierarchical query key factories enable precise invalidation (`invalidateQueries({ queryKey: issueKeys.lists() })`) while hover prefetching eliminates perceived navigation latency.',
            },
          },
          deep: {
            overview: [
              'TanStack Query’s mental model revolves around a single `QueryClient` holding an in-memory map keyed by **deterministically serialized `queryKey` hashes** (so `{ a: 1, b: 2 }` and `{ b: 2, a: 1 }` hash identically!). Every `useQuery` hook attaches a `QueryObserver` to that cache entry.',
              'The single most commonly misunderstood pair of options is `staleTime` vs `gcTime`. By default, `staleTime` is `0` (immediately stale after fetch—data still renders instantaneously from cache, then silently revalidates on mount, window focus, or reconnect) and `gcTime` is `5 * 60 * 1000` (5 minutes). Increasing `staleTime` cuts network traffic; adjusting `gcTime` controls memory footprint vs back-button instant restoration.',
              'To minimize unnecessary React re-renders during background refetches, TanStack Query applies **structural sharing** (`replaceEqualDeep`) on resolved JSON: if a background refetch returns a new array of 200 items where only item #4 changed, references to the other 199 items stay strictly `===` identical—so memoized rows skip re-rendering automatically.',
            ],
            internals: [
              '**Request deduplication & AbortSignal**: If five components mount simultaneously requesting `["user", "me"]`, `QueryClient` starts *one* network promise and attaches all five observers to it. Passing `{ signal }` from `queryFn` lets TanStack Query cancel stale in-flight fetches when query keys change or all observers unmount—just beware: cancelling requires consuming `signal` inside `fetch(url, { signal })`, which prevents wasted bandwidth on typeahead searches.',
              '**Tracked properties optimization**: `QueryObserver` uses JavaScript property getters to track which result fields (`data`, `isFetching`, `error`, `status`) a component actually read during render. If your component only destructures `{ data }`, a background refetch toggling `isFetching` from `false` → `true` → `false` will **not** trigger a re-render at all (unless `data` actually changes)! Destructuring `...rest` defeats this optimization.',
              '**`select` vs `placeholderData`**: Use `select` to derive/project cached data while keeping the raw payload shared across observers (memoize the selector function with `useCallback` or module scope so it doesn’t re-run every render). Use `placeholderData: keepPreviousData` (v5 helper) for pagination/filtering so previous rows stay visible (dimmed via `isPlaceholderData`) until the new page arrives without polluting the cache entry under the new key.',
            ],
            examples: [
              {
                title: 'Fine-Grained Cache Patching & Prefix Invalidation',
                language: 'ts',
                code: `import { useMutation, useQueryClient } from '@tanstack/react-query'
import { issueKeys } from './issueKeys'

interface Issue {
  id: string
  title: string
  status: 'open' | 'closed'
}

export function useCloseIssue() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(\`/api/issues/\${id}/close\`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to close issue')
      return res.json() as Promise<Issue>
    },
    onSuccess: (updatedIssue) => {
      // 1. Update detail cache directly — saves an extra GET round-trip!
      queryClient.setQueryData(issueKeys.detail(updatedIssue.id), updatedIssue)

      // 2. Mark all list queries stale; active lists refetch, inactive mark stale for next mount
      queryClient.invalidateQueries({
        queryKey: issueKeys.lists(),
        exact: false,
      })
    },
  })
}`,
                explanation:
                  'Combining `setQueryData` for the known returned record with prefix `invalidateQueries` for derived list queries balances zero-latency detail accuracy with reliable aggregate consistency.',
                walkthrough: [
                  '`invalidateQueries` matches by key prefix by default, so `issueKeys.lists()` hits every filtered/paginated list variant.',
                  'Inactive queries marked stale are *not* immediately refetched over the network—they wait until a user actually visits them again (`refetchType: "active"` default).',
                  'Use `return queryClient.invalidateQueries(...)` inside `onSuccess` if you want the mutation’s `isPending` state to remain `true` until refetched lists finish.',
                ],
              },
              {
                title: 'Eliminating Re-Renders on Background Refetch via Tracked Props + select',
                language: 'tsx',
                code: `import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'

interface UserProfile {
  id: string
  name: string
  permissions: string[]
}

export function UserDisplayName({ userId }: { userId: string }) {
  // Stable selector reference prevents re-running select on unrelated parent renders
  const selectName = useCallback((user: UserProfile) => user.name, [])

  // Only reads data: toggling isFetching during background revalidation won't re-render!
  const { data: name } = useQuery({
    queryKey: ['user', userId],
    queryFn: ({ signal }) =>
      fetch(\`/api/users/\${userId}\`, { signal }).then((r) => r.json() as Promise<UserProfile>),
    select: selectName,
    staleTime: 30_000,
  })

  return <span>{name ?? 'Loading...'}</span>
}`,
                explanation:
                  'Because only `data` is destructured and `select` returns a primitive string, `UserDisplayName` stays silent even if permissions update or background refetches fire.',
                walkthrough: [
                  '`queryKey: ["user", userId]` shares one cached payload across every component asking for that user.',
                  '`selectName` transforms the full profile into just `name` per-observer without mutating the shared cache entry.',
                  'Avoiding `const query = useQuery(...); return <Child {...query} />` preserves TanStack Query’s tracked-property subscription optimization.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Omitting filter dependencies from queryKey',
                wrong: `const { data } = useQuery({
  queryKey: ['orders'],
  queryFn: () => fetchOrders(dateRange, status),
})`,
                right: `const { data } = useQuery({
  queryKey: ['orders', { dateRange, status }],
  queryFn: () => fetchOrders(dateRange, status),
})`,
                why: 'Because `queryKey` acts as the dependency array AND cache address, omitting `dateRange`/`status` causes stale cache collisions and fails to refetch when filters change.',
              },
              {
                title: 'Confusing gcTime: 0 with staleTime: Infinity',
                wrong: `// Developer wanted "never refetch automatically" but set gcTime: 0!
useQuery({ queryKey: ['config'], queryFn: fetchConfig, gcTime: 0 })`,
                right: `useQuery({
  queryKey: ['config'],
  queryFn: fetchConfig,
  staleTime: Infinity, // Never auto-refetch unless manually invalidated
})`,
                why: '`gcTime: 0` immediately deletes the cache on unmount, causing full loading spinners every revisit. `staleTime: Infinity` keeps data fresh indefinitely while retaining it in memory.',
              },
              {
                title: 'Forgetting to handle non-2xx responses with native fetch',
                wrong: `queryFn: () => fetch('/api/secret').then((r) => r.json())`,
                right: `queryFn: async () => {
  const res = await fetch('/api/secret')
  if (!res.ok) throw new Error(\`Request failed: \${res.status}\`)
  return res.json()
}`,
                why: 'Unlike `axios`, native `fetch()` only rejects on network errors—not 401/404/500 responses. Without throwing on `!res.ok`, TanStack Query caches the error JSON as successful `data` and never retries.',
              },
            ],
            bestPractices: [
              'Always build centralized query key factories per domain so invalidation, prefetching, and `setQueryData` can never drift on typos.',
              'Set a sensible global default `staleTime` (e.g., 15–60s) on `QueryClient` rather than leaving `0` everywhere if your API gets hammered by tab-focus bursts.',
              'Notice structural sharing breaks on non-plain JSON values (`Date`, `Map`, `Set`, class instances)—either keep raw cache entries JSON-plain and transform in `select`, or provide a custom `structuralSharing` comparator.',
              'In `v5`, always check `query.isPending` (no cached data yet) vs `query.isFetching` (any active request including background refresh).',
            ],
            realWorld: [
              'SaaS list/detail screens prefetch detail records on row `onMouseEnter` / `onFocus`, making click navigation feel instantaneous even on 150ms backend latency.',
              'Multi-tenant dashboards invalidate `["org", orgId]` prefixes cleanly on workspace switches and call `queryClient.clear()` on logout so private data never lingers in RAM.',
            ],
            performance:
              'Setting `gcTime` too high on image-heavy or large JSON tables bloats browser heap; conversely, setting `staleTime` to 0 on static reference tables wastes backend CPU and client JSON parsing. Remember structural sharing itself takes O(payload size) CPU—for massive immutable binary/GeoJSON blobs (50MB+), disable `structuralSharing: false` to avoid freezing the main thread on comparison.',
            whenToUse: {
              use: [
                'Almost any client-side server data fetching (REST, GraphQL, tRPC, RPC).',
                'Interactive tables, infinite feeds, live dashboards, and prefetch-driven navigation.',
              ],
              avoid: [
                'Purely static Server Component pages with zero client interactivity or client refetch requirements (RSC fetch/caching handles this without shipping query client JS to the browser).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the exact difference between staleTime and gcTime in TanStack Query v5?',
                a: '`staleTime` governs data freshness: while fresh, remounting or refocusing returns cached data with zero network request. `gcTime` governs memory eviction for *inactive* queries (zero mounted observers): after a query has no observers for `gcTime`, its entry is deleted from cache. Note: if `staleTime > gcTime`, data can still be garbage-collected once inactive.',
              },
              {
                q: 'How does TanStack Query’s structural sharing reduce React re-renders, and when should you disable it?',
                a: 'When a refetch returns a new JSON tree, `replaceEqualDeep` walks old and new trees recursively, keeping the old object/array reference wherever subtrees are deeply equal. Memoized children receiving untouched branches keep `===` props and bail out. You should disable `structuralSharing: false` for huge opaque datasets (e.g., 50k coordinate arrays) or custom class instances where deep walking costs more CPU than simply replacing the reference.',
              },
              {
                q: 'How do you prevent stale user data from flashing across accounts when logging out?',
                a: 'Call `queryClient.cancelQueries()` followed by `queryClient.clear()` (and optionally key user-scoped queries with `userId` in the root prefix) inside the logout handler so in-flight requests cannot repopulate the cache after sign-out.',
              },
            ],
            insights: [
              'Always pass `AbortSignal` (`queryFn: ({ signal }) => ...`) selectively: cancelling a fast typeahead search saves bandwidth, while cancelling a slow report query the user switched tabs away from might force unnecessary backend restarts if the backend ignores abort.',
              'TanStack Query v5 unified `cacheTime` → `gcTime` and `isLoading` → `isPending` specifically because engineers repeatedly conflated initial absence of data with background refetching.',
            ],
          },
          docs: [
            {
              label: 'TanStack Query v5 Docs',
              url: 'https://tanstack.com/query/latest/docs/framework/react/overview',
            },
            {
              label: 'Important Defaults (staleTime & gcTime)',
              url: 'https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults',
            },
            {
              label: 'Render Optimizations & Structural Sharing',
              url: 'https://tanstack.com/query/latest/docs/framework/react/guides/render-optimizations',
            },
          ],
        },
        {
          id: 'optimistic-updates',
          title: 'Optimistic Updates & Rollback Semantics',
          level: 'Expert',
          readTime: '12 min',
          summary:
            'Make mutations feel instantaneous with React 19’s useOptimistic and TanStack Query’s onMutate snapshots—handling concurrent overlapping mutations, cancellation races, and safe rollbacks.',
          prerequisites: ['tanstack-query', 'react-19-form-actions'],
          related: ['server-actions', 'use-transition'],
          quick: {
            explanation:
              'Optimistic updates project the expected result of a mutation onto the UI *before* the server responds, eliminating perceived latency on toggles, likes, comments, and drag-and-drop reorders. In React 19, `useOptimistic` creates a temporary overlay state scoped to an async transition/action that **automatically reverts** when the transition settles. In TanStack Query, `onMutate` cancels competing refetches, snapshots the previous cache, patches optimistically, rolls back in `onError`, and re-syncs in `onSettled`.',
            whatItMeans:
              'You render *confirmed truth + pending optimistic delta*. If the server succeeds, confirmed state catches up; if it fails, the UI snaps back cleanly with an error toast rather than leaving ghost data.',
            whyItExists:
              'Waiting 150–600ms for a round-trip on every checkbox toggle, Kanban drag, or message send makes web apps feel sluggish compared to native software.',
            whereUsed:
              'Chat message sending, task status toggles, voting/like counters, shopping cart quantities, and drag-and-drop sorting.',
            example: {
              title: 'React 19 useOptimistic with Automatic Rollback',
              language: 'tsx',
              code: `import { useOptimistic, useState } from 'react'

interface Message {
  id: string
  text: string
  pending?: boolean
}

export function ChatThread({
  initialMessages,
  sendMessageAction,
}: {
  initialMessages: Message[]
  sendMessageAction: (text: string) => Promise<Message>
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [optimisticMessages, addOptimistic] = useOptimistic(
    messages,
    (current, newText: string) => [
      ...current,
      { id: \`temp-\${crypto.randomUUID()}\`, text: newText, pending: true },
    ]
  )

  async function handleSubmit(formData: FormData) {
    const text = String(formData.get('text') ?? '').trim()
    if (!text) return

    // Immediately visible while the action promise is pending
    addOptimistic(text)

    try {
      const saved = await sendMessageAction(text)
      setMessages((prev) => [...prev, saved])
    } catch {
      // On failure, setMessages wasn't called — optimistic overlay auto-reverts!
      alert('Failed to send message. Please retry.')
    }
  }

  return (
    <div>
      <ul>
        {optimisticMessages.map((m) => (
          <li key={m.id} style={{ opacity: m.pending ? 0.55 : 1 }}>
            {m.text} {m.pending && <small>(Sending…)</small>}
          </li>
        ))}
      </ul>
      <form action={handleSubmit}>
        <input name="text" placeholder="Write a message..." />
        <button type="submit">Send</button>
      </form>
    </div>
  )
}`,
              explanation:
                'When `handleSubmit` runs inside a Form Action (or `startTransition`), `useOptimistic` displays the pending message immediately and automatically discards the overlay once the async action finishes—whether it succeeds or throws.',
            },
          },
          deep: {
            overview: [
              'Naive optimistic updates look deceptively easy ("just update state, catch error, set old state back"), until two mutations overlap in production! Suppose a user clicks **Star**, then 80ms later clicks **Unstar**, and the first request fails while the second succeeds—a naive snapshot rollback restores the pre-click snapshot and clobbers the second mutation’s true result.',
              'React 19’s `useOptimistic(baseState, updateFn)` solves the single-component and Transition-bound overlap problem structurally by maintaining a queue of active optimistic reducers overlaid on `baseState`. It never mutates `baseState`; once all active transitions settle, the overlay disappears automatically and React displays whatever `baseState` holds (confirmed server state).',
              'For shared multi-component **cache** mutations (like updating an issue title visible in both a sidebar and a header), TanStack Query’s `onMutate` → `onError` → `onSettled` lifecycle lets you patch the shared cache directly—provided you properly cancel in-flight reads and handle concurrent mutation counts.',
            ],
            internals: [
              '**The Refetch Race Condition**: Imagine user clicks "Archive" → `onMutate` removes row 1 from cache → an already-in-flight background `GET /issues` resolves 20ms later *containing row 1* → row 1 magically pops back onto screen → then `POST /archive` finishes and row 1 disappears again! Always `await queryClient.cancelQueries({ queryKey })` inside `onMutate` before reading the snapshot or patching the cache.',
              '**Overlapping Mutation Rollback Guard**: Calling `queryClient.invalidateQueries` unconditionally in `onSettled` when 3 rapid toggles are in flight triggers premature refetches that overwrite the 2nd and 3rd optimistic patches. Guard invalidation with `if (queryClient.isMutating({ mutationKey }) === 1)` so only the final settling mutation reconciles the list with the server.',
              '**Server-generated IDs & reconciliation**: Optimistic creations (new comment, new todo) don’t yet have a database ID. Assign a temporary client ID (or better, a client-generated idempotency UUID sent to the server!) so React’s `key` doesn’t remount the DOM node and flicker focus/animation when the server confirms the item.',
            ],
            examples: [
              {
                title: 'Production-Safe TanStack Query Optimistic Mutation',
                language: 'ts',
                code: `import { useMutation, useQueryClient } from '@tanstack/react-query'

interface Todo {
  id: string
  title: string
  done: boolean
}

const TODO_KEY = ['todos'] as const
const TOGGLE_MUTATION_KEY = ['todos', 'toggle'] as const

export function useToggleTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: TOGGLE_MUTATION_KEY,
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const res = await fetch(\`/api/todos/\${id}\`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done }),
      })
      if (!res.ok) throw new Error('Update failed')
      return res.json() as Promise<Todo>
    },
    onMutate: async ({ id, done }) => {
      // 1. Cancel outgoing refetches so they don't clobber our optimistic patch
      await queryClient.cancelQueries({ queryKey: TODO_KEY })

      // 2. Snapshot current state for targeted rollback
      const previous = queryClient.getQueryData<Todo[]>(TODO_KEY)

      // 3. Apply optimistic update synchronously
      queryClient.setQueryData<Todo[]>(TODO_KEY, (old = []) =>
        old.map((t) => (t.id === id ? { ...t, done } : t))
      )

      return { previous }
    },
    onError: (_err, _vars, context) => {
      // Roll back to snapshot on failure
      if (context?.previous) {
        queryClient.setQueryData(TODO_KEY, context.previous)
      }
    },
    onSettled: () => {
      // 4. Only refetch once the LAST overlapping mutation finishes
      if (queryClient.isMutating({ mutationKey: TOGGLE_MUTATION_KEY }) === 1) {
        queryClient.invalidateQueries({ queryKey: TODO_KEY })
      }
    },
  })
}`,
                explanation:
                  'Handles all four production hazards: canceling racing background fetches, snapshotting for rollback, patching synchronously, and suppressing intermediate refetches during rapid clicks.',
                walkthrough: [
                  '`cancelQueries` prevents a stale background `GET` from resurrecting the old boolean before the `PATCH` finishes.',
                  'Returning `{ previous }` from `onMutate` feeds typed `context` into `onError` cleanly.',
                  'Checking `isMutating({ mutationKey }) === 1` inside `onSettled` avoids flickering caused by overlapping mutation refetches.',
                ],
              },
              {
                title: 'Lighter Alternative: UI-Level Optimism via useMutationState (v5)',
                language: 'tsx',
                code: `import { useMutationState } from '@tanstack/react-query'

export function TodoItemStatus({
  todoId,
  confirmedDone,
}: {
  todoId: string
  confirmedDone: boolean
}) {
  // Read pending mutation variables directly — NO cache mutation or manual rollback needed!
  const pendingToggles = useMutationState({
    filters: { mutationKey: ['todos', 'toggle'], status: 'pending' },
    select: (m) => m.state.variables as { id: string; done: boolean } | undefined,
  })

  const latestPending = [...pendingToggles]
    .reverse()
    .find((v) => v?.id === todoId)

  const displayDone = latestPending ? latestPending.done : confirmedDone

  return (
    <span data-pending={Boolean(latestPending)}>
      {displayDone ? 'Done' : 'Open'}
    </span>
  )
}`,
                explanation:
                  'When you don’t need to edit complex cross-query caches (like sorted/paginated totals), deriving optimistic UI directly from pending mutation variables eliminates manual snapshot/rollback bugs altogether.',
                walkthrough: [
                  '`useMutationState` reads active mutations from the `MutationCache` and automatically drops them on success or error.',
                  'The latest matching pending variable overrides `confirmedDone` cleanly—even across overlapping clicks.',
                  'Zero risk of corrupting the real `QueryCache` if a rollback races with another mutation.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Forgetting to call addOptimistic inside a Transition or Form Action',
                wrong: `function handleClick() {
  addOptimistic(nextValue) // Outside transition/action -> throws React warning & reverts instantly!
  void saveAsync(nextValue)
}`,
                right: `function handleClick() {
  startTransition(async () => {
    addOptimistic(nextValue)
    await saveAsync(nextValue)
  })
}`,
                why: '`useOptimistic` tracks the lifetime of the enclosing Transition or Action. Calling it outside one gives React no async boundary to hold the optimistic overlay open.',
              },
              {
                title: 'Optimistically executing irreversible or high-stakes actions',
                wrong: `// Showing "Payment Complete! Receipt #991" optimistically before Stripe responds`,
                right: `// Show honest pending progress ("Confirming payment...") and disable double-submit`,
                why: 'Financial charges, destructive deletions with legal consequences, or inventory reservations can legitimately fail (declined card, stock race). Lying about completion creates severe user distrust and confusion.',
              },
            ],
            bestPractices: [
              'Always distinguish pending optimistic items visually where ambiguity matters (e.g., muted opacity on sending chat message, Retry action on error).',
              'Send a client-generated **idempotency key / UUID** with optimistic creates so retries don’t duplicate records and React keys remain stable when confirmed.',
              'Prefer simpler UI-level optimism (`useOptimistic` or TanStack `useMutationState`) over complex multi-query `setQueryData` cache rewrites unless multiple views must reflect the delta synchronously.',
              'Simulate slow networks (500ms–2s latency) and 50% server failures in QA/Storybook to verify rollback paths actually look clean.',
            ],
            realWorld: [
              'Slack/Discord render newly sent messages immediately with muted styling, retry badges on failure, and client-generated nonce IDs to reconcile with WebSocket broadcasts without duplicates.',
              'Linear and Trello apply optimistic cache patches on drag-and-drop card moves across columns, guarded by `cancelQueries` and per-mutation reconciliation.',
            ],
            performance:
              'Optimistic rendering reduces *perceived* latency from 200–800ms down to < 16ms (next frame). Ensure optimistic list patches don’t rebuild massive normalized arrays unnecessarily on every keystroke or rapid click; use `immer` or indexed maps for large collections.',
            whenToUse: {
              use: [
                'High-confidence, reversible user actions: likes, stars, read/unread flags, todo toggles, chat drafts, column moves.',
                'Any interaction where a >100ms spinner disrupts conversational/creative flow.',
              ],
              avoid: [
                'Payments, auth/permission grants, account deletion, or inventory-limited checkouts.',
                'Actions where the server fundamentally computes unpredictable output (e.g., AI completions, search rankings, quote calculations).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why must you call queryClient.cancelQueries inside TanStack Query’s onMutate before patching the cache?',
                a: 'If an earlier background `GET` is already in flight when the user triggers a mutation, that `GET` could resolve moments later with pre-mutation data and overwrite your optimistic patch—causing the UI to flicker backwards before settling. `cancelQueries` aborts/ignores competing in-flight fetches so the optimistic patch holds cleanly.',
              },
              {
                q: 'How does React 19’s useOptimistic avoid stale rollback bugs compared to manual useState snapshots?',
                a: 'Manual rollback restores a captured snapshot object, which can silently overwrite concurrent updates that arrived after the snapshot. `useOptimistic` leaves the base confirmed state untouched and applies active optimistic deltas as temporary overlays bound to Transition lifetimes; when an action fails or finishes, React simply discards that delta and projects the latest confirmed base state.',
              },
            ],
            insights: [
              'Pair `useOptimistic` with `useActionState` (React 19) or Server Actions: when a Server Action calls `revalidatePath()`, React streams the updated Server Component payload and settles the transition in one atomic step—so the optimistic state hands off seamlessly to real server state with zero flicker.',
              'Idempotency keys are a Staff-level detail that separates fragile optimistic demos from production systems—especially on flaky mobile networks where POSTs time out client-side after actually succeeding server-side.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useOptimistic',
              url: 'https://react.dev/reference/react/useOptimistic',
            },
            {
              label: 'TanStack Query: Optimistic Updates',
              url: 'https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates',
            },
          ],
        },
      ],
    },
    {
      id: 'rsc-frameworks',
      title: 'React Server Components & Frameworks',
      summary:
        'Architect zero-bundle Server/Client module graphs, inspect the Flight streaming wire format, secure Server Actions, orchestrate Next.js App Router rendering modes, and layer React cache(), cacheSignal(), and HTTP caching.',
      lessons: [
        {
          id: 'server-vs-client-components',
          title: 'Server vs Client Components Boundary',
          level: 'Expert',
          readTime: '13 min',
          summary:
            'Understand `"use client"` as a module-graph split (not "SSR vs CSR"), keep heavy dependencies strictly off the browser bundle, and compose Server Components inside Client shells via children/slots.',
          prerequisites: ['hydration-streaming-ssr', 'bundle-optimization'],
          related: ['rsc-wire-format', 'server-actions', 'nextjs-app-router'],
          quick: {
            explanation:
              'React Server Components (RSC) run **exclusively on the server** (or at build time) and ship zero JavaScript to the browser—meaning they can safely import database SDKs, secrets, and heavy markdown/syntax libraries directly. Adding `"use client"` at the top of a file marks the **network boundary** where code enters the client module graph: that file *and every module it imports* get bundled for the browser (and are still SSR-rendered to HTML for initial load).',
            whatItMeans:
              '`"use client"` does NOT mean "don’t run on the server." It means "hydrate this subtree on the client so it can use state, effects, and event handlers." You push `"use client"` as far down to interactive leaves as possible.',
            whyItExists:
              'Traditional SSR still shipped every component’s JS and dependencies (date libs, parsers, formatting helpers) just to hydrate static HTML, and required extra API round-trips to fetch data after JS booted.',
            whereUsed:
              'Next.js App Router, React Router v7 (RSC mode), Waku, and modern full-stack React frameworks.',
            example: {
              title: 'Slot Composition: Server JSX Inside a Client Wrapper',
              language: 'tsx',
              code: `// TabsShell.tsx — Client Component (interactive state only)
'use client'
import { useState, type ReactNode } from 'react'

export function CollapsiblePanel({
  title,
  children, // Can be pre-rendered Server Component JSX!
}: {
  title: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <section>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {title}
      </button>
      {open && <div>{children}</div>}
    </section>
  )
}

// ArticlePage.tsx — Server Component (zero client bundle for heavy parser!)
import { marked } from 'marked' // 40KB+ stays 100% on the server
import { CollapsiblePanel } from './TabsShell'

export default async function ArticlePage({ id }: { id: string }) {
  const doc = await db.articles.findUnique({ where: { id } })
  const html = await marked.parse(doc.markdown)

  return (
    <CollapsiblePanel title="Full Transcript">
      {/* Rendered on server, passed as serialized React node prop */}
      <article dangerouslySetInnerHTML={{ __html: sanitize(html) }} />
    </CollapsiblePanel>
  )
}`,
              explanation:
                'A Client Component cannot *import* a Server Component, but a Server Component can pass rendered Server Component JSX as `children` (or any prop) into a Client Component—keeping `marked` out of the browser bundle.',
            },
          },
          deep: {
            overview: [
              'The single biggest misconception about RSC is treating `"use client"` vs Server Components as "CSR vs SSR." In reality, **both** render on the server during the initial HTTP request. The difference is the **client bundle boundary**: Server Components execute once per request (or build) on the server, serialize their UI tree into the Flight payload, and never ship source code or hydrate in the browser. Client Components are *also* pre-rendered to HTML during SSR, AND their JS module graph ships to the browser to hydrate interactively.',
              'Think of `"use client"` as a **bundler directive defining a doorway** between two separate module graphs: the Server graph and the Client graph. Any module imported by a `"use client"` file gets pulled into the Client graph transitively—even if that imported helper file doesn’t itself contain `"use client"`.',
              'Conversely, you can pass *already-evaluated* Server JSX across the doorway as props (`children`, `icon`, `header`) to a Client Component, because the Server evaluates those Server Components first and passes only the serialized output tree across the boundary.',
            ],
            internals: [
              '**Serialization boundary constraints**: Every prop passed *from* a Server Component *to* a Client Component must be serializable across the Flight protocol: plain objects, arrays, strings, numbers, booleans, `null`/`undefined`, `BigInt`, `Date`, `Map`, `Set`, `TypedArray`, `FormData`, `Promise` (streamed!), JSX elements, and Server Action references (`"use server"`). Functions (event callbacks), class instances, Symbols (except registered globals), and DOM nodes cannot cross from Server → Client.',
              '**Poisoning prevention (`server-only` / `client-only`)**: Suppose a helper `lib/auth.ts` reads `process.env.DATABASE_SECRET` and accidentally gets imported by a Client Component. Build tools may tree-shake or error—or worse, bundle server logic if the env var matches a public prefix. Importing `import "server-only"` at the top of sensitive server modules forces an immediate **build-time error** if any Client Component transitively imports it.',
              '**Shared components**: A pure utility component with no `"use client"`, no hooks, no async/DB calls, and no Node-only APIs can live in *both* graphs seamlessly. When imported by a Server Component it stays zero-bundle; when imported by a Client Component it bundles cleanly for the browser.',
            ],
            examples: [
              {
                title: 'Preventing Accidental Secret Bundling with server-only',
                language: 'ts',
                code: `// lib/billing-repo.ts
import 'server-only'

export async function getInvoiceSecretSummary(orgId: string) {
  const apiKey = process.env.STRIPE_SECRET_KEY
  if (!apiKey) throw new Error('Missing STRIPE_SECRET_KEY')

  const res = await fetch(\`https://api.stripe.com/v1/invoices?customer=\${orgId}\`, {
    headers: { Authorization: \`Bearer \${apiKey}\` },
  })
  const data = await res.json()

  // DTO projection: NEVER return raw provider objects to Client Components!
  return data.data.map((inv: { id: string; amount_due: number; status: string }) => ({
    id: inv.id,
    amountDue: inv.amount_due,
    status: inv.status,
  }))
}`,
                explanation:
                  'Using `server-only` turns accidental client imports into immediate compile errors, while projecting to a minimal DTO avoids leaking hidden DB columns into the serialized Flight HTML/JSON stream.',
                walkthrough: [
                  'Wait—even if a Client Component never renders `inv.internalNotes`, passing the raw DB row as a prop **still embeds every field in the HTML/Flight payload** visible in DevTools View Source!',
                  'Always build explicit Data Transfer Objects (DTOs) or use React’s experimental `taintObjectReference` / `taintUniqueValue` as defense-in-depth.',
                ],
              },
              {
                title: 'Pushing `"use client"` Down to the Interactive Leaf',
                language: 'tsx',
                code: `// BAD: Putting 'use client' at the top of Layout pulls header nav, footer, and date-fns into JS bundle
// GOOD: Keep shell as Server Component; isolate only the search trigger button!

// SearchTrigger.tsx
'use client'
import { useState } from 'react'
import { CommandDialog } from './CommandDialog'

export function SearchTrigger() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Search (Cmd+K)</button>
      {open && <CommandDialog onClose={() => setOpen(false)} />}
    </>
  )
}

// SiteHeader.tsx — Server Component
import { SearchTrigger } from './SearchTrigger'
import { getCurrentUser } from '@/lib/auth'

export async function SiteHeader() {
  const user = await getCurrentUser()
  return (
    <header className="flex items-center justify-between">
      <nav>
        <a href="/docs">Docs</a>
        <a href="/pricing">Pricing</a>
      </nav>
      <SearchTrigger />
      <span>{user ? user.displayName : 'Sign in'}</span>
    </header>
  )
}`,
                explanation:
                  'Only `SearchTrigger` (and its interactive modal) enters the client bundle. Navigation links, layout markup, and auth session lookups stay 100% server-only.',
                walkthrough: [
                  'You can even wrap `<CommandDialog>` in `next/dynamic` or `React.lazy` so the modal code isn’t downloaded until the user clicks Search.',
                  'Zero prop-drilling of `user` needed across client providers if the header renders directly on the server.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Adding "use client" to every file inside a folder or root layout',
                wrong: `// app/layout.tsx
'use client'
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html><body><ThemeProvider>{children}</ThemeProvider></body></html>
}`,
                right: `// app/layout.tsx (Server Component)
import { ThemeProvider } from './ThemeProvider' // 'use client' isolated here
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html><body><ThemeProvider>{children}</ThemeProvider></body></html>
}`,
                why: 'Putting `"use client"` in a root layout opts *every* statically imported module into the browser bundle (though `children` routes can still be Server Components). Keeping layouts as Server Components lets you fetch global metadata/user state securely at zero bundle cost.',
              },
              {
                title: 'Passing unprojected ORM/database objects to Client Components',
                wrong: `const user = await prisma.user.findUnique({ where: { id } })
return <ProfileCard user={user} /> // Leaks passwordHash, stripeCustomerId, internalFlags in Flight payload!`,
                right: `return <ProfileCard user={{ id: user.id, name: user.name, avatarUrl: user.avatarUrl }} />`,
                why: 'All props crossing the Server → Client boundary are serialized verbatim into the HTTP response stream and readable by any user in the browser network tab.',
              },
              {
                title: 'Using barrel index.ts files that mix client and server exports',
                wrong: `// components/index.ts
export { ServerArticle } from './ServerArticle'
export { ClientButton } from './ClientButton'`,
                right: `// Import Client and Server modules directly so bundlers preserve tree-shaking and module boundaries cleanly`,
                why: 'Mixing `"use client"` and `"server-only"` modules in one barrel file causes build errors or drags client directives across unrelated imports.',
              },
            ],
            bestPractices: [
              'Add `import "server-only"` to every database repository, secret helper, and internal API client.',
              'Project explicit DTOs at the Data Access Layer before handing objects to Client Components—treat every Server → Client prop like a public JSON API response.',
              'Keep Context Providers in dedicated small `"use client"` wrapper files that accept `children: ReactNode`, so wrapping your app in `<Providers>` never turns pages into Client Components.',
              'Notice that `"use client"` also doesn’t prevent running during SSR—guard browser globals (`window`, `localStorage`, `document`) inside `useEffect`, event handlers, or `typeof window !== "undefined"` checks (avoiding hydration mismatches).',
            ],
            realWorld: [
              'Documentation sites and blogs render syntax highlighting (`shiki`), MDX parsing, and math layout (KaTeX) strictly in Server Components—dropping client JS bundles by 300KB–1MB+.',
              'E-commerce PDPs stream static specs/reviews from Server Components while hydrating only the tiny "Add to Cart", variant selector, and image gallery Client islands.',
            ],
            performance:
              'Shifting non-interactive data formatting, markdown/syntax rendering, and heavy schema/date libraries to Server Components improves LCP, TBT, and INP dramatically by cutting JS parse/compile/hydration time. Watch the reverse metric too: **RSC payload size**—don’t serialize giant 5MB arrays into a Client Component prop when pagination or server-rendered HTML suffices.',
            whenToUse: {
              use: [
                'Server Components: data fetching, secret access, heavy read-only parsing/rendering libraries, static layout chrome.',
                'Client Components: `useState`/`useReducer`, `useEffect`, event listeners, browser APIs (`canvas`, `geolocation`, `localStorage`), interactive animation libraries.',
              ],
              avoid: [
                'Using Client Components to fetch initial page data via `useEffect` when a Server Component can await it directly on the server without a client round-trip waterfall.',
              ],
            },
            interviewQuestions: [
              {
                q: 'If a file has "use client" at the top, does it still render on the server?',
                a: 'Yes! During the initial page request, frameworks like Next.js SSR-render Client Components into HTML so users immediately see painted content. `"use client"` marks the boundary where a module enters the *client bundle* so it can hydrate and attach interactivity—it does NOT disable SSR.',
              },
              {
                q: 'Why can a Client Component render a Server Component passed as children, but cannot import it directly?',
                a: 'Importing puts the target module inside the Client bundle graph, which cannot execute server-only code (like `fs` or database drivers). Passing as `children` lets the parent *Server* Component execute the Server child first, serialize its UI into Flight format, and pass that already-rendered slot reference into the Client Component as an opaque prop.',
              },
              {
                q: 'What is the security risk of passing a database user row directly to a Client Component prop?',
                a: 'Even if the Client Component only displays `user.name`, React serializes the *entire* prop object into the Flight wire payload embedded in the HTML/network response. Sensitive fields like `passwordHash`, `resetToken`, or internal RBAC notes become exposed to anyone inspecting the page source or network tab.',
              },
            ],
            insights: [
              'If you see a `"use client"` file importing a 200KB library only to format dates statically, lift the formatting into the parent Server Component and pass a formatted string prop instead.',
              'Remember: Client Components still *re-render* normally on state changes without re-executing Server Component `children` passed into them—giving you automatic subtree memoization across the slot boundary for free!',
            ],
          },
          docs: [
            {
              label: 'React Docs: Server Components',
              url: 'https://react.dev/reference/rsc/server-components',
            },
            {
              label: 'React Docs: "use client" Directive',
              url: 'https://react.dev/reference/rsc/use-client',
            },
            {
              label: 'Next.js: Server and Client Composition Patterns',
              url: 'https://nextjs.org/docs/app/getting-started/server-and-client-components',
            },
          ],
        },
        {
          id: 'rsc-wire-format',
          title: 'RSC Wire Format & Flight Protocol',
          level: 'Expert',
          readTime: '11 min',
          summary:
            'Demystify React’s Flight streaming protocol: line-delimited chunk IDs, serialized virtual trees, client reference placeholders (`$L`), streamed promises, and why HTML + Flight ship together.',
          prerequisites: ['server-vs-client-components', 'hydration-streaming-ssr'],
          related: ['server-actions', 'nextjs-app-router', 'advanced-caching-signals'],
          quick: {
            explanation:
              'When Server Components render, React does not send raw HTML alone—it produces a **streaming, line-delimited serialized representation** called the **RSC Flight payload**. Each line assigns a chunk ID containing JSON-like virtual DOM elements, Client Component module reference placeholders (like `"$L2"`), deduplicated shared strings, and deferred Suspense/Promise slots that stream in as soon as async work resolves.',
            whatItMeans:
              'On initial page load, SSR generates HTML for instant paint AND embeds/streams the Flight payload so React can hydrate Client Components without double-fetching. On client-side soft navigations, the browser fetches *only* the Flight stream and reconciles it seamlessly—preserving client state like focus, scroll, and input drafts!',
            whyItExists:
              'Traditional JSON APIs can’t represent JSX trees, module chunks, or streaming Suspense boundaries. HTML alone can’t update client React trees in place without destroying local client state (unlike Turbolinks). Flight bridges both worlds.',
            whereUsed:
              'Every Next.js App Router navigation (`? _rsc=...` / `RSC: 1` header requests), React 19 streaming apps, and inline `<script>self.__next_f.push(...)</script>` chunks in initial SSR HTML.',
            example: {
              title: 'Inspecting a Conceptual Flight Stream Payload',
              language: 'text',
              code: `// Chunk 1: Client Component module reference (resolved by bundler manifest)
1:I["(app)/components/LikeButton.tsx",["chunks/like.js"],"LikeButton"]

// Chunk 2: Main Server Component tree referencing Client stub $L1 & lazy slot $L3
0:["$","main",null,{"children":[
  ["$","h1",null,{"children":"Understanding Flight"}],
  ["$","$L1",null,{"postId":"p42","initialLikes":12}],
  ["$","$Sreact.suspense",null,{"fallback":["$","p",null,{"children":"Loading comments..."}],"children":"$L3"}]
]}]

// Chunk 3: Streams in 280ms later when db.comments.findMany() resolves!
3:["$","ul",null,{"children":[
  ["$","li","c1",{"children":"Crisp explanation!"}],
  ["$","li","c2",{"children":"Love the chunked streaming model."}]
]}]`,
              explanation:
                'React reads each line incrementally as bytes arrive over HTTP. Chunk 0 mounts the header and `LikeButton` immediately while suspending slot `$L3` until Chunk 3 arrives over the same open HTTP connection.',
            },
          },
          deep: {
            overview: [
              'To understand why RSC feels different from both REST SPAs and PHP/Rails HTML templates, look at what travels over the wire. A plain HTML template gives great first paint, yet navigating or mutating forces either full DOM swaps (losing `<input>` focus and modal state) or a parallel JSON API. Flight encodes a **partial React Element tree** with typed prefixes (`$` for React element, `$L` for lazy/async chunk reference, `$S` for React Symbol, `$D` for Date, `$F` for Server Action reference).',
              'The format is **row/chunk-oriented and newline-delimited**, enabling true incremental streaming. As soon as fast server data resolves, React emits its row and the browser reconciles it while slower Suspense subtrees keep awaiting on the server—no waiting for `Promise.all` before flushing the first byte.',
              'During initial document load, frameworks run **two cooperating consumers** of the same Flight stream: the SSR renderer (`react-dom/server`) converts it to HTML bytes for instant browser painting, AND the framework injects the Flight chunks inside inline `<script>` tags so the browser’s `react-server-dom` client hydrates Client islands without re-running Server Components or re-fetching their data.',
            ],
            internals: [
              '**Client Reference Manifest**: Server Components never import actual browser JS code for a Client Component. During build, the bundler splits `"use client"` modules out and writes a manifest mapping module IDs to browser chunk URLs + export names. In Flight, an `I[...]` row ("Import") tells the browser runtime which JS chunk to preload and mount at `$L1` while injecting the serialized props.',
              '**Deduplication & Out-of-Order Streaming**: Flight tracks repeated references and supports streaming unresolved `Promise` props (`$@4` promise reference). A Server Component can pass an un-awaited `const commentsPromise = getComments()` straight to a Client Component, which reads it via React 19’s `use(commentsPromise)`. Flight sends the promise placeholder immediately and resolves chunk `4` down the same HTTP stream when the DB query finishes.',
              '**Why Flight Payload Bloat Matters**: Because SSR initial HTML embeds *both* rendered HTML and the Flight payload (for hydration reconciliation), rendering a 500-row static table inside a Server Component sends the text **once in HTML** and **a second time in Flight JSON** inside `<script>` tags! Always measure actual gzipped transfer size on data-heavy pages, paginate aggressively, and avoid accidentally duplicating large arrays inside both props and markup.',
            ],
            examples: [
              {
                title: 'Streaming an Un-Awaited Promise Across the RSC Boundary with use()',
                language: 'tsx',
                code: `// ServerPage.tsx (Server Component)
import { Suspense } from 'react'
import { CommentsList } from './CommentsList'

async function fetchComments(postId: string) {
  await new Promise((r) => setTimeout(r, 400))
  return [
    { id: '1', body: 'Flight streams this directly!' },
    { id: '2', body: 'No extra client fetch needed.' },
  ]
}

export default async function ServerPage({ postId }: { postId: string }) {
  // Note: NO await! Starts immediately in parallel with the rest of the page
  const commentsPromise = fetchComments(postId)

  return (
    <main>
      <h1>Post {postId}</h1>
      <Suspense fallback={<p>Streaming comments…</p>}>
        <CommentsList commentsPromise={commentsPromise} />
      </Suspense>
    </main>
  )
}

// CommentsList.tsx (Client Component)
'use client'
import { use } from 'react'

export function CommentsList({
  commentsPromise,
}: {
  commentsPromise: Promise<Array<{ id: string; body: string }>>
}) {
  // Suspends until Flight resolves the streamed Promise chunk
  const comments = use(commentsPromise)
  return (
    <ul>
      {comments.map((c) => (
        <li key={c.id}>{c.body}</li>
      ))}
    </ul>
  )
}`,
                explanation:
                  'React’s Flight protocol natively serializes pending Promises. The page shell paints immediately and the comments resolve over the *same* HTTP response with zero client-side `fetch()` call.',
                walkthrough: [
                  'Not awaiting `commentsPromise` prevents blocking TTFB on the slower 400ms comments query.',
                  'The Server starts the DB query immediately; Flight emits a `$@id` pending promise marker to `CommentsList`.',
                  'Inside the Client Component, `use(commentsPromise)` suspends the nearest `<Suspense>` boundary until the Flight stream flushes the resolved chunk.',
                  'Critical gotcha: always create promises *on the server* and pass them down—never construct a new promise inside the Client Component render calling `use()`.',
                ],
              },
              {
                title: 'Debug Utility: Checking Non-Serializable Prop Errors Early',
                language: 'ts',
                code: `// Common Flight serialization rules summary (what succeeds vs throws)
const serializableProps = {
  text: 'hello',
  count: 42,
  createdAt: new Date(),              // Supported in Flight ($D...)
  tags: new Set(['rsc', 'flight']),   // Supported in Flight ($W...)
  meta: new Map([['k', 'v']]),        // Supported in Flight ($Q...)
  bigId: 9007199254740993n,           // Supported ($n...)
  // action: myServerAction,          // Supported ONLY if marked 'use server' ($F...)
}

// These THROW: "Only plain objects, and a few built-ins, can be passed to Client Components"
// const badProps = {
//   onClick: () => {},               // Plain function (not a Server Action)
//   instance: new CustomUserModel(), // Class instance with prototype methods
//   sym: Symbol('local'),            // Unregistered Symbol
//   domNode: null,                   // Server has no DOM
// }

export type SerializableSnapshot = typeof serializableProps`,
                explanation:
                  'Flight supports a richer set of built-ins than `JSON.stringify` (`Date`, `Map`, `Set`, `BigInt`, `TypedArray`, `RegExp`, `Promise`, `FormData`), but strictly forbids plain functions and class instances.',
                walkthrough: [
                  'ORM models (e.g., Mongoose documents, Drizzle/Prisma rows with helper methods, Decimal.js instances) must be converted to plain DTOs before crossing into Client Components.',
                  'Watch out for `Date` hydration timezone drift: Flight preserves the exact UTC timestamp, so formatting it with `toLocaleDateString()` on the server (UTC) vs browser (EST) can still trigger a hydration mismatch unless you pass an explicit `timeZone`!',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Passing a Server Component callback function to a Client Component',
                wrong: `export default function Page() {
  const format = (n: number) => \`$\${n.toFixed(2)}\`
  return <PriceTable rows={rows} format={format} /> // Throws serialization error!
}`,
                right: `// Either pre-format data on the server OR move the formatter into a shared utility imported by the Client Component
export default function Page() {
  const formatted = rows.map((r) => ({ ...r, displayPrice: \`$\${r.price.toFixed(2)}\` }))
  return <PriceTable rows={formatted} />
}`,
                why: 'Functions cannot be serialized across the network unless explicitly registered as `"use server"` actions (which become POST endpoints, not synchronous render helpers).',
              },
              {
                title: 'Passing un-awaited Promises created inside Promise chains that reject unhandled',
                wrong: `const dataPromise = fetchUser().then((r) => r.json())
// If client disconnects or Suspense unmounts without an ErrorBoundary, silent or crashing unhandled rejection`,
                right: `// Always wrap streamed use(promise) trees in BOTH <ErrorBoundary> and <Suspense>`,
                why: 'A rejected streamed Flight promise rethrows on the client at the `use()` call site. Without an Error Boundary, it tears down the entire route segment.',
              },
            ],
            bestPractices: [
              'Open your browser Network tab and inspect an RSC soft-navigation response (`RSC: 1` header) on real features—seeing the raw payload immediately reveals accidental oversized prop serialization.',
              'Watch out for double-payload weight on large static lists (HTML + embedded Flight `<script>` data); paginate or use virtualized/client-fetched datasets for 1,000+ rows.',
              'Always pair `<Suspense>` with an `<ErrorBoundary>` (or Next.js `error.tsx`) when streaming deferred promises via `use()`.',
              'Remember reverse-proxy / CDN buffering: `nginx` or corporate proxies that buffer responses until EOF destroy streaming Suspense TTFB benefits—configure `X-Accel-Buffering: no` / chunked transfer encoding where needed.',
            ],
            realWorld: [
              'Dashboard pages stream the static navigation + primary KPI summary in ~50ms while heavy SQL cohort charts stream in asynchronously over the same Flight connection over the next 800ms.',
              'In Next.js soft navigations, clicking a sidebar link fetches only the Flight diff for the changed nested segment, keeping root header scroll, audio players, and unsaved sidebar inputs alive.',
            ],
            performance:
              'Flight eliminates waterfall client round-trips and enables incremental TTFB, but imposes serialization + client deserialization CPU and payload duplication on initial SSR HTML. Benchmark both **HTML TTFB** and **total gzipped document size**—especially on pages returning large tables or rich CMS JSON.',
            whenToUse: {
              use: [
                'Debugging bloated SSR document sizes ("why is my HTML 900KB?").',
                'Diagnosing cryptic "Only plain objects..." serialization errors or timezone hydration mismatches.',
                'Architecting parallel streaming with React 19 `use()` promises across Server → Client boundaries.',
              ],
              avoid: [
                'Manually parsing or coupling application code to internal Flight string prefixes (`$L`, `$S`, `$@`)—the wire format is an internal React implementation detail that changes between minor versions.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does initial SSR with React Server Components send BOTH HTML and the Flight payload?',
                a: 'The HTML enables immediate browser parsing, FCP/LCP painting, and SEO before JavaScript executes. The embedded Flight payload lets React hydrate interactive Client Components and reconcile future soft navigations without re-executing Server Components or making duplicate client API requests. On subsequent client-side navigations, *only* Flight is fetched.',
              },
              {
                q: 'How does Flight differ from JSON.stringify?',
                a: 'Flight is newline-delimited and streaming (chunks arrive incrementally out of order as Suspense boundaries resolve), supports deduplicated references, encodes React Elements/Symbols, handles richer built-ins (`Date`, `Map`, `Set`, `BigInt`, `TypedArray`, `FormData`), represents Client module import stubs (`I[...]`), Server Action references (`$F`), and live streamed `Promise` values.',
              },
            ],
            insights: [
              'Every Server Component prop passed to a Client Component gets serialized *even during soft navigations*—so shrinking props down to minimal IDs/primitives cuts both initial HTML size and every client route transition.',
              'If your initial page HTML contains huge `self.__next_f.push(...)` blocks you didn’t expect, inspect which Client Component sits highest in the tree receiving a raw server dataset prop.',
            ],
          },
          docs: [
            {
              label: 'React Docs: use() Hook',
              url: 'https://react.dev/reference/react/use',
            },
            {
              label: 'React Docs: Server Components',
              url: 'https://react.dev/reference/rsc/server-components',
            },
          ],
        },
        {
          id: 'server-actions',
          title: 'Server Actions: Security & Patterns',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Treat every `"use server"` function as a public HTTP POST endpoint: enforce authentication, authorization, runtime schema validation, CSRF defenses, progressive enhancement, and useActionState.',
          prerequisites: ['server-vs-client-components', 'react-19-form-actions', 'auth-vs-authz'],
          related: ['optimistic-updates', 'security-production-debugging', 'nextjs-app-router'],
          quick: {
            explanation:
              'Marking an async function with `"use server"` exposes it to Client Components as a **callable RPC endpoint backed by HTTP POST**. While the ergonomics feel like importing a local function, **any attacker with `curl` can invoke that endpoint directly with arbitrary forged payloads**, bypassing your UI entirely. Every Server Action must validate inputs (e.g., Zod), re-verify authentication & authorization, return typed error state instead of throwing raw internals, and integrate smoothly with `<form action={...}>` + `useActionState`.',
            whatItMeans:
              'Server Actions eliminate boilerplate REST route wiring for mutations while supporting progressive enhancement (forms work even before JS hydrates) and single-round-trip UI revalidation.',
            whyItExists:
              "Classic React forms needed manual `fetch('/api/...')` boilerplate, separate loading/error states, CSRF wiring, and manual cache refetching after every mutation.",
            whereUsed:
              'Form submissions, authenticated CRUD mutations, settings updates, inline edits, and optimistic updates in Next.js App Router and React 19 full-stack frameworks.',
            example: {
              title: 'Secure Server Action with Zod, Authz & useActionState',
              language: 'tsx',
              code: `// actions.ts
'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { requireSession } from '@/lib/auth'

const UpdateTitleSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(3).max(80),
})

export type ActionState = {
  error?: string
  success?: boolean
}

export async function updateProjectTitle(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  // 1. Always authenticate inside the action itself (never trust middleware alone!)
  const session = await requireSession()

  // 2. Runtime-validate untrusted client input (TypeScript types vanish at runtime!)
  const parsed = UpdateTitleSchema.safeParse({
    projectId: formData.get('projectId'),
    title: formData.get('title'),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  // 3. Enforce object-level authorization (ownership / tenant check)
  const project = await db.project.findUnique({ where: { id: parsed.data.projectId } })
  if (!project || project.orgId !== session.orgId) {
    return { error: 'Not found or forbidden' }
  }

  await db.project.update({
    where: { id: project.id },
    data: { title: parsed.data.title },
  })

  revalidatePath(\`/projects/\${project.id}\`)
  return { success: true }
}`,
              explanation:
                'Every Server Action must assume zero trust: verify session, parse input with a runtime schema, check tenant/object ownership, mutate, revalidate affected routes, and return clean user-safe state.',
            },
          },
          deep: {
            overview: [
              'Server Actions blur the visual boundary between client and server code—which is both their productivity superpower and their **#1 security footgun**. Because TypeScript compiles cleanly when you call `deleteInvoice(id: string)` from a Client Component, junior engineers often assume it behaves like a trusted internal function call protected by hidden buttons or disabled inputs.',
              'At runtime, the compiler replaces a `"use server"` function reference with an opaque **Action ID** bound to a public HTTP `POST` handler. Anyone inspecting the JS bundle or recording a network request can replay that Action ID with arbitrary `FormData` or JSON arguments—changing `price`, `role`, or `projectId` freely.',
              'Treat every exported `"use server"` function with the *exact* same threat model as a public `POST /api/...` endpoint. Note also **closure variable encryption**: inline Server Actions defined inside a Server Component capture closed-over variables (like `userId`) and send them encrypted to the client and back—prefer passing explicit IDs (or re-deriving from the authenticated session cookie!) rather than closing over large objects or sensitive secrets.',
            ],
            internals: [
              '**Sequential Execution Queue (Next.js)**: In Next.js App Router, multiple Server Actions invoked concurrently from the same client are dispatched **sequentially** (one after another), not in parallel! Consequently, never use Server Actions for read-only parallel data fetching (use Route Handlers / Server Components / TanStack Query for reads)—reserve Server Actions strictly for mutations.',
              '**Expected Errors vs Uncaught Exceptions**: When a Server Action throws an uncaught `Error` in production, React strips the message and replaces it with a generic digest ("An error occurred in the Server Components render") so stack traces and SQL errors don’t leak. Return structured validation/domain errors (`{ ok: false, fieldErrors: ... }`) for `useActionState`, and reserve `throw` strictly for truly unexpected crashes caught by `error.tsx`.',
              '**Built-in CSRF Protection**: Next.js compares the request’s `Origin` header against the `Host` (or `X-Forwarded-Host`) header on Server Action POSTs and rejects mismatches, alongside using `POST`-only methods and SameSite session cookies. Always double-check reverse proxy `X-Forwarded-Host` config and `serverActions.allowedOrigins` in multi-domain/proxy deployments so CSRF checks aren’t bypassed or broken.',
              '**Progressive Enhancement with `useActionState` + `useFormStatus`**: When `<form action={formAction}>` uses a Server Action directly, browsers submit it natively as standard HTTP `POST` even if JS fails to load or hasn’t hydrated yet. Once hydrated, React intercepts submission in a Transition—updating `isPending` from `useActionState` (or inside child buttons via `useFormStatus`) and automatically merging updated RSC UI from `revalidatePath` / `revalidateTag` in a single round-trip.',
            ],
            examples: [
              {
                title: 'Wiring useActionState with Pending UI & Error Display',
                language: 'tsx',
                code: `'use client'
import { useActionState } from 'react'
import { updateProjectTitle, type ActionState } from './actions'

const initialState: ActionState = {}

export function RenameProjectForm({
  projectId,
  currentTitle,
}: {
  projectId: string
  currentTitle: string
}) {
  const [state, formAction, isPending] = useActionState(
    updateProjectTitle,
    initialState
  )

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <label>
        Project Title
        <input name="title" defaultValue={currentTitle} required minLength={3} />
      </label>
      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : 'Save Title'}
      </button>
      {state.error && (
        <p role="alert" className="text-red-600">
          {state.error}
        </p>
      )}
      {state.success && <p role="status">Saved!</p>}
    </form>
  )
}`,
                explanation:
                  '`useActionState` returns `[state, formAction, isPending]` directly, eliminating manual `useState` loading/error boilerplate and supporting progressive enhancement.',
                walkthrough: [
                  '`formAction` wraps `updateProjectTitle` in a React Transition so `isPending` flips `true` immediately during the round-trip.',
                  'Hidden input `projectId` lets the form work even before JS hydrates (unlike `.bind(null, projectId)` which still works via encrypted args in Next.js, hidden input is universally inspectable and must still be authz-checked!).',
                  'Returning `role="alert"` ensures screen readers announce validation failures immediately.',
                ],
              },
              {
                title: 'Avoiding Redirect Gotcha Inside try/catch Blocks',
                language: 'ts',
                code: `'use server'
import { redirect } from 'next/navigation'

export async function createDocument(formData: FormData) {
  let newDocId: string

  try {
    const title = String(formData.get('title') ?? '').trim()
    if (!title) return { error: 'Title is required' }

    const doc = await db.document.create({ data: { title } })
    newDocId = doc.id
  } catch (err) {
    console.error('createDocument failed', err)
    return { error: 'Could not create document.' }
  }

  // Call redirect() OUTSIDE try/catch — redirect() works by throwing a special internal error!
  redirect(\`/docs/\${newDocId}\`)
}`,
                explanation:
                  'In Next.js, `redirect()` and `notFound()` work by throwing a special control-flow exception. Wrapping them in `try/catch` silently swallows the redirect and returns your fallback error branch.',
                walkthrough: [
                  'Keep `try/catch` scoped strictly around the I/O operation (DB insert, external API call).',
                  'Invoke `redirect()` only *after* exiting the `try/catch` block so the framework control exception propagates properly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Trusting client-passed role, price, or userId in Server Actions',
                wrong: `'use server'
export async function updateProfile(userId: string, patch: { name: string; role?: string }) {
  return db.user.update({ where: { id: userId }, data: patch })
}`,
                right: `'use server'
export async function updateProfile(rawInput: unknown) {
  const session = await requireSession()
  const { name } = z.object({ name: z.string().min(1).max(100) }).parse(rawInput)
  return db.user.update({ where: { id: session.userId }, data: { name } })
}`,
                why: 'Classic Broken Object-Level Authorization (IDOR) + Mass Assignment. Attackers can pass any `userId` and `{ role: "admin" }` directly over HTTP POST.',
              },
              {
                title: 'Using Server Actions for parallel read-only data fetching',
                wrong: `// Inside Client Component useEffect:
useEffect(() => {
  Promise.all([getNotifications(), getUnreadCount(), getProfile()]).then(...)
}, [])`,
                right: `// Fetch in parallel inside Server Component, OR expose GET Route Handlers for TanStack Query`,
                why: 'Server Actions are POST requests queued *sequentially* by frameworks like Next.js—turning parallel reads into a slow serial waterfall that also cannot be HTTP/CDN-cached.',
              },
              {
                title: 'Relying on middleware/layout auth checks to guard Server Actions',
                wrong: `// Assuming /admin layout already verified isAdmin, so action skips authz!`,
                right: `// Always call requireRole('admin') directly at the top of every admin Server Action`,
                why: 'Server Actions can be invoked directly via POST from *any* route or raw HTTP client, completely bypassing layout renders and sometimes route-specific middleware rules.',
              },
            ],
            bestPractices: [
              'Start every Server Action with the same 3-step template: (1) authenticate session, (2) validate input via Zod/Valibot, (3) authorize resource/tenant ownership.',
              'Never spread raw `rawInput` or `Object.fromEntries(formData)` directly into an ORM `.update({ data })` call—explicitly whitelist allowed columns.',
              'Apply rate limiting on unauthenticated or expensive Server Actions (login, password reset, email sending, AI generation).',
              'Use `return { error }` for expected validation/business-rule failures; never expose stack traces or raw database error messages to clients.',
              'Audit `git grep "use server"` before major releases and treat the output identically to an inventory of public API endpoints.',
            ],
            realWorld: [
              'SaaS settings forms pair `useActionState` + Zod + `revalidateTag` to update workspace settings with instant inline validation errors and zero REST boilerplate.',
              'Issue trackers combine `useOptimistic` with a Server Action for status toggles—painting the change immediately while the Server Action persists and streams back refreshed Server counts in one HTTP round-trip.',
            ],
            performance:
              'Because Server Actions can bundle updated Flight UI alongside mutation confirmation in a single POST response, they eliminate the classic 2-round-trip `POST` → `GET` refetch pattern. However, remember sequential action queuing in Next.js and avoid returning oversized payloads or triggering broad `revalidatePath("/", "layout")` invalidations unnecessarily.',
            whenToUse: {
              use: [
                'Authenticated form submissions and CRUD mutations in RSC frameworks.',
                'Mutations that benefit from single-round-trip server revalidation and progressive enhancement.',
              ],
              avoid: [
                'Public read-only GET endpoints needing HTTP/CDN caching.',
                'Webhooks, streaming file downloads, or external API consumers needing stable REST/OpenAPI contracts (use Route Handlers instead).',
                'High-concurrency parallel client requests (because frameworks queue Server Actions sequentially).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why must every Server Action perform its own authentication, authorization, and runtime validation even when called from an already-protected page?',
                a: 'Under the hood, `"use server"` generates a publicly reachable HTTP POST endpoint identified by an action ID. Attackers can extract that ID from browser JS/network traffic and invoke it directly with `curl`—forging any arguments and bypassing UI guards, disabled buttons, layout checks, and TypeScript types (which do not exist at runtime).',
              },
              {
                q: 'Why shouldn’t you use Server Actions to fetch data in parallel from a Client Component?',
                a: 'First, Server Actions use HTTP `POST`, so they cannot be cached by browsers or CDNs. Second, frameworks like Next.js deliberately queue Server Action invocations sequentially per client so mutations stay ordered—meaning parallel-looking `Promise.all` reads degrade into a serial waterfall. Use Server Components or GET Route Handlers + TanStack Query for reads.',
              },
              {
                q: 'Why does calling redirect() inside a try/catch block break in Next.js Server Actions?',
                a: 'Next.js implements `redirect()` and `notFound()` by throwing a special internal error object. Placing it inside a `try/catch` intercepts that control-flow exception before the framework sees it, preventing the redirect and erroneously triggering the `catch` error path.',
              },
            ],
            insights: [
              'If you define a Server Action *inline* inside a Server Component (`async function act() { "use server"; ... }`), beware: any closed-over JS variable gets encrypted and sent in the HTML/Flight payload—so closing over a huge array silently bloats the page payload!',
              'Use `next-safe-action` (or a small internal `createAuthedAction` wrapper) in large teams so engineers physically cannot forget session checks or Zod parsing on new mutations.',
            ],
          },
          docs: [
            {
              label: 'React Docs: "use server" & Server Functions',
              url: 'https://react.dev/reference/rsc/use-server',
            },
            {
              label: 'React Docs: useActionState',
              url: 'https://react.dev/reference/react/useActionState',
            },
            {
              label: 'Next.js: Data Security & Server Actions',
              url: 'https://nextjs.org/docs/app/guides/data-security',
            },
          ],
        },
        {
          id: 'nextjs-app-router',
          title: 'Next.js App Router & PPR Architecture',
          level: 'Expert',
          readTime: '13 min',
          summary:
            'Design resilient route hierarchies with layouts, templates, loading, error, and parallel routes—and master static vs dynamic rendering, Suspense streaming, and Partial Prerendering (PPR).',
          prerequisites: ['server-vs-client-components', 'rsc-wire-format'],
          related: ['advanced-caching-signals', 'server-actions', 'core-web-vitals'],
          quick: {
            explanation:
              'Next.js App Router maps filesystem conventions directly to nested React boundaries: `layout.tsx` (persistent shared shell across navigations), `template.tsx` (remounts fresh on every navigation), `loading.tsx` (wraps `page.tsx` in `<Suspense>`), `error.tsx` (wraps in `<ErrorBoundary>`), and `not-found.tsx`. It supports static prerendering, dynamic per-request rendering, streaming SSR, and **Partial Prerendering (PPR)**—serving a static CDN-cached shell immediately while streaming dynamic Suspense holes on demand.',
            whatItMeans:
              'Every route segment can independently decide its loading skeleton, error recovery, and static/dynamic caching boundary rather than forcing an all-or-nothing page-level strategy.',
            whyItExists:
              'Traditional pages forced a painful choice: make the *entire* route slow & dynamic because of one tiny personalized widget (e.g., cart count badge), or make it static and suffer client-side loading flashes after JS boots.',
            whereUsed:
              'Production full-stack React applications ranging from e-commerce storefronts and marketing platforms to authenticated SaaS dashboards.',
            example: {
              title: 'Partial Prerendering Pattern: Static Shell + Dynamic Holes',
              language: 'tsx',
              code: `import { Suspense } from 'react'
import { ProductInfo } from './ProductInfo'
import { PersonalizedCartBadge } from './PersonalizedCartBadge'
import { LiveInventory } from './LiveInventory'

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  return (
    <div className="layout">
      <header className="flex justify-between">
        <a href="/">Storefront</a>
        {/* Dynamic hole: reads cookies() inside Suspense so header shell stays static */}
        <Suspense fallback={<span>Cart (—)</span>}>
          <PersonalizedCartBadge />
        </Suspense>
      </header>

      <main>
        {/* Static/cached product specs ship in the instant CDN shell */}
        <ProductInfo slug={slug} />

        {/* Dynamic hole: streams fresh DB stock count per request */}
        <Suspense fallback={<p>Checking live stock…</p>}>
          <LiveInventory slug={slug} />
        </Suspense>
      </main>
    </div>
  )
}`,
              explanation:
                'By pushing dynamic API calls (`cookies()`, `headers()`, uncached DB queries) *inside* leaf `<Suspense>` boundaries instead of calling them at the top of the page, the entire static shell ships instantly from the CDN edge.',
            },
          },
          deep: {
            overview: [
              'App Router’s file conventions compile directly into a predictable nested React tree: `Layout` → `Template` → `ErrorBoundary (error.tsx)` → `Suspense (loading.tsx)` → `NotFoundBoundary` → `Page`. Notice one subtle consequence: **`error.tsx` cannot catch errors thrown inside a sibling `layout.tsx`** because the Error Boundary mounts *inside* the Layout! To catch layout errors at the root, Next.js requires `global-error.tsx` (which must include its own `<html>` and `<body>`).',
              'Historically, reading a single dynamic API (`cookies()`, `headers()`, `searchParams`, or uncached DB fetch) opted an *entire* route into dynamic rendering, forcing every visitor to wait on origin compute for static navbars and product copy.',
              '**Partial Prerendering (PPR)** (and Next.js 15/16’s `' + `'use cache'` + ' / Cache Components model) eliminates that binary cliff: at build time Next.js prerenders the static shell up to each `<Suspense>` boundary into edge-cacheable HTML, and at request time streams *only* the dynamic hole content right into the open HTTP response—combining static CDN TTFB with dynamic freshness in a single request.',
            ],
            internals: [
              '**`layout.tsx` vs `template.tsx`**: Layouts preserve React state, DOM state, and scroll/effects across sibling route transitions (e.g., `/dashboard/billing` → `/dashboard/team` does *not* re-run `dashboard/layout.tsx`!). **Security caveat**: because layouts don’t re-render on soft navigation, never rely on a layout alone as an auth gate! Check auth in each Server Component/Data Access Layer helper and Server Action. `template.tsx` remounts a brand-new instance with a fresh `key` per navigation—useful for page enter animations or resetting form/feedback widgets.',
              '**Parallel (`@slot`) & Intercepting (`(.)path`) Routes**: Parallel slots render independent subtrees inside one layout, each with its own `loading.tsx`, `error.tsx`, and URL handling (remember `default.tsx` to avoid 404s on hard reloads when a slot doesn’t match!). Combining a parallel `@modal` slot with an intercepting `(.)photo/[id]` route yields Instagram/Pinterest-style modals on soft click that gracefully render as full standalone pages on hard refresh or shared URL.',
              '**`params` and `searchParams` are async Promises (Next.js 15+)**: Awaiting `searchParams` at the top of a page marks the route dynamic. Pass un-awaited `params`/`searchParams` or keep dynamic reads inside `<Suspense>` so the outer shell remains prerenderable.',
            ],
            examples: [
              {
                title: 'Next.js Route Hierarchy: Mental Model of Generated Tree',
                language: 'tsx',
                code: `// Exact runtime nesting Next.js builds for one route segment:
<RootLayout>              {/* layout.tsx — persists across route changes */}
  <RouteTemplate>         {/* template.tsx — remounts on every navigation */}
    <ErrorBoundary fallback={<SegmentError />}> {/* error.tsx ('use client') */}
      <Suspense fallback={<SegmentLoading />}>  {/* loading.tsx */}
        <NotFoundBoundary fallback={<NotFound />}> {/* not-found.tsx */}
          <Page />        {/* page.tsx */}
        </NotFoundBoundary>
      </Suspense>
    </ErrorBoundary>
  </RouteTemplate>
</RootLayout>`,
                explanation:
                  'Visualizing the compiled tree makes boundary behavior obvious: why `error.tsx` can’t catch errors in `layout.tsx`, and why `loading.tsx` only activates for async work inside `page.tsx` (not `layout.tsx`).',
                walkthrough: [
                  'If `layout.tsx` awaits a slow 1s query, it blocks `loading.tsx` from even rendering—move slow personalized fetches into a child `<Suspense>` inside the layout.',
                  '`error.tsx` MUST be a `"use client"` component so it can receive the `reset()` recovery function and render interactive retry UI.',
                ],
              },
              {
                title: 'Parallel Slot Modal with Clean Hard-Reload Fallback (default.tsx)',
                language: 'tsx',
                code: `// app/gallery/layout.tsx
export default function GalleryLayout({
  children,
  modal, // Comes from app/gallery/@modal/
}: {
  children: React.ReactNode
  modal: React.ReactNode
}) {
  return (
    <div className="relative">
      {children}
      {modal}
    </div>
  )
}

// app/gallery/@modal/default.tsx
// REQUIRED so hard-reloading /gallery renders nothing instead of 404!
export default function DefaultModal() {
  return null
}

// app/gallery/@modal/(.)photo/[id]/page.tsx
// Intercepts soft navigation to /gallery/photo/[id] and displays overlay modal
export default async function PhotoModal({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <dialog open className="fixed inset-0 m-auto rounded-xl p-6 shadow-2xl">
      <p>Quick preview for photo {id}</p>
      <a href="/gallery">Close</a>
    </dialog>
  )
}`,
                explanation:
                  'Clicking a link to `/gallery/photo/7` opens the intercepted modal over the preserved gallery scroll position; pasting `/gallery/photo/7` into a new tab renders the full standalone `app/gallery/photo/[id]/page.tsx`.',
                walkthrough: [
                  'Without `@modal/default.tsx`, hard-refreshing any route where the `@modal` slot has no matching segment returns a 404.',
                  'To close the modal reliably, use `router.back()` inside a Client button (not `<Link href="/gallery">` which pushes another history entry).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Performing slow uncached auth/data awaits at the top of root layout.tsx',
                wrong: `export default async function RootLayout({ children }) {
  const analytics = await fetchSlowDashboardMetrics() // Blocks EVERY route & loading.tsx!
  return <html><body>{analytics}{children}</body></html>
}`,
                right: `// Keep RootLayout fast & non-blocking; push slow fetches into child <Suspense> boundaries`,
                why: 'A layout sits above `loading.tsx`. Any slow await in `layout.tsx` delays TTFB and hides loading skeletons across every nested route.',
              },
              {
                title: 'Treating layout.tsx as an authentication boundary',
                wrong: `// dashboard/layout.tsx checks session once and redirects, assuming child pages are safe`,
                right: `// Verify session inside a cached Data Access Layer (DAL) helper called by every page & action`,
                why: 'Layouts do not re-render on soft client navigation between sibling routes. If a session expires mid-session, sibling pages and Server Actions remain reachable unless they verify auth themselves.',
              },
            ],
            bestPractices: [
              'Wrap every dynamic per-request component (`cookies()`, `headers()`, live DB reads) in a tight `<Suspense>` boundary so static shells stay prerenderable under PPR.',
              'Put auth checks inside a centralized `server-only` Data Access Layer (DAL) wrapped in `React.cache()`, rather than relying on layouts or middleware alone.',
              'Always provide `default.tsx` for every parallel `@slot` segment to prevent surprising 404s on hard reloads.',
              'Remember `generateStaticParams` for high-traffic dynamic marketing/doc routes so pages prerender at build time instead of cold-starting lambdas.',
            ],
            realWorld: [
              'E-commerce product pages serve 90% of the page (photos, description, specs, layout) from a static edge shell in < 40ms TTFB while streaming live inventory, geo-pricing, and cart badge via PPR Suspense holes.',
              'Large SaaS platforms use nested layouts + `@modal` intercepting routes so clicking a notification or ticket opens an inspectable overlay with its own shareable permalink URL.',
            ],
            performance:
              'PPR drops TTFB from origin DB latency (200–800ms) to edge CDN latency (20–50ms) without sacrificing dynamic personalization. Conversely, over-splitting into 20 tiny nested Suspense boundaries creates distracting "popcorn loading" flashes—group related fast reads into coherent visual regions.',
            whenToUse: {
              use: [
                'Multi-section web apps needing persistent shared navigation chrome, streaming SSR, and mixed static + dynamic content.',
                'High-traffic SEO pages with small personalized islands (cart count, login avatar, regional prices).',
              ],
              avoid: [
                'Fully offline-capable, single-bundle client tools (e.g., local video editor, desktop-embedded webview) where a lightweight Vite SPA avoids unnecessary server complexity.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is Partial Prerendering (PPR), and how does it improve on pure SSR and pure SSG?',
                a: 'Pure SSG delivers instant CDN TTFB but cannot include per-request dynamic data without client-side fetch flashes. Pure SSR stays fresh but forces every user to wait on the slowest dynamic query before seeing the page shell. PPR prerenders the static layout/shell at build time into edge HTML and reserves holes at `<Suspense>` boundaries; at request time, the static shell flushes immediately and dynamic holes stream in parallel over the same HTTP response.',
              },
              {
                q: 'Why can’t error.tsx catch an exception thrown inside the sibling layout.tsx?',
                a: 'Next.js mounts `error.tsx` as an Error Boundary *inside* `layout.tsx` (wrapping `page.tsx` and nested segments). Because React Error Boundaries only catch errors from descendants below them, an error thrown in `layout.tsx` bubbles upward to the *parent* segment’s `error.tsx` (or `global-error.tsx` at the root).',
              },
              {
                q: 'Why is layout.tsx unsafe as your sole authentication check?',
                a: 'Layouts persist and do not re-render during client-side soft navigations between sibling routes. If a user’s session is revoked or you need per-route role checks, relying only on a parent layout leaves child Server Components and Server Actions exposed. Auth should always be enforced inside a shared Data Access Layer called by each route/action.',
              },
            ],
            insights: [
              'If you run `next build` and check route symbols (`○` Static vs `ƒ` Dynamic vs `◐` Partial Prerender), catching one stray `cookies()` call at the top of a shared component frequently turns 50 marketing pages from dynamic back to instant CDN static.',
              'Keep `<Suspense>` fallbacks dimensionally faithful to resolved content (`min-h-[...]`) so streaming chunks never trigger Cumulative Layout Shift (CLS).',
            ],
          },
          docs: [
            {
              label: 'Next.js: Layouts and Pages',
              url: 'https://nextjs.org/docs/app/getting-started/layouts-and-pages',
            },
            {
              label: 'Next.js: Partial Prerendering (PPR)',
              url: 'https://nextjs.org/docs/app/guides/caching',
            },
            {
              label: 'Next.js: Parallel & Intercepting Routes',
              url: 'https://nextjs.org/docs/app/building-your-application/routing/parallel-routes',
            },
          ],
        },
        {
          id: 'advanced-caching-signals',
          title: 'Caching Layers: cache(), cacheSignal() & Revalidation',
          level: 'Expert',
          readTime: '13 min',
          summary:
            'Coordinate all four caching layers cleanly—React per-request cache(), React 19.2 cacheSignal() cancellation, framework/data caches, and HTTP/CDN headers—without stale bugs or cross-user leaks.',
          prerequisites: ['nextjs-app-router', 'tanstack-query'],
          related: ['server-vs-client-components', 'security-production-debugging'],
          quick: {
            explanation:
              'Modern React apps sit on four distinct cache layers with completely different lifetimes: (1) **React `cache()`** (memoizes calls for a *single* server render request—zero cross-user leakage), (2) **React 19.2 `cacheSignal()`** (an `AbortSignal` that aborts when a cached render finishes, aborts, or fails, preventing zombie DB/API work), (3) **Framework / Data Cache** (cross-request shared cache invalidated via `revalidateTag` / `revalidatePath`), and (4) **HTTP / CDN / Browser Cache** (`Cache-Control`, `s-maxage`, `stale-while-revalidate`).',
            whatItMeans:
              'Use `cache()` to deduplicate identical DB queries across Server Components during *one* request. Use `cacheSignal()` inside `cache()` to cancel wasted upstream I/O if the render aborts. Use tagged data caches and CDN headers carefully—and *never* put user-private responses in a shared cross-request cache without scoping keys by tenant/user!',
            whyItExists:
              'In componentized Server Component trees, `Header`, `Sidebar`, `Page`, and `generateMetadata` all independently need `getCurrentUser()` or `getProject(id)`. Without `cache()`, one page load fires 4× duplicate DB queries.',
            whereUsed:
              'Data Access Layers (DAL) in RSC apps, high-throughput SSR backends preventing wasted work on aborted streams, and edge-cached content/API architectures.',
            example: {
              title: 'Request Memoization with cache() & React 19.2 cacheSignal()',
              language: 'ts',
              code: `import { cache, cacheSignal } from 'react'

// Deduplicated across ALL Server Components & generateMetadata in ONE request
export const getProjectById = cache(async (projectId: string) => {
  // React 19.2: aborts automatically when the cache lifetime ends (finish/abort/error)
  const signal = cacheSignal()

  const res = await fetch(\`https://internal-api.example.com/projects/\${projectId}\`, {
    signal: signal ?? undefined,
  })
  if (!res.ok) throw new Error(\`Failed loading project \${projectId}\`)
  return res.json() as Promise<{ id: string; name: string; orgId: string }>
})

// Caution: cache() uses Object.is on each argument!
// Passing an inline object { id: '1' } creates a new reference -> 0% cache hit rate!
// Prefer primitive arguments (strings, numbers, booleans).`,
              explanation:
                'Wrapping `getProjectById` in `cache()` guarantees one upstream request per render tree, while `cacheSignal()` lets Node/fetch tear down in-flight I/O immediately if the user disconnects or rendering aborts.',
            },
          },
          deep: {
            overview: [
              'Caching bugs are notoriously hard to diagnose because stale data can originate from any of five layers: browser HTTP cache, CDN/Edge (`s-maxage`), Next.js Full Route / Data Cache, React’s per-request `cache()`, or client-side TanStack Query / Router Cache. Staff engineers draw the explicit lifetime diagram first before reaching for a caching API.',
              '**React `cache(fn)`** solves *intra-request deduplication* cleanly for non-`fetch` sources like Prisma, Drizzle, Redis, or GraphQL SDKs (note: Next.js automatically memoizes identical `fetch` GET URLs during one render, whereas ORM queries require `cache()`). Critically, `cache()` lives strictly in AsyncLocalStorage scoped to the current Server Component render—it is automatically discarded once the response finishes, so it is safe for user-specific auth lookups (`getCurrentUser()`).',
              '**React 19.2 `cacheSignal()`** completes the lifecycle story. Before 19.2, if a user navigated away or a sibling component threw during streaming SSR, an in-flight `cache()`d upstream query kept running blindly to completion, burning DB connections and external API quota. Inside a `cache()`d function, `cacheSignal()` returns an `AbortSignal` that fires as soon as the cache lifetime ends (whether the render finished, aborted, or errored)—letting you forward it to `fetch`, Postgres drivers, or expensive streams.',
            ],
            internals: [
              '**`cache()` argument equality pitfall**: Internally, `cache()` builds a trie of `Map` / `WeakMap` nodes keyed by `Object.is` per argument. Primitive args (`id: string`, `limit: number`) match reliably; passing a fresh object literal `getUsers({ role: "admin" })` hits a *different* object reference on every call and defeats deduplication completely! Either flatten to primitive args or serialize carefully.',
              '**`cacheSignal()` returns `null` outside Server Component rendering**: Never assume it’s always defined—calling `cacheSignal()` outside a rendering context (like a cron job, route handler, or unit test without RSC render context) returns `null`, so always handle `signal ?? undefined`.',
              '**Cross-request cache isolation hazard**: Cross-request caches (Redis, Next.js `' + `'use cache'` + ' / `unstable_cache`, CDN `s-maxage`) are **shared across all users**. Caching a query that reads `cookies()` or omits `orgId`/`userId` from the cache key creates a catastrophic cross-tenant data leak! Remember: Next.js explicitly forbids calling `cookies()`/`headers()` *inside* `' + `'use cache'` + ' functions—read session first, then pass the primitive `userId`/`orgId` as an explicit argument so it automatically participates in the cache key.',
            ],
            examples: [
              {
                title: 'Centralized DAL Pattern: Auth + Request Memoization + Tagged Shared Cache',
                language: 'ts',
                code: `import 'server-only'
import { cache } from 'react'
import { revalidateTag } from 'next/cache'
import { cookies } from 'next/headers'

// Layer 1: Per-request memoized auth lookup (NEVER cross-request cached!)
export const getSession = cache(async () => {
  const token = (await cookies()).get('session')?.value
  if (!token) return null
  return verifyJwt(token) // Returns { userId, orgId, role }
})

// Layer 2: Public/tenant-scoped shared data with explicit tag invalidation
export async function getOrgPublicCatalog(orgId: string) {
  const res = await fetch(\`https://api.internal/orgs/\${orgId}/catalog\`, {
    next: {
      revalidate: 300, // 5-minute TTL fallback
      tags: [\`catalog:\${orgId}\`], // Surgical invalidation key
    },
  })
  if (!res.ok) throw new Error('Catalog fetch failed')
  return res.json()
}

// Mutation handler triggers instant cache bust for ONLY that org
export async function publishCatalogChanges(orgId: string) {
  const session = await getSession()
  if (!session || session.orgId !== orgId) throw new Error('Forbidden')

  await db.catalog.publish(orgId)
  revalidateTag(\`catalog:\${orgId}\`)
}`,
                explanation:
                  'Separates per-request private session memoization (`React.cache`) from tenant-scoped cross-request caching (`tags: ["catalog:" + orgId]`), ensuring both zero duplicate queries and zero cross-tenant leaks.',
                walkthrough: [
                  'Calling `getSession()` in Layout, Header, Page, and `generateMetadata` executes `verifyJwt` exactly *once* per request.',
                  '`catalog:${orgId}` guarantees editing Org A’s catalog never purges Org B’s warm cache.',
                  'Combining a TTL (`revalidate: 300`) with event-driven `revalidateTag` prevents permanent staleness if an external webhook misses an update.',
                ],
              },
              {
                title: 'Forwarding HTTP Cache-Control Headers Correctly on Route Handlers',
                language: 'ts',
                code: `// app/api/public/pricing/route.ts
export async function GET() {
  const plans = await db.plans.findMany({ where: { active: true } })

  return Response.json(plans, {
    headers: {
      // Browser caches 60s; CDN/Edge caches 5m and serves stale for 1h while revalidating
      'Cache-Control':
        'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
    },
  })
}

// app/api/me/invoices/route.ts
export async function GET() {
  const session = await getSession()
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const invoices = await db.invoices.findMany({ where: { userId: session.userId } })

  return Response.json(invoices, {
    headers: {
      // CRITICAL: 'private' prevents CDNs/shared proxies from caching User A's invoices!
      'Cache-Control': 'private, no-store',
    },
  })
}`,
                explanation:
                  'Understanding `public` + `s-maxage` + `stale-while-revalidate` vs `private, no-store` prevents both needless origin load and catastrophic CDN cross-user cache leaks.',
                walkthrough: [
                  '`s-maxage` specifically overrides `max-age` for shared caches (CDNs/proxies) while leaving browser `max-age` shorter.',
                  '`stale-while-revalidate` lets CDNs answer instantaneously with slightly stale JSON while refreshing in the background asynchronously.',
                  'Any authenticated endpoint returning user/tenant-specific JSON must emit `private, no-store` (plus `Vary: Cookie, Authorization` when caching per-variant intentionally).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Passing fresh object literals to React.cache()',
                wrong: `const getItems = cache(async (opts: { orgId: string; active: boolean }) => ...)
// Two components calling getItems({ orgId: 'a', active: true }) -> MISS! Different object references!`,
                right: `const getItems = cache(async (orgId: string, active: boolean) => ...)`,
                why: '`React.cache()` compares arguments using shallow `Object.is`. Inline object arguments create new references on every call, resulting in a 0% hit rate.',
              },
              {
                title: 'Using React.cache() expecting cross-request caching',
                wrong: `// Developer assumes getPricing() is cached globally for all users
export const getPricing = cache(async () => expensiveCmsQuery())`,
                right: `// Use Next.js Data Cache / 'use cache' / Redis / HTTP CDN headers for cross-request caching`,
                why: '`React.cache()` lives strictly for the lifetime of *one* server render pass. Every new HTTP request starts with an empty `cache()`.',
              },
              {
                title: 'Emitting Cache-Control: public on personalized endpoints',
                wrong: `return Response.json({ email: user.email }, {
  headers: { 'Cache-Control': 'public, s-maxage=60' }
})`,
                right: `return Response.json({ email: user.email }, {
  headers: { 'Cache-Control': 'private, no-store' }
})`,
                why: 'A shared CDN caches User A’s response and serves User A’s email address to User B for the next 60 seconds—one of the highest-severity web vulnerabilities in production.',
              },
            ],
            bestPractices: [
              'Keep a written cache matrix for your app listing every data type alongside its exact layer, TTL, invalidation trigger, and privacy scope (`public` vs `tenant` vs `user`).',
              'Use primitive arguments in `React.cache()` wrappers and forward `cacheSignal()` to upstream `fetch` / cancellable DB calls.',
              'Remember negative caching: in `cache()`, rejected promises are also cached for that render pass—don’t let one transient error stay sticky across siblings unless intentional.',
              'Prefer surgical `revalidateTag("entity:" + id)` over blunt `revalidatePath("/", "layout")` calls that trigger thundering-herd re-renders on every page.',
            ],
            realWorld: [
              'Multi-tenant SaaS dashboards call `getSession()` via `React.cache()` across 12 nested Server Components with only 1 JWT/Redis lookup per request, while caching public plan/feature metadata across all requests via CDN `s-maxage`.',
              'High-traffic streaming SSR pages wire React 19.2 `cacheSignal()` into expensive third-party search API calls so disconnected mobile users don’t exhaust downstream rate limits.',
            ],
            performance:
              'Request memoization (`cache()`) eliminates N+1 intra-request query duplication with near-zero memory overhead. Layered properly with `stale-while-revalidate` at the CDN edge, teams routinely drop origin DB load by 80–95% while keeping p99 TTFB under 50ms.',
            whenToUse: {
              use: [
                '`React.cache()`: deduplicating non-`fetch` DB/SDK queries across Server Components within one request.',
                '`cacheSignal()`: aborting slow/expensive upstream work automatically when rendering finishes, fails, or disconnects.',
                '`revalidateTag` / HTTP `s-maxage`: shared public or explicitly tenant-keyed data that changes infrequently.',
              ],
              avoid: [
                'Caching user-private data in CDNs or unscoped shared caches.',
                'Adding complex caching layers to low-traffic internal admin tools before profiling shows an actual bottleneck—premature caching multiplies invalidation bugs.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between React cache() and a framework data cache (like Next.js unstable_cache / "use cache" / Redis)?',
                a: '`React.cache()` is strictly **per-request** memoization scoped to one Server Component render tree; it is cleared once the response finishes, making it safe for user-specific auth lookups (`getSession`). A framework data cache or Redis persists **across multiple users and requests**, requiring explicit cache keys (including tenant/user scoping if private) and TTL/tag invalidation.',
              },
              {
                q: 'What problem does React 19.2’s cacheSignal() solve?',
                a: 'When a cached async function starts an upstream fetch or DB query during SSR/RSC rendering, the render can finish early (e.g., unused promise), abort (user disconnects), or error out. `cacheSignal()` returns an `AbortSignal` tied to the cache entry’s lifetime so downstream I/O can be cancelled immediately instead of leaking connections or burning API quota.',
              },
              {
                q: 'Why does calling cache(fn) with an options object fail to deduplicate across components?',
                a: 'React’s `cache()` uses shallow reference equality (`Object.is`) on each argument position. Two components passing `{ id: "42" }` supply two distinct object identities, causing a cache miss every time. Pass primitive arguments instead.',
              },
            ],
            insights: [
              'In production, "stale data" tickets almost always trace to forgetting which *layer* cached it—send an `X-Cache-Source` or Server-Timing header in staging so engineers can tell immediately whether a hit came from Browser, CDN, Next.js Data Cache, or Origin.',
              'Remember React’s Client Router Cache vs Server Data Cache in Next.js: calling `revalidateTag()` inside a Server Action invalidates *both* immediately, whereas updating DB state from an external webhook only invalidates the Server Cache until the client refreshes or navigates.',
            ],
          },
          docs: [
            {
              label: 'React Docs: cache()',
              url: 'https://react.dev/reference/react/cache',
            },
            {
              label: 'React Docs: cacheSignal() (19.2)',
              url: 'https://react.dev/reference/react/cacheSignal',
            },
            {
              label: 'Next.js: Caching & Revalidating',
              url: 'https://nextjs.org/docs/app/getting-started/caching-and-revalidating',
            },
          ],
        },
      ],
    },
    {
      id: 'scale-systems-security',
      title: 'Profiling, Scale, Design Systems & Security',
      summary:
        'Measure real bottlenecks with flamegraphs, hunt detached-DOM memory leaks, virtualize massive lists, architect accessible design systems, and harden React apps in production.',
      lessons: [
        {
          id: 'profiling-flamegraphs',
          title: 'Profiling & Flamegraphs',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Locate expensive commits with the React DevTools Profiler, interpret Flamegraph and Ranked charts, and use the <Profiler> API to monitor production regressions.',
          prerequisites: ['performance-fundamentals', 'render-commit-phases'],
          related: ['react-compiler', 'memory-leaks-debugging', 'core-web-vitals'],
          quick: {
            explanation:
              'Never optimize by intuition. Use React DevTools Profiler to record an interaction, inspect which components rendered during each commit, and fix the slowest bar first.',
            whatItMeans:
              'A Flamegraph shows every component rendered in a single commit as a horizontal bar whose width reflects self + child render time.',
            whyItExists:
              'Developers routinely memoize 0.05ms components while ignoring a 45ms parent tree re-render or a synchronous layout thrash.',
            whereUsed:
              'Investigating sluggish typing, slow tab switches, janky drag-and-drop interactions, and regression budgets in staging CI.',
            example: {
              title: 'Measure a subtree with <Profiler>',
              language: 'tsx',
              code: `import { Profiler, type ProfilerOnRenderCallback } from 'react';

const onRender: ProfilerOnRenderCallback = (
  id,
  phase,
  actualDuration,
  baseDuration,
) => {
  if (actualDuration > 16) {
    console.warn(\`[Slow commit] \${id} (\${phase}): \${actualDuration.toFixed(1)}ms (base \${baseDuration.toFixed(1)}ms)\`);
  }
};

export function Workspace() {
  return (
    <Profiler id="DataBoard" onRender={onRender}>
      <DataBoard />
    </Profiler>
  );
}`,
              explanation:
                'actualDuration measures the memoized render time for the commit; baseDuration estimates how long the subtree would take with zero memoization.',
            },
          },
          deep: {
            overview: [
              'React performance issues fall into three distinct categories: too many wasted renders (frequency), individually expensive render functions (CPU cost), or non-React browser bottlenecks such as synchronous layout recalculation, forced reflows, and huge paint layers. DevTools Profiler separates React render/commit cost from everything else, while the browser Performance tab reveals the full frame timeline.',
              'Always profile a **production** build (or React’s `profiling` bundle via `react-dom/profiling`). Development mode runs extra invariant checks, double-invokes components under StrictMode, and serializes rich warning stacks—easily distorting timings by 3× to 10× and hiding real bottlenecks behind dev overhead.',
              'Pair React profiling with **4× or 6× CPU throttling** in Chrome DevTools. A commit that finishes in 5ms on an M-series laptop takes 30ms on a mid-tier Android phone, blowing past the 16.6ms 60fps frame budget and hurting Interaction to Next Paint (INP).',
            ],
            internals: [
              'When the React DevTools hook (`__REACT_DEVTOOLS_GLOBAL_HOOK__`) is active in a profiling build, React stamps `actualStartTime`, `actualDuration`, `selfBaseDuration`, and `treeBaseDuration` onto each Fiber node during the render phase.',
              'Gray bars in the Flamegraph represent Fibers that did not render in that commit and were reused from the `current` tree (bailout). Yellow/orange bars took longer relative to siblings. Enabling "Record why each component rendered" captures shallow-diffed props, state queue updates, context changes, and hook indices—critical for pinpointing a single unstable prop reference.',
              'Remember that `<Profiler>` adds slight timing overhead per wrapped commit and is stripped in standard production builds unless you explicitly alias `react-dom/client` to `react-dom/profiling` in your bundler config.',
            ],
            examples: [
              {
                title: 'Compare Flamegraph vs Ranked chart workflow',
                language: 'text',
                code: `Commit #4 (28.4ms) — typing "a" into SearchBox
──────────────────────────────────────────────────────────
Flamegraph view (tree shape):
  App (28.4ms)                  [state #0 changed: query]
   ├─ Sidebar (0.2ms, gray)     [reused / bailed out]
   └─ ResultsPane (28.1ms)      [parent rendered]
       ├─ FilterBar (0.4ms)
       └─ ResultRow × 400 (26.9ms total)

Ranked view (sorted by self duration):
  1. MarkdownSnippet (0.31ms × 80 = 24.8ms)  ← real culprit
  2. DateBadge       (0.04ms × 80 =  3.2ms)
  3. FilterBar       (0.40ms ×  1 =  0.4ms)

Fix: Move search parsing out of render + wrap MarkdownSnippet
     or virtualize off-screen rows → Commit drops to 2.1ms.`,
                explanation:
                  'Flamegraphs show *why* a subtree ran; Ranked charts immediately expose the single leaf function burning CPU across many instances.',
                walkthrough: [
                  'Record only the slow gesture (start recording, type one character or click one tab, stop).',
                  'Inspect Commit Timeline bars at the top—ignore sub-4ms commits and click the tallest amber bar.',
                  'Read the "Why did this render?" badge to see whether state, props, hooks, or parent forced the render.',
                  'Switch to Ranked view to sort components by self render duration rather than subtree duration.',
                ],
              },
              {
                title: 'Vite alias for production profiling builds',
                language: 'ts',
                code: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isProfile = process.env.PROFILE === 'true';

export default defineConfig({
  plugins: [react()],
  resolve: isProfile
    ? {
        alias: {
          'react-dom/client': 'react-dom/profiling',
        },
      }
    : undefined,
  build: {
    sourcemap: isProfile ? true : 'hidden',
  },
});`,
                explanation:
                  'Using `react-dom/profiling` keeps production minification and strips StrictMode dev warnings while keeping Profiler timings intact.',
                walkthrough: [
                  'Guard the alias behind an env flag so regular users never ship the profiling bundle.',
                  'Generate source maps during profiling runs so stack traces and component names stay readable.',
                  'Run `PROFILE=true pnpm build && pnpm preview`, then reproduce the issue with React DevTools attached.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Profiling unminified dev builds',
                wrong: `// Running pnpm dev under StrictMode and adding memo() everywhere\nconst Row = memo(({ item }) => <tr>{item.name}</tr>);`,
                right: `// Profile pnpm preview with react-dom/profiling + 4x CPU throttle\n// Only optimize commits exceeding your frame/INP budget`,
                why: 'StrictMode double-renders and dev checks inflate timings massively and make cheap components look slow.',
              },
              {
                title: 'Confusing React render time with total frame time',
                why: 'A 3ms React commit can still freeze the screen for 180ms if a `useLayoutEffect` triggers forced reflow or CSS animates `box-shadow` across hundreds of rows. Always inspect Chrome’s Performance tab alongside React DevTools.',
              },
              {
                title: 'Optimizing the root instead of isolating fast-changing state',
                why: 'Wrapping every sibling in `memo` adds comparison overhead across the tree when simply pushing the volatile state down into a smaller leaf component removes the wasted renders entirely.',
              },
            ],
            bestPractices: [
              'Always record baseline numbers before changing code, then re-record the exact same gesture afterward.',
              'Capture the slowest user flows on throttled hardware (4× CPU slowdown) instead of desktop peak speed.',
              'Use `React.Component.displayName` (or named function declarations) so anonymous wrappers do not show up as `<Anonymous>` in flamegraphs.',
              'Enable "Highlight updates when components render" for a quick visual scan, then confirm actual durations in the Profiler.',
              'Log `<Profiler>` durations only for critical interactive shells and ship aggregate metrics, never raw per-keystroke payloads.',
            ],
            realWorld: [
              'Cutting keystroke latency in a spreadsheet or issue-tracker table from 45ms to 4ms by moving hover/selection state out of the grid root.',
              'Spotting a single context provider whose inline `value={{ user, theme }}` object re-rendered 120 chart cards on unrelated UI toggles.',
              'Verifying that enabling React Compiler reduced wasted commits on a complex settings drawer without regressions.',
            ],
            performance:
              'React’s `<Profiler>` callback runs synchronously during the commit phase. Keep its handler lightweight (check a threshold, push to a ring buffer) so measurement itself does not slow down the commit.',
            whenToUse: {
              use: [
                'Whenever INP, typing lag, or animation jank is reported by users or lab benchmarks.',
                'Before introducing manual memoization, virtualization, or a state library rewrite.',
                'To validate whether a refactor or React Compiler pass actually reduced commit cost.',
              ],
              avoid: [
                'Micro-optimizing sub-millisecond components with no user-visible latency.',
                'Shipping `react-dom/profiling` unconditionally to every end user.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between actualDuration and baseDuration in React’s Profiler?',
                a: '`actualDuration` is the real time spent rendering the component and its non-memoized descendants for the current commit. `baseDuration` is the estimated worst-case time to re-render the entire subtree without any memoization (`memo`, `useMemo`, or bailouts). A large gap means memoization is actively helping.',
              },
              {
                q: 'Why can a component appear in the Flamegraph even though none of its props changed?',
                a: 'A component re-renders by default whenever its parent re-renders unless wrapped in `memo` (or compiled by React Compiler). It can also re-render because of internal state updates or consuming a context whose value changed.',
              },
              {
                q: 'How do you investigate a UI freeze where React Profiler shows a fast 2ms commit?',
                a: 'Open the browser Performance panel and inspect the main thread flame chart for that frame. Look for long Style/Layout/Recalculate tasks (forced synchronous reflow), GC pauses, large image decodes, or heavy synchronous code inside event handlers or `useLayoutEffect`.',
              },
            ],
            insights: [
              'In DevTools, a gray "Did not render" bar is faster than any `memo` tweak—moving state down or passing JSX via `children` beats prop comparison overhead.',
              'Because concurrent transitions can split work across multiple frames, total work time may stay similar while max frame blocking drops dramatically—check the browser Performance tab for responsiveness wins.',
              'Track p75 commit durations alongside real-user INP; synthetic microbenchmarks rarely reflect real browser contention.',
            ],
          },
          docs: [
            {
              label: 'React Docs: <Profiler>',
              url: 'https://react.dev/reference/react/Profiler',
            },
            {
              label: 'React DevTools Profiler',
              url: 'https://react.dev/learn/react-developer-tools',
            },
          ],
        },
        {
          id: 'memory-leaks-debugging',
          title: 'Memory Leaks & Debugging',
          level: 'Expert',
          readTime: '13 min',
          summary:
            'Identify detached DOM nodes, uncleaned listeners, retained closures, and stale caches in long-lived React SPAs using Chrome Heap Snapshots.',
          prerequisites: ['use-effect', 'use-ref', 'fiber-architecture'],
          related: ['profiling-flamegraphs', 'safe-data-fetching', 'security-production-debugging'],
          quick: {
            explanation:
              'In long-lived React SPAs, memory leaks occur whenever something outside the component tree—a window listener, interval, observer, subscription, or global Map—holds a reference to an unmounted component’s closure or DOM node.',
            whatItMeans:
              'Garbage collection only frees objects unreachable from GC roots (window, active timers, live closures, DOM). A single forgotten listener pins an entire subtree in memory.',
            whyItExists:
              'Unlike traditional multi-page apps where every navigation wipes the JS heap, React SPAs stay alive for hours or days in a single tab.',
            whereUsed:
              'Real-time dashboards, editors, maps, video players, chat apps, and modal-heavy admin consoles.',
            example: {
              title: 'Clean up global listeners and timers in Effects',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react';

export function WindowWidthBadge() {
  const [width, setWidth] = useState(() => window.innerWidth);

  useEffect(() => {
    const controller = new AbortController();
    window.addEventListener(
      'resize',
      () => setWidth(window.innerWidth),
      { signal: controller.signal },
    );
    return () => controller.abort();
  }, []);

  return <span>{width}px</span>;
}`,
              explanation:
                'Passing an AbortSignal guarantees cleanup even when adding multiple event listeners—calling `controller.abort()` removes all of them at once.',
            },
          },
          deep: {
            overview: [
              'React’s garbage-collection story is clean when data lives inside component state: unmount a subtree and its Fibers, hooks, and DOM nodes become unreachable. Leaks sneak in across **boundaries**—whenever a component registers itself with a longer-lived object (`window`, `document`, WebSocket managers, `ResizeObserver`, global caches, or unresolved Promises retaining large payloads).',
              'One subtle React-specific leak is **closure retention across sibling hooks** (documented by Meta’s engineering team in the React repo). When two `useCallback` closures in the same component share a lexical scope, V8 compiles a single shared context object for captured variables. If a long-lived callback (e.g., passed to a subscription) keeps that shared context alive, a huge array captured only by a *different* callback in the same render can stay pinned in memory until the subscription releases.',
              'The gold-standard diagnostic workflow is the **Three-Snapshot technique** in Chrome DevTools → Memory: take Snapshot 1 after warm-up, perform a repeatable open→close or navigate-away→back cycle 3 times, force GC, take Snapshot 2, repeat 3 more times, force GC, take Snapshot 3, then inspect **Objects allocated between Snapshot 1 and 2** that survive into Snapshot 3.',
            ],
            internals: [
              'Fiber trees maintain a `current` and `workInProgress` pair (`alternate` pointers). While unmounted subtrees are detached from the root, a lingering reference to a single DOM node (e.g., stored in a module-level `WeakMap` alternative or global array) or a React state setter captured by an active timer prevents the entire parent Fiber chain and its `memoizedState` linked list from being collected.',
              'Detached DOM trees show up in Heap Snapshots under `Detached HTMLDivElement` (or `Detached Text`, etc.). Examining the **Retainers** pane from bottom to top traces the exact variable or event listener connecting that dead node back to a GC root.',
              'Notice that `AbortController` and `WeakMap`/`WeakSet` align naturally with GC lifetimes: a `WeakMap<Element, Metadata>` automatically drops entries once the DOM element is removed and unreachable, unlike a plain `Map`.',
            ],
            examples: [
              {
                title: 'Preventing closure scope bloat with focused state extraction',
                language: 'tsx',
                code: `import { useEffect, useState } from 'react';

function useLiveTick(onTick: (ts: number) => void) {
  useEffect(() => {
    const id = window.setInterval(() => onTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [onTick]);
}

// Keep heavy data inside a child or ref cleared on unmount
export function AnalyticsPanel({ rawDataset }: { rawDataset: number[] }) {
  const [lastUpdated, setLastUpdated] = useState(0);

  // Extract a tiny summary instead of retaining rawDataset in long-lived callbacks
  const pointCount = rawDataset.length;

  useEffect(() => {
    const id = window.setInterval(() => setLastUpdated(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section>
      <p>{pointCount.toLocaleString()} samples</p>
      <small>Updated at {lastUpdated}</small>
    </section>
  );
}`,
                explanation:
                  'Separating lightweight timer logic from large data buffers—and always clearing intervals in cleanup—ensures unmounted analytics panels release megabytes immediately.',
                walkthrough: [
                  'Never capture full arrays/objects inside `setInterval` or global subscriptions if only a derived primitive (`pointCount`) is needed.',
                  'Always return a teardown function clearing `setInterval`, `setTimeout`, `requestAnimationFrame`, `IntersectionObserver`, and WebSocket handlers.',
                  'Verify with React StrictMode double-mount in dev: if listener counts double after one mount, cleanup is missing.',
                ],
              },
              {
                title: 'Bounded LRU cache instead of an unbounded module Map',
                language: 'ts',
                code: `export function createBoundedCache<K, V>(maxEntries = 100) {
  const cache = new Map<K, V>();

  return {
    get(key: K): V | undefined {
      if (!cache.has(key)) return undefined;
      const value = cache.get(key)!;
      // Refresh recency
      cache.delete(key);
      cache.set(key, value);
      return value;
    },
    set(key: K, value: V) {
      if (cache.has(key)) cache.delete(key);
      cache.set(key, value);
      if (cache.size > maxEntries) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) cache.delete(oldestKey);
      }
    },
    clear() {
      cache.clear();
    },
  };
}`,
                explanation:
                  'Module-level `new Map()` caches grow forever in SPAs; bounding capacity (or using TanStack Query’s `gcTime`) keeps memory usage flat across hours of navigation.',
                walkthrough: [
                  'Map preserves insertion order, so deleting and re-setting moves a hit to the newest slot in O(1).',
                  'When `cache.size` exceeds `maxEntries`, evict the oldest key immediately.',
                  'Expose `clear()` so sign-out flows also wipe sensitive user data from memory.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Storing DOM references in a module-level array or Map',
                wrong: `const mountedCards = new Map<string, HTMLElement>();\n// Never deleted on unmount!`,
                right: `const cardMeta = new WeakMap<HTMLElement, { height: number }>();\n// Or remove the entry in the ref cleanup callback (React 19)`,
                why: 'A plain Map strongly references detached DOM nodes forever. React 19 supports returning a cleanup function directly from a ref callback.',
              },
              {
                title: 'Forgetting to disconnect ResizeObserver / MutationObserver',
                wrong: `useEffect(() => {\n  const obs = new ResizeObserver(handleResize);\n  obs.observe(el);\n}, []);`,
                right: `useEffect(() => {\n  const obs = new ResizeObserver(handleResize);\n  obs.observe(el);\n  return () => obs.disconnect();\n}, []);`,
                why: 'Active observers retain the observed DOM element and every closure referenced by the callback.',
              },
              {
                title: 'Leaving dev console.log(largeObj) in hot paths',
                why: 'In Chromium DevTools, logged objects are retained by the console buffer so you can expand them later—making normal components appear to leak when DevTools is open.',
              },
            ],
            bestPractices: [
              'Always pair every subscription, timer, observer, and event listener with a matching teardown function.',
              'Use React 19 ref cleanup callbacks (`return () => cleanup()`) when attaching imperative listeners to DOM nodes.',
              'Use `WeakMap` / `WeakSet` whenever metadata is keyed by object or DOM element identity.',
              'Bound every in-memory cache with a max entry count and TTL (and clear on logout).',
              'Run the Three-Snapshot Heap test before shipping major navigation, modal, or canvas features.',
            ],
            realWorld: [
              'Fixing a trading/monitoring dashboard whose tab grew from 120MB to 2.4GB overnight due to an uncancelled WebSocket buffer.',
              'Diagnosing retained chart instances when switching routes in a React SPA using D3/Chart.js without calling `chart.destroy()`.',
              'Tracking down leaked audio/video stream tracks by calling `track.stop()` on unmount.',
            ],
            performance:
              'Memory leaks degrade CPU performance too: as the heap balloons, V8 spends increasing time in major mark-sweep GC pauses (50–200ms freezes) that hit every user interaction.',
            whenToUse: {
              use: [
                'When tab memory climbs monotonically after repeating the same UI workflow.',
                'When integrating third-party imperative libraries (maps, charts, editors, WebGL).',
                'During pre-release audits of long-lived enterprise dashboards.',
              ],
              avoid: [
                'Assuming React leaks memory automatically on every re-render—always confirm monotonic post-GC growth with snapshots first.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is a Detached DOM Node, and why is it a classic leak symptom?',
                a: 'It is a DOM element removed from the document tree that still cannot be garbage collected because JavaScript holds a strong reference to it—often through an unremoved listener, observer, closure, or global cache. The element and its entire detached parent/child tree remain pinned in memory.',
              },
              {
                q: 'How can two unrelated useCallback hooks in the same component cause a memory leak?',
                a: 'JavaScript engines may allocate a single shared closure context for all nested functions created in the same scope. If one callback is retained long-term (say, registered on an event bus) and another callback in the same render captured a huge array, that shared context keeps the huge array alive.',
              },
              {
                q: 'Why does React StrictMode help catch memory leaks during development?',
                a: 'StrictMode intentionally mounts, runs Effects, runs cleanup, and re-mounts components. Missing cleanup immediately manifests as duplicate listeners, double network subscriptions, or doubled timers.',
              },
            ],
            insights: [
              'Always close DevTools Console or clear logs before measuring heap growth, since DevTools itself pins logged object references.',
              'In React 19, `ref={node => { /* setup */; return () => { /* teardown */; }; }}` eliminates boilerplate cleanup bugs when wiring imperative DOM libraries.',
              'If a leak only appears after 30 minutes of real use, add a synthetic Playwright stress test that opens/closes the target view 50 times and asserts heap delta stays bounded.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Synchronizing with Effects (Cleanup)',
              url: 'https://react.dev/learn/synchronizing-with-effects#step-3-add-cleanup-if-needed',
            },
            {
              label: 'Chrome DevTools: Fix Memory Problems',
              url: 'https://developer.chrome.com/docs/devtools/memory-problems',
            },
          ],
        },
        {
          id: 'virtualization-large-lists',
          title: 'Virtualization & Large Lists',
          level: 'Expert',
          readTime: '14 min',
          summary:
            'Render 100,000+ rows smoothly by windowing only visible items, handling dynamic row heights with overscan, and preserving keyboard and screen-reader accessibility.',
          prerequisites: ['lists-and-keys', 'use-ref', 'performance-fundamentals'],
          related: ['profiling-flamegraphs', 'use-transition', 'wcag-aria-focus'],
          quick: {
            explanation:
              'Virtualization (windowing) renders only the small slice of rows currently visible inside a scroll viewport—plus a few overscan buffer rows—while faking total scroll height with a spacer container.',
            whatItMeans:
              'Instead of creating 50,000 DOM nodes, the browser keeps roughly 25–40 live nodes and translates them vertically as the user scrolls.',
            whyItExists:
              'Beyond ~1,000–2,000 complex DOM rows, initial mount, style recalculation, layout, and memory usage explode even if React diffing itself is fast.',
            whereUsed:
              'Log viewers, spreadsheets, financial tickers, inbox lists, Slack-style chat histories, and file explorers.',
            example: {
              title: 'Core windowing math for fixed-height rows',
              language: 'tsx',
              code: `import { useState } from 'react';

const ROW_HEIGHT = 40;
const VIEWPORT_HEIGHT = 360;
const OVERSCAN = 4;

export function VirtualList({ items }: { items: string[] }) {
  const [scrollTop, setScrollTop] = useState(0);
  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const end = Math.min(
    items.length,
    Math.ceil((scrollTop + VIEWPORT_HEIGHT) / ROW_HEIGHT) + OVERSCAN,
  );

  return (
    <div
      style={{ height: VIEWPORT_HEIGHT, overflowY: 'auto' }}
      onScroll={e => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * ROW_HEIGHT, position: 'relative' }}>
        {items.slice(start, end).map((label, offset) => {
          const index = start + offset;
          return (
            <div
              key={index}
              style={{
                position: 'absolute',
                top: 0,
                transform: \`translateY(\${index * ROW_HEIGHT}px)\`,
                height: ROW_HEIGHT,
                width: '100%',
              }}
            >
              {label}
            </div>
          );
        })}
      </div>
    </div>
  );
}`,
              explanation:
                'Using `transform: translateY(...)` moves rows on the GPU compositor without triggering expensive layout reflows for every scroll tick.',
            },
          },
          deep: {
            overview: [
              'Rendering large collections hits **browser** limits long before JavaScript array iteration slows down. Each DOM node carries style, layout, paint, and accessibility-tree memory; 20,000 complex table rows with badges and buttons can allocate hundreds of thousands of DOM nodes, freezing the main thread for seconds and crashing mobile tabs.',
              'Virtualization solves this with a simple optical illusion: an outer scrollable container, an inner spacer element whose height equals the sum of all item heights, and a tiny windowed subset of positioned items rendered inside it. In production, reach for a mature headless library like `@tanstack/react-virtual` (rather than rolling your own) once you need variable row heights, smooth scroll-to-index, sticky headers, horizontal/grid virtualization, or dynamic measurements.',
              'However, virtualization is not free. It breaks native browser **Ctrl/Cmd+F** in-page search (because off-screen rows do not exist in the DOM), complicates keyboard focus restoration, and requires explicit ARIA attributes (`aria-rowcount`, `aria-rowindex`, `aria-setsize`, `aria-posinset`) so screen readers know the true size of the list.',
            ],
            internals: [
              'For **fixed heights**, finding `start` and `end` indices is O(1) integer division (`Math.floor(scrollTop / rowHeight)`). For **variable heights**, libraries maintain a Fenwick tree / prefix-sum array of measured row heights (initially populated with an `estimateSize()` fallback), allowing O(log n) binary search from `scrollTop` to row index.',
              'As unmounted rows enter the viewport, a `ResizeObserver` measures their true rendered height and updates the offset cache. When a row above the current scroll position changes height, the virtualizer adjusts `scrollTop` by the height delta to prevent jarring scroll jumps (scroll anchoring).',
              'Overscan (rendering 3–8 extra items above and below the viewport) prevents white flashes during fast wheel or momentum scrolling on touch devices where the compositor scrolls slightly ahead of main-thread JS frames.',
            ],
            examples: [
              {
                title: 'Dynamic-height list using @tanstack/react-virtual',
                language: 'tsx',
                code: `import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

export function MessageFeed({ messages }: { messages: { id: string; text: string }[] }) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 68,
    overscan: 6,
    getItemKey: index => messages[index].id,
  });

  return (
    <div
      ref={parentRef}
      role="list"
      aria-label="Conversation messages"
      className="h-[520px] overflow-y-auto border border-rule"
    >
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map(vItem => {
          const msg = messages[vItem.index];
          return (
            <div
              key={vItem.key}
              role="listitem"
              aria-setsize={messages.length}
              aria-posinset={vItem.index + 1}
              data-index={vItem.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: \`translateY(\${vItem.start}px)\`,
              }}
            >
              {msg.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}`,
                explanation:
                  'Passing `virtualizer.measureElement` as the row ref lets the virtualizer measure variable text wrapping automatically while preserving stable React keys via `getItemKey`.',
                walkthrough: [
                  '`getItemKey` maps virtual index to the message’s real ID so state inside a visible row does not shift when new messages prepend.',
                  '`aria-setsize` and `aria-posinset` inform assistive technologies of the true collection length and position.',
                  '`data-index` lets `measureElement` identify which row height just changed during ResizeObserver callbacks.',
                ],
              },
              {
                title: 'CSS content-visibility as a lighter native alternative',
                language: 'css',
                code: `.article-row {
  content-visibility: auto;
  contain-intrinsic-size: auto 72px;
}`,
                explanation:
                  'For medium lists (300–2,000 items), CSS `content-visibility: auto` skips layout and painting of off-screen DOM nodes while preserving native Ctrl+F search and browser accessibility.',
                walkthrough: [
                  '`content-visibility: auto` tells the browser to skip rendering work until a row approaches the viewport.',
                  '`contain-intrinsic-size: auto 72px` prevents scrollbar jumping by giving unrendered items a remembered/estimated height.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Animating top/left instead of transform: translateY',
                wrong: `style={{ position: 'absolute', top: index * ROW_HEIGHT }}`,
                right: `style={{ position: 'absolute', top: 0, transform: \`translateY(\${index * ROW_HEIGHT}px)\` }}`,
                why: 'Mutating `top` forces layout recalculation on every row moved during scroll; `translateY` runs on the compositor thread.',
              },
              {
                title: 'Reaching for virtualization when pagination fits better',
                why: 'For typical user tables (20–100 items per page), pagination preserves Ctrl+F, URL shareability, footer discoverability, and far simpler accessibility.',
              },
              {
                title: 'Using scroll index as the React key on mutable lists',
                why: 'If rows reorder, insert, or delete, `key={vItem.index}` recycles expanded/selected state onto the wrong records.',
              },
            ],
            bestPractices: [
              'Try pagination or CSS `content-visibility: auto` first for lists under ~1,000 lightweight items.',
              'Always provide an in-app search/filter box when virtualizing, since native browser Find only searches mounted nodes.',
              'Expose `aria-setsize`/`aria-posinset` (or `aria-rowcount`/`aria-rowindex` on grids) for screen-reader correctness.',
              'Note the CSS browser max-element-height limit (~16–33M pixels depending on engine)—use scaled virtual scroll offsets if you truly render millions of rows.',
              'Keep row components lightweight and memoized so scrolling at 60–120Hz does not allocate heavy objects per frame.',
            ],
            realWorld: [
              'Real-time server log tailers rendering 200,000 structured lines with instant filter matching.',
              'Multi-column data grids combining vertical row windowing with horizontal column windowing.',
              'Virtualized emoji pickers and command palettes holding thousands of searchable entries.',
            ],
            performance:
              'Keep `onScroll` handlers lean. Avoid storing unrelated app state in the scroll container so scrolling only re-renders the windowed slice—never the surrounding page shell.',
            whenToUse: {
              use: [
                'Lists exceeding ~1,000–2,000 visible/complex rows where pagination harms UX.',
                'Continuous timelines, logs, spreadsheets, and large searchable dropdowns.',
              ],
              avoid: [
                'SEO-critical content pages where crawlers and Ctrl+F need full DOM text.',
                'Short lists (under ~150 items) where virtualization adds focus, layout, and search complexity for zero visible gain.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the trade-offs of DOM virtualization compared to pagination?',
                a: 'Virtualization gives fluid continuous scrolling and low DOM memory for thousands of items, but breaks native browser Ctrl+F, complicates keyboard focus/tabbing, needs explicit ARIA sizing attributes, and requires handling variable-height measurement and scroll anchoring.',
              },
              {
                q: 'Why is overscan important in a virtualized list?',
                a: 'Modern browsers perform scrolling partly on a separate compositor thread. Rendering a few extra rows outside the visible viewport acts as a buffer so users do not see blank white gaps while JavaScript catches up during fast scrolling.',
              },
              {
                q: 'How do virtualizers handle items whose height is unknown before render?',
                a: 'They render using an `estimateSize()` guess, attach a `ResizeObserver` to mounted rows, update an internal offset/prefix-sum cache with measured heights, and compensate `scrollTop` if an item above the viewport changes height.',
              },
            ],
            insights: [
              'Watch out for CSS max height limits (~17.8M px in Firefox, ~33.5M px in Chrome) when multiplying `count * rowHeight` on million-row tables.',
              'Never forget Tab/Arrow key navigation: if the focused item scrolls out of the viewport and unmounts, focus silently jumps back to `document.body` unless your grid tracks active index and restores focus.',
              'Combining `content-visibility: auto` with `useTransition` filtering solves 80% of real-world list bottlenecks with a fraction of the complexity of full windowing.',
            ],
          },
          docs: [
            {
              label: 'TanStack Virtual Docs',
              url: 'https://tanstack.com/virtual/latest',
            },
            {
              label: 'web.dev: content-visibility',
              url: 'https://web.dev/articles/content-visibility',
            },
          ],
        },
        {
          id: 'design-systems-headless',
          title: 'Design Systems & Headless UI',
          level: 'Expert',
          readTime: '15 min',
          summary:
            'Architect scalable UI primitives combining headless behavior hooks, compound components, controlled/uncontrolled dual APIs, design tokens, and strict keyboard/ARIA contracts.',
          prerequisites: ['component-composition', 'reusable-ui-primitives', 'use-id-accessibility'],
          related: ['ts-generics-unions-polymorphic', 'wcag-aria-focus', 'component-libraries-npm'],
          quick: {
            explanation:
              'A modern React design system separates *behavior and accessibility* (headless primitives: keyboard navigation, focus traps, ARIA wiring, open/close state) from *visual styling* (tokens, themes, brand variants).',
            whatItMeans:
              'Compound components like `<Tabs><Tabs.List /><Tabs.Panel /></Tabs>` share implicit state via context while letting callers own layout, icons, and styling.',
            whyItExists:
              'Monolithic components with 30 boolean props (`hasIcon`, `leftBadge`, `isCompact`, `headerVariant`) inevitably collapse under product requirements.',
            whereUsed:
              'Radix UI, React Aria, Ariakit, Base UI, shadcn/ui, and internal multi-brand enterprise component libraries.',
            example: {
              title: 'Compound Tabs backed by Context and roving focus',
              language: 'tsx',
              code: `import { createContext, useContext, useId, useState, type ReactNode } from 'react';

const TabsCtx = createContext<{
  active: string;
  setActive: (v: string) => void;
  baseId: string;
} | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsCtx);
  if (!ctx) throw new Error('Tabs parts must be rendered inside <Tabs>');
  return ctx;
}

export function Tabs({ defaultValue, children }: { defaultValue: string; children: ReactNode }) {
  const [active, setActive] = useState(defaultValue);
  const baseId = useId();
  return <TabsCtx value={{ active, setActive, baseId }}>{children}</TabsCtx>;
}

Tabs.Trigger = function Trigger({ value, children }: { value: string; children: ReactNode }) {
  const { active, setActive, baseId } = useTabsContext();
  const selected = active === value;
  return (
    <button
      role="tab"
      type="button"
      id={\`\${baseId}-tab-\${value}\`}
      aria-selected={selected}
      aria-controls={\`\${baseId}-panel-\${value}\`}
      tabIndex={selected ? 0 : -1}
      onClick={() => setActive(value)}
    >
      {children}
    </button>
  );
};`,
              explanation:
                'Calling `useId()` once at the root links every tab trigger to its corresponding panel via deterministic `aria-controls` / `aria-labelledby` IDs.',
            },
          },
          deep: {
            overview: [
              'Building a design system is an API-design problem more than a CSS problem. The core challenge is delivering **accessibility and consistency by default** while giving product teams enough composition escape hatches that they never fork or hack around your components.',
              'Modern React libraries converge on a three-layer architecture: **Layer 1 (Tokens)** encodes semantic visual decisions (`--color-surface`, `--color-danger`, `--space-4`) rather than raw hex values. **Layer 2 (Headless Primitives)** implements WAI-ARIA state machines, roving tabindex, focus restoration, Escape/outside-click dismissal, and collision-aware popovers without prescribing CSS. **Layer 3 (Styled System)** wraps those primitives with your brand’s styling, sizes, and opinionated defaults.',
              'Every interactive primitive should also support **both controlled and uncontrolled modes** (`value` + `onValueChange`, plus `defaultValue`). That lets simple callers drop `<Dialog />` in with zero boilerplate while complex workflows synchronize open state with URL params or form validation.',
            ],
            internals: [
              'A production-grade `useControllableState` hook switches cleanly between reading the incoming `prop` (when `prop !== undefined`) and internal `useState(defaultProp)`—and warns in development if a component flips from uncontrolled to controlled mid-lifecycle, preventing mysterious desync bugs.',
              'Composition relies on **explicit slot/asChild patterns** or React 19 `ref` forwarding (no `forwardRef` wrapper needed in React 19). When merging a primitive’s event handler with a consumer’s `onClick`, always compose them (`composeEventHandlers`) so the consumer can opt out via `event.preventDefault()` without silently breaking internal focus/keyboard logic.',
              'Avoid deep boolean-prop matrices by embracing **inversion of control**: expose `data-state="open" | "closed"` and `data-disabled` attributes so CSS targets state cleanly without runtime class-concatenation fragility or leaked internal prop names.',
            ],
            examples: [
              {
                title: 'Dual controlled / uncontrolled state hook',
                language: 'ts',
                code: `import { useCallback, useRef, useState } from 'react';

interface Options<T> {
  prop?: T;
  defaultProp: T;
  onChange?: (value: T) => void;
}

export function useControllableState<T>({ prop, defaultProp, onChange }: Options<T>) {
  const [uncontrolled, setUncontrolled] = useState<T>(defaultProp);
  const isControlled = prop !== undefined;
  const value = isControlled ? prop : uncontrolled;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === 'function' ? (next as (prev: T) => T)(value) : next;
      if (!Object.is(resolved, value)) {
        if (!isControlled) setUncontrolled(resolved);
        onChangeRef.current?.(resolved);
      }
    },
    [isControlled, value],
  );

  return [value, setValue] as const;
}`,
                explanation:
                  'Consumers can treat any primitive as self-contained via `defaultProp` or take full external control via `prop` + `onChange`—the exact contract used across Radix and React Aria.',
                walkthrough: [
                  '`isControlled` is derived cleanly from `prop !== undefined`.',
                  '`Object.is` guards against redundant `onChange` calls when the resolved value has not changed.',
                  'Calling `onChange` in both modes lets uncontrolled components still notify analytics or parent listeners.',
                ],
              },
              {
                title: 'Composing event handlers safely',
                language: 'ts',
                code: `export function composeEventHandlers<E extends { defaultPrevented: boolean }>(
  original?: (event: E) => void,
  ours?: (event: E) => void,
  { checkDefaultPrevented = true } = {},
) {
  return function handleEvent(event: E) {
    original?.(event);
    if (!checkDefaultPrevented || !event.defaultPrevented) {
      ours?.(event);
    }
  };
}`,
                explanation:
                  'Guarantees consumer `onClick` / `onKeyDown` handlers always run and can cancel default primitive behavior using standard DOM `event.preventDefault()`.',
                walkthrough: [
                  'Invoke the consumer handler first so it sees the unmodified event.',
                  'Respect `event.defaultPrevented` so consumers can prevent closing a dialog when unsaved edits exist.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Designing mega-components with endless configuration props',
                wrong: `<Card title="Plan" subtitle="Pro" icon={Star} footerAction={...} hideDivider isDense />`,
                right: `<Card>\n  <Card.Header><Icon /><Card.Title>Plan</Card.Title></Card.Header>\n  <Card.Body>...</Card.Body>\n  <Card.Footer><Button>Upgrade</Button></Card.Footer>\n</Card>`,
                why: 'Compound APIs scale cleanly to unforeseen layouts without breaking changes or conditional render spaghetti.',
              },
              {
                title: 'Overwriting consumer props when spreading',
                why: 'Putting `onClick={internalToggle}` *after* `{...props}` silently drops the caller’s `onClick`. Always compose event handlers and merge `className` and `ref`.',
              },
              {
                title: 'Building complex widgets (Combobox, Menu, Dialog) from scratch without checking APG',
                why: 'Hand-rolled menus routinely break roving focus, typeahead, screen-reader announcement, or scroll locking on iOS Safari. Follow the WAI-ARIA Authoring Practices Guide or build on audited headless primitives.',
              },
            ],
            bestPractices: [
              'Publish semantic design tokens (`surface`, `ink`, `accent`, `danger`) rather than palette names (`red-600`).',
              'Forward `ref` as a standard prop (React 19) and spread remaining DOM props onto the underlying semantic element.',
              'Expose `data-state`, `data-orientation`, and `data-disabled` hooks for clean CSS styling and animations.',
              'Keep Server Component compatibility in mind: put `"use client"` only on interactive leaves, not pure layout components like `<Card>` or `<Stack>`.',
              'Document every primitive’s keyboard map and controlled/uncontrolled API contract with runnable examples.',
            ],
            realWorld: [
              'Multi-brand enterprises sharing one accessible headless core across three visually distinct consumer products.',
              'Incremental UI migrations where legacy Bootstrap and modern Tailwind apps share identical Dialog and Combobox behavior.',
              'Open-source copy-paste component collections (like shadcn/ui) that wrap headless behavior with project-owned styling.',
            ],
            performance:
              'Avoid placing unrelated state in a single giant design-system context; split high-frequency state (e.g., active/highlighted option) from stable config/IDs so hovering rows does not re-render every static trigger.',
            whenToUse: {
              use: [
                'When multiple features or teams share UI patterns requiring consistent keyboard and accessibility behavior.',
                'When product requirements frequently customize markup/layout while keeping identical interaction rules.',
              ],
              avoid: [
                'Prematurely abstracting a one-off screen before three real product surfaces share the pattern.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why do modern React design systems prefer headless primitives + compound components over configurable mega-components?',
                a: 'Headless primitives isolate hard interaction and accessibility state machines (focus management, ARIA, dismissal) without locking consumers into one visual design. Compound components replace brittle boolean-prop matrices with composable JSX structure.',
              },
              {
                q: 'What is the controlled vs uncontrolled dual-API pattern?',
                a: 'A component supports optional `value`/`onChange` props (controlled by parent) alongside `defaultValue` (managed internally). It derives `isControlled = value !== undefined` and fires `onChange` in both modes so callers pick the exact ownership level they need.',
              },
              {
                q: 'Why do headless libraries expose data-state attributes instead of forcing JS style props?',
                a: 'Attributes like `data-state="open"` let any styling solution (plain CSS, CSS Modules, Tailwind, Panda) target state transitions cleanly, support CSS `@keyframes` exit animations, and avoid polluting runtime bundles with CSS-in-JS engines.',
              },
            ],
            insights: [
              'Great component APIs make the accessible path the shortest path—e.g., requiring a `Dialog.Title` (or warning in dev when omitted) so modals are always labeled.',
              'Remember: copying an accessible headless primitive’s source into your repo is a valid strategy when full styling ownership matters more than automated npm upgrades.',
              'Test primitives using real keyboard sequences (`Tab`, `ArrowDown`, `Home`, `End`, `Escape`) and verify focus returns to the trigger upon closing.',
            ],
          },
          docs: [
            {
              label: 'WAI-ARIA Authoring Practices Guide',
              url: 'https://www.w3.org/WAI/ARIA/apg/',
            },
            {
              label: 'React Docs: Scaling Up with Reducer and Context',
              url: 'https://react.dev/learn/scaling-up-with-reducer-and-context',
            },
            {
              label: 'Radix Primitives Introduction',
              url: 'https://www.radix-ui.com/primitives/docs/overview/introduction',
            },
          ],
        },
        {
          id: 'security-production-debugging',
          title: 'Security & Production Debugging',
          level: 'Expert',
          readTime: '15 min',
          summary:
            'Harden React apps against XSS, unsafe URLs, CSRF, prototype/data leaks, and unprotected Server Actions—and debug minified production failures with source maps.',
          prerequisites: ['auth-vs-authz', 'server-actions', 'env-config-boundaries'],
          related: ['monitoring-observability', 'error-boundaries', 'memory-leaks-debugging'],
          quick: {
            explanation:
              'React automatically escapes text rendered in JSX, eliminating basic HTML injection—but it does NOT protect against `javascript:` URLs, `dangerouslySetInnerHTML`, exposed client secrets, or missing server-side authorization in API routes and Server Actions.',
            whatItMeans:
              'Security in React means treating all browser code and client inputs as untrusted, sanitizing HTML/URLs at the sink, applying strict CSP headers, and enforcing authz on the server.',
            whyItExists:
              'A single XSS payload steals session tokens or acts as the signed-in user; a single unauthenticated Server Action opens a public database write endpoint.',
            whereUsed:
              'Rich-text renderers, user profile links, markdown previews, SSR initial state injection, multi-tenant APIs, and production incident triage.',
            example: {
              title: 'Validate dynamic URLs before passing to href',
              language: 'ts',
              code: `export function safeExternalHref(raw: string): string | null {
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

// Usage:
// const href = safeExternalHref(user.website);
// {href ? <a href={href} rel="noopener noreferrer">{user.website}</a> : null}`,
              explanation:
                'React escapes text nodes, not executable link schemes. Allow-listing `https:` and `http:` blocks `javascript:alert(1)` and `data:` XSS vectors.',
            },
          },
          deep: {
            overview: [
              'Many engineers falsely assume React makes web apps "immune to XSS." In reality, React only auto-escapes string interpolation inside JSX text children and standard attributes. Major attack surfaces remain wide open: `dangerouslySetInnerHTML`, untrusted `href`/`src` URLs (`javascript:`, `data:text/html`), naive SSR JSON serialization inside `<script>` tags (`</script><script>...`), and third-party scripts/packages.',
              'With **React Server Components and Server Actions**, security shifted back across the network boundary. Every `"use server"` function compiles to a publicly reachable HTTP POST endpoint—even if the UI button calling it is hidden behind a role check. Always validate **authentication, authorization, and input schemas** inside every Server Action and route handler, and never pass full ORM user objects (password hashes, tokens) from Server Components to Client Components.',
              'For **production debugging**, combine hidden source maps uploaded privately to your error tracker (Sentry, Datadog, Rollbar), structured breadcrumbs, React Error Boundaries capturing `componentStack`, and correlation IDs (`x-request-id`) linking browser failures to server logs.',
            ],
            internals: [
              'React’s internal `$$typeof: Symbol.for("react.transitional.element")` tag (React 19; previously `react.element`) defends against JSON-injection XSS: if a buggy API returns a raw object shaped like `{ type: "script", props: ... }`, React refuses to render it because `Symbol` values cannot survive `JSON.parse()`.',
              'When using SSR to hydrate initial state via `window.__INITIAL_STATE__ = ...`, `JSON.stringify(data)` does **not** escape `<` characters. An attacker-controlled string containing `</script><script>evil()</script>` breaks out of the script tag immediately. Always escape `<` as `\\u003c` (or use a library like `serialize-javascript`).',
              'A strong **Content Security Policy (CSP)** with cryptographic per-request nonces (`script-src \'nonce-...\' \'strict-dynamic\'`) acts as defense-in-depth, blocking injected inline scripts even if a sanitization bug slips through.',
            ],
            examples: [
              {
                title: 'Sanitize untrusted HTML with DOMPurify',
                language: 'tsx',
                code: `import DOMPurify from 'dompurify';

export function SafeRichText({ html }: { html: string }) {
  const sanitized = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'b', 'i', 'em', 'strong', 'a', 'ul', 'ol', 'li', 'code'],
    ALLOWED_ATTR: ['href', 'rel', 'target'],
  });

  return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
}`,
                explanation:
                  'Never pass raw user or CMS HTML straight to `dangerouslySetInnerHTML`. Allow-list strictly required tags and attributes via a battle-tested parser.',
                walkthrough: [
                  'DOMPurify parses HTML using the browser’s real parser and strips `<script>`, inline handlers (`onerror`, `onload`), and `javascript:` URIs.',
                  'Keep `ALLOWED_TAGS` and `ALLOWED_ATTR` minimal—avoid `style`, `svg`, or `iframe` unless explicitly sandboxed.',
                  'If rendering SSR HTML on the server, run DOMPurify with JSDOM or sanitize once at write/ingest time on the backend.',
                ],
              },
              {
                title: 'Hardened Server Action with authz + schema validation',
                language: 'ts',
                code: `'use server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth';
import { db } from '@/lib/db';

const DeleteInput = z.object({ projectId: z.string().uuid() });

export async function deleteProjectAction(rawInput: unknown) {
  const session = await requireSession(); // 1. Authentication
  const parsed = DeleteInput.safeParse(rawInput); // 2. Input validation
  if (!parsed.success) {
    return { ok: false as const, error: 'Invalid project ID' };
  }

  // 3. Authorization + atomic ownership scope
  const deleted = await db.project.deleteMany({
    where: { id: parsed.data.projectId, orgId: session.orgId },
  });

  if (deleted.count === 0) {
    return { ok: false as const, error: 'Not found or forbidden' };
  }
  return { ok: true as const };
}`,
                explanation:
                  'Treat every `"use server"` export like a public REST endpoint: authenticate, validate runtime input, and scope database mutations to the caller’s authorized tenant.',
                walkthrough: [
                  'Never rely on TypeScript types for security—attackers send arbitrary JSON directly over HTTP.',
                  'Combine ownership checks (`orgId: session.orgId`) inside the DB query to eliminate TOCTOU race conditions.',
                  'Return clean discriminated errors instead of leaking raw SQL or stack traces to the client.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Trusting client-side props or hidden buttons for security',
                wrong: `{user.role === 'admin' && <button onClick={deleteAll}>Delete All</button>}`,
                right: `// Keep UI gating for UX, AND enforce role checks on the server\n// inside every API handler and Server Action.`,
                why: 'Any user can inspect the bundle, invoke the HTTP endpoint with curl, or spoof React props in DevTools.',
              },
              {
                title: 'Uploading public source maps to your production CDN',
                why: 'Public `.map` files expose original source code, internal routes, and comments. Use `build.sourcemap: "hidden"` in Vite, upload maps to your error tracker during CI, and keep them off the public server.',
              },
              {
                title: 'Leaking sensitive DB fields across the RSC boundary',
                why: 'Passing a full Prisma/Drizzle user object into a Client Component serializes every column (even unrendered ones like `stripeCustomerId` or `passwordHash`) directly into the HTML payload.',
              },
            ],
            bestPractices: [
              'Allow-list `http:` and `https:` protocols for any user-supplied `href` or `src` attribute.',
              'Escape `<` as `\\u003c` whenever embedding JSON inside SSR `<script>` tags.',
              'Set strict HTTP security headers: CSP (with nonces), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Strict-Transport-Security`.',
              'Use `HttpOnly`, `Secure`, `SameSite=Lax` cookies for sessions instead of storing bearer JWTs in `localStorage`.',
              'Generate hidden source maps tagged by Git SHA so production stack traces map accurately without exposing source publicly.',
            ],
            realWorld: [
              'Blocking stored XSS in a customer-support comment widget via DOMPurify + strict CSP reporting.',
              'Preventing unauthorized invoice deletion by scoping every Server Action mutation by `tenantId` from the verified session.',
              'Tracing a production-only crash affecting 0.3% of Safari users using Error Boundary `componentStack` + release-tagged source maps.',
            ],
            performance:
              'Security checks like URL parsing, Zod validation, and DOMPurify sanitization take microseconds per item—memoize heavy HTML sanitization results if rendering hundreds of rich-text cards in a feed.',
            whenToUse: {
              use: [
                'On every production app handling user input, auth sessions, external links, or multi-tenant data.',
                'Whenever wiring CI/CD builds to error monitoring and Server Action endpoints.',
              ],
              avoid: [
                'Never skip server-side validation or URL checks "because it is an internal tool."',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React’s automatic escaping not prevent all XSS attacks?',
                a: 'React escapes JSX text nodes, not executable URI schemes (`javascript:` in `href`), raw HTML sinks (`dangerouslySetInnerHTML`), unescaped SSR JSON inside `<script>` tags, or compromised third-party scripts.',
              },
              {
                q: 'How does React’s $$typeof Symbol protect against JSON-injection attacks?',
                a: 'React requires every element object to carry a `Symbol` property (`Symbol.for("react.transitional.element")` in React 19). Because JSON cannot represent Symbols, an attacker-controlled API response parsed with `JSON.parse()` can never masquerade as a trusted React element tree.',
              },
              {
                q: 'What is the #1 security mistake teams make when adopting React Server Actions?',
                a: 'Assuming Server Actions are private internal RPC calls. Every `"use server"` export is an addressable HTTP POST endpoint and must independently verify authentication, authorization, and runtime input validation (e.g., Zod), returning only minimal DTOs.',
              },
            ],
            insights: [
              'Deploy CSP in `Content-Security-Policy-Report-Only` mode first to catch legitimate third-party scripts before enforcing hard blocks.',
              'Use Data Transfer Objects (DTOs) or React’s experimental `taintObjectReference` / `taintUniqueValue` concepts to make accidental secret serialization across the RSC boundary impossible.',
              'During a prod outage, correlate three signals simultaneously: release SHA, Sentry de-minified component stack, and backend `x-request-id`.',
            ],
          },
          docs: [
            {
              label: 'OWASP Cross-Site Scripting Prevention',
              url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
            },
            {
              label: 'React Docs: Server Functions Security',
              url: 'https://react.dev/reference/rsc/server-functions',
            },
            {
              label: 'MDN: Content Security Policy (CSP)',
              url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP',
            },
          ],
        },
      ],
    },
  ],
}
