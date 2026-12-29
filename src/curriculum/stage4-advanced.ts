import type { Stage } from './types'

export const stage4: Stage = {
  id: 'advanced-react',
  name: 'Advanced React',
  shortName: 'Advanced',
  kanji: '極',
  beltName: 'Indigo',
  beltColor: '#40576f',
  intro:
    'Look inside Fiber, reconciliation, concurrent rendering, memoization, the React Compiler, and streaming SSR.',
  levelLabel: 'Level 04 · Advanced',
  topics: [
    {
      id: 'internals-engine',
      title: 'Internals & Rendering Engine',
      summary:
        'Understand React elements, the O(n) reconciliation heuristic, Fiber double buffering, and the exact phases separating render from commit.',
      lessons: [
        {
          id: 'virtual-dom-elements',
          title: 'React Elements & the Virtual DOM',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Inspect what JSX actually produces—lightweight immutable element descriptors tagged with React 19’s transitional symbol—and clarify what "Virtual DOM" truly means.',
          prerequisites: ['jsx-compilation', 'pure-rendering-basics'],
          related: ['reconciliation-diffing', 'fiber-architecture', 'security-production-debugging'],
          quick: {
            explanation:
              'A React element is a plain, immutable JavaScript object describing *what* you want on screen—not a real DOM node and not a running component instance.',
            whatItMeans:
              'Every JSX tag compiles to a `jsx()` call returning `{ $$typeof, type, key, ref, props }` (in React 19, `ref` lives inside `props`).',
            whyItExists:
              'Creating plain JS objects is orders of magnitude cheaper than mutating live DOM nodes, letting React compute the minimal update plan before touching the browser.',
            whereUsed:
              'Every single component render across React DOM, React Native, React Three Fiber, and Server Components.',
            example: {
              title: 'Inspecting a React 19 element object',
              language: 'tsx',
              code: `const heading = <h1 className="title">Hello</h1>;

// Compiled roughly to:
// {
//   $$typeof: Symbol.for('react.transitional.element'),
//   type: 'h1',
//   key: null,
//   props: { className: 'title', children: 'Hello' },
// }
console.log(heading.type, heading.props.children);`,
              explanation:
                'React elements are cheap declarative blueprints. Changing UI means producing a new element object—never mutating an existing one.',
            },
          },
          deep: {
            overview: [
              'The phrase "Virtual DOM" is often misunderstood as a full mirror copy of the browser DOM tree sitting in memory that React blindly diffs from scratch. In modern React, the term refers loosely to two distinct structures: **React Elements** (ephemeral immutable descriptions returned from render functions) and **Fiber Nodes** (persistent internal tree nodes holding state, hooks, effects, and host DOM references).',
              'React 19 updated the element tag symbol from `Symbol.for("react.element")` to `Symbol.for("react.transitional.element")` and moved `ref` directly into `props` instead of keeping it as a special top-level field outside `props`. It also freezes element objects and `props` in development mode to catch accidental mutation early.',
              'Understanding that elements are **plain values** explains one of React’s strongest optimizations: if a parent passes the *exact same* element object reference (`children`) across re-renders, React sees `oldProps.children === newProps.children` and skips re-rendering that entire child subtree automatically.',
            ],
            internals: [
              'The `$$typeof` property exists specifically as an XSS defense. Because `JSON.parse()` cannot deserialize JavaScript `Symbol` values, an attacker-controlled API response returning `{ type: "script", props: { children: "..." } }` cannot spoof a valid React element even if passed directly into JSX.',
              'Host elements (`type: "div"`) instruct the renderer (`react-dom`, `react-native`) to create/update platform primitives. Composite elements (`type: UserCard`) tell React to invoke `UserCard(props)` and reconcile whatever element subtree it returns. Special built-ins (`Fragment`, `Suspense`, `Activity`, `Memo`, `Context`) use internal Symbol `type` values.',
              'React reconciles *against* the existing Fiber tree rather than comparing two giant snapshots of real DOM nodes, which keeps memory pressure far smaller than a naive dual-DOM clone.',
            ],
            examples: [
              {
                title: 'Element reference reuse skips child renders automatically',
                language: 'tsx',
                code: `import { useState, type ReactNode } from 'react';

function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(o => !o)}>
        {open ? 'Hide' : 'Show'} panel
      </button>
      {open && <aside>Details</aside>}
      {children}
    </div>
  );
}

// HeavyReport's element object is created in App, NOT Shell.
// Toggling open re-renders Shell while reusing the exact same children element!
export function App() {
  return (
    <Shell>
      <HeavyReport />
    </Shell>
  );
}`,
                explanation:
                  'Because `<HeavyReport />` is created inside `App`, toggling state inside `Shell` hands React the exact same element object reference, triggering a bailout.',
                walkthrough: [
                  'JSX expressions evaluate wherever they are *written*, not where they are rendered.',
                  'When `Shell` re-renders, `props.children` is strictly equal (`===`) to the previous render’s element.',
                  'React skips calling `HeavyReport` without needing `React.memo`.',
                ],
              },
              {
                title: 'Cloning elements safely vs avoiding cloneElement',
                language: 'tsx',
                code: `import { isValidElement } from 'react';

function inspectNode(node: unknown) {
  if (isValidElement<{ children?: unknown }>(node)) {
    return { type: node.type, key: node.key, hasChildren: Boolean(node.props.children) };
  }
  return null;
}`,
                explanation:
                  'Use `isValidElement` to narrow unknown values before reading `.type` or `.props`. Prefer Context or render props over `cloneElement` for passing data to children.',
                walkthrough: [
                  '`isValidElement` checks the internal `$$typeof` tag at runtime.',
                  'Elements are immutable—never mutate `node.props` directly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Mutating element props directly',
                wrong: `const el = <Card title="Old" />;\nel.props.title = "New";`,
                right: `const el = <Card title="New" />;`,
                why: 'Elements are immutable snapshots; mutating them throws in StrictMode/dev and silently breaks reconciliation assumptions.',
              },
              {
                title: 'Assuming Virtual DOM is always faster than vanilla DOM',
                why: 'A direct text update can be cheaper for one known node. Compare complete interactions when several views depend on the same state; the cost includes maintaining their consistency.',
              },
            ],
            bestPractices: [
              'Think of JSX return values as cheap immutable descriptions, not live DOM instances.',
              'Lift static or expensive child JSX into `children` props above frequently changing state.',
              'Avoid legacy `React.cloneElement` in new code—prefer Context, compound components, or explicit render functions.',
              'Remember React elements can target *any* renderer (DOM, canvas, PDF, terminal, native views).',
            ],
            realWorld: [
              'Preventing expensive dashboard charts from re-rendering when a layout drawer opens by composing charts as `children`.',
              'Authoring custom React reconcilers (e.g., React Three Fiber, Ink CLI) that translate element descriptors into WebGL scenes or terminal text.',
            ],
            performance:
              'Element creation allocates tiny short-lived objects collected cheaply in V8’s young generation (Scavenger). The real cost comes from running expensive logic inside component functions or committing large DOM mutations.',
            whenToUse: {
              use: [
                'Reasoning about why a subtree did or did not re-render.',
                'Explaining React’s element vs Fiber vs DOM separation accurately.',
              ],
              avoid: [
                'Do not manually call `createElement` when JSX handles it cleanly via the automatic runtime.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between a React Element, a Component, and a Fiber node?',
                a: 'A Component is the function (blueprint) returning UI. A React Element is the immutable plain object (`{ $$typeof, type, key, props }`) returned by calling JSX. A Fiber node is React’s persistent internal mutable object tracking state, hooks, effects, priority lanes, and host DOM references across renders.',
              },
              {
                q: 'Why does React attach a Symbol (`$$typeof`) to every element object?',
                a: 'To prevent JSON-injection XSS attacks: `JSON.parse()` cannot construct Symbols, so untrusted JSON objects cannot impersonate React elements.',
              },
              {
                q: 'Why does passing `<Expensive />` via `children` prevent unnecessary re-renders?',
                a: 'The element object is created in the outer parent, not the state-updating wrapper. When the wrapper updates, React compares the old and new `children` element references with `===`, sees they match, and bails out of rendering `<Expensive />`.',
              },
            ],
            insights: [
              'React 19’s move from `react.element` to `react.transitional.element` reflects the unified architecture bridging Server Components, transitions, and `ref`-as-prop.',
              'In dev mode, React deeply freezes returned elements and props (`Object.freeze`)—never try to patch around a frozen-object TypeError; create a new object or element instead.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Rendering Elements',
              url: 'https://react.dev/learn/render-and-commit',
            },
            {
              label: 'React 19 Release Notes',
              url: 'https://react.dev/blog/2024/12/05/react-19',
            },
          ],
        },
        {
          id: 'reconciliation-diffing',
          title: 'Reconciliation & Diffing Algorithm',
          level: 'Advanced',
          readTime: '13 min',
          summary:
            'Learn how React’s O(n) tree diffing heuristics compare element types and keys to decide whether to update, reuse, or remount subtrees.',
          prerequisites: ['virtual-dom-elements', 'lists-and-keys', 'preserving-resetting-state'],
          related: ['fiber-architecture', 'render-commit-phases', 'react-memo'],
          quick: {
            explanation:
              'Reconciliation is the algorithm React uses to match newly rendered elements against the previous Fiber tree so it updates only what actually changed in the DOM.',
            whatItMeans:
              'Instead of solving general tree diffing in O(n³), React uses two fast O(n) heuristics: different element `type` destroys and rebuilds the subtree; matching `key` preserves identity across siblings.',
            whyItExists:
              'For 1,000 UI nodes, an O(n³) diff takes ~1 billion operations; React’s O(n) heuristic finishes in ~1,000.',
            whereUsed:
              'Conditional branches, polymorphic UI switches, dynamic forms, reorderable lists, and tabbed views.',
            example: {
              title: 'Type change destroys state; same type updates in place',
              language: 'tsx',
              code: `// Different wrapper type (div vs section) => full remount, state lost!
function ChangingType({ isCompact }: { isCompact: boolean }) {
  return isCompact
    ? <div><Counter /></div>
    : <section><Counter /></section>;
}

// Same wrapper type, different prop: Counter can retain its state.
function StableType({ isCompact }: { isCompact: boolean }) {
  return <div className={isCompact ? 'compact' : 'spacious'}><Counter /></div>;
}`,
              explanation:
                'React compares elements position-by-position. Changing `<div>` to `<section>` unmounts `<Counter />` and resets all its hooks and DOM focus.',
            },
          },
          deep: {
            overview: [
              'Classic minimum-edit-distance tree diffing has O(n³) complexity—completely unusable for interactive UIs. React achieves practical O(n) reconciliation through **two pragmatic assumptions** that hold almost universally in real interfaces: first, two elements of **different types** produce different trees (so tear down and remount immediately without deep comparison); second, developers hint which child elements stay stable across renders using **`key`**.',
              'React reconciles **level by level** (breadth-matching siblings under the same parent). It never attempts to match a component that moved from one parent subtree into an entirely different parent branch—moving a node across parents always unmounts the old instance and mounts a fresh one.',
              'When element `type` and `key` both match, React keeps the existing Fiber (and underlying DOM node) alive, updates only changed DOM attributes/properties, and recurses into the element’s children.',
            ],
            internals: [
              'Inside `ReactChildFiber.reconcileChildrenArray`, React optimizes list diffing with a **two-pass algorithm** because Fibers are singly-linked lists (`sibling` pointers) with no reverse traversal:',
              '**Pass 1** walks old Fibers and new elements linearly in lockstep. As long as keys match, it updates in place in O(1) per item. The moment a mismatch occurs (e.g., an insertion or reorder), Pass 1 breaks.',
              '**Pass 2** dumps remaining old Fibers into a `Map<key | index, Fiber>`. For each remaining new element, it looks up the matching Fiber in O(1), tracks `lastPlacedIndex`, and tags newly inserted or moved Fibers with a `Placement` flag. Old Fibers left unconsumed in the map receive a `ChildDeletion` flag and are unmounted during the commit phase.',
            ],
            examples: [
              {
                title: 'Using key intentionally to reset subtree state',
                language: 'tsx',
                code: `export function ProfileEditor({ userId }: { userId: string }) {
  // Changing userId changes the key -> React cleanly discards old form drafts
  // and resets all child hooks without a single useEffect reset chain.
  return <EditForm key={userId} userId={userId} />;
}`,
                explanation:
                  'Reconciliation’s rule works in your favor: changing `key` is the idiomatic, race-free way to force a clean reset when switching entities.',
                walkthrough: [
                  'Old `EditForm` Fiber is flagged for `ChildDeletion` (its effects clean up and state is discarded).',
                  'New `EditForm` mounts fresh with initial state for the new `userId`.',
                  'Zero flash of the previous user’s unsaved draft.',
                ],
              },
              {
                title: 'Avoiding dynamic component definitions inside render',
                language: 'tsx',
                code: `// BAD: creates a brand-new function reference every render -> type !== prevType!
function BadModal({ title }: { title: string }) {
  function InnerInput() {
    return <input autoFocus />;
  }
  return <div><h2>{title}</h2><InnerInput /></div>;
}

// GOOD: stable module-level component reference -> React updates in place.
function InnerInput() {
  return <input autoFocus />;
}
function GoodModal({ title }: { title: string }) {
  return <div><h2>{title}</h2><InnerInput /></div>;
}`,
                explanation:
                  'Reconciliation checks strict reference equality (`prevFiber.elementType === nextElement.type`). Defining a component inside another component breaks identity on every single render.',
                walkthrough: [
                  'Every render of `BadModal` creates a new `InnerInput` function object.',
                  'React treats it as a completely different component type, unmounting the `<input>`, losing typed text and focus on every keystroke.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using Math.random() or crypto.randomUUID() as a key during render',
                wrong: `items.map(item => <Row key={Math.random()} item={item} />)`,
                right: `items.map(item => <Row key={item.id} item={item} />)`,
                why: 'A fresh key every render forces React to destroy and recreate every DOM node and hook on every single update.',
              },
              {
                title: 'Swapping wrapper tags conditionally around stateful forms',
                why: 'Changing `<span>` to `<div>` or `<Fragment>` to `<div>` destroys all nested child state and restarts mounted Effects.',
              },
            ],
            bestPractices: [
              'Always declare components at module top level—never nested inside another component body.',
              'Use stable domain IDs for `key` on dynamic lists; reserve index keys strictly for static, never-reordered lists.',
              'Remember keys only need to be unique among *immediate siblings*, not globally across the entire app.',
              'Reach for `key={entityId}` when you genuinely want to reset a subtree’s state on identity change.',
            ],
            realWorld: [
              'Keeping video playback alive during layout shifts by keeping the `<video>` element at the same tree position with the same element type and key.',
              'Eliminating stale-draft bugs when switching between customer tickets in a support console via `<TicketComposer key={ticketId} />`.',
            ],
            performance:
              'Pass 1 handles append/update-only lists with zero Map allocation. Reordering items *backwards* (moving the last item to index 0) triggers N-1 DOM moves because `lastPlacedIndex` stays high—whereas moving the first item to the end triggers only 1 DOM move.',
            whenToUse: {
              use: [
                'Debugging unexpected state resets, lost input focus, or flickering Effects.',
                'Designing clean entity-switch resets without `useEffect`.',
              ],
              avoid: [
                'Never hack around reconciliation identity bugs with `useEffect` state sync—fix the tree structure or `key`.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does React achieve O(n) tree diffing instead of O(n³)?',
                a: 'Two heuristics: (1) elements of different `type` are torn down and rebuilt instead of recursively diffed; (2) `key` props identify stable sibling elements across reorders/insertions using a two-pass linear + Map lookup algorithm.',
              },
              {
                q: 'Why does defining a component inside another component destroy input focus on every render?',
                a: 'Each render creates a new function reference. Reconciliation checks `oldType === newType`, sees a mismatch, unmounts the previous Fiber and DOM `<input>`, and mounts a fresh one—wiping state and focus.',
              },
              {
                q: 'Can moving the last item to the top of a 1,000-row list be more expensive than moving the first item to the bottom?',
                a: 'Yes. React’s `lastPlacedIndex` heuristic tracks the highest old index seen so far in Pass 2. Moving item 999 to index 0 sets `lastPlacedIndex = 999`, forcing items 0–998 to be marked as moved (`Placement`), whereas moving item 0 to the end only moves that one item.',
              },
            ],
            insights: [
              'Keys do not need to be hidden—Wait: React consumes `key` internally and does *not* pass it through inside `props`. Pass `id={item.id}` explicitly if the child needs the identifier.',
              'React’s reconciliation intentionally avoids deep equality on props by default; shallow reference equality (`Object.is`) keeps checks predictable and constant-time.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Preserving and Resetting State',
              url: 'https://react.dev/learn/preserving-and-resetting-state',
            },
            {
              label: 'React Docs: Rendering Lists (Keys)',
              url: 'https://react.dev/learn/rendering-lists#why-does-react-need-keys',
            },
          ],
        },
        {
          id: 'fiber-architecture',
          title: 'React Fiber Architecture',
          level: 'Advanced',
          readTime: '15 min',
          summary:
            'Explore the Fiber node data structure, singly-linked traversal (child/sibling/return), memoizedState hook queues, and double buffering.',
          prerequisites: ['virtual-dom-elements', 'reconciliation-diffing'],
          related: ['render-commit-phases', 'concurrent-rendering', 'lanes-scheduler'],
          quick: {
            explanation:
              'Fiber is React’s internal reconciliation engine (introduced in React 16) that represents every component and DOM node as a heap-allocated object—allowing rendering work to be paused, resumed, prioritized, or aborted.',
            whatItMeans:
              'Instead of using the JS call stack (which must run synchronously to completion), React turns the component tree into a linked list of Fiber nodes processed one unit of work at a time.',
            whyItExists:
              'Synchronous recursive rendering froze the browser main thread on large updates, dropping frames and delaying clicks or keystrokes.',
            whereUsed:
              'Every feature of modern React: concurrent rendering, Transitions, Suspense, Error Boundaries, and Hooks.',
            example: {
              title: 'Simplified shape of a Fiber node',
              language: 'ts',
              code: `interface FiberNode {
  tag: number;                 // FunctionComponent, HostComponent, Suspense...
  key: string | null;
  type: unknown;               // function ref or 'div'
  stateNode: unknown;          // real DOM node (for HostComponent)
  return: FiberNode | null;    // parent fiber
  child: FiberNode | null;     // first child fiber
  sibling: FiberNode | null;   // next sibling fiber
  memoizedState: unknown;      // head of Hooks linked list!
  memoizedProps: unknown;
  pendingProps: unknown;
  lanes: number;               // 31-bit priority bitmask
  flags: number;               // side-effect tags (Placement, Update, Passive...)
  alternate: FiberNode | null; // twin node in double-buffered tree
}`,
              explanation:
                'Every hook you call in a function component is stored sequentially as a node in that Fiber’s `memoizedState` linked list—which is why hook call order must never change.',
            },
          },
          deep: {
            overview: [
              'Before Fiber, React’s "Stack Reconciler" recursively walked the component tree using JavaScript’s native call stack. Once started, a 100ms tree render could not yield back to the browser until the entire stack unwound—causing janky typing, dropped animations, and unresponsive UI.',
              'Fiber reimagines each unit of work as a **JavaScript object on the heap**—essentially a virtual stack frame with explicit `return` (parent), `child` (first child), and `sibling` (next sibling) pointers. Because React controls the loop (`workLoopConcurrent`), it can pause after any Fiber when the frame budget (~5ms) expires, let the browser paint or handle a click, and resume cleanly from the saved `workInProgress` pointer.',
              'React also maintains **double buffering**: the `current` tree mirrors what is currently visible on screen, while updates are built off-screen in a `workInProgress` tree linked node-by-node via `alternate`. When finished, React commits the DOM mutations and swaps a single pointer: `root.current = finishedWork`.',
            ],
            internals: [
              '**Work loop traversal** follows depth-first order iteratively: `beginWork(fiber)` computes children (setting `next = fiber.child`). When a leaf has no child, `completeWork(fiber)` creates/updates detached host DOM instances and accumulates `subtreeFlags`, then jumps to `fiber.sibling` or walks back up via `fiber.return`.',
              '**Double buffering saves allocations**: once a Fiber mounts and later re-renders, React reuses its `alternate` object instead of allocating fresh Fiber objects from scratch on every commit.',
              '**Hooks live on `fiber.memoizedState`**: each `useState`, `useEffect`, `useMemo`, etc. appends a `{ memoizedState, baseState, queue, next }` node. On re-render, React advances a cursor down `next`—explaining why conditional hooks shift the cursor and pair the wrong state with the wrong hook.',
            ],
            examples: [
              {
                title: 'Iterative workLoop concept (how Fiber yields)',
                language: 'ts',
                code: `let workInProgress: FiberNode | null = null;

function workLoopConcurrent(shouldYield: () => boolean) {
  while (workInProgress !== null && !shouldYield()) {
    workInProgress = performUnitOfWork(workInProgress);
  }
}

function performUnitOfWork(unit: FiberNode): FiberNode | null {
  const next = beginWork(unit); // render component & reconcile children
  if (next !== null) return next;

  // Walk across siblings or climb back up to parent
  let node: FiberNode | null = unit;
  while (node !== null) {
    completeWork(node);
    if (node.sibling !== null) return node.sibling;
    node = node.return;
  }
  return null;
}`,
                explanation:
                  'Because traversal uses explicit pointers instead of recursion, returning out of the `while` loop pauses work mid-tree cleanly with zero lost progress.',
                walkthrough: [
                  '`shouldYield()` checks Scheduler’s ~5ms slice deadline (or pending urgent input via `navigator.scheduling.isInputPending()`).',
                  '`beginWork` calls the function component and reconciles child Fibers.',
                  '`completeWork` bubbles effect flags (`subtreeFlags`) upward so the commit phase skips untouched subtrees in O(1).',
                ],
              },
              {
                title: 'Visualizing Fiber double-buffering swap',
                language: 'text',
                code: `Render Phase (interruptible, off-screen):
  FiberRoot.current ──► [current tree: App v1]
                               ▲     │
                          alternate  │ alternate
                               │     ▼
                        [workInProgress: App v2]

Commit Phase (synchronous, atomic):
  1. Mutate real DOM using subtreeFlags from App v2
  2. Swap pointer: FiberRoot.current = App v2
  3. Run layout effects synchronously, schedule passive effects`,
                explanation:
                  'Users never see a half-rendered UI because all DOM mutations apply synchronously only after the entire `workInProgress` tree finishes cleanly.',
                walkthrough: [
                  'If a higher-priority click interrupts `App v2`, React can throw away or pause `workInProgress` while `App v1` stays consistent on screen.',
                  'The atomic `current` pointer swap prevents torn frames between parent and child renders.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Performing side effects during render assuming it always commits',
                wrong: `function Tracker({ id }: { id: string }) {\n  analytics.logView(id); // May run multiple times or get discarded!\n  return <div>{id}</div>;\n}`,
                right: `function Tracker({ id }: { id: string }) {\n  useEffect(() => {\n    analytics.logView(id);\n  }, [id]);\n  return <div>{id}</div>;\n}`,
                why: 'In concurrent Fiber rendering, React may call a component’s render function repeatedly, pause it, or throw away its `workInProgress` tree without ever committing.',
              },
              {
                title: 'Assuming Hooks use variable names as keys',
                why: 'React does not know your variable names—hooks map strictly by positional index in the Fiber’s `memoizedState` linked list.',
              },
            ],
            bestPractices: [
              'Keep every component body and `useMemo` callback pure and free of external mutations.',
              'Obey the Rules of Hooks strictly so the `memoizedState` linked list stays aligned on every render.',
              'Distinguish interruptible render work from synchronous commit work when debugging timing bugs.',
            ],
            realWorld: [
              'Explaining why React 18/19 StrictMode catches side-effect bugs by double-invoking pure render functions.',
              'Understanding why a huge synchronous `useLayoutEffect` still freezes frames even inside a `startTransition`.',
            ],
            performance:
              'Fiber’s `subtreeFlags` bitmask optimization (replacing older linked effect lists in React 18+) allows the commit phase to skip entire unchanged branches immediately without walking every node.',
            whenToUse: {
              use: [
                'Diagnosing subtle concurrent bugs, hook rules violations, and commit vs render performance profiles.',
              ],
              avoid: [
                'Never read or write private Fiber internals (`__reactFiber$...`) in application code—they change across React minor releases.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What problem did Fiber solve compared to React’s original Stack Reconciler?',
                a: 'The Stack Reconciler used synchronous recursion on the JS call stack and could not pause mid-render. Fiber turns each component unit into a heap-allocated node linked by `child`/`sibling`/`return` pointers, enabling incremental, interruptible, prioritized rendering.',
              },
              {
                q: 'Why can’t Hooks be called inside conditionals or loops?',
                a: 'React stores hooks as a positional singly-linked list on `fiber.memoizedState` (with no names or string keys). Skipping or reordering a hook call shifts every subsequent hook’s slot, pairing state and effects with the wrong variables.',
              },
              {
                q: 'What is double buffering in React Fiber?',
                a: 'React maintains a `current` tree (matching the live DOM) and a `workInProgress` tree (built off-screen during render) connected via `alternate` pointers. On commit completion, React swaps `root.current = finishedWork` atomically and reuses the old tree on the next update.',
              },
            ],
            insights: [
              'Because `fiber.alternate` reuses previous Fibers, peak memory stays near 2× tree size rather than growing linearly with update count.',
              'A Fiber’s `type` and `lanes` together let React skip low-priority work in a parent while immediately flushing an urgent click update in a sibling.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Learn — Render and Commit',
              url: 'https://react.dev/learn/render-and-commit',
            },
            {
              label: 'Lin Clark / acdlite: React Fiber Architecture',
              url: 'https://github.com/acdlite/react-fiber-architecture',
            },
          ],
        },
        {
          id: 'render-commit-phases',
          title: 'Render & Commit Phases',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Trace the exact lifecycle of an update: trigger, interruptible render phase, synchronous commit sub-phases (before-mutation, mutation, layout), browser paint, and passive effects.',
          prerequisites: ['fiber-architecture', 'use-effect'],
          related: ['layout-insertion-effects', 'concurrent-rendering', 'profiling-flamegraphs'],
          quick: {
            explanation:
              'React calculates a tree during **render**, then applies host changes and layout Effects during **commit**. Passive Effects run after commit. Their timing relative to paint can vary.',
            whatItMeans:
              'Calling a component function is NOT the same as painting pixels. DOM mutations happen in one atomic burst after rendering succeeds.',
            whyItExists:
              'Separating calculation from mutation prevents half-updated screens, enables concurrent interruption, and lets visual paints happen before non-critical side effects.',
            whereUsed:
              'Debugging visual flicker, choosing `useLayoutEffect` vs `useEffect`, and reasoning about ref availability timing.',
            example: {
              title: 'Exact execution order for a single update',
              language: 'text',
              code: `1. Render phase (pure, may pause/restart):
   Component functions execute -> JSX reconciled -> workInProgress built
2. Commit: Before-mutation
   Read DOM snapshots (e.g. getSnapshotBeforeUpdate)
3. Commit: Mutation
   Apply DOM insert/update/delete, detach old refs, run insertion/mutation cleanups
4. Swap root.current = finishedWork & attach new refs
5. Commit: Layout (synchronous, blocks paint)
   Run useLayoutEffect cleanups & callbacks
6. Browser paints updated frame to screen
7. Passive Effects (asynchronous, non-blocking)
   Run useEffect cleanups & callbacks`,
              explanation:
                'Refs point to the newly updated DOM starting right after step 4—so both `useLayoutEffect` and `useEffect` see fresh DOM nodes, but only `useLayoutEffect` blocks the browser paint.',
            },
          },
          deep: {
            overview: [
              'Most React timing surprises disappear once you memorize the exact boundary between **render**, **commit**, and **paint**. During the **render phase**, React executes pure component code and calculates the next Fiber tree with zero visible effect on the DOM. During the **commit phase**, React runs synchronously—it cannot yield back to the browser until every DOM mutation and layout effect finishes.',
              'Inside the commit phase, React executes three internal sub-phases in strict order: **Before-Mutation** (rarely used today outside class `getSnapshotBeforeUpdate`), **Mutation** (calling `appendChild`, `removeChild`, `commitUpdate`, detaching old refs, running `useLayoutEffect` cleanups on *unmounting* nodes), and **Layout** (attaching new refs and executing `useLayoutEffect` callbacks).',
              'Only *after* the browser finishes painting pixels to the display does Scheduler flush **Passive Effects** (`useEffect`). That is why `useEffect` keeps apps feeling fast—data fetches, analytics, and subscriptions never delay the visible frame.',
            ],
            internals: [
              'Notice an important subtlety about **ref timing**: React detaches old refs during the Mutation sub-phase and assigns new refs during the Layout sub-phase (immediately before `useLayoutEffect` fires). In React 19, if a ref callback returns a cleanup function, that cleanup runs during Mutation—matching `useLayoutEffect` semantics cleanly.',
              'If a `useLayoutEffect` calls `setState`, React schedules a **synchronous** re-render *before* the browser paints. That prevents visual flicker (e.g., repositioning a tooltip that initially rendered off-screen), at the cost of doing two renders in one frame.',
              'Note that `useInsertionEffect` (used by CSS-in-JS libraries) runs *even earlier* than `useLayoutEffect`, right inside the Mutation phase before DOM nodes are read—so injected `<style>` tags exist before layout measurement.',
            ],
            examples: [
              {
                title: 'Observing render vs layout vs passive effect ordering',
                language: 'tsx',
                code: `import { useEffect, useLayoutEffect, useState } from 'react';

export function PhaseTrace() {
  const [n, setN] = useState(0);
  console.log('1. render', n);

  useLayoutEffect(() => {
    console.log('2. layout effect (pre-paint)', n);
    return () => console.log('   layout cleanup', n);
  }, [n]);

  useEffect(() => {
    console.log('3. passive effect (post-paint)', n);
    return () => console.log('   passive cleanup', n);
  }, [n]);

  return <button onClick={() => setN(v => v + 1)}>Count: {n}</button>;
}`,
                explanation:
                  'Clicking the button logs `1. render 1` → `layout cleanup 0` → `2. layout effect 1` → (browser paints) → `passive cleanup 0` → `3. passive effect 1`.',
                walkthrough: [
                  'Cleanups always receive the *previous* render’s closure value (`0`) before the new effect runs with `1`.',
                  'Because React runs commit synchronously, step 2 can safely measure `getBoundingClientRect()` and tweak layout before paint.',
                ],
              },
              {
                title: 'Avoiding flicker by measuring inside useLayoutEffect',
                language: 'tsx',
                code: `import { useLayoutEffect, useRef, useState } from 'react';

export function ClampedTooltip({ anchorLeft, text }: { anchorLeft: number; text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(anchorLeft);

  useLayoutEffect(() => {
    const width = ref.current?.offsetWidth ?? 0;
    const maxLeft = window.innerWidth - width - 16;
    setLeft(Math.min(anchorLeft, Math.max(16, maxLeft)));
  }, [anchorLeft]);

  return (
    <div ref={ref} style={{ position: 'fixed', left }}>
      {text}
    </div>
  );
}`,
                explanation:
                  'Because `setLeft` executes inside `useLayoutEffect`, React re-renders the clamped coordinate before the browser paints—eliminating any single-frame jump off-screen.',
                walkthrough: [
                  'First render places the tooltip at `anchorLeft` so the DOM can measure its true `offsetWidth`.',
                  '`useLayoutEffect` clamps it inside the viewport before the user sees a single pixel.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using useLayoutEffect everywhere by default',
                why: 'Every `useLayoutEffect` blocks the browser paint synchronously, directly hurting INP and frame smoothness. Reserve it strictly for DOM measurement and pre-paint positioning.',
              },
              {
                title: 'Reading a DOM ref directly in the render body',
                wrong: `const width = inputRef.current?.offsetWidth ?? 0; // null on mount, stale on update`,
                right: `useLayoutEffect(() => {\n  setWidth(inputRef.current?.offsetWidth ?? 0);\n}, []);`,
                why: 'During render, React has not committed DOM changes yet—refs are `null` on mount and hold outdated measurements on updates.',
              },
            ],
            bestPractices: [
              'Default to `useEffect` for side effects; switch to `useLayoutEffect` only when you visibly observe flicker from DOM measurement.',
              'Keep render functions completely pure so concurrent retries never duplicate work.',
              'Watch out for `useLayoutEffect` SSR warnings in Next.js/Remix—run measurements only on the client.',
            ],
            realWorld: [
              'Positioning popovers, tooltips, and menus cleanly inside viewport boundaries with zero jump.',
              'Logging render performance accurately with React DevTools, which specifically highlights commit duration.',
            ],
            performance:
              'A heavy `useLayoutEffect` that reads `offsetHeight`, calls `setState`, and forces a second commit turns one frame into a forced synchronous layout thrash.',
            whenToUse: {
              use: [
                'Reasoning about why a tooltip flickered or why an effect saw stale DOM measurements.',
                'Structuring library hooks cleanly across insertion, layout, and passive phases.',
              ],
              avoid: [
                'Never put network fetches or heavy analytics inside `useLayoutEffect`.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between Render phase and Commit phase in React?',
                a: 'The Render phase calls component functions and reconciles elements to build the `workInProgress` Fiber tree; it must be pure and can be paused or aborted. The Commit phase applies DOM changes, updates refs, and runs layout effects synchronously without interruption.',
              },
              {
                q: 'When does useEffect run relative to browser paint?',
                a: 'Asynchronously *after* the browser has painted the committed DOM changes, so it does not block the visual frame. `useLayoutEffect` runs synchronously *before* paint.',
              },
            ],
            insights: [
              'Notice React flips the order on *unmount*: `useLayoutEffect` cleanup executes while the DOM node is still attached (so you can read scroll position), whereas `useEffect` runs asynchronously after the commit.',
              'In React 19, `useLayoutEffect` triggers *before* paint just like React 18, and Modern roots can batch updates within asynchronous callbacks. Separate intentional events and separate tasks can still produce distinct commits.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Render and Commit',
              url: 'https://react.dev/learn/render-and-commit',
            },
            {
              label: 'React Docs: useLayoutEffect',
              url: 'https://react.dev/reference/react/useLayoutEffect',
            },
          ],
        },
      ],
    },
    {
      id: 'concurrent-loading',
      title: 'Concurrent React & Loading',
      summary:
        'Keep interfaces responsive with interruptible transitions, deferred values, Suspense boundaries, lazy code splitting, and React 19’s use() API.',
      lessons: [
        {
          id: 'concurrent-rendering',
          title: 'Concurrent Rendering Principles',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Understand how React 18/19 prepares multiple UI versions in memory, yields mid-render to urgent input, and preserves visual consistency.',
          prerequisites: ['fiber-architecture', 'render-commit-phases'],
          related: ['use-transition', 'use-deferred-value', 'lanes-scheduler', 'batching-tearing'],
          quick: {
            explanation:
              'Concurrent rendering means React can start rendering a low-priority update, pause it when a higher-priority event (like a keystroke or click) arrives, finish the urgent update first, and then resume or abandon the slow update.',
            whatItMeans:
              'Not multithreading! JavaScript stays single-threaded—React uses cooperative time-slicing (~5ms slices) to keep the UI responsive.',
            whyItExists:
              'Without concurrency, switching to a heavy tab or typing into a filtered table locks the entire browser until the full tree finishes rendering.',
            whereUsed:
              'Enabled automatically when you call `createRoot()`, and activated specifically by `useTransition`, `useDeferredValue`, `Suspense`, and React 19 Actions.',
            example: {
              title: 'Urgent vs transition priority separation',
              language: 'tsx',
              code: `import { useState, useTransition } from 'react';

export function TabSwitcher({ renderHeavyTab }: { renderHeavyTab: (tab: string) => React.ReactNode }) {
  const [tab, setTab] = useState('home');
  const [isPending, startTransition] = useTransition();

  const selectTab = (next: string) => {
    startTransition(() => setTab(next)); // Interruptible!
  };

  return (
    <div>
      <button onClick={() => selectTab('analytics')}>Analytics</button>
      <button onClick={() => selectTab('settings')}>Settings</button>
      <div style={{ opacity: isPending ? 0.6 : 1 }}>{renderHeavyTab(tab)}</div>
    </div>
  );
}`,
              explanation:
                'If the user clicks "Analytics" and immediately changes their mind to click "Settings", React abandons the half-built Analytics render and switches directly to Settings.',
            },
          },
          deep: {
            overview: [
              'Concurrency in React is **not parallelism**—it does not spin up Web Workers. It means React’s rendering engine is **interruptible**: multiple render states can be in flight conceptually, and React decides which one to commit based on priority lanes (Sync, InputContinuous, Default, Transition, Idle).',
              'Crucially, concurrent features are **opt-in per update**. A normal `setState` inside an event handler behaves synchronously at the priority level you expect; wrapping a state update inside `startTransition`, deferring a value with `useDeferredValue`, or rendering inside `<Suspense>` opts that specific work into concurrent scheduling.',
              'One critical requirement of concurrency is **pure rendering**. Because a transition render may start, read props, pause for 30ms, and get discarded or restarted with newer state, mutating external variables or DOM nodes during render causes **tearing** (different parts of the same screen displaying contradictory versions of data).',
            ],
            internals: [
              'The Scheduler can yield between units of eligible render work. The time slice and host scheduling mechanism are implementation details. A yield gives the browser an opportunity to handle input or paint; it does not guarantee either happens immediately.',
              'When an urgent update (e.g., clicking a button) interrupts an in-progress Transition render, React saves the transition’s lane bit on the root, discards the incomplete `workInProgress` tree, renders and commits the urgent update immediately, and then re-runs the paused transition against the *updated* base state.',
              'To prevent stale UI flashes, React also avoids hiding already-visible content behind a `<Suspense>` fallback during a transition—keeping the current screen interactive while showing `isPending` indicators instead.',
            ],
            examples: [
              {
                title: 'How concurrent interleaving improves responsiveness',
                language: 'text',
                code: `Without concurrency (blocking):
  [=== Render heavy Tab A (90ms) ===][click Tab B! (waited 90ms)][= Render Tab B =]

With startTransition (interruptible):
  [= Tab A 5ms =][Browser: click Tab B!][= Abandon Tab A =][= Tab B =][Paint]
  → User feels immediate click feedback instead of a 90ms freeze.`,
                explanation:
                  'Concurrency cuts *input latency* dramatically—even when total CPU work for a single screen stays the same.',
                walkthrough: [
                  'During Tab A’s transition, React can yield between units of render work when the scheduler requests it.',
                  'The click on Tab B preempts Tab A cleanly with zero stale flash.',
                ],
              },
              {
                title: 'Handling urgent input alongside concurrent rendering',
                language: 'tsx',
                code: `// Always keep controlled input value in urgent state, never inside startTransition!
const handleChange = (nextQuery: string) => {
  setInputValue(nextQuery);                 // Urgent: keystroke appears instantly
  startTransition(() => setFilter(nextQuery)); // Non-urgent: interruptible list filter
};`,
                explanation:
                  'Wrapping the controlled `<input>` value itself inside `startTransition` would make typing laggy; keep inputs urgent and wrap only expensive derived results.',
                walkthrough: [
                  'Input state commits in the next frame (<16ms).',
                  'The filtered result tree computes cleanly in background slices.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Wrapping a controlled text input setter in startTransition',
                wrong: `startTransition(() => setText(e.target.value));`,
                right: `setText(e.target.value);\nstartTransition(() => setQuery(e.target.value));`,
                why: 'Controlled inputs must update synchronously on every keystroke or typing feels broken and loses cursor position.',
              },
              {
                title: 'Reading mutable external globals during render without useSyncExternalStore',
                why: 'If an external variable mutates while React yields mid-render, the top half of the page renders old data while the bottom half renders new data (UI tearing).',
              },
            ],
            bestPractices: [
              'Adopt `createRoot()` everywhere—React 18/19 defaults keep non-transition updates backwards-compatible.',
              'Always keep text inputs, checkboxes, and urgent visual toggles outside transitions.',
              'Use `useSyncExternalStore` whenever reading mutable non-React stores in a concurrent tree.',
              'Remember concurrency improves *responsiveness*, not raw single-render throughput—still fix genuinely slow leaf calculations.',
            ],
            realWorld: [
              'Keeping navigation bars and typing responsive inside complex analytics workbenches and admin filters.',
              'Powering React Router / Next.js non-blocking route transitions that preserve the old page until the new screen is ready.',
            ],
            performance:
              'Scheduler may yield during eligible render work, but its slice length is an implementation detail. Long JavaScript functions and commit work can still block input and paint; measure interaction latency on representative devices.',
            whenToUse: {
              use: [
                'Heavy tab switches, search filters, charts, and Suspense-driven route transitions.',
              ],
              avoid: [
                'Do not wrap *every* `setState` in `startTransition`—urgent direct feedback should commit immediately.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Is React’s concurrent rendering multithreaded?',
                a: 'No. JavaScript still executes on a single main thread. Concurrent rendering uses cooperative time-slicing (via Scheduler + `MessageChannel`) to pause low-priority Fiber work every ~5ms, yield to browser paints/events, and resume or abort as priorities change.',
              },
              {
                q: 'What is "UI tearing" in concurrent React?',
                a: 'Tearing occurs when an external mutable store changes while React is paused mid-render, causing components rendered earlier in the pass to display the old value while components rendered later display the new value. `useSyncExternalStore` prevents tearing.',
              },
            ],
            insights: [
              'In React 19, `startTransition` natively accepts `async` functions ("Actions"), automatically holding `isPending = true` until every awaited promise inside finishes.',
              'Never assume a component will render only once per state change—pure renders make concurrency invisible and bug-free.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useTransition',
              url: 'https://react.dev/reference/react/useTransition',
            },
            {
              label: 'React 18 WG: Concurrent React',
              url: 'https://github.com/reactwg/react-18/discussions/4',
            },
          ],
        },
        {
          id: 'use-transition',
          title: 'useTransition & Async Actions',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Mark expensive state updates and React 19 async mutations as non-urgent transitions with built-in pending states and error handling.',
          prerequisites: ['concurrent-rendering', 'use-state'],
          related: ['use-deferred-value', 'react-19-form-actions', 'optimistic-updates'],
          interactive: 'transition-filter',
          quick: {
            explanation:
              '`useTransition` lets you update state without blocking the UI—and in React 19, lets you pass an `async` function so `isPending` automatically tracks network requests too.',
            whatItMeans:
              'Returns `[isPending, startTransition]`. Anything inside `startTransition(fn)` runs at lower priority so clicks and keystrokes stay instant.',
            whyItExists:
              'Eliminates manual `isLoading` boolean boilerplate on async actions and stops heavy re-renders from freezing user input.',
            whereUsed:
              'Search filtering, tab switching, router navigation, and React 19 async form/button mutations.',
            example: {
              title: 'React 19 async Action inside useTransition',
              language: 'tsx',
              code: `import { useState, useTransition } from 'react';

export function SaveButton({ onSave }: { onSave: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    setError(null);
    startTransition(async () => {
      try {
        await onSave();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Save failed');
      }
    });
  };

  return (
    <div>
      <button disabled={isPending} onClick={handleClick}>
        {isPending ? 'Saving…' : 'Save changes'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}`,
              explanation:
                'React 19 tracks the returned Promise automatically—keeping `isPending` true until `onSave()` settles without manual `try / finally setLoading(false)`.',
            },
          },
          deep: {
            overview: [
              'In React 18, `startTransition` only accepted synchronous callbacks containing state setters. **React 19** expanded Transitions into **Actions**: passing an `async` function tracks the entire asynchronous operation, holding `isPending = true` from start until the final awaited promise resolves, coordinating with `useOptimistic`. State setters after an await currently need a nested `startTransition` to mark them as transitions.',
              'For **synchronous CPU-heavy renders** (like re-filtering 10,000 rows or switching to a heavy chart tab), `startTransition` tags the state update with a `TransitionLane` so React yields to urgent clicks/keystrokes and seamlessly interrupts outdated work.',
              'Try the live sandbox below: typing updates the input immediately while filtering 1,800 records runs inside `startTransition` with an accurate `isPending` indicator.',
            ],
            internals: [
              'When `startTransition` runs, React temporarily swaps `ReactSharedInternals.T` (the current transition batch config) to a non-null marker object. Every `setState` executed synchronously before the first `await` inherits a `TransitionLane` priority bit.',
              'In React 19 async Actions, state updates *after* an `await` require caution: if you call a React state setter after `await`, wrap it in another `startTransition(() => setResult(...))` so React knows it still belongs to the transition (a current React 19 limitation caused by JavaScript lacking native async context tracking).',
              'Transitions also cooperate with **Suspense**: if a transition triggers a suspended child, React keeps displaying the *old* screen with `isPending = true` instead of flashing a jarring full-page skeleton fallback.',
            ],
            examples: [
              {
                title: 'Preserving transition context after await in React 19',
                language: 'tsx',
                code: `const [isPending, startTransition] = useTransition();

const submitQuery = (q: string) => {
  startTransition(async () => {
    const data = await fetchResults(q);
    // Re-enter startTransition after await so setResults stays in the Transition lane
    startTransition(() => {
      setResults(data);
    });
  });
};`,
                explanation:
                  'Wrapping post-`await` setters inside a nested `startTransition` guarantees they remain interruptible and coordinated with `isPending` in React 19.',
                walkthrough: [
                  'Before `await`, React automatically tracks the Action and sets `isPending = true`.',
                  'After `await`, JS execution resumes outside the synchronous transition marker, so re-wrapping restores Transition priority.',
                ],
              },
              {
                title: 'Combining with memoized heavy child for true interruption',
                language: 'tsx',
                code: `import { memo, useState, useTransition } from 'react';

const SlowChart = memo(function SlowChart({ tab }: { tab: string }) {
  // Expensive computation
  return <canvas data-tab={tab} />;
});

export function Dashboard() {
  const [tab, setTab] = useState('overview');
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <nav>
        <button onClick={() => startTransition(() => setTab('overview'))}>Overview</button>
        <button onClick={() => startTransition(() => setTab('reports'))}>Reports</button>
      </nav>
      {isPending && <span role="status">Updating view…</span>}
      <SlowChart tab={tab} />
    </>
  );
}`,
                explanation:
                  'Showing an explicit pending label gives instant feedback while React builds the new heavy tab in the background.',
                walkthrough: [
                  'Users can click "Overview" halfway through rendering "Reports" and React immediately cancels "Reports".',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Expecting startTransition to fix slow DOM layout inside one giant component',
                why: 'Transitions split work *between* Fiber nodes—if a single component runs a 200ms blocking `for` loop inside its own body, React cannot pause mid-function.',
              },
              {
                title: 'Wrapping debounced setTimeout calls inside startTransition',
                wrong: `startTransition(() => {\n  setTimeout(() => setQuery(v), 300);\n});`,
                right: `setTimeout(() => {\n  startTransition(() => setQuery(v));\n}, 300);`,
                why: 'A synchronous `startTransition` scope ends immediately after scheduling the timer—put `startTransition` *inside* the timer callback.',
              },
            ],
            bestPractices: [
              'Use `useTransition` when you *own* the state setter; use `useDeferredValue` when you only *receive* a value as a prop.',
              'Always show subtle pending UI (`isPending`) so users know their click registered.',
              'Catch errors inside async transitions (or let them bubble to an Error Boundary).',
              'Use `startTransition` (standalone import) outside components, or `useTransition` when you need `isPending`.',
            ],
            realWorld: [
              'Non-blocking tab navigation across heavy data visualization screens.',
              'React 19 async save/delete buttons with automatic `isPending` lock preventing double submits.',
            ],
            performance:
              'Multiple rapid transitions batch automatically into one commit when the user stops clicking, eliminating redundant intermediate DOM updates.',
            whenToUse: {
              use: [
                'Expensive UI state updates triggered by an event handler you control.',
                'React 19 async mutations needing pending state and optimistic integration.',
              ],
              avoid: [
                'Controlled `<input value>` updates or critical immediate toggles like opening a menu.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between useTransition and debouncing?',
                a: 'Debouncing artificially delays *starting* the work by a fixed timer (e.g., 300ms) even on fast devices. `useTransition` starts rendering immediately, runs in ~5ms slices, stays interruptible on slow devices, and never wastes an unnecessary delay on fast machines.',
              },
              {
                q: 'Why must you wrap a state setter in startTransition again after an await in React 19?',
                a: 'JavaScript currently lacks automatic synchronous-to-async context propagation across `await` boundaries, so React clears its synchronous transition flag once the function suspends on a promise.',
              },
            ],
            insights: [
              'If a transition suspends, React keeps the old UI interactive—combining `useTransition` with `<Suspense>` eliminates jarring loading-spinner flashes on fast networks.',
              'Async Transitions also integrate with `useActionState` and `useOptimistic` as the unified React 19 Actions model.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useTransition',
              url: 'https://react.dev/reference/react/useTransition',
            },
            {
              label: 'React 19 Blog: Actions',
              url: 'https://react.dev/blog/2024/12/05/react-19#actions',
            },
          ],
        },
        {
          id: 'use-deferred-value',
          title: 'useDeferredValue',
          level: 'Advanced',
          readTime: '10 min',
          summary:
            'Defer updating a derived or prop-driven value while keeping urgent UI snappy—including React 19’s initialValue parameter.',
          prerequisites: ['concurrent-rendering', 'use-transition'],
          related: ['react-memo', 'suspense-boundaries', 'virtualization-large-lists'],
          quick: {
            explanation:
              '`useDeferredValue(value, initialValue?)` gives you a lagging copy of a fast-changing value so expensive child subtrees re-render at lower priority without freezing user input.',
            whatItMeans:
              'React first renders with the previous deferred value (fast), then schedules an interruptible background render with the fresh value.',
            whyItExists:
              'Unlike `useTransition`, you do not need access to the state setter—ideal when the value comes from props, Context, or an external library.',
            whereUsed:
              'Search results panels, markdown/code live previews, complex SVG charts, and Suspense query wrappers.',
            example: {
              title: 'Deferring an expensive results list',
              language: 'tsx',
              code: `import { memo, useDeferredValue, useState } from 'react';

const SlowResults = memo(function SlowResults({ query }: { query: string }) {
  return <p>Showing results for: {query}</p>;
});

export function SearchPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query, '');
  const isStale = query !== deferredQuery;

  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <div style={{ opacity: isStale ? 0.65 : 1 }}>
        <SlowResults query={deferredQuery} />
      </div>
    </div>
  );
}`,
              explanation:
                'Comparing `query !== deferredQuery` gives you an instant stale indicator without needing a separate `isPending` boolean.',
            },
          },
          deep: {
            overview: [
              '`useDeferredValue` is the dual of `useTransition`: reach for `useTransition` when you call `setState` directly; reach for `useDeferredValue` when you only *receive* a rapidly changing value via props or a store.',
              'On the initial mount, **React 19** accepts a second `initialValue` argument (`useDeferredValue(value, initialValue)`). On the first render, React immediately commits `initialValue` (e.g., `""` or a lightweight placeholder) and schedules a background transition render to compute the real `value`—dramatically speeding up initial page loads.',
              'Pairing `useDeferredValue` with `memo()` (or React Compiler) is **essential** for CPU-bound children: if `<SlowResults>` is not memoized, it still re-renders during the urgent keystroke render using the old `deferredQuery`, defeating the optimization.',
            ],
            internals: [
              'During an urgent render where `value` changed from `"a"` to `"ab"`, `useDeferredValue` checks if the current render lane is urgent. Because it is, it intentionally returns `"a"` (the old value) and schedules a secondary `TransitionLane` render with `"ab"`.',
              'If the user types `"abc"` before the `"ab"` transition finishes, React discards `"ab"` entirely and restarts the transition directly with `"abc"`—providing adaptive hardware-aware throttling automatically.',
              'Always pass **primitive values** or memoized references to `useDeferredValue`. Passing a brand-new object literal `{ query }` created on every render triggers an infinite/redundant background re-render loop because `Object.is(prev, next)` is always `false`.',
            ],
            examples: [
              {
                title: 'Preventing Suspense fallback flashes on live search',
                language: 'tsx',
                code: `import { Suspense, useDeferredValue, useState } from 'react';

export function LiveSearch() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <Suspense fallback={<p>Loading initial results…</p>}>
        <div style={{ opacity: query !== deferredQuery ? 0.6 : 1 }}>
          <SearchResults query={deferredQuery} />
        </div>
      </Suspense>
    </>
  );
}`,
                explanation:
                  'Because `deferredQuery` updates as a transition, `<Suspense>` keeps showing the *previous* search results smoothly instead of wiping them out with a loading spinner on every keystroke.',
                walkthrough: [
                  'Typing updates `query` urgently.',
                  'Suspense does not trigger its fallback during deferred background updates.',
                  'Once new results resolve, React swaps them in atomically.',
                ],
              },
              {
                title: 'React 19 initialValue for faster initial mount',
                language: 'tsx',
                code: `// On mount, renders lightweight empty list first, then upgrades in background
const deferredItems = useDeferredValue(heavyItems, []);`,
                explanation:
                  'Passing `initialValue` lets the browser paint the page shell immediately before computing an expensive initial dataset.',
                walkthrough: [
                  'Mount pass uses `[]` synchronously.',
                  'Transition pass fills in `heavyItems` without blocking user clicks.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Forgetting memo() on the expensive child component',
                wrong: `function Search({ q }) {\n  const deferred = useDeferredValue(q);\n  return <ExpensiveList query={deferred} />; // Still renders synchronously!\n}`,
                right: `const ExpensiveList = memo(function ExpensiveList({ query }) { ... });`,
                why: 'When `Search` re-renders on every keystroke, an unmemoized child re-renders immediately too—wasting the frame even though `deferred` did not change.',
              },
              {
                title: 'Passing a newly allocated object to useDeferredValue',
                why: 'Because `useDeferredValue` checks equality with `Object.is`, passing `{ text }` creates a new reference every render and triggers perpetual background re-renders.',
              },
            ],
            bestPractices: [
              'Pass primitives (strings, numbers) or stable references to `useDeferredValue`.',
              'Always wrap the consumer receiving the deferred value in `memo` (or compile with React Compiler).',
              'Show subtle stale feedback (`query !== deferredQuery`) so users know fresh results are computing.',
              'Remember `useDeferredValue` does *not* prevent extra network requests by itself—combine with request cancellation or debouncing when hitting rate-limited APIs.',
            ],
            realWorld: [
              'Keeping live Markdown/Mermaid editors buttery-smooth while preview rendering runs in background slices.',
              'Avoiding jarring skeleton flashes on autocomplete dropdowns wired to Suspense caches.',
            ],
            performance:
              'Unlike fixed 300ms debouncing, `useDeferredValue` commits immediately on fast devices with zero artificial delay while adapting automatically on slower phones.',
            whenToUse: {
              use: [
                'Deferring expensive UI renders driven by a prop or external state you cannot wrap in `startTransition`.',
              ],
              avoid: [
                'When you want to throttle outgoing API calls to save backend bandwidth (use debouncing or cancellation there).',
              ],
            },
            interviewQuestions: [
              {
                q: 'When should you choose useDeferredValue over useTransition?',
                a: 'Use `useTransition` when you have direct access to the state setter causing the slow update. Use `useDeferredValue` when you receive the changing value as a prop or from an external hook/store.',
              },
              {
                q: 'Why does useDeferredValue require memo() around the slow child to actually skip urgent work?',
                a: 'The parent still re-renders urgently when `query` updates. Without `memo()` (or React Compiler), React re-renders the slow child during that urgent pass too, even though `deferredQuery` stayed identical.',
              },
            ],
            insights: [
              'React 19’s `initialValue` argument unlocks instant first-paint shells for heavy client-side widgets like syntax-highlighted code panes.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useDeferredValue',
              url: 'https://react.dev/reference/react/useDeferredValue',
            },
          ],
        },
        {
          id: 'suspense-boundaries',
          title: 'Suspense Boundaries & Waterfalls',
          level: 'Advanced',
          readTime: '13 min',
          summary:
            'Coordinate loading fallbacks declaratively across lazy code and Suspense-enabled data sources—and avoid request waterfalls.',
          prerequisites: ['concurrent-rendering', 'lazy-code-splitting'],
          related: ['react-use-api', 'hydration-streaming-ssr', 'error-boundaries'],
          quick: {
            explanation:
              '`<Suspense fallback={...}>` lets you declare a loading state for an entire subtree whenever any descendant is waiting on lazy code, React 19 `use(promise)`, a Server Component, or a Suspense-enabled library.',
            whatItMeans:
              'Instead of scattering `if (isLoading) return <Spinner />` in every leaf, one boundary catches pending states cleanly for the group.',
            whyItExists:
              'Decouples *what* loads from *how* loading states coordinate, preventing popcorn UI where 8 widgets flash spinners independently.',
            whereUsed:
              'Code splitting (`React.lazy`), React Server Components streaming, TanStack Query `useSuspenseQuery`, and `use(promise)`.',
            example: {
              title: 'Grouping async panels under one boundary',
              language: 'tsx',
              code: `import { Suspense } from 'react';

export function ProfilePage() {
  return (
    <main>
      <ProfileHeader />
      <Suspense fallback={<p>Loading profile details…</p>}>
        <Bio />
        <Suspense fallback={<p>Loading activity…</p>}>
          <ActivityFeed />
        </Suspense>
      </Suspense>
    </main>
  );
}`,
              explanation:
                'Nesting a boundary around `<ActivityFeed />` lets `<Bio />` reveal immediately once ready instead of waiting for the slower feed.',
            },
          },
          deep: {
            overview: [
              '`<Suspense>` does **not** magically detect `fetch()` calls placed inside `useEffect`. It only catches components that actively integrate with React’s Suspense protocol—such as `React.lazy`, React 19’s `use(promise)`, async Server Components, or data frameworks/libraries (TanStack Query, Relay, Next.js, React Router).',
              'Placement is a UX art form: **too high** (one boundary around the whole app) forces a blank screen whenever a minor widget loads; **too low** (one boundary around every card) causes chaotic "popcorn" layout shifts. Group sibling elements that should reveal *together* into shared boundaries, and wrap secondary slower widgets inside nested inner boundaries.',
              'Always pair data/code Suspense boundaries with **Error Boundaries**: Suspense handles *pending* states, while Error Boundaries handle *rejected* promises or failed chunks.',
            ],
            internals: [
              'Historically, suspending worked by **throwing a Promise** (thenable) during render. React catches that thrown object in its work loop, finds the nearest ancestor `SuspenseComponent` Fiber, renders its `fallback` tree, and attaches a `.then()` listener to the promise. When the promise resolves, React re-schedules rendering for the suspended boundary.',
              'In React 19, when a sibling inside `<Suspense>` suspends, React stops rendering further siblings in that boundary until the promise resolves—known as **sibling waterfall prevention** changes in React 19 (note: React 19.0 tightened sibling pre-warming carefully so trees avoid wasting renders while streaming/fetching concurrently via hoisted/prefetched promises).',
              'Crucially, if a promise starts *inside* a suspended component rather than above it (render-as-you-fetch), child fetches cannot start until the parent finishes—creating a classic **request waterfall**.',
            ],
            examples: [
              {
                title: 'Avoiding Suspense waterfalls by kicking off fetches in parallel',
                language: 'tsx',
                code: `// Start BOTH requests in parallel before rendering children!
export function DashboardRoute({ id }: { id: string }) {
  const userPromise = getUser(id);      // starts immediately
  const statsPromise = getStats(id);    // starts in parallel!

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <UserCard promise={userPromise} />
      <StatsPanel promise={statsPromise} />
    </Suspense>
  );
}`,
                explanation:
                  'Initiating both promises in the parent before suspending collapses two sequential 400ms waits into one parallel 400ms wait.',
                walkthrough: [
                  'Both requests launch simultaneously before either child calls `use()`.',
                  'Cache/memoize promise factories outside raw re-renders in real apps (e.g., router loaders or TanStack Query) so unrelated parent renders do not recreate promises.',
                ],
              },
              {
                title: 'Always pair Suspense with an ErrorBoundary',
                language: 'tsx',
                code: `import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

export function AsyncWidget({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary fallback={<p role="alert">Unable to load widget.</p>}>
      <Suspense fallback={<p>Loading widget…</p>}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}`,
                explanation:
                  'If a lazy import or `use(promise)` rejects, React propagates the error up to the nearest ErrorBoundary instead of hanging on the spinner forever.',
                walkthrough: [
                  'Place `ErrorBoundary` *outside* `Suspense` so rejected promises cleanly replace the fallback.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Expecting Suspense to catch fetch() inside useEffect',
                why: 'Effects run after commit, well past the render phase. Use `lazy`, `use(promise)`, RSC, or a Suspense-enabled query library.',
              },
              {
                title: 'Creating uncached Promises inside a component body',
                wrong: `function User({ id }) {\n  const data = use(fetch('/api/user/' + id).then(r => r.json())); // Infinite loop!\n}`,
                right: `// Create the promise in a cache/loader/parent/framework,\n// or use TanStack Query useSuspenseQuery.`,
                why: 'Every time the promise resolves and React re-renders, calling `fetch()` inline creates a *new* pending promise—causing an infinite Suspense loop.',
              },
            ],
            bestPractices: [
              'Start independent fetches in parallel (loaders, query prefetching, or Server Components) to prevent request waterfalls.',
              'Match fallback skeleton heights/aspect ratios to real content to prevent Cumulative Layout Shift (CLS).',
              'Use nested Suspense boundaries intentionally to stream primary content first and secondary panels afterward.',
              'Wrap Suspense boundaries in `startTransition` during navigations to avoid tearing down already-visible content.',
            ],
            realWorld: [
              'Streaming SSR dashboards where the navigation and summary paint in 80ms while slow analytics charts stream in afterward.',
              'Progressive lazy loading of heavy admin editors, maps, and PDF viewers.',
            ],
            performance:
              'Good Suspense design turns serial waterfalls into parallel streaming—often cutting perceived Largest Contentful Paint (LCP) by hundreds of milliseconds.',
            whenToUse: {
              use: [
                'With `React.lazy`, Server Components, router loaders, `use(promise)`, and `useSuspenseQuery`.',
              ],
              avoid: [
                'Do not replace ordinary `useEffect` fetch state unless you switch to a cached Suspense-compatible data source.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does Suspense know a child component is still loading?',
                a: 'The child suspends by throwing a Promise/thenable during render (or via React 19 `use()`). React catches it, displays the nearest `<Suspense>` fallback, attaches a listener to the promise, and re-renders the subtree once it settles.',
              },
              {
                q: 'Why can nested Suspense boundaries cause request waterfalls, and how do you fix them?',
                a: 'If Parent suspends on Request A before rendering Child (which starts Request B), Request B cannot start until Request A completes. Fix by initiating both fetches in parallel above the components (render-as-you-fetch) using loaders, RSC parallel promises, or prefetching.',
              },
            ],
            insights: [
              'Remember React’s UX rule: **reveal** intentionally, **don’t** flash a fallback for a 30ms fast request—transitions hold the existing UI smoothly.',
            ],
          },
          docs: [
            {
              label: 'React Docs: <Suspense>',
              url: 'https://react.dev/reference/react/Suspense',
            },
          ],
        },
        {
          id: 'lazy-code-splitting',
          title: 'Lazy Loading & Code Splitting',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Split heavy routes, modals, and libraries out of your initial JS bundle with React.lazy, dynamic import(), and hover preloading.',
          prerequisites: ['suspense-boundaries', 'vite-project-structure'],
          related: ['bundle-optimization', 'core-web-vitals', 'cicd-deployment'],
          quick: {
            explanation:
              '`lazy()` defers downloading a component’s JavaScript chunk until the moment React actually renders it—shrinking your initial bundle and speeding up first paint.',
            whatItMeans:
              'Bundlers (Vite/Rollup) turn dynamic `import("./Chart")` calls into separate async `.js` files fetched on demand.',
            whyItExists:
              'Shipping a 1.5MB monolithic bundle containing admin screens, PDF exporters, and charts penalizes every user visiting the landing page.',
            whereUsed:
              'Route-level splitting, heavy modals/drawers, rich-text editors, charting packages, and locale packs.',
            example: {
              title: 'Define lazy() at module top level',
              language: 'tsx',
              code: `import { lazy, Suspense } from 'react';

// Always declare outside any component!
const MarkdownEditor = lazy(() => import('./MarkdownEditor'));

export function ComposePane({ editing }: { editing: boolean }) {
  if (!editing) return <p>Read mode</p>;

  return (
    <Suspense fallback={<p>Loading editor…</p>}>
      <MarkdownEditor />
    </Suspense>
  );
}`,
              explanation:
                'The `MarkdownEditor` chunk is only requested over the network when `editing` becomes `true`.',
            },
          },
          deep: {
            overview: [
              'Every kilobyte of JavaScript in your entry bundle must be **downloaded, parsed, compiled, and executed** before your app becomes interactive. Code splitting with `React.lazy` and dynamic `import()` shifts rarely-used code out of the critical path into separate on-demand chunks.',
              'The highest-ROI split point is almost always **routes** (e.g., `/admin`, `/billing`, `/reports`), followed by **heavy conditional UI** (rich-text editors, code viewers, map canvases, export dialogs). Avoid splitting tiny 2KB buttons—each chunk adds an HTTP request round-trip.',
              'To eliminate the brief network pause when clicking a lazy route, **preload on intent** (`onMouseEnter` / `onFocus`): call the exact same `import("./Reports")` function early so the browser caches the chunk before the user releases the mouse button.',
            ],
            internals: [
              '`React.lazy(loader)` creates a special lazy element type initialized with status `Uninitialized`. The first time React attempts to render it, it invokes `loader()` and caches the returned Promise. While pending, it suspends to the nearest `<Suspense>` boundary; once fulfilled, it unwraps `.default` as the component type.',
              'Because the cache lives on the object returned by `lazy()`, calling `lazy()` *inside* a component function creates a brand-new uninitialized wrapper every render—remounting the child and flashing the Suspense fallback on every parent state update.',
              'Bundlers analyze static string arguments inside `import("./Settings")` to split chunks cleanly. Dynamic un-analyzable variables (`import(somePath)`) either break splitting or bundle an entire directory unexpectedly.',
            ],
            examples: [
              {
                title: 'Lazy-loading a named export',
                language: 'tsx',
                code: `import { lazy } from 'react';

// React.lazy requires a default export — adapt named exports in .then()
const RevenueChart = lazy(() =>
  import('./charts/RevenueChart').then(mod => ({ default: mod.RevenueChart })),
);`,
                explanation:
                  'Wrap named exports inside `{ default: mod.Name }` so you do not have to compromise your codebase’s named-export conventions.',
                walkthrough: [
                  'Wait until the module resolves and reshape its export object to satisfy `lazy()`.',
                  'Modern bundlers still tree-shake unused sibling exports inside `RevenueChart.ts` cleanly.',
                ],
              },
              {
                title: 'Preloading a lazy route chunk on hover/focus',
                language: 'tsx',
                code: `import { lazy, Suspense } from 'react';

const loadSettings = () => import('./SettingsPage');
const SettingsPage = lazy(loadSettings);

export function SettingsLink({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      onMouseEnter={() => { void loadSettings(); }}
      onFocus={() => { void loadSettings(); }}
      onClick={onOpen}
    >
      Settings
    </button>
  );
}

export function SettingsScreen() {
  return (
    <Suspense fallback={<p>Loading settings…</p>}>
      <SettingsPage />
    </Suspense>
  );
}`,
                explanation:
                  'By sharing the `loadSettings` function, hovering or tabbing onto the button warms the browser module cache (~100–250ms head start) so navigation feels instant.',
                walkthrough: [
                  'Repeated calls to `import("./SettingsPage")` return the same cached ES module promise—no duplicate downloads.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling lazy() inside a component render function',
                wrong: `function App() {\n  const Page = lazy(() => import('./Page'));\n  return <Suspense fallback="..."><Page /></Suspense>;\n}`,
                right: `const Page = lazy(() => import('./Page'));\nfunction App() {\n  return <Suspense fallback="..."><Page /></Suspense>;\n}`,
                why: 'Creates a fresh lazy component on every render, destroying state and re-triggering fallbacks.',
              },
              {
                title: 'Forgetting ErrorBoundary around lazy chunks after deploys',
                why: 'A stale tab requesting an old pruned chunk rejects the dynamic `import()`. Handle it with an ErrorBoundary and/or `vite:preloadError` reload.',
              },
            ],
            bestPractices: [
              'Split primarily by route and heavy third-party libraries (charts, editors, PDF/CSV tools).',
              'Always declare `lazy()` at module scope.',
              'Preload critical next routes on hover/focus or idle time.',
              'Inspect generated chunks regularly with `rollup-plugin-visualizer`.',
            ],
            realWorld: [
              'Dropping initial landing-page JS from 680KB gzipped down to 110KB by splitting authenticated dashboard routes and chart libraries.',
            ],
            performance:
              'Too many tiny chunks hurt HTTP throughput and parse overhead; aim for meaningful chunks (generally 20KB+ raw or whole route views).',
            whenToUse: {
              use: [
                'Routes, heavy modals, rich editors, and rarely visited settings/admin panels.',
              ],
              avoid: [
                'Above-the-fold hero components needed immediately on initial page load (creates an extra waterfall delay for LCP).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why must React.lazy() always be called outside of component functions?',
                a: 'Because `lazy()` returns an object holding internal load state and a new component identity. Calling it inside render resets that identity every time, unmounting the loaded subtree and losing state.',
              },
              {
                q: 'How do you lazy-load a component that uses a named export instead of a default export?',
                a: 'Map the dynamic import promise to `{ default: module.NamedComponent }` inside `.then()`, since `React.lazy` expects a module object with a `default` export.',
              },
            ],
            insights: [
              'For heavy non-React libraries used only inside click handlers (e.g., `xlsx`, `jszip`), skip `React.lazy` and just call `const { exportPdf } = await import("./pdf")` right inside the event handler.',
            ],
          },
          docs: [
            {
              label: 'React Docs: lazy()',
              url: 'https://react.dev/reference/react/lazy',
            },
            {
              label: 'Vite Docs: Dynamic Import & Splitting',
              url: 'https://vite.dev/guide/features#dynamic-import',
            },
          ],
        },
        {
          id: 'react-use-api',
          title: 'The React 19 use() API',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Unwrap Promises directly inside render with Suspense and read Context conditionally—something regular Hooks cannot do.',
          prerequisites: ['suspense-boundaries', 'use-context'],
          related: ['server-vs-client-components', 'error-boundaries'],
          quick: {
            explanation:
              '`use(resource)` is a React 19 API that reads the value of a Promise (suspending until it resolves) or a Context—and uniquely, it *can* be called inside `if` statements and loops.',
            whatItMeans:
              'Unlike Hooks (`useState`, `useContext`), `use()` is not constrained by the Rules of Hooks ordering requirement.',
            whyItExists:
              'Simplifies passing server-started Promises down to Client Components and enables ergonomic conditional Context reads.',
            whereUsed:
              'Streaming Server Component promises into Client Components, conditional theme/auth context reading, and Suspense-ready data helpers.',
            example: {
              title: 'Unwrapping a Promise and reading Context conditionally',
              language: 'tsx',
              code: `import { Suspense, use } from 'react';
import { ThemeContext } from './theme';

function Comments({ commentsPromise, showTheme }: {
  commentsPromise: Promise<string[]>;
  showTheme: boolean;
}) {
  const comments = use(commentsPromise); // Suspends until resolved
  const theme = showTheme ? use(ThemeContext) : 'default'; // Valid!

  return (
    <ul data-theme={theme}>
      {comments.map((c, i) => <li key={i}>{c}</li>)}
    </ul>
  );
}

export function Article({ commentsPromise }: { commentsPromise: Promise<string[]> }) {
  return (
    <Suspense fallback={<p>Loading comments…</p>}>
      <Comments commentsPromise={commentsPromise} showTheme />
    </Suspense>
  );
}`,
              explanation:
                'Passing `commentsPromise` from a Server Component or parent loader lets the shell render instantly while `<Comments />` suspends cleanly until the array resolves.',
            },
          },
          deep: {
            overview: [
              'Introduced stably in **React 19**, `use()` bridges asynchronous data and Context cleanly inside render. Unlike every `use*` Hook, `use()` is explicitly permitted inside conditionals, early returns, and loops—as long as it is called inside a React component or custom Hook (never inside an event handler, `try/catch`, or `useEffect`).',
              'When given a **Promise**, `use()` integrates directly with `<Suspense>` and `<ErrorBoundary>`. If the Promise is pending, React suspends the nearest boundary. If it rejects, React throws the rejection to the nearest ErrorBoundary. If it resolves, `use()` returns the unwrapped value synchronously on the resumed render.',
              'When given a **Context**, `use(MyContext)` behaves like `useContext(MyContext)`, except you can skip subscribing to the context on branches that never need it (though note: once subscribed in a branch, context updates still trigger re-renders when that branch renders).',
            ],
            internals: [
              'For Promises, React expects a **cached or externally created Promise** whose reference stays stable across re-renders (e.g., created in a Server Component, router loader, or cache helper). React attaches a status/value record directly onto the Promise object internally (`status: "pending" | "fulfilled" | "rejected"`, `value`, `reason`) so resumed renders read the value synchronously with zero extra microtask delay.',
              'Because `use()` works by unwinding React’s render frame, wrapping `use(promise)` inside a JavaScript `try { ... } catch {}` block is forbidden—it intercepts React’s internal suspension signal. Use `<ErrorBoundary>` or chain `.catch()` onto the Promise before passing it to `use()`.',
            ],
            examples: [
              {
                title: 'Handling rejection gracefully with Promise.catch vs ErrorBoundary',
                language: 'tsx',
                code: `// Pattern A: ErrorBoundary catches rejection cleanly
<ErrorBoundary fallback={<p>Failed to load profile.</p>}>
  <Suspense fallback={<p>Loading…</p>}>
    <Profile userPromise={userPromise} />
  </Suspense>
</ErrorBoundary>

// Pattern B: Provide a fallback value directly on the promise
const safePromise = getUser(id).catch(() => null);
// Inside component: const user = use(safePromise);`,
                explanation:
                  'Choose ErrorBoundary for recoverable failure UIs or `.catch()` when a soft fallback value (`null` / `[]`) makes more sense than tearing down the section.',
                walkthrough: [
                  'Never wrap `use(promise)` inside a component `try/catch` block.',
                ],
              },
              {
                title: 'Streaming a promise from a Server Component to a Client Component',
                language: 'tsx',
                code: `// Server Component (page.tsx)
import { Suspense } from 'react';
import { Reviews } from './Reviews';

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id);      // Awaited for fast HTML shell
  const reviewsPromise = getReviews(params.id);     // NOT awaited — streams later!

  return (
    <article>
      <h1>{product.name}</h1>
      <Suspense fallback={<p>Loading reviews…</p>}>
        <Reviews reviewsPromise={reviewsPromise} />
      </Suspense>
    </article>
  );
}`,
                explanation:
                  'Avoiding `await` on secondary data (`reviewsPromise`) unblocks immediate streaming of the main product heading while reviews load in parallel.',
                walkthrough: [
                  '`getProduct` completes quickly and renders server HTML immediately.',
                  '`reviewsPromise` resolves in the background and streams directly into `use(reviewsPromise)` on the client.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling use(fetch(...)) directly inside a Client Component body',
                wrong: `function Users() {\n  const users = use(fetch('/api/users').then(r => r.json()));\n  return <div>{users.length}</div>;\n}`,
                right: `// Create and cache the promise OUTSIDE the component,\n// or pass it down from a Server Component / loader.`,
                why: 'Every render creates a brand-new pending Promise, triggering an infinite loop of requests and Suspense fallbacks.',
              },
              {
                title: 'Wrapping use() in try/catch',
                why: 'React throws an internal sentinel when suspending. `try/catch` swallows it and breaks rendering; React warns explicitly when detected.',
              },
            ],
            bestPractices: [
              'Always create Promises *above* or *outside* the component calling `use()` (Server Components, loaders, or cached helpers).',
              'Pair `use(promise)` with both `<Suspense>` and `<ErrorBoundary>`.',
              'Use `use(Context)` when early returns would otherwise violate the Rules of Hooks.',
            ],
            realWorld: [
              'Non-blocking progressive streaming from Next.js / RSC Server Components into interactive Client Components.',
              'Conditional Context reads inside shared utility components (e.g., skipping ThemeContext reads when `variant="unstyled"`).',
            ],
            performance:
              'React caches resolved status on the Promise object itself—avoid recreating Promise wrappers on every render so React never loses that fast-path read.',
            whenToUse: {
              use: [
                'Consuming promises handed down from Server Components, route loaders, or caches.',
                'Reading Context conditionally after an early return.',
              ],
              avoid: [
                'Do not replace TanStack Query for client-side caching, refetching, retries, and background invalidation—`use()` is a lower-level primitive.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How is React 19’s use() different from standard Hooks like useContext?',
                a: '`use()` can be called inside conditionals, loops, and after early returns—it is exempt from the Rules of Hooks call-order restriction. It can also unwrap Promises via Suspense, though it still must run inside a component or custom Hook.',
              },
              {
                q: 'Why can’t you wrap use(promise) inside a try/catch block?',
                a: 'Because `use()` communicates suspension and rejection to React by throwing back up the render call stack. Catching it locally breaks Suspense. Use `<ErrorBoundary>` or attach `.catch()` to the promise itself.',
              },
            ],
            insights: [
              'Promises passed from Server Components to Client Components must resolve to **serializable** values (JSON, JSX, Dates, Maps, Sets, etc.)—not functions or class instances.',
            ],
          },
          docs: [
            {
              label: 'React 19 Docs: use()',
              url: 'https://react.dev/reference/react/use',
            },
          ],
        },
      ],
    },
    {
      id: 'memoization-effects',
      title: 'Memoization, Compiler & Effects',
      summary:
        'Master referential equality with memo/useMemo/useCallback, adopt the React Compiler, distinguish effect paint phases, and use React 19.2’s useEffectEvent.',
      lessons: [
        {
          id: 'react-memo',
          title: 'React.memo',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Skip unnecessary child re-renders when props remain shallow-equal—and learn why inline objects, children, and Context bypass memoization.',
          prerequisites: ['reconciliation-diffing', 'performance-fundamentals'],
          related: ['use-memo-callback', 'react-compiler', 'profiling-flamegraphs'],
          quick: {
            explanation:
              '`memo(Component)` tells React to skip re-rendering a component if its parent re-rendered and all its props remained shallow-equal (`Object.is`).',
            whatItMeans:
              'A memoized component still re-renders whenever its own `useState`, `useReducer`, or consumed `useContext` changes—only parent-triggered renders are skipped.',
            whyItExists:
              'Sometimes a slow subtree sits beneath a fast-updating parent and cannot be isolated by moving state down or using `children`.',
            whereUsed:
              'Large data-table rows, chart leaves, and children receiving `useDeferredValue`.',
            example: {
              title: 'Memoizing a list row with primitive props',
              language: 'tsx',
              code: `import { memo } from 'react';

interface RowProps {
  id: string;
  label: string;
  selected: boolean;
}

export const TableRow = memo(function TableRow({ id, label, selected }: RowProps) {
  return (
    <tr data-selected={selected}>
      <td>{id}</td>
      <td>{label}</td>
    </tr>
  );
});`,
              explanation:
                'Naming the inner function (`function TableRow`) ensures React DevTools displays a readable name instead of `Anonymous`.',
            },
          },
          deep: {
            overview: [
              'By default, when a parent re-renders, React recursively re-renders every child—even when a child’s props did not change. Wrapping a component in `memo` adds a shallow prop check (`Object.is(prevProp[k], nextProp[k])` for each key) before calling the function.',
              'Remember `memo` is a **performance optimization, not a semantic guarantee**: React may still re-render a memoized component if its internal state changes, its consumed Context updates, or in future internal memory optimizations. Never rely on `memo` for correctness.',
              'Most importantly, before wrapping dozens of components in `memo`, try **structural fixes** first (moving state down to a smaller sibling, passing JSX via `children`)—or enable the **React Compiler**, which inserts fine-grained memoization automatically at build time.',
            ],
            internals: [
              'In Fiber, `memo(Comp)` wraps the component in a `MemoComponent` / `SimpleMemoComponent` Fiber tag. During `beginWork`, React iterates over `Object.keys(prevProps)` and `Object.keys(nextProps)` comparing each property with `Object.is` (unless a custom `arePropsEqual` comparator was supplied).',
              'If all props match, React calls `bailoutOnAlreadyFinishedWork()`—reusing the child Fiber and skipping the entire subtree immediately.',
              'One subtle trap: passing JSX children (`<MemoCard><Badge /></MemoCard>`) allocates a **new element object** inside the parent on every render, so `prevProps.children !== nextProps.children`, silently breaking `memo`!',
            ],
            examples: [
              {
                title: 'Why inline objects/callbacks silently defeat memo()',
                language: 'tsx',
                code: `// BROKEN: new object + new function every parent render -> shallow compare fails!
<MemoChart style={{ marginTop: 8 }} onSelect={id => pick(id)} />

// FIXED: stable module constant + memoized callback
const CHART_STYLE = { marginTop: 8 };
const handleSelect = useCallback((id: string) => pick(id), []);
<MemoChart style={CHART_STYLE} onSelect={handleSelect} />`,
                explanation:
                  '`Object.is({}, {})` is always `false`. Even one un-stabilized prop invalidates `memo` completely.',
                walkthrough: [
                  'Hoist constant objects/arrays out of the component body.',
                  'Stabilize callback props with `useCallback` (or let React Compiler do it).',
                ],
              },
              {
                title: 'Custom comparator caution (never skip function prop updates!)',
                language: 'tsx',
                code: `// Only compare specific props when a deep/custom check is proven cheaper
const Plot = memo(
  function Plot({ points, version }: { points: number[]; version: number }) {
    return <canvas data-v={version} data-count={points.length} />;
  },
  (prev, next) => prev.version === next.version,
);`,
                explanation:
                  'Custom comparators run on *every* parent render—keep them O(1) (like comparing a revision number or ID). Never omit callback props whose closures might go stale!',
                walkthrough: [
                  'Return `true` to skip re-render, `false` to re-render (opposite of `shouldComponentUpdate`).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using JSON.stringify inside a custom memo comparator',
                why: 'Serializing large prop trees on every render is frequently *slower* than just letting React re-render the component.',
              },
              {
                title: 'Ignoring callback props inside a custom comparator',
                why: 'Skipping updates when an `onSubmit` function prop changes leaves the child calling a stale closure with outdated state from an earlier render.',
              },
            ],
            bestPractices: [
              'Profile first—only wrap components whose skipped re-renders save measurable frame time.',
              'Keep memoized props minimal and primitive whenever possible.',
              'Pair `memo` with `useDeferredValue` so the slow child skips urgent keystroke frames.',
              'Prefer React Compiler on modern greenfield projects to eliminate manual `memo` bookkeeping.',
            ],
            realWorld: [
              'Preventing 500 unselected table rows from re-rendering when a user hovers or selects row #12.',
            ],
            performance:
              'If a component’s props change on 95% of renders, `memo` is a net *negative*: you pay the shallow comparison cost *and* still run the render.',
            whenToUse: {
              use: [
                'Pure, frequently parent-re-rendered components with expensive output and stable props.',
                'Slow children receiving deferred values via `useDeferredValue`.',
              ],
              avoid: [
                'Tiny leaf components whose render takes <0.1ms or whose props change on nearly every render.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Does a React.memo component still re-render when Context changes?',
                a: 'Yes. `memo` only bails out of *parent-driven* prop updates. Changes to internal `useState`/`useReducer` or any `useContext` value consumed by the component still trigger a re-render.',
              },
              {
                q: 'Why does wrapping `<MemoCard><span>Hi</span></MemoCard>` break memoization?',
                a: 'JSX compiles to a fresh element object on every parent render. Shallow prop comparison compares `prevProps.children !== nextProps.children`, returns `false`, and forces `<MemoCard>` to re-render.',
              },
            ],
            insights: [
              'In DevTools Profiler, look at whether a `memo` wrapper actually turns bars gray—if it stays colored, inspect "Why did this render?" to catch the single unstable prop.',
            ],
          },
          docs: [
            {
              label: 'React Docs: memo()',
              url: 'https://react.dev/reference/react/memo',
            },
          ],
        },
        {
          id: 'use-memo-callback',
          title: 'useMemo & useCallback',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Cache expensive calculations and preserve referential equality for memoized children and Effects—without paying unnecessary overhead.',
          prerequisites: ['react-memo', 'use-effect'],
          related: ['react-compiler', 'profiling-flamegraphs', 'use-ref'],
          quick: {
            explanation:
              '`useMemo` caches the *result* of a calculation between renders; `useCallback` caches a *function reference* itself. Both recompute only when a dependency in their array changes.',
            whatItMeans:
              '`useCallback(fn, deps)` is literally shorthand for `useMemo(() => fn, deps)`.',
            whyItExists:
              'Preserves object/function identity for `memo()` children and `useEffect` dependency arrays, and skips genuinely expensive synchronous calculations.',
            whereUsed:
              'Sorting/filtering thousands of items, stabilizing context values (`value={{ user, signOut }}`), and passing callbacks to memoized rows.',
            example: {
              title: 'Caching a derived list and a callback',
              language: 'tsx',
              code: `import { useCallback, useMemo } from 'react';

function Catalog({ items, onPick }: { items: { id: string; name: string }[]; onPick: (id: string) => void }) {
  const sorted = useMemo(
    () => [...items].sort((a, b) => a.name.localeCompare(b.name)),
    [items],
  );

  const handlePick = useCallback(
    (id: string) => onPick(id),
    [onPick],
  );

  return <ul>{sorted.map(i => <li key={i.id} onClick={() => handlePick(i.id)}>{i.name}</li>)}</ul>;
}`,
              explanation:
                'Always copy (`[...items]`) before calling `.sort()`, since `Array.prototype.sort` mutates in place and would corrupt React state or props.',
            },
          },
          deep: {
            overview: [
              'Every `useMemo` and `useCallback` call has a **cost**: React allocates a dependency array, compares each dependency with `Object.is` on every render, retains the previous value/closure in Fiber memory, and makes code slightly harder to read. Use them intentionally—not reflexively on `a + b`.',
              'There are only **two legitimate reasons** to memoize manually (when not using the React Compiler): (1) skipping a genuinely **expensive pure calculation** (generally >1ms, verified via `console.time` or Profiler), and (2) maintaining **referential equality** when passing values/functions to a `memo()` child, Context `value`, or a `useEffect` dependency array.',
              'Treat `useMemo` strictly as a **cache**, never for running side effects or guaranteeing once-only execution—React reserves the right to evict cached values in memory-constrained scenarios (such as off-screen `<Activity>` subtrees).',
            ],
            internals: [
              'During mount, `useMemo` executes `create()`, stores `[value, deps]` on the hook’s `memoizedState` node, and returns `value`. On update, `areHookInputsEqual(nextDeps, prevDeps)` loops over every item calling `Object.is`. If every entry matches, React returns the stored `value` immediately without calling `create()`.',
              '`useCallback` stores `[fn, deps]` on the hook node. Crucially, the *new* function literal `() => ...` is **still allocated** in JS memory on every render before being passed into `useCallback`—`useCallback` simply decides whether to *keep returning the old reference* or swap to the new one. That’s why wrapping a handler for a plain unmemoized `<button>` never makes rendering faster.',
            ],
            examples: [
              {
                title: 'Stabilizing Context Provider values',
                language: 'tsx',
                code: `import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';

const AuthCtx = createContext<{ user: string | null; logout: () => void } | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const logout = useCallback(() => setUser(null), []);
  const value = useMemo(() => ({ user, logout }), [user, logout]);

  return <AuthCtx value={value}>{children}</AuthCtx>;
}`,
                explanation:
                  'Without `useMemo`, every unrelated parent render of `AuthProvider` creates a new `{ user, logout }` object reference, forcing *every* `useContext(AuthCtx)` consumer in the entire app to re-render.',
                walkthrough: [
                  '`setUser` is guaranteed stable by React, so `logout` needs an empty dependency array.',
                  '`value` stays referentially identical whenever `user` has not changed.',
                ],
              },
              {
                title: 'When NOT to use useCallback (plain DOM elements)',
                language: 'tsx',
                code: `// Unnecessary: <button> is a native host element, NOT memoized!
import { useState } from 'react';

export function Disclosure() {
  const [open, setOpen] = useState(false);
  return <button aria-expanded={open} onClick={() => setOpen(true)}>Open</button>;
}
// A native button does not benefit from a memoized callback by itself.`,
                explanation:
                  'Host elements (`<button>`, `<div>`) do not bail out on callback identity; caching the handler adds hook allocation overhead for zero gain.',
                walkthrough: [
                  'Remove `useCallback` unless the prop flows into a `memo()` component, a custom hook expecting stability, or a `useEffect` dependency.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Omitting reactive dependencies to "force" a value to stay cached',
                why: 'Creates stale closures that silently compute wrong totals or send outdated IDs to the server. Always keep `eslint-plugin-react-hooks` exhaustive-deps enabled.',
              },
              {
                title: 'Running side effects inside useMemo',
                why: '`useMemo` runs during the render phase (which may run multiple times or get discarded). Use `useEffect` or event handlers for side effects.',
              },
            ],
            bestPractices: [
              'Measure calculation cost first; skip `useMemo` for trivial string/math/small-array work.',
              'Memoize Context Provider `value` objects in high-fan-out trees.',
              'Satisfy `exhaustive-deps` honestly—if a dependency changes too often, move it into the function or use `useEffectEvent` (for Effects).',
              'If adopting React Compiler, let it handle memoization automatically and reserve manual `useMemo` only for rare explicit escape hatches.',
            ],
            realWorld: [
              'Keeping client-side filtering/sorting snappy on 5,000-row datasets.',
              'Preventing cascading Context re-renders across deeply nested dashboard shells.',
            ],
            performance:
              'Inline arrow functions cost nanoseconds; unnecessary `useMemo`/`useCallback` wrappers add Fiber hook nodes and dep-array checks that clutter profiles and code reviews.',
            whenToUse: {
              use: [
                'Genuinely expensive pure derivations (>1ms).',
                'Stabilizing references passed to `memo()` components, Context values, or Effect deps.',
              ],
              avoid: [
                'Wrapping simple primitives, short `.map()` calls, or `onClick` handlers on plain `<button>` tags.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Does useCallback prevent the inner function from being recreated on every render?',
                a: 'No—JavaScript still evaluates and allocates the function expression before passing it to `useCallback`. What `useCallback` does is *preserve and return the previous function reference* when dependencies stay unchanged, enabling downstream `memo()` or `useEffect` equality checks to bail out.',
              },
              {
                q: 'Why is wrapping Context value in useMemo so impactful?',
                a: 'Context compares old and new values with `Object.is`. Passing an inline object literal guarantees a new reference on every provider re-render, forcing every descendant reading that context to re-render—even if none of the fields changed.',
              },
            ],
            insights: [
              'React’s compiler philosophy flips the question from "Where should I sprinkle `useMemo`?" to "Is my code pure enough for the compiler to memoize automatically?"',
            ],
          },
          docs: [
            {
              label: 'React Docs: useMemo',
              url: 'https://react.dev/reference/react/useMemo',
            },
            {
              label: 'React Docs: useCallback',
              url: 'https://react.dev/reference/react/useCallback',
            },
          ],
        },
        {
          id: 'react-compiler',
          title: 'React Compiler',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Understand how the React Compiler performs build-time automatic memoization based on the Rules of React—and when to opt out with "use no memo".',
          prerequisites: ['react-memo', 'use-memo-callback', 'pure-rendering-basics'],
          related: ['profiling-flamegraphs', 'fiber-architecture'],
          quick: {
            explanation:
              'The React Compiler is a build-time tool (Babel/Vite/SWC plugin) that automatically analyzes your components and inserts fine-grained memoization for values, JSX elements, and callbacks—removing most manual `memo`, `useMemo`, and `useCallback` code.',
            whatItMeans:
              'Instead of asking humans to maintain dependency arrays, the compiler reads data dependencies statically at compile time and caches JSX chunks and calculations automatically.',
            whyItExists:
              'Manual memoization is tedious, error-prone (stale deps, broken inline props), and clutters codebases.',
            whereUsed:
              'Modern React 18/19 Vite, Next.js, and React Native apps opting into automatic optimization.',
            example: {
              title: 'Enabling React Compiler with Vite 8',
              language: 'ts',
              code: `import { defineConfig } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';

// Install @rolldown/plugin-babel and babel-plugin-react-compiler as dev dependencies.
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
});`,
              explanation:
                'With the plugin active, plain components written following the Rules of React automatically receive fine-grained value and JSX memoization.',
            },
          },
          deep: {
            overview: [
              'Unlike naive AST rewrites that wrap every expression in `useMemo`, the **React Compiler** lowers component code into a custom **High-Level Intermediate Representation (HIR)**, runs control-flow and alias/mutability analysis, groups reactive values into minimal **memo scopes**, and emits a tiny runtime cache array (`useMemoCache(size)` from `react/compiler-runtime`).',
              'Because the compiler analyzes *control flow* too, it can even memoize **conditional branches and individual JSX elements** inside a single component—something hand-written `useMemo` + `React.memo` rarely achieves cleanly.',
              'The single prerequisite is obeying the **Rules of React**: pure components and hooks, immutable props/state, and no mutations of values after passing them to JSX or hooks. When the compiler encounters code violating those rules, it safely **bails out** of compiling that specific function (and reports diagnostics via `eslint-plugin-react-hooks`).',
            ],
            internals: [
              'At runtime, compiled output calls `const $ = _c(4);` to allocate a fixed-length slot array stored directly on the Fiber. Each memo scope checks `if ($[0] !== propA) { t0 = <Header title={propA} />; $[0] = propA; $[1] = t0; } else { t0 = $[1]; }`.',
              'Checking flat array slots with `!==` avoids allocating dependency arrays and closures on every render—making compiler-generated memoization leaner than manual `useMemo` / `useCallback`.',
              'Notice the escape hatch: adding `"use no memo";` at the top of a component or hook opts that specific function out of compilation while debugging a legacy mutation or third-party library conflict.',
            ],
            examples: [
              {
                title: 'Conceptual output of a compiled component',
                language: 'tsx',
                code: `// What you write:
function Greeting({ name }: { name: string }) {
  return <h1 className="hero">Hello, {name}</h1>;
}

// Conceptually what React Compiler emits:
function CompiledGreeting({ name }: { name: string }) {
  const $ = _c(2);
  let t0;
  if ($[0] !== name) {
    t0 = <h1 className="hero">Hello, {name}</h1>;
    $[0] = name;
    $[1] = t0;
  } else {
    t0 = $[1];
  }
  return t0;
}`,
                explanation:
                  'Zero manual `memo()` wrapper, zero dependency arrays—and `<h1 />` keeps the exact same element identity as long as `name` stays identical.',
                walkthrough: [
                  '`_c(2)` allocates a 2-slot cache array on the Fiber once at mount.',
                  'Slot 0 stores the previous input (`name`); slot 1 stores the memoized JSX element.',
                ],
              },
              {
                title: 'Targeted opt-out with "use no memo"',
                language: 'tsx',
                code: `function LegacyChartWrapper({ data }: { data: number[] }) {
  'use no memo';
  // Temporarily opt out while migrating a library that relies on prop mutation
  return <ThirdPartyChart values={data} />;
}`,
                explanation:
                  'Use `"use no memo"` strictly as a temporary debugging or compatibility escape hatch, never as a default.',
                walkthrough: [
                  'Add a comment explaining why compilation is skipped and link a tracking issue.',
                  'Fix the underlying Rules of React violation so the directive can be removed.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Mutating arrays/objects after creating them in render',
                why: 'Breaks the compiler’s immutability assumption and triggers lint errors or bailouts.',
              },
              {
                title: 'Deleting all manual useMemo blindly before measuring',
                why: 'When `useMemo` is purely for semantic reference stability with an uncompiled third-party library or very complex computation, keep/verify carefully during migration.',
              },
            ],
            bestPractices: [
              'Run the React Compiler ESLint rules first to locate Rules of React violations incrementally.',
              'Roll out the compiler directory-by-directory in large legacy codebases using targeted config options.',
              'Look for the ✨ "Memo ✨" badge in React DevTools Components tree to verify a component was compiled.',
              'Pair compiler adoption with production profiling to confirm reduced commit durations.',
            ],
            realWorld: [
              'Deployed in production across Meta (Instagram, Facebook) cutting wasted re-renders significantly with zero manual memoization overhead.',
              'Allowing product teams to write idiomatic readable React without `useCallback` clutter on every prop.',
            ],
            performance:
              'Adds modest build-time compilation overhead (typically seconds on large apps) while reducing runtime wasted renders and avoiding closure allocations from manual `useCallback`.',
            whenToUse: {
              use: [
                'Modern React 18/19 codebases adhering to pure rendering and ESLint rules.',
              ],
              avoid: [
                'Codebases heavily mutating props/state until those components are cleaned up or opted out.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does React Compiler differ from simply wrapping every component in React.memo?',
                a: 'The compiler analyzes reactive data flow inside each component and memoizes *sub-expressions, individual JSX blocks, and values* using a flat Fiber slot cache (`useMemoCache`). It works even for components that read changing state or take `children`, and skips overhead when values change unconditionally.',
              },
              {
                q: 'What happens when React Compiler encounters a component that breaks the Rules of React?',
                a: 'Rather than silently producing buggy code, the compiler safely skips compiling that specific component/hook and reports a diagnostic via ESLint.',
              },
            ],
            insights: [
              'Even with React Compiler, architectural optimizations—virtualizing 50,000 rows, colocation, code splitting, and eliminating network waterfalls—remain essential engineering skills.',
            ],
          },
          docs: [
            {
              label: 'React Docs: React Compiler',
              url: 'https://react.dev/learn/react-compiler',
            },
          ],
        },
        {
          id: 'layout-insertion-effects',
          title: 'useLayoutEffect vs useEffect vs useInsertionEffect',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Pick the exact effect hook for your timing requirement across CSS injection, synchronous DOM measurement, and non-blocking post-paint synchronization.',
          prerequisites: ['render-commit-phases', 'use-effect'],
          related: ['use-effect-event', 'memory-leaks-debugging'],
          quick: {
            explanation:
              'The effect hooks serve different contracts. Use `useInsertionEffect` for CSS-in-JS style insertion, `useLayoutEffect` for measurements before paint, and `useEffect` for most external synchronization. Passive Effects can run before paint for some interactions.',
            whatItMeans:
              '99% of application code belongs in `useEffect`. Reach for `useLayoutEffect` only to prevent visual flicker; leave `useInsertionEffect` to CSS-in-JS library authors.',
            whyItExists:
              'Separating timing lets apps stay fast (non-blocking `useEffect`) while still supporting zero-flicker tooltips and dynamic stylesheet injection.',
            whereUsed:
              'Tooltip clamping, auto-scroll anchors, CSS-in-JS style injection, and external subscriptions.',
            example: {
              title: 'Side-by-side timing overview',
              language: 'text',
              code: `DOM updated by React
  ├── 1. useInsertionEffect  (no refs yet; inject <style> tags)
  ├── 2. Refs attached to new DOM nodes
  ├── 3. useLayoutEffect     (synchronous, blocks browser paint; measure DOM)
  ├── 4. Browser paints pixels to screen
  └── 5. useEffect           (asynchronous, non-blocking; fetch/subscribe/log)`,
              explanation:
                'Every step earlier than browser paint holds up the frame—so only step 3 or 1 should run when paint ordering actually matters.',
            },
          },
          deep: {
            overview: [
              'Choosing the wrong effect timing causes either **visible flicker** (using `useEffect` to move an element *after* the browser already painted it in the wrong spot) or **sluggish frames** (using `useLayoutEffect` for heavy work that blocks the browser from painting).',
              '`useLayoutEffect` runs synchronously immediately after React commits DOM mutations and updates refs—guaranteeing that any `setState` inside it triggers a second render and commits *before* the user sees a single frame.',
              '`useInsertionEffect` is intentionally restricted: it fires *before* layout effects and *before* DOM refs are attached, and cannot call `setState`. Its sole design purpose is letting CSS-in-JS libraries (like Emotion or styled-components) inject `<style>` rules before `useLayoutEffect` triggers browser layout recalculation.',
            ],
            internals: [
              'Insertion Effects run during commit before layout Effects. Their timing relative to DOM mutations is not guaranteed, and refs are not attached yet. Layout Effect setup runs before paint. Passive Effect timing can vary, so avoid relying on a fixed paint boundary.',
              'On the **server** (SSR), none of these three effect hooks execute. React prints a warning if `useLayoutEffect` renders on the server—avoiding it either by keeping SSR-safe fallback layouts or guarding client-only measurement behind `useEffect` / `useSyncExternalStore`.',
            ],
            examples: [
              {
                title: 'Zero-flicker auto-scroll to latest chat message',
                language: 'tsx',
                code: `import { useLayoutEffect, useRef } from 'react';

export function ChatLog({ messages }: { messages: { id: string; text: string }[] }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  return (
    <div ref={boxRef} className="h-80 overflow-y-auto">
      {messages.map(m => <p key={m.id}>{m.text}</p>)}
    </div>
  );
}`,
                explanation:
                  'Setting `scrollTop` in `useLayoutEffect` positions the scrollbar at the bottom *before* paint so users never see messages flash at the top and jump down.',
                walkthrough: [
                  'Wait until `messages.length` changes and React appends the new DOM nodes.',
                  'Read `scrollHeight` and jump `scrollTop` synchronously before the frame displays.',
                ],
              },
              {
                title: 'Dynamic style insertion (library author pattern)',
                language: 'tsx',
                code: `import { useInsertionEffect } from 'react';

const inserted = new Set<string>();

export function useDynamicRule(key: string, cssText: string) {
  useInsertionEffect(() => {
    if (inserted.has(key)) return;
    const style = document.createElement('style');
    style.textContent = cssText;
    document.head.appendChild(style);
    inserted.add(key);
  }, [key, cssText]);
}`,
                explanation:
                  'Inserting styles during `useInsertionEffect` avoids triggering redundant layout recalculation inside `useLayoutEffect`.',
                walkthrough: [
                  'Never read DOM refs or call `setState` inside `useInsertionEffect`.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using useLayoutEffect to fetch data',
                why: 'Blocks paint synchronously while offering zero benefit because `fetch` resolves asynchronously later anyway.',
              },
              {
                title: 'Suppressing SSR useLayoutEffect warnings with unsafe typeof window checks everywhere',
                why: 'Ensure the visual mismatch is handled cleanly (CSS-first layout or client-only portal/popover) rather than causing hydration mismatches.',
              },
            ],
            bestPractices: [
              'Start with `useEffect` (or better yet, pure render derivation / event handler) 99% of the time.',
              'Switch to `useLayoutEffect` only after observing a genuine pre-paint layout jump.',
              'Keep `useLayoutEffect` callbacks tiny—under 1–2ms.',
            ],
            realWorld: [
              'Tooltip, popover, and dropdown collision positioning.',
              'Measuring text widths to auto-size inputs or canvas overlays before first paint.',
            ],
            performance:
              'Every `useLayoutEffect` read (`getBoundingClientRect`) followed by a write (`el.style.left = ...`) can cause a forced synchronous reflow if done across many sibling rows in one commit.',
            whenToUse: {
              use: [
                '`useEffect`: external sync, subscriptions, analytics, timers.',
                '`useLayoutEffect`: DOM measurement and pre-paint positioning.',
                '`useInsertionEffect`: CSS-in-JS runtime library internals only.',
              ],
              avoid: [
                'Avoid all three when a pure render computation or event handler solves the job.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Explain the exact execution order of useInsertionEffect, useLayoutEffect, and useEffect.',
                a: 'Insertion Effects run before layout Effects, with refs not yet attached. Layout Effects run before paint. Passive Effects often run after paint, but interaction-driven Effects may run earlier.',
              },
              {
                q: 'Why does React warn when useLayoutEffect is used during SSR?',
                a: 'Because effects never execute on the server, if a component relies on `useLayoutEffect` to alter visible layout or text, the initial SSR HTML will not match the post-hydration client UI—causing layout jumps or hydration issues.',
              },
            ],
            insights: [
              'Before reaching for `useLayoutEffect` to measure layout, ask whether modern CSS (`position-anchor`, CSS Grid, `aspect-ratio`, `scroll-snap`, or `overscroll-behavior`) eliminates the JavaScript measurement entirely.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useLayoutEffect',
              url: 'https://react.dev/reference/react/useLayoutEffect',
            },
            {
              label: 'React Docs: useInsertionEffect',
              url: 'https://react.dev/reference/react/useInsertionEffect',
            },
          ],
        },
        {
          id: 'use-effect-event',
          title: 'useEffectEvent (React 19.2)',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Separate reactive Effect dependencies from non-reactive event logic cleanly without stale closures, ref hacks, or eslint-disable comments.',
          prerequisites: ['use-effect', 'you-might-not-need-effect'],
          related: ['layout-insertion-effects', 'custom-hook-patterns'],
          quick: {
            explanation:
              '`useEffectEvent` (stable in React 19.2) lets you extract non-reactive callback logic out of `useEffect` so it always reads the latest props and state *without* re-running the Effect.',
            whatItMeans:
              'Works like a DOM event handler attached to an Effect: always sees fresh values, never goes in the dependency array.',
            whyItExists:
              'Previously, reading a `theme` or `onMessage` prop inside a WebSocket or interval Effect forced you to either reconnect on every theme toggle or dangerously disable `exhaustive-deps`.',
            whereUsed:
              'Chat/WebSocket connections, analytics page-view logging, timers/intervals, and global event listeners inside Effects.',
            example: {
              title: 'Chat room reads latest theme without reconnecting',
              language: 'tsx',
              code: `import { useEffect, useEffectEvent } from 'react';

export function ChatRoom({ roomId, theme }: { roomId: string; theme: 'light' | 'dark' }) {
  const onConnected = useEffectEvent(() => {
    showToast('Connected!', theme); // Always reads the latest theme!
  });

  useEffect(() => {
    const conn = createConnection(roomId);
    conn.on('connected', () => onConnected());
    conn.connect();
    return () => conn.disconnect();
  }, [roomId]); // Only reconnects when roomId changes!

  return <section data-theme={theme}>Room: {roomId}</section>;
}`,
              explanation:
                'Toggling `theme` no longer disconnects and reconnects the WebSocket, yet when the connection opens it displays the toast using the *current* theme.',
            },
          },
          deep: {
            overview: [
              'Every experienced React engineer has wrestled with this dilemma: an Effect subscribes to `roomId`, and inside its callback wants to call `showToast("Connected", theme)`. Putting `theme` in the dependency array causes the WebSocket to tear down and reconnect every time the user flips dark mode. Leaving `theme` out creates a **stale closure** and violates `react-hooks/exhaustive-deps`.',
              'Before **React 19.2**, teams worked around this with awkward `latestThemeRef.current = theme` patterns or `// eslint-disable-next-line`. **`useEffectEvent`** solves the problem directly and officially at the framework level: it marks a function as an **Effect Event**—non-reactive logic that always observes the latest committed props and state while staying excluded from Effect dependency arrays.',
              'The rule for deciding what belongs inside `useEffectEvent` is simple: **does a change to this value mean React should re-synchronize the external system?** If yes (`roomId`, `url`), keep it reactive in the dependency array. If no (`theme`, `currentUser.locale`, logging metadata), read it inside `useEffectEvent`.',
            ],
            internals: [
              'Under the hood, React swaps the function implementation stored on the Effect Event’s Fiber hook node after commit (just before Effects run), giving callers a wrapper that always invokes the *latest* closure from the committed render.',
              'Strict guardrails enforce correctness: (1) **only call an Effect Event from inside `useEffect` / `useLayoutEffect` / `useInsertionEffect`**—never inside render or event handlers, (2) **never pass an Effect Event to another component or hook** as a prop, and (3) **never list it in a dependency array** (updated `eslint-plugin-react-hooks` enforces all three automatically).',
            ],
            examples: [
              {
                title: 'Logging page visits with fresh cart count without re-firing',
                language: 'tsx',
                code: `import { useEffect, useEffectEvent } from 'react';

export function PageAnalytics({ url, cartItems }: { url: string; cartItems: number }) {
  const onVisit = useEffectEvent((visitedUrl: string) => {
    logAnalytics('page_view', { url: visitedUrl, cartItems });
  });

  useEffect(() => {
    onVisit(url);
  }, [url]); // Adding an item to cart won't log a fake duplicate page_view!

  return null;
}`,
                explanation:
                  'Changing `cartItems` does not trigger a fake page view, while navigating to a new `url` accurately reports the latest cart count.',
                walkthrough: [
                  '`url` is reactive (changing it *is* a new visit).',
                  '`cartItems` is read snapshot-style inside `onVisit` without re-triggering the Effect.',
                ],
              },
              {
                title: 'Why passing a reactive prop as an argument matters',
                language: 'tsx',
                code: `// Pass reactive values (like roomId) as parameters when timing matters
const onLog = useEffectEvent((activeRoom: string) => {
  sendMetric(activeRoom, theme);
});`,
                explanation:
                  'If the Effect sets up a delayed timer, passing `roomId` as an explicit parameter ensures the log captures the room that originally started the connection rather than a newer room after navigation.',
                walkthrough: [
                  'Explicit arguments freeze the event-time value cleanly.',
                  'Values read directly inside `useEffectEvent` reflect the *latest* committed render.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using useEffectEvent just to silence the exhaustive-deps linter',
                why: 'If you hide a *truly reactive* dependency (like `roomId` or `userId`) inside `useEffectEvent`, your Effect will fail to re-subscribe when that ID changes—creating subtle bugs.',
              },
              {
                title: 'Calling an Effect Event from an onClick handler or passing it as a prop',
                why: 'Effect Events are tightly tied to the component’s Effect lifecycle; passing them around or invoking them from UI events violates React’s rules and breaks future compiler guarantees.',
              },
            ],
            bestPractices: [
              'Always ask: "Should changing this value tear down and restart my Effect?" Put "No" values inside `useEffectEvent`.',
              'Keep `eslint-plugin-react-hooks` updated so Effect Event rules are verified automatically.',
              'Remember normal event handlers (`onClick`, `onSubmit`) are already non-reactive—never wrap those in `useEffectEvent`.',
            ],
            realWorld: [
              'WebSocket chat clients reading latest notification preferences without dropping live connections.',
              'Video players emitting telemetry events with fresh user/plan metadata without re-initializing playback.',
              'Intervals reading latest step counters without resetting the 1-second tick cadence.',
            ],
            performance:
              'Prevents expensive unnecessary Effect teardowns and reconnections (e.g., WebSocket handshakes, timers, canvas resets) while maintaining zero stale-closure bugs.',
            whenToUse: {
              use: [
                'When an Effect needs the *latest* value of a prop/state without re-synchronizing when that value changes.',
              ],
              avoid: [
                'When a value *should* cause the Effect to re-run (keep it in the dependency array).',
                'On older React versions (< 19.2), use a ref-holder pattern carefully only when truly necessary.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What exact problem does React 19.2’s useEffectEvent solve?',
                a: 'It lets you read the latest props and state inside an Effect without putting them in the dependency array—eliminating both stale closures and unnecessary Effect teardowns/reconnections when non-reactive values (like `theme` or logging flags) change.',
              },
              {
                q: 'Can you pass the function returned by useEffectEvent to a child component as a prop?',
                a: 'No. Effect Events may only be declared and invoked inside the same component’s Effects. Pass regular callbacks or `useCallback` to child components.',
              },
            ],
            insights: [
              'Separating *synchronization triggers* (dependency array) from *event reactions* (`useEffectEvent`) finally makes React’s Effect mental model completely honest with zero linter suppressions.',
            ],
          },
          docs: [
            {
              label: 'React 19.2 Docs: useEffectEvent',
              url: 'https://react.dev/reference/react/useEffectEvent',
            },
            {
              label: 'React Docs: Separating Events from Effects',
              url: 'https://react.dev/learn/separating-events-from-effects',
            },
          ],
        },
      ],
    },
    {
      id: 'escape-hatches-ssr',
      title: 'Specialized APIs, Resilience & SSR',
      summary:
        'Connect safely to external stores, expose controlled ref handles in React 19, isolate crashes with Error Boundaries, render outside the DOM tree with Portals, and master streaming SSR hydration.',
      lessons: [
        {
          id: 'use-sync-external-store',
          title: 'useSyncExternalStore',
          level: 'Advanced',
          readTime: '12 min',
          summary:
            'Subscribe to browser APIs and non-React stores safely without tearing in concurrent renders or SSR hydration mismatches.',
          prerequisites: ['concurrent-rendering', 'use-effect'],
          related: ['batching-tearing', 'web-storage-sync', 'zustand'],
          quick: {
            explanation:
              '`useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)` is React’s official hook for reading data that lives *outside* React (Redux, Zustand, `window.matchMedia`, `navigator.onLine`, `localStorage`).',
            whatItMeans:
              'React subscribes to change notifications and verifies every component in the same render pass reads the *exact same* snapshot—preventing concurrent tearing.',
            whyItExists:
              'Subscribing manually with `useState` + `useEffect` can miss updates between render and commit and cause inconsistent ("torn") UI during interruptible renders.',
            whereUsed:
              'State management libraries (Zustand, Redux, Jotai), online/offline hooks, media queries, and cross-tab storage sync.',
            example: {
              title: 'SSR-safe online status hook',
              language: 'tsx',
              code: `import { useSyncExternalStore } from 'react';

function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true, // Server snapshot matches initial hydration!
  );
}`,
              explanation:
                'Providing the third `getServerSnapshot` argument avoids hydration mismatches when rendering on the server where `navigator` does not exist.',
            },
          },
          deep: {
            overview: [
              'In concurrent React, rendering can pause between two components that read the same external global store. If a WebSocket or event mutates that external store mid-render, Component A renders `"logged in"` while Component B renders `"logged out"`—a classic bug called **tearing**.',
              '`useSyncExternalStore` solves tearing and eliminates the stale-window gap between render and `useEffect` mount. Whenever the external store mutates during a render pass, React detects that `getSnapshot()` returned a different value (`Object.is`) and **synchronously re-renders** the affected tree with the consistent latest snapshot.',
              'The hook expects three arguments: `subscribe(onStoreChange)` (returns an unsubscribe function), `getSnapshot()` (returns an **immutable or cached** snapshot value), and optional `getServerSnapshot()` (used during SSR and initial client hydration).',
            ],
            internals: [
              'React compares consecutive `getSnapshot()` return values using `Object.is`. If `getSnapshot()` returns a brand-new object literal (`{ width: window.innerWidth }`) on every call even when nothing changed, React sees `Object.is(prev, next) === false`, assumes the store mutated constantly, and throws an infinite-loop error ("The result of getSnapshot should be cached").',
              'Because synchronous consistency takes priority over interruption, updates triggered by `useSyncExternalStore` force a synchronous re-render—meaning external stores cannot currently opt into `startTransition` interruptible rendering natively without buffering state through React state.',
              'Define `subscribe` **outside** the component (or wrap it in `useCallback`). If `subscribe` changes reference on every render, React unsubscribes and re-subscribes on every single commit.',
            ],
            examples: [
              {
                title: 'Caching derived object snapshots safely',
                language: 'ts',
                code: `let cached = { width: window.innerWidth, height: window.innerHeight };

function getViewportSnapshot() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (cached.width !== width || cached.height !== height) {
    cached = { width, height };
  }
  return cached; // Same reference when unchanged!
}`,
                explanation:
                  'Returning a cached object reference whenever dimensions stay equal satisfies React’s `Object.is` check and prevents infinite re-render loops.',
                walkthrough: [
                  'Primitives (`boolean`, `string`, `number`) compare by value automatically.',
                  'Objects/arrays returned from `getSnapshot()` *must* be referentially stable until the underlying data actually changes.',
                ],
              },
              {
                title: 'Subscribing to CSS media queries cleanly',
                language: 'tsx',
                code: `import { useCallback, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onStoreChange);
      return () => mql.removeEventListener('change', onStoreChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}`,
                explanation:
                  'Zero initial flash, clean listener teardown, automatic updates when resizing or switching OS dark mode, and full SSR safety.',
                walkthrough: [
                  '`useCallback` memoizes `subscribe` by `query` so React only re-subscribes when the media query string changes.',
                  '`getSnapshot` returns a boolean primitive directly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Returning a fresh object or array literal from getSnapshot()',
                wrong: `useSyncExternalStore(sub, () => ({ x: store.x })) // Infinite loop!`,
                right: `useSyncExternalStore(sub, () => store.x) // Primitive or cached ref`,
                why: '`Object.is(newObj, prevObj)` is always `false`, forcing React into an endless re-render cycle.',
              },
              {
                title: 'Omitting getServerSnapshot in SSR apps',
                why: 'Throws "Missing getServerSnapshot, which is required for server-rendered content" during SSR/hydration.',
              },
            ],
            bestPractices: [
              'Prefer primitives from `getSnapshot()` (multiple calls are cheap) or cache returned object snapshots.',
              'Hoist `subscribe` outside components or stabilize it with `useCallback`.',
              'Always provide `getServerSnapshot` matching the safe default server HTML.',
              'Keep app UI state inside React (`useState`/`useReducer`); use `useSyncExternalStore` strictly for genuinely external data sources.',
            ],
            realWorld: [
              'How Redux (`useSelector`), Zustand, and React Router subscribe safely under React 18/19.',
              'Syncing `document.visibilityState`, `navigator.onLine`, `localStorage`, and `prefers-reduced-motion`.',
            ],
            performance:
              'When multiple components subscribe to the same store, prefer granular primitive selectors so an unrelated slice change leaves unaffected components bailed out.',
            whenToUse: {
              use: [
                'Integrating browser APIs or third-party mutable stores with concurrent React and SSR.',
              ],
              avoid: [
                'Do not replace ordinary `useState` / `useReducer` / `useContext` when data naturally belongs inside React.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why shouldn’t you just subscribe to an external store using useState + useEffect?',
                a: 'Two reasons: (1) a store mutation can happen in the gap between render and when `useEffect` subscribes (missed update), and (2) during interruptible concurrent renders, different components can read different versions of the mutable store (tearing). `useSyncExternalStore` guarantees consistency.',
              },
              {
                q: 'Why does returning a new object from getSnapshot() cause an infinite loop?',
                a: 'React checks whether the snapshot changed using `Object.is`. A newly allocated object always fails `Object.is`, convincing React the store changed again and triggering repeated re-renders.',
              },
            ],
            insights: [
              'Notice the deliberate trade-off: `useSyncExternalStore` guarantees tear-free consistency by opting its updates out of interruptible transitions when the store changes mid-render.',
            ],
          },
          docs: [
            {
              label: 'React Docs: useSyncExternalStore',
              url: 'https://react.dev/reference/react/useSyncExternalStore',
            },
          ],
        },
        {
          id: 'use-imperative-handle-ref-prop',
          title: 'React 19 ref Prop, Ref Cleanups & useImperativeHandle',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Pass ref as an ordinary prop (no forwardRef needed), return cleanup functions from ref callbacks, and expose minimal imperative APIs safely.',
          prerequisites: ['use-ref', 'props-defaults'],
          related: ['design-systems-headless', 'memory-leaks-debugging', 'ts-props-events-refs'],
          quick: {
            explanation:
              'In **React 19**, function components accept `ref` directly as a regular prop (replacing `forwardRef`). Ref callbacks can also return a **cleanup function**, and `useImperativeHandle` lets you expose a minimal custom API instead of the entire raw DOM node.',
            whatItMeans:
              'Less boilerplate when wrapping `<input>` or `<button>`, automatic teardown when DOM nodes unmount, and stronger encapsulation for imperative actions like `.focus()` or `.scrollToItem()`.',
            whyItExists:
              'Declarative props solve 95% of UI—imperative handles bridge the remaining 5% (focus, text selection, media playback, scrolling) cleanly.',
            whereUsed:
              'Design system input wrappers, rich-text editors, video players, modal focus targets, and ResizeObserver bindings.',
            example: {
              title: 'React 19 ref as a plain prop (no forwardRef)',
              language: 'tsx',
              code: `import type { Ref } from 'react';

interface InputProps {
  label: string;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, ref }: InputProps) {
  return (
    <label>
      {label}
      <input ref={ref} type="text" />
    </label>
  );
}`,
              explanation:
                'React 19 passes `ref` right inside `props`. You only need `forwardRef` when publishing libraries that must support React 18.',
            },
          },
          deep: {
            overview: [
              'For years, passing a `ref` to a custom React component required wrapping it in `React.forwardRef((props, ref) => ...)` because `ref` was stripped from `props` alongside `key`. **React 19 eliminated that restriction**: `ref` is now an ordinary prop on function components, and `forwardRef` is slated for eventual deprecation.',
              'React 19 also upgraded **callback refs** so they can return a **cleanup function**, mirroring `useEffect` ergonomics. Previously, React called your callback with `node` on mount and `null` on unmount—forcing awkward `if (node)` branching. Returning `() => cleanup()` makes attaching `ResizeObserver`s, focus listeners, or third-party widgets dramatically cleaner and leak-free.',
              'When exposing a raw DOM node leaks too many implementation details (allowing a parent to call `.remove()` or mutate styles directly), **`useImperativeHandle(ref, createHandle, deps)`** restricts the exposed object to a small intentional surface such as `{ focus(), clear(), selectAll() }`.',
            ],
            internals: [
              'Internally, React detaches old refs (invoking the React 19 cleanup function—or calling the legacy callback with `null`) during the Commit **Mutation** phase, and attaches new refs during the Commit **Layout** phase right before `useLayoutEffect` fires.',
              'Note that returning a cleanup function from a callback ref changes React’s contract: React will **not** call your ref callback a second time with `null` on unmount if a cleanup function was returned (so avoid accidental implicit returns like `ref={node => arr.push(node)}` which returns a number—React 19 warns in dev and TS enforces `void | (() => void)`!).',
            ],
            examples: [
              {
                title: 'React 19 ref callback returning a cleanup function',
                language: 'tsx',
                code: `export function MeasuredBox({ onResize }: { onResize: (w: number) => void }) {
  return (
    <div
      ref={node => {
        if (!node) return;
        const observer = new ResizeObserver(([entry]) => {
          onResize(entry.contentRect.width);
        });
        observer.observe(node);
        return () => observer.disconnect(); // Runs automatically on unmount!
      }}
    >
      Resizable content
    </div>
  );
}`,
                explanation:
                  'Zero `useRef`, zero `useEffect`, and zero risk of observing a `null` node—cleanup runs deterministically when the element leaves the DOM.',
                walkthrough: [
                  'Note that `node` is guaranteed non-null when the setup callback executes.',
                  'When the element unmounts (or the callback identity changes), React runs the returned teardown function.',
                ],
              },
              {
                title: 'Encapsulating a custom handle with useImperativeHandle',
                language: 'tsx',
                code: `import { useImperativeHandle, useRef, type Ref } from 'react';

export interface SearchBoxHandle {
  focus: () => void;
  clear: () => void;
}

export function SearchBox({ ref }: { ref?: Ref<SearchBoxHandle> }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    clear: () => {
      if (inputRef.current) inputRef.current.value = '';
    },
  }), []);

  return <input ref={inputRef} type="search" aria-label="Search" />;
}`,
                explanation:
                  'Parents can call `searchRef.current?.focus()` or `.clear()` without gaining arbitrary access to the inner `<input>` DOM node.',
                walkthrough: [
                  'Keep the handle minimal and strongly typed with an exported interface.',
                  'Pass an empty dependency array `[]` when the handle methods only touch stable refs.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Implicitly returning a value from a callback ref in React 19',
                wrong: `<input ref={el => (myRef.current = el)} /> // Returns el!`,
                right: `<input ref={el => { myRef.current = el; }} /> // Block body returns void`,
                why: 'React 19 treats returned values from ref callbacks as cleanup functions—wrap assignments in `{ ... }` braces.',
              },
              {
                title: 'Overusing imperative handles for things props should express',
                why: 'If state like `isOpen` or `value` can flow declaratively as props, never hide it behind `modalRef.current.open()`.',
              },
            ],
            bestPractices: [
              'Accept `ref` directly as a prop in React 19 application code; keep `forwardRef` only for React 18 library compatibility.',
              'Use ref cleanup functions for DOM-coupled subscriptions (`ResizeObserver`, `IntersectionObserver`, third-party widgets).',
              'Use `useImperativeHandle` only for genuinely imperative actions (`focus`, `scrollIntoView`, `play/pause`, `reset`).',
            ],
            realWorld: [
              'Form libraries focusing the first invalid field after submission.',
              'Media players exposing `.seekTo()` / `.togglePlay()` without leaking raw `<video>` DOM internals.',
            ],
            performance:
              'Passing a new inline callback ref every render detaches and re-attaches the ref (running cleanup + setup) on every commit—stabilize heavy observer callbacks with `useCallback`.',
            whenToUse: {
              use: [
                'Forwarding DOM access in reusable UI inputs.',
                'Attaching cleanup-safe observers to dynamic elements.',
                'Exposing narrow imperative APIs on encapsulated widgets.',
              ],
              avoid: [
                'Do not drive ordinary application state or conditional rendering through refs.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What changed about refs in React 19?',
                a: 'Function components can now receive `ref` directly as a regular prop (no `forwardRef` needed), and callback refs can return a cleanup function that React runs automatically on unmount or callback change.',
              },
              {
                q: 'Why does React 19 warn on `<input ref={el => (myRef.current = el)} />`?',
                a: 'An arrow function without braces implicitly returns `el`, which collides with the new ref cleanup function feature. Adding braces `{ myRef.current = el; }` returns `undefined`.',
              },
            ],
            insights: [
              'If you still write custom React libraries targeting React 18 and 19, `forwardRef` continues to work safely in React 19 until React officially removes it in a future major.',
            ],
          },
          docs: [
            {
              label: 'React 19 Blog: ref as a Prop & Cleanup Functions',
              url: 'https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop',
            },
            {
              label: 'React Docs: useImperativeHandle',
              url: 'https://react.dev/reference/react/useImperativeHandle',
            },
          ],
        },
        {
          id: 'error-boundaries',
          title: 'Error Boundaries & Recovery',
          level: 'Advanced',
          readTime: '11 min',
          summary:
            'Contain render-time crashes gracefully with Error Boundaries, understand why they remain class components, reset cleanly on route changes, and know what they do not catch.',
          prerequisites: ['render-commit-phases', 'suspense-boundaries'],
          related: ['monitoring-observability', 'security-production-debugging', 'micro-frontends'],
          quick: {
            explanation:
              'An Error Boundary catches JavaScript errors thrown during rendering, lifecycle methods, or constructors in its child tree—displaying a graceful fallback UI instead of blank-screening the entire application.',
            whatItMeans:
              'Think of it as a declarative `try / catch` for your JSX component tree.',
            whyItExists:
              'One malformed record in a sidebar widget should never crash your header, navigation, and unsaved editor.',
            whereUsed:
              'Around routes, Suspense boundaries, third-party embeds, micro-frontends, and chart widgets.',
            example: {
              title: 'Using react-error-boundary in production',
              language: 'tsx',
              code: `import { ErrorBoundary } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }: {
  error: Error;
  resetErrorBoundary: () => void;
}) {
  return (
    <div role="alert">
      <p>Something went wrong: {error.message}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

export function AnalyticsSection({ keyId }: { keyId: string }) {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback} resetKeys={[keyId]}>
      <AnalyticsWidget id={keyId} />
    </ErrorBoundary>
  );
}`,
              explanation:
                'Passing `resetKeys={[keyId]}` automatically clears the crashed fallback as soon as the user navigates to a different record.',
            },
          },
          deep: {
            overview: [
              'Without an Error Boundary, an uncaught error thrown anywhere during React rendering **unmounts the entire component tree** (leaving users staring at a white screen—React intentionally refuses to leave corrupted UI on screen).',
              'Error Boundaries **still require class components** (`static getDerivedStateFromError` and `componentDidCatch`) because React has not yet shipped a hook equivalent for catching descendant render errors. In practice, teams write one small class wrapper once—or use the battle-tested `react-error-boundary` package—and keep the rest of their codebase 100% function components.',
              'Be clear about what Error Boundaries **do not catch**: errors inside **event handlers** (`onClick`), **async code** (`setTimeout`, raw Promises), **SSR** rendering errors outside streaming boundaries, and errors thrown inside the **Error Boundary itself**.',
            ],
            internals: [
              '`static getDerivedStateFromError(error)` runs during the **Render phase** and must return a pure state update (`{ hasError: true, error }`) so React renders the fallback immediately on the next pass with zero flicker.',
              '`componentDidCatch(error, errorInfo)` runs during the **Commit phase**—the right place for side effects like logging `error` and `errorInfo.componentStack` to Sentry or Datadog.',
              'In React 19, `createRoot` additionally supports `onCaughtError`, `onUncaughtError`, and `onRecoverableError`, making centralized error reporting far cleaner and avoiding noisy duplicate console stacks during dev.',
            ],
            examples: [
              {
                title: 'Minimal custom Error Boundary class (when avoiding dependencies)',
                language: 'tsx',
                code: `import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  fallback: ReactNode;
  children: ReactNode;
}
interface State {
  hasError: boolean;
}

export class SectionBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SectionBoundary caught:', error, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}`,
                explanation:
                  'Notice this is the *only* place in modern React where writing a class component remains necessary.',
                walkthrough: [
                  '`getDerivedStateFromError` flips state purely during render to display the fallback.',
                  '`componentDidCatch` logs the React `componentStack` after commit.',
                ],
              },
              {
                title: 'Handling event-handler errors explicitly (or bubbling to boundary)',
                language: 'tsx',
                code: `// Event handlers are NOT caught automatically by Error Boundaries:
async function handleDelete() {
  try {
    await deleteItem(id);
  } catch (err) {
    // Show inline error banner / toast (best UX for user actions)
    setError(err instanceof Error ? err.message : 'Delete failed');
  }
}`,
                explanation:
                  'For action errors (`onClick`, `onSubmit`), show contextual inline feedback near the button so users keep their form state and can retry immediately.',
                walkthrough: [
                  'Reserve Error Boundaries for unexpected render/data crashes, not predictable validation/network rejections.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Wrapping only the entire <App /> in a single Error Boundary',
                why: 'A bug inside one non-critical widget still wipes out the entire navigation shell and unsaved work. Place boundaries granularly around routes and independent panels.',
              },
              {
                title: 'Forgetting to reset Error Boundary state on navigation',
                why: 'Once tripped, a boundary stays in its error state forever until unmounted or reset via `resetKeys` / `key={pathname}`.',
              },
            ],
            bestPractices: [
              'Layer boundaries strategically: one top-level safety net, one per route, and granular boundaries around third-party embeds or charts.',
              'Give fallbacks `role="alert"` and a working retry/home recovery button.',
              'Always pass `resetKeys` (or key by route pathname) so navigating away heals the view automatically.',
              'Log `errorInfo.componentStack` with release SHA and source maps.',
            ],
            realWorld: [
              'Keeping a project workspace interactive even when a single chart widget encounters unexpected `null` API data.',
              'Isolating micro-frontend remotes and browser-extension DOM interference.',
            ],
            performance:
              'Error Boundaries add effectively zero overhead during normal error-free rendering.',
            whenToUse: {
              use: [
                'Every route boundary, Suspense boundary, remote widget, and top-level application shell.',
              ],
              avoid: [
                'Do not replace regular `try/catch` validation or async API error states with Error Boundaries.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Which errors does a React Error Boundary NOT catch?',
                a: 'Event handlers, asynchronous code (`setTimeout`, `requestAnimationFrame`, raw `fetch` promises outside render/Suspense), errors during SSR outside streaming boundaries, and errors thrown inside the Error Boundary itself.',
              },
              {
                q: 'Why do Error Boundaries still use class components in React 19?',
                a: 'React has not yet exposed a Hook equivalent for `getDerivedStateFromError` and `componentDidCatch`. Teams wrap them once (or use `react-error-boundary`) and keep all feature code as function components.',
              },
            ],
            insights: [
              'In `react-error-boundary`, the `useErrorBoundary()` hook lets you intentionally forward an async event error to the nearest boundary (`showBoundary(err)`) when full-section fallback recovery makes more sense than an inline toast.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Error Boundaries',
              url: 'https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary',
            },
            {
              label: 'react-error-boundary (GitHub)',
              url: 'https://github.com/bvaughn/react-error-boundary',
            },
          ],
        },
        {
          id: 'portals',
          title: 'Portals & Event Bubbling',
          level: 'Advanced',
          readTime: '10 min',
          summary:
            'Render modals, tooltips, and toasts outside clipping overflow/z-index ancestors with createPortal—while keeping React Context and event bubbling intact.',
          prerequisites: ['virtual-dom-elements', 'fiber-architecture'],
          related: ['design-systems-headless', 'wcag-aria-focus'],
          quick: {
            explanation:
              '`createPortal(children, domNode)` renders JSX into a *different* real DOM node (like `document.body`) while keeping the component logically inside its parent React tree—preserving Context and synthetic event bubbling.',
            whatItMeans:
              'Visually escapes `overflow: hidden` and parent `z-index` stacking contexts without breaking React data flow.',
            whyItExists:
              'Modals, popovers, dropdown menus, and toasts nested inside scrolling cards get clipped or buried beneath sibling headers without portals.',
            whereUsed:
              'Dialogs, tooltips, context menus, floating select popovers, and toast stacks.',
            example: {
              title: 'Rendering a modal into document.body',
              language: 'tsx',
              code: `import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

export function ModalPortal({ open, children }: { open: boolean; children: ReactNode }) {
  if (!open) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/50">
      {children}
    </div>,
    document.body,
  );
}`,
              explanation:
                'Even though the DOM node attaches to `document.body`, `children` still read every React Context from where `<ModalPortal>` was rendered.',
            },
          },
          deep: {
            overview: [
              'In CSS, any ancestor with `overflow: hidden`, `transform`, `filter`, or `z-index` creates a **clipping region or new stacking context**. A tooltip rendered inside a scrollable table cell gets sliced off cleanly at the table border, no matter if you set `z-index: 99999`.',
              '`createPortal(jsx, targetDomNode)` from `react-dom` breaks out physically while staying **100% connected logically**: React Context, Error Boundaries, Suspense, and synthetic event bubbling all travel up the **Fiber tree**, *not* the physical DOM tree.',
              'Also consider modern native HTML **`<dialog>` with `.showModal()`** and the **Popover API** (top layer): native modal dialogs render in the browser’s *Top Layer* above every `z-index` automatically, handle `Escape` dismissal, and trap focus natively—often eliminating the need for manual portal containers altogether.',
            ],
            internals: [
              'A Portal returns a `REACT_PORTAL_TYPE` descriptor pointing to `containerInfo: targetDomNode`. During `completeWork`/`commit`, React appends the child DOM nodes into `targetDomNode` instead of the parent Fiber’s DOM node.',
              'Because React 17+ attaches delegated event listeners at the **root container** (and tracks Fiber ancestry via internal pointers on DOM nodes), clicking a button inside a portal walks up `fiber.return` rather than `domNode.parentNode`. That means a parent `onClick` handler wrapping `<ModalPortal>` *will* fire when you click inside the modal!',
            ],
            examples: [
              {
                title: 'Watch out for synthetic event bubbling across portals',
                language: 'tsx',
                code: `function Card() {
  return (
    // This onClick WILL fire when clicking inside the portaled modal!
    <div onClick={() => console.log('Card clicked!')}>
      <ModalPortal open>
        <button onClick={e => e.stopPropagation()}>
          Confirm (stops React tree bubbling)
        </button>
      </ModalPortal>
    </div>
  );
}`,
                explanation:
                  'Calling `e.stopPropagation()` on the portal button stops bubbling up the React Fiber tree so clicking inside a modal does not trigger an underlying card click handler.',
                walkthrough: [
                  'In real DOM inspection, the button sits under `document.body`, NOT inside `<div onClick>`.',
                  'In React’s Fiber tree, `<ModalPortal>` is still a child of `<Card>`, so synthetic events bubble directly through it.',
                ],
              },
              {
                title: 'SSR-safe portal guard',
                language: 'tsx',
                code: `import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};

export function ClientPortal({ children }: { children: ReactNode }) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  if (!isClient) return null;
  return createPortal(children, document.body);
}`,
                explanation:
                  'Using `useSyncExternalStore` cleanly avoids touching `document.body` during SSR without triggering an extra `useEffect` flash warning.',
                walkthrough: [
                  'Server renders `null`; client hydrates `null`, then immediately mounts the portal into `document.body`.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Assuming portal clicks cannot trigger parent React onClick handlers',
                why: 'Synthetic events follow the React Fiber tree, not DOM nesting. Stop propagation deliberately when wrapping cards or rows are clickable.',
              },
              {
                title: 'Forgetting keyboard focus management in portaled dialogs',
                why: 'Moving a modal to `document.body` breaks natural Tab order unless you move focus into the modal on open, trap/contain focus, and restore focus to the trigger on close (or use native `<dialog>.showModal()`).',
              },
            ],
            bestPractices: [
              'Prefer native `<dialog>.showModal()` or Popover API when top-layer rendering fits your UX.',
              'Stop propagation thoughtfully inside dialogs/menus nested inside clickable rows.',
              'Guard `document.body` access in SSR applications.',
              'Return focus to the invoking trigger button whenever closing a portaled dialog.',
            ],
            realWorld: [
              'Dropdown menus inside horizontally scrollable data grids.',
              'Global toast notifications and floating command palettes (`Cmd+K`).',
            ],
            performance:
              'Portals incur minimal overhead—just one alternative DOM insertion target. Keep heavy off-screen modal contents conditionally unmounted (or lazy-loaded) when closed.',
            whenToUse: {
              use: [
                'Floating overlays, tooltips, popovers, and modals blocked by ancestor `overflow: hidden` or stacking contexts.',
              ],
              avoid: [
                'Normal layout sections that belong naturally in the document flow.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Does clicking a button inside a React Portal bubble to an ancestor component’s onClick handler even though it sits under document.body?',
                a: 'Yes! React synthetic events bubble through the *React Fiber tree*, not the physical DOM tree. Context and Error Boundaries propagate the exact same way.',
              },
              {
                q: 'How do native HTML <dialog> and Popover API compare to createPortal?',
                a: 'They promote elements directly into the browser’s Top Layer above all `z-index` contexts without needing a separate DOM root node—and `<dialog>.showModal()` gives built-in backdrop, Escape handling, and focus management.',
              },
            ],
            insights: [
              'Remember CSS custom properties (`--color-accent`) inherit down the *DOM* tree, not the React tree! If your theme variables live on `<div class="dark">` instead of `:root`, portaling to `document.body` loses those CSS variables unless you target the themed root container.',
            ],
          },
          docs: [
            {
              label: 'React Docs: createPortal',
              url: 'https://react.dev/reference/react-dom/createPortal',
            },
          ],
        },
        {
          id: 'hydration-streaming-ssr',
          title: 'Hydration & Streaming SSR',
          level: 'Advanced',
          readTime: '15 min',
          summary:
            'Understand CSR vs SSR, hydrateRoot, selective hydration, renderToPipeableStream, and how to diagnose and eliminate hydration mismatches.',
          prerequisites: ['suspense-boundaries', 'render-commit-phases'],
          related: ['server-vs-client-components', 'nextjs-app-router', 'seo-metadata-react19'],
          quick: {
            explanation:
              'Server-Side Rendering (SSR) generates HTML on the server for fast first paint and SEO. **Hydration** attaches React event listeners and state to that existing server HTML in the browser. **Streaming SSR** sends ready HTML chunks progressively as Suspense boundaries resolve.',
            whatItMeans:
              '`hydrateRoot` expects the browser’s first render output to match the server’s HTML *exactly* so React reuses DOM nodes without throwing them away.',
            whyItExists:
              'Pure CSR shows a blank screen until JS downloads and executes. Streaming SSR paints the page shell immediately and hydrates slow islands independently.',
            whereUsed:
              'Next.js, React Router Framework mode, Remix, TanStack Start, Astro, and custom Node/Edge SSR servers.',
            example: {
              title: 'Client hydration entry with React 19 error hooks',
              language: 'tsx',
              code: `import { hydrateRoot } from 'react-dom/client';
import App from './App';

hydrateRoot(document.getElementById('root')!, <App />, {
  onRecoverableError(error) {
    console.warn('Hydration recovery:', error);
  },
});`,
              explanation:
                'Unlike `createRoot`, `hydrateRoot` preserves existing SSR DOM nodes and warns if the client’s initial render differs from the server HTML.',
            },
          },
          deep: {
            overview: [
              'Traditional **SSR** (`renderToString`) had two major bottlenecks: the server could not send *any* HTML byte until the slowest API query finished, and the client had to download *all* JS and hydrate the *entire* page in one blocking pass before a single button worked.',
              'React 18/19 **Streaming SSR** (`renderToPipeableStream` in Node, `renderToReadableStream` in Web/Edge runtimes) paired with **`<Suspense>`** unlocks two breakthroughs: **(1) Streaming HTML**—the server flushes the page shell and fallback HTML immediately, then streams finished `<Suspense>` sections later with tiny inline `<script>` swap snippets; **(2) Selective Hydration**—clicking a hydrated-later section tells React to *prioritize hydrating that exact boundary first* so the user’s click succeeds immediately!',
              'In **React 19**, hydration error messages were drastically improved to show a clear **side-by-side diff** of server vs client output instead of noisy scattered warnings—and browser-extension mutations (like Grammarly injecting attributes) are tolerated more gracefully.',
            ],
            internals: [
              'During streaming, when a `<Suspense>` boundary is initially pending on the server, React emits a comment marker (`<!--$?--><template id="B:0"></template>`) plus fallback HTML. When the server promise resolves, React writes the finished HTML inside a hidden `<div hidden id="S:0">...</div>` followed by a tiny inline `<script>$RC("B:0","S:0")</script>` that atomically swaps the real HTML into place *even before React’s JS bundle finishes loading*!',
              'On the client, hydration walks the existing DOM tree in lockstep with the `workInProgress` Fiber tree, claiming nodes (`fiber.stateNode = domNode`) and attaching root-level event delegation. If a node tag or text mismatches, React logs a hydration error, falls back to client-rendering that boundary fresh, and loses the SSR reuse benefit.',
              'Classic mismatch triggers include reading `Date.now()`, `Math.random()`, `window.innerWidth`, `localStorage`, or locale-sensitive `toLocaleDateString()` directly during the initial render pass.',
            ],
            examples: [
              {
                title: 'Streaming SSR handler in Node (renderToPipeableStream)',
                language: 'tsx',
                code: `import { renderToPipeableStream } from 'react-dom/server';
import type { Response } from 'express';
import App from './App';

export function handleRequest(res: Response) {
  const { pipe, abort } = renderToPipeableStream(<App />, {
    bootstrapScripts: ['/assets/client.js'],
    onShellReady() {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html');
      pipe(res); // Flush shell HTML immediately while Suspense streams!
    },
    onShellError(err) {
      res.statusCode = 500;
      res.end('<h1>Something went wrong</h1>');
      console.error(err);
    },
    onError(err) {
      console.error('Stream error:', err);
    },
  });

  setTimeout(() => abort(), 10_000);
}`,
                explanation:
                  '`onShellReady()` streams bytes to the browser as soon as everything *outside* Suspense finishes—dramatically lowering Time to First Byte (TTFB) and LCP.',
                walkthrough: [
                  'For SEO crawlers that wait for complete HTML, frameworks use `onAllReady()` instead of `onShellReady()`.',
                  'Always set a timeout calling `abort()` so stuck backend promises never hang HTTP sockets open forever.',
                  '`onShellError` catches failures outside Suspense; `onError` logs errors inside Suspense while still streaming fallback HTML for client recovery.',
                ],
              },
              {
                title: 'Fixing hydration mismatches for client-only values',
                language: 'tsx',
                code: `import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export function LocalTimestamp({ iso }: { iso: string }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const formatted = isClient
    ? new Date(iso).toLocaleString()
    : iso.slice(0, 10); // Deterministic UTC date on SSR + initial hydration!

  return <time dateTime={iso}>{formatted}</time>;
}`,
                explanation:
                  'Server (UTC) and browser (user timezone) disagree on `toLocaleString()`. Rendering the deterministic ISO date during SSR + hydration, then upgrading cleanly on the client, produces zero mismatch errors.',
                walkthrough: [
                  'Only use `suppressHydrationWarning` on rare tiny text nodes (like a single live clock leaf)—never as a blanket silencer across whole subtrees.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Rendering invalid nested HTML (e.g. <p><div>...</div></p>)',
                why: 'Browsers silently auto-repair malformed HTML during parsing, so the DOM tree no longer matches React’s virtual tree—triggering puzzling hydration errors.',
              },
              {
                title: 'Branching initial render on typeof window !== "undefined"',
                wrong: `if (typeof window !== 'undefined') return <MobileNav />;\nreturn <DesktopNav />;`,
                right: `// Render responsive CSS layouts, or gate via useSyncExternalStore / useEffect`,
                why: 'Guarantees the server HTML and client’s very first hydration pass output different component trees.',
              },
            ],
            bestPractices: [
              'Keep the first render pass strictly deterministic between server and browser.',
              'Validate HTML nesting (`<button>` inside `<button>`, `<p>` containing `<div>`, `<tr>` without `<tbody>`).',
              'Use `useId()` (never incrementing global counters or `Math.random()`) for element IDs.',
              'Place `<Suspense>` boundaries around slow data widgets so streaming flushes the shell in milliseconds.',
            ],
            realWorld: [
              'E-commerce product pages streaming price/hero in 120ms while personalized recommendations stream afterward.',
              'Eliminating broken SSR builds across international users hitting timezone formatting mismatches.',
            ],
            performance:
              'Streaming SSR slashes TTFB and LCP, while Selective Hydration cuts Total Blocking Time (TBT) and INP by prioritizing whichever widget the user interacts with first.',
            whenToUse: {
              use: [
                'Public-facing, SEO-sensitive, or initial-load-critical web applications.',
              ],
              avoid: [
                'Purely behind-auth internal desktop tools where static SPA hosting (`vite build`) is vastly simpler and fast enough after first visit.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the two key benefits of Streaming SSR with Suspense compared to legacy renderToString?',
                a: '(1) Streaming HTML sends the page shell immediately before slow data resolves, reducing TTFB and LCP; (2) Selective Hydration lets client-side React hydrate Suspense boundaries independently and prioritize whichever boundary a user clicks first.',
              },
              {
                q: 'What causes a React hydration mismatch, and how do you fix a timezone formatting mismatch?',
                a: 'A mismatch occurs when the client’s initial render differs from the server-generated HTML (e.g., `Date.now()`, `Math.random()`, `localStorage`, browser timezone, invalid HTML nesting). Fix timezone mismatches by rendering a deterministic format (UTC/ISO) for SSR + hydration and formatting locally after hydration (or using `suppressHydrationWarning` on a tiny leaf `<time>` element).',
              },
            ],
            insights: [
              'Remember React’s SSR evolution: **Streaming SSR** solves fast *initial HTML*, while **React Server Components** additionally solve *zero client JS* for server-only components—frameworks combine both seamlessly.',
            ],
          },
          docs: [
            {
              label: 'React Docs: hydrateRoot',
              url: 'https://react.dev/reference/react-dom/client/hydrateRoot',
            },
            {
              label: 'React Docs: renderToPipeableStream',
              url: 'https://react.dev/reference/react-dom/server/renderToPipeableStream',
            },
          ],
        },
      ],
    },
  ],
}
