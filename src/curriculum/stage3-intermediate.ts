import type { Stage } from './types'

export const stage3: Stage = {
  id: 'intermediate-react',
  name: 'Intermediate React',
  shortName: 'Intermediate',
  kanji: '進',
  beltName: 'Pine',
  beltColor: '#3d5f53',
  intro:
    'Scale hooks and UI primitives, wire client-side routing, fetch APIs resiliently, and structure real projects.',
  levelLabel: 'Level 03 · Intermediate',
  topics: [
    {
      id: 'advanced-hook-patterns',
      title: 'Advanced Hook Patterns & Reuse',
      summary:
        'Combine reducers with context, design resilient custom hooks, wire accessible IDs, and build composable UI primitives.',
      lessons: [
        {
          id: 'reducer-with-context',
          title: 'Scaling State with Reducer + Context',
          level: 'Intermediate',
          readTime: '11 min',
          summary:
            'Pair useReducer with split state/dispatch contexts to manage multi-action feature state cleanly without prop drilling.',
          prerequisites: ['use-reducer', 'use-context'],
          related: ['state-architecture-decisions', 'zustand', 'performance-fundamentals'],
          quick: {
            explanation:
              'Combining `useReducer` with React Context centralizes complex state transitions in a pure reducer function while letting any descendant read state or dispatch actions without passing callbacks through intermediate components.',
            whatItMeans:
              'A provider component owns `useReducer(reducer, initialState)` and exposes `state` and `dispatch` through two separate contexts. Consumers subscribe only to what they need.',
            whyItExists:
              'Prop drilling `dispatch` and nested state slices across deeply nested feature trees creates brittle intermediate APIs. Meanwhile, stuffing many `useState` setters into one context scatters transition invariants across components.',
            whereUsed:
              'Shopping carts, multi-step wizards, filterable data tables, document editors, kanban boards, and modal/toast managers scoped to a subtree.',
            example: {
              title: 'Split State and Dispatch Contexts (React 19)',
              language: 'tsx',
              code: `import { createContext, use, useReducer, type Dispatch, type ReactNode } from 'react'

type CartItem = { id: string; name: string; qty: number }
type CartAction =
  | { type: 'added'; item: Omit<CartItem, 'qty'> }
  | { type: 'removed'; id: string }

const CartStateContext = createContext<CartItem[] | null>(null)
const CartDispatchContext = createContext<Dispatch<CartAction> | null>(null)

function cartReducer(items: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'added': {
      const existing = items.find((i) => i.id === action.item.id)
      return existing
        ? items.map((i) => (i.id === action.item.id ? { ...i, qty: i.qty + 1 } : i))
        : [...items, { ...action.item, qty: 1 }]
    }
    case 'removed':
      return items.filter((i) => i.id !== action.id)
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, [])
  return (
    <CartStateContext value={items}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartStateContext>
  )
}

export function useCartState() {
  const ctx = use(CartStateContext)
  if (ctx === null) throw new Error('useCartState must be used inside CartProvider')
  return ctx
}

export function useCartDispatch() {
  const ctx = use(CartDispatchContext)
  if (ctx === null) throw new Error('useCartDispatch must be used inside CartProvider')
  return ctx
}`,
              explanation:
                'React 19 lets you render `<CartStateContext value={items}>` directly without `.Provider`, and read it with `use()`. Splitting state and dispatch prevents dispatch-only buttons from re-rendering when `items` changes.',
            },
          },
          deep: {
            overview: [
              'As a feature grows beyond two or three interdependent fields, state updates stop being simple assignments and start representing domain events: toggling selection, applying coupons, undoing edits, or resetting interdependent filters. `useReducer` encodes those transitions in one pure, testable function outside your component body.',
              'Pairing `useReducer` with Context distributes both the current snapshot and the `dispatch` function down a subtree. Unlike a global singleton store, a React Context provider naturally scopes state to a component subtree—so rendering two independent `FilterProvider` panels on the same page gives each one isolated state automatically.',
              'The defining architectural move is separating the **read** channel (`StateContext`) from the **write** channel (`DispatchContext`), and wrapping both behind guarded custom hooks (`useCartState`, `useCartDispatch`). Consumers never import raw context objects, and missing providers fail loudly with an actionable error.',
            ],
            internals: [
              'React guarantees that the `dispatch` function returned by `useReducer` has a stable reference identity across every re-render of the provider component. Passing `dispatch` as the value of `CartDispatchContext` means React’s `Object.is` comparison on that context value always returns `true`, so components that only call `useCartDispatch()` receive no context-triggered update from a state change. Their parents or their own state can still cause a render.',
              'By contrast, every component that reads `CartStateContext` re-renders whenever the reducer returns a new state reference, regardless of whether the specific field that component displays actually changed. React Context does not have built-in selector subscriptions—if `state` is a large object that updates at 60fps or holds unrelated slices, broad context reads will cause cascading renders.',
              'In React 19, the `use(Context)` API can be called conditionally (unlike `useContext`), and `<Context value={...}>` replaces `<Context.Provider value={...}>`. Combined with TypeScript discriminated unions for actions, the compiler exhaustively verifies that every action branch is handled and carries the right payload shape.',
            ],
            examples: [
              {
                title: 'Guarded Reducer Context with Initializer and Typed Actions',
                language: 'tsx',
                code: `import { createContext, use, useReducer, type Dispatch, type ReactNode } from 'react'

interface FilterState {
  query: string
  status: 'all' | 'open' | 'closed'
  page: number
}

type FilterAction =
  | { type: 'query_changed'; query: string }
  | { type: 'status_changed'; status: FilterState['status'] }
  | { type: 'page_changed'; page: number }
  | { type: 'reset' }

const DEFAULT_FILTERS: FilterState = { query: '', status: 'all', page: 1 }

function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'query_changed':
      return { ...state, query: action.query, page: 1 }
    case 'status_changed':
      return { ...state, status: action.status, page: 1 }
    case 'page_changed':
      return { ...state, page: action.page }
    case 'reset':
      return DEFAULT_FILTERS
  }
}

const FilterStateCtx = createContext<FilterState | null>(null)
const FilterDispatchCtx = createContext<Dispatch<FilterAction> | null>(null)

export function FilterProvider({
  initialQuery = '',
  children,
}: {
  initialQuery?: string
  children: ReactNode
}) {
  const [state, dispatch] = useReducer(
    filterReducer,
    initialQuery,
    (query): FilterState => ({ ...DEFAULT_FILTERS, query }),
  )

  return (
    <FilterStateCtx value={state}>
      <FilterDispatchCtx value={dispatch}>{children}</FilterDispatchCtx>
    </FilterStateCtx>
  )
}

export function useFilters() {
  const state = use(FilterStateCtx)
  if (!state) throw new Error('useFilters requires a parent <FilterProvider>')
  return state
}

export function useFilterDispatch() {
  const dispatch = use(FilterDispatchCtx)
  if (!dispatch) throw new Error('useFilterDispatch requires a parent <FilterProvider>')
  return dispatch
}`,
                explanation:
                  'Notice how domain invariants live inside `filterReducer`: changing `query` or `status` atomically resets `page` back to `1`, making stale out-of-bounds pagination impossible.',
                walkthrough: [
                  'The third argument to `useReducer` lazily initializes state from `initialQuery` only on mount, avoiding object allocation on every re-render.',
                  'State and dispatch are split into separate contexts so a “Reset” button calling `useFilterDispatch()` avoids state-context notifications while the user types.',
                  'Domain invariants (resetting `page: 1` when filters change) live in the reducer rather than duplicated across event handlers.',
                  'Exported hooks encapsulate `use(...)` and narrow `null` away once, keeping consumer components free of null checks.',
                ],
              },
              {
                title: 'Testing the Reducer and Wiring Action-Only Consumers',
                language: 'tsx',
                code: `import { useFilterDispatch, useFilters } from './FilterContext'

export function ResetFiltersButton() {
  const dispatch = useFilterDispatch()
  return (
    <button type="button" onClick={() => dispatch({ type: 'reset' })}>
      Reset filters
    </button>
  )
}

export function FilterSummary() {
  const { query, status, page } = useFilters()
  return (
    <p>
      Showing {status} items{query ? \` matching "\${query}"\` : ''} · Page {page}
    </p>
  )
}`,
                explanation:
                  'Separating `ResetFiltersButton` from `FilterSummary` lets React skip rendering the button on every keystroke while the summary updates reactively.',
                walkthrough: [
                  '`ResetFiltersButton` only subscribes to `FilterDispatchCtx`, whose value never changes identity.',
                  '`FilterSummary` subscribes to `FilterStateCtx` and stays purely declarative—it does not know how state transitions happen.',
                  'Because `filterReducer` is a plain TypeScript function, you can unit-test every transition directly with zero React rendering overhead.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Combining state and dispatch in a single unmemoized object',
                wrong: `const [state, dispatch] = useReducer(reducer, initialState)
return <AppContext value={{ state, dispatch }}>{children}</AppContext>`,
                right: `const [state, dispatch] = useReducer(reducer, initialState)
return (
  <AppStateContext value={state}>
    <AppDispatchContext value={dispatch}>{children}</AppDispatchContext>
  </AppStateContext>
)`,
                why: 'A new `{ state, dispatch }` object is allocated on every render, forcing every consumer—including buttons that only call `dispatch`—to re-render whenever state or the provider’s parent re-renders.',
              },
              {
                title: 'Returning a new object reference when state did not change',
                wrong: `case 'page_changed':
  return { ...state, page: action.page }`,
                right: `case 'page_changed':
  if (state.page === action.page) return state
  return { ...state, page: action.page }`,
                why: 'Returning a cloned object with identical fields fails React’s `Object.is` bailout check and triggers unnecessary re-renders across every state consumer.',
              },
              {
                title: 'Using Reducer + Context as a dumping ground for server cache',
                wrong: `dispatch({ type: 'SET_USERS', payload: await fetchUsers() })`,
                right: `// Keep UI workflow state (selection, filters, draft edits) in reducer context;
// manage server cache, deduping, and invalidation with TanStack Query.`,
                why: 'Hand-rolling API caches inside reducers quickly forces you to re-implement stale times, retries, race-condition cancellation, and background refetching.',
              },
            ],
            bestPractices: [
              'Name actions as past-tense events (`item_added`, `step_submitted`) instead of generic setters (`setField`) so intent stays traceable.',
              'Split `StateContext` and `DispatchContext` by default; both are cheap and isolate write-only consumers.',
              'Export custom hooks with null-guards (`useCartState`, `useCartDispatch`) and keep the raw contexts module-private.',
              'Always pass `children` into the provider so sibling subtrees passed from above aren’t unnecessarily re-rendered when provider-local state changes.',
              'Switch to Zustand or an external store with selectors when high-frequency updates affect a large subtree where different leaves read disjoint fields.',
            ],
            realWorld: [
              'Multi-tab checkout or onboarding flows where step components dispatch validation and navigation events while a header stepper reads overall progress.',
              'Rich workspace editors (whiteboards, form builders) where toolbar buttons only need `dispatch` while the canvas subscribes to the document model.',
              'Client-side notification or modal stacks where dozens of components trigger `enqueue` without re-rendering when a toast expires.',
            ],
            performance:
              'Context notifies every consumer of a changed context value with no field-level selectors. Keep high-frequency state (drag coordinates, live text drafts) local or split by update cadence; only put coordinated domain state into `StateContext`.',
            whenToUse: {
              use: [
                'Subtree-scoped state with multiple interdependent fields and explicit domain transitions.',
                'Trees where multiple instances of the same provider may coexist independently on one page.',
                'Teams wanting zero extra dependencies with pure, easily unit-tested state transitions.',
              ],
              avoid: [
                'High-frequency updates (mouse move, animation frames, large tables) with many selective readers.',
                'Caching, deduping, or revalidating remote server data.',
                'Simple parent-to-child state that can stay in `useState` or be solved via `children` composition.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why split `state` and `dispatch` into two separate contexts instead of one `{ state, dispatch }` value?',
                a: 'Because `dispatch` from `useReducer` has a guaranteed stable identity across renders. With two contexts, write-only consumers (like “Add” or “Reset” buttons) avoid context-triggered renders when `state` changes, whereas a combined object creates a new reference on every state update and re-renders every consumer.',
              },
              {
                q: 'How does Reducer + Context compare to Zustand for medium-sized React apps?',
                a: 'Reducer + Context is zero-dependency and naturally scopes state to a React subtree (great for reusable widgets or isolated routes), but lacks selector-based subscriptions. Zustand lives outside the React tree, avoids provider wrappers, and lets components subscribe to fine-grained slices so unrelated updates don’t trigger re-renders.',
              },
              {
                q: 'Where should side effects like `fetch` or `localStorage.setItem` live when using a reducer?',
                a: 'Never inside the reducer itself—reducers must remain pure so React can safely double-invoke them in Strict Mode or discard interrupted concurrent renders. Trigger side effects in event handlers (before or alongside `dispatch`) or inside `useEffect` when synchronizing with an external system.',
              },
            ],
            insights: [
              'If your reducer looks like a switch statement of `SET_X` / `SET_Y` cases that only copy one field, you don’t have a state machine—you have verbose `useState`. Model events, not mutations.',
              'Exporting `reducer` and `initialState` alongside the provider lets QA and unit tests replay production action logs deterministically to reproduce bugs.',
              'When state updates begin feeling sluggish inside a context provider, measure before adding `useMemo` everywhere: splitting contexts by update frequency usually beats memoizing a single giant object.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Scaling Up with Reducer and Context',
              url: 'https://react.dev/learn/scaling-up-with-reducer-and-context',
            },
            {
              label: 'React Reference: useReducer',
              url: 'https://react.dev/reference/react/useReducer',
            },
            {
              label: 'React Reference: use',
              url: 'https://react.dev/reference/react/use',
            },
          ],
        },
        {
          id: 'custom-hook-patterns',
          title: 'Custom Hook Design Patterns',
          level: 'Intermediate',
          readTime: '10 min',
          summary:
            'Design custom hooks with narrow APIs, stable callbacks, reactive option semantics, and clean disposal.',
          prerequisites: ['custom-hooks', 'use-effect'],
          related: ['use-sync-external-store', 'safe-data-fetching', 'reusable-ui-primitives'],
          quick: {
            explanation:
              'Good custom hooks hide synchronization mechanics behind a small, predictable contract—returning domain values and stable actions rather than leaking internal refs, effects, or setter plumbing.',
            whatItMeans:
              'Every custom hook must decide three things explicitly: what inputs are reactive, what its return shape communicates (tuple vs object), and how it cleans up or handles rapidly changing callbacks.',
            whyItExists:
              'Naive custom hooks wrap `useEffect` without thinking about caller re-renders—causing infinite effect loops, stale closures, or awkward return values that leak implementation details.',
            whereUsed:
              'Debounced values, keyboard shortcuts, resize/intersection observers, media queries, clipboard actions, disclosure state, and polling timers.',
            example: {
              title: 'Returning a Clean Domain API: useDebouncedValue',
              language: 'ts',
              code: `import { useEffect, useState } from 'react'

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])

  return debounced
}`,
              explanation:
                'Notice what `useDebouncedValue` does NOT do: it does not accept an inline callback that would reset the timer on every render, and it does not force the caller to manage timer refs.',
            },
          },
          deep: {
            overview: [
              'A custom hook is not a bag of extracted lines—it is a reusable state machine or external-system bridge that happens to participate in React’s lifecycle. When designed well, a component reading `const isMobile = useMediaQuery("(max-width: 768px)")` looks purely declarative while the hook encapsulates subscription setup, SSR safety, and teardown.',
              'The most common friction in custom hooks comes from unstable inputs. Callers routinely pass inline objects (`{ threshold: 0.5 }`) and inline arrow callbacks (`() => save()`) on every render. If your hook puts those references blindly into an Effect dependency array, it tears down and re-establishes observers, sockets, or timers on every keystroke.',
              'Return shape is another high-leverage API choice. Tuples (`[value, setValue]`) shine when a hook mimics `useState` and callers frequently rename items (e.g., `const [isOpen, toggle] = useToggle()`). Objects (`{ copied, copy, error }`) shine when returning three or more values so callers can destructure only what they need without positional fragility.',
            ],
            internals: [
              'Each call to a custom hook allocates its own isolated slots in the calling component’s Fiber memoizedState linked list. Two components calling `useToggle()` do not share state—they share stateful **logic**. Sharing state requires lifting it up, using Context, or subscribing to an external store.',
              'When an Effect inside a custom hook needs to invoke the latest caller-provided callback without re-subscribing, the classic pattern is storing the callback in a ref updated in an effect (or `useEffectEvent` in newer React canary/experimental releases; in stable React 19, a ref synced during an effect or layout effect remains the portable pattern). Never pass a mutable ref write directly during render if strict concurrent semantics matter.',
              'Custom hooks should always preserve the **effect cleanup invariant**: every subscription, event listener, `AbortController`, observer, or timer registered in the hook must be deterministically cancelled or unsubscribed in the cleanup function so React Strict Mode’s mount → unmount → remount cycle runs without double-firing or leaking.',
            ],
            examples: [
              {
                title: 'Stable Event Subscription with Latest-Callback Ref',
                language: 'ts',
                code: `import { useEffect, useRef } from 'react'

export function useWindowKeydown(
  key: string,
  handler: (event: KeyboardEvent) => void,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled ?? true
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    if (!enabled) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === key) {
        handlerRef.current(event)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [key, enabled])
}`,
                explanation:
                  'Even though callers pass an inline `options` object and inline arrow `handler`, the window listener only depends on the primitives `key` and `enabled`, so it attaches once and always calls the freshest callback.',
                walkthrough: [
                  'Destructuring `options?.enabled ?? true` into a primitive boolean prevents inline `{ enabled: true }` objects from re-running the listener effect.',
                  '`handlerRef.current` is updated in an effect after commit so concurrent aborted renders never corrupt the active callback.',
                  'The subscription effect depends solely on `[key, enabled]`, attaching and detaching only when the contract genuinely changes.',
                  'The cleanup function mirrors `addEventListener` with `removeEventListener` using the exact same function reference.',
                ],
              },
              {
                title: 'Controlled/Uncontrolled Hybrid Hook: useControllableState',
                language: 'ts',
                code: `import { useCallback, useState } from 'react'

interface UseControllableOptions<T> {
  value?: T
  defaultValue: T
  onChange?: (next: T) => void
}

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: UseControllableOptions<T>) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = value !== undefined
  const current = isControlled ? value : uncontrolled

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (prev: T) => T)(current) : next
      if (!isControlled) {
        setUncontrolled(resolved)
      }
      onChange?.(resolved)
    },
    [isControlled, current, onChange],
  )

  return [current, setValue] as const
}`,
                explanation:
                  'Design-system primitives like dialogs, tabs, and accordions use this pattern so consumers can either let the component manage its own state (`defaultOpen`) or control it externally (`open` + `onOpenChange`).',
                walkthrough: [
                  '`isControlled` is derived from `value !== undefined` and determines which source of truth `current` returns.',
                  'Calling `setValue` always notifies `onChange`, while only mutating internal state when running uncontrolled.',
                  'Returning `as const` preserves the exact tuple type `[T, (next: ...) => void]` for TypeScript callers.',
                  'Note: in production libraries, also warn in development if a component switches between controlled and uncontrolled across renders.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Depending directly on an unmemoized options object',
                wrong: `function useIntersection(ref, options: IntersectionObserverInit) {
  useEffect(() => {
    const obs = new IntersectionObserver(cb, options)
    // ...
  }, [ref, options])
}`,
                right: `function useIntersection(ref, { threshold = 0, rootMargin = '0px' } = {}) {
  useEffect(() => {
    const obs = new IntersectionObserver(cb, { threshold, rootMargin })
    // ...
  }, [ref, threshold, rootMargin])
}`,
                why: 'Callers writing `useIntersection(ref, { threshold: 0.5 })` create a new object every render, disconnecting and recreating the observer constantly.',
              },
              {
                title: 'Prefixing a pure utility function with `use`',
                wrong: `export function useFormatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}`,
                right: `export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}`,
                why: 'The `use` prefix signals to ESLint and React developers that a function calls hooks and cannot run inside loops, conditionals, or plain functions. Mislabeling pure helpers restricts how they can be called.',
              },
              {
                title: 'Hiding an Effect that really belongs in an event handler',
                wrong: `function useSubmitOnFlag(shouldSubmit: boolean, data: FormData) {
  useEffect(() => {
    if (shouldSubmit) postForm(data)
  }, [shouldSubmit, data])
}`,
                right: `function useSubmitForm() {
  return useCallback((data: FormData) => postForm(data), [])
}`,
                why: 'Triggering one-shot mutations via boolean flags inside `useEffect` creates fragile timing bugs, double submissions in Strict Mode, and impossible reset logic.',
              },
            ],
            bestPractices: [
              'Give custom hooks a single, nameable responsibility—avoid monolithic `usePageEverything()` hooks that tangle unrelated concerns.',
              'Destructure options objects into primitive dependencies inside the hook so callers never have to memoize option literals.',
              'Return tuples (`as const`) for 2-item state-like APIs and objects for 3+ named fields.',
              'Keep effects optional: if a hook only transforms values or coordinates event handlers, don’t add `useEffect`.',
              'Design hooks to be Strict Mode resilient: mount → unmount → mount must leave zero duplicate listeners or leaked timers.',
            ],
            realWorld: [
              'Headless UI primitives using `useControllableState`, `useDisclosure`, and `useFocusTrap` across dialogs, popovers, and menus.',
              'Observability and UX helpers like `useOnlineStatus`, `useIdleTimer`, and `useCopyToClipboard`.',
              'Infinite-scroll feeds powered by `useIntersectionObserver` with primitive threshold/rootMargin dependencies.',
            ],
            performance:
              'Custom hooks execute on every render of their host component. Keep expensive initializers lazy (`useState(() => ...)`), avoid allocating unnecessary closures inside hot-path hooks, and split read-heavy subscriptions from static action hooks so components only re-render on data they consume.',
            whenToUse: {
              use: [
                'Sharing stateful or effectful React logic across two or more components.',
                'Isolating messy browser APIs (observers, storage, keyboard, matchMedia) behind a declarative contract.',
                'Giving complex components readable render bodies by grouping cohesive local state machines.',
              ],
              avoid: [
                'Pure computation or formatting that uses zero hooks (write a plain TypeScript function).',
                'Premature single-use extraction that just scatters code across files and obscures control flow.',
                'Sharing *live state values* across sibling components (hooks share logic, not state).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Do two components calling the same custom hook share state?',
                a: 'No. A custom hook shares stateful *logic*, not state itself. Each component call allocates independent state slots in its own Fiber node. To share state across components, lift it to a common parent, use Context, or subscribe to an external store.',
              },
              {
                q: 'How do you handle a caller passing an inline callback to a custom hook that subscribes to an external event?',
                a: 'Store the latest callback in a ref updated inside an effect, and have the subscription listener invoke `handlerRef.current(event)`. That keeps the subscription effect independent of the callback’s function identity while avoiding stale closures.',
              },
              {
                q: 'When should a custom hook return a tuple versus an object?',
                a: 'Return a tuple (`as const`) when the hook mirrors `useState` with 2–3 ordered values that callers often rename (`const [isOpen, toggle] = useToggle()`). Return an object when there are 3+ fields or optional values so callers can destructure by name without worrying about position.',
              },
            ],
            insights: [
              'If writing a custom hook forces callers to wrap every argument in `useCallback` or `useMemo`, the bug is usually in the hook’s dependency design, not the caller.',
              'Name custom hooks after *what* they synchronize or provide (`useDocumentTitle`, `useMediaQuery`), never after lifecycle phases (`useMount`, `useDidUpdate`)—lifecycle naming fights React’s synchronization model.',
              'The best test of a custom hook API is whether a teammate can read its call site six months later without opening the hook file.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Reusing Logic with Custom Hooks',
              url: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
            },
            {
              label: 'React Docs: Separating Events from Effects',
              url: 'https://react.dev/learn/separating-events-from-effects',
            },
          ],
        },
        {
          id: 'use-id-accessibility',
          title: 'useId & Accessible DOM Relationships',
          level: 'Intermediate',
          readTime: '7 min',
          summary:
            'Generate SSR-safe, collision-free element IDs to link labels, descriptions, errors, and ARIA widgets reliably.',
          prerequisites: ['component-composition', 'form-validation'],
          related: ['reusable-ui-primitives', 'design-systems-headless', 'controlled-uncontrolled'],
          quick: {
            explanation:
              '`useId` generates a unique, deterministic string ID that stays identical between server rendering and client hydration, preventing duplicate DOM ID collisions when a component renders multiple times.',
            whatItMeans:
              'Instead of hardcoding `id="email"` or calling `Math.random()`, call `const id = useId()` inside a reusable component and derive related IDs from it (`${id}-error`, `${id}-hint`).',
            whyItExists:
              'ARIA attributes (`aria-describedby`, `aria-labelledby`, `aria-controls`) and `<label htmlFor>` rely on globally unique document IDs. Random IDs break hydration; hardcoded IDs break whenever two instances mount on the same page.',
            whereUsed:
              'Reusable form fields, error/helper messages, tabs (`aria-controls`/`aria-labelledby`), dialogs, accordions, comboboxes, and inline SVG `<defs>` gradients.',
            example: {
              title: 'Accessible Field with Label, Hint, and Error Wiring',
              language: 'tsx',
              code: `import { useId } from 'react'

interface TextFieldProps {
  label: string
  hint?: string
  error?: string
  value: string
  onChange: (value: string) => void
}

export function TextField({ label, hint, error, value, onChange }: TextFieldProps) {
  const id = useId()
  const hintId = hint ? \`\${id}-hint\` : undefined
  const errorId = error ? \`\${id}-error\` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error) || undefined}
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
                'Calling `useId()` once per field and suffixing `-hint` and `-error` wires every screen-reader relationship cleanly, even if ten `TextField` instances render on one form.',
            },
          },
          deep: {
            overview: [
              'Accessible HTML relies heavily on cross-element ID references: `<label htmlFor>` links a label to its control, `aria-describedby` attaches help text and validation errors, `aria-labelledby` titles dialogs and tab panels, and `aria-controls` connects triggers to expanded regions. Because HTML IDs share a single document-wide namespace, reusing a component with hardcoded IDs silently routes every click and screen-reader announcement to the *first* matching element in the DOM.',
              'Module-level counters (`let nextId = 0`) seem like a quick fix until Server-Side Rendering enters the picture: the server and client execute different render counts or concurrent requests, producing mismatched IDs and hydration errors. `Math.random()` guarantees a hydration mismatch on every single render.',
              '`useId` solves both problems by deriving each ID deterministically from the component’s position in the React tree. Because the server and client walk the same component tree during hydration, both produce the exact same ID string—even across streaming SSR and multiple concurrent React roots.',
            ],
            internals: [
              'Rather than maintaining a global mutable counter, React computes a `useId` value from the component’s tree path (its Fiber position encoded compactly). This makes IDs deterministic across SSR and hydration and allows multiple independent React roots on the same page to avoid collisions via `identifierPrefix` in `createRoot` / `hydrateRoot` / `renderToPipeableStream`.',
              'In React 19, generated IDs use valid CSS/HTML tokens wrapped with underscores/guillemets (`_r_0_`, previously `:r0:` in React 18) so they work smoothly with CSS `querySelector` and View Transitions without escaping colons. Still, treat the returned string as opaque—never parse its characters or rely on its exact format.',
              'Because `useId` is tied to tree position rather than data identity, it should **never** be used as a React list `key`. List keys must identify the *data item* across reorders and insertions; `useId` identifies the *mounted slot* in the tree.',
            ],
            examples: [
              {
                title: 'Accessible Tabs Pattern with Shared Base ID',
                language: 'tsx',
                code: `import { useId, useState } from 'react'

interface TabItem {
  id: string
  label: string
  content: React.ReactNode
}

export function Tabs({ tabs, label }: { tabs: TabItem[]; label: string }) {
  const baseId = useId()
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <div>
      <div role="tablist" aria-label={label}>
        {tabs.map((tab, index) => {
          const isSelected = index === activeIndex
          const tabId = \`\${baseId}-tab-\${tab.id}\`
          const panelId = \`\${baseId}-panel-\${tab.id}\`
          return (
            <button
              key={tab.id}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveIndex(index)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {tabs.map((tab, index) => {
        const isSelected = index === activeIndex
        return (
          <div
            key={tab.id}
            id={\`\${baseId}-panel-\${tab.id}\`}
            role="tabpanel"
            aria-labelledby={\`\${baseId}-tab-\${tab.id}\`}
            hidden={!isSelected}
          >
            {tab.content}
          </div>
        )
      })}
    </div>
  )
}`,
                explanation:
                  'One `useId()` call namespaces an entire tab widget, while each individual tab uses its stable domain `tab.id` as both the React `key` and the unique suffix.',
                walkthrough: [
                  '`baseId` prevents collisions if two `<Tabs>` widgets render side-by-side containing tabs with identical IDs like `"overview"`.',
                  'Each tab button and panel reference each other reciprocally via `aria-controls` and `aria-labelledby`.',
                  'The React `key` remains `tab.id` (data identity), never `useId()`.',
                  '`tabIndex={isSelected ? 0 : -1}` prepares the widget for roving-tabindex keyboard navigation.',
                ],
              },
              {
                title: 'Allowing Consumer ID Overrides in Reusable Inputs',
                language: 'tsx',
                code: `import { useId, type ComponentProps } from 'react'

interface InputFieldProps extends ComponentProps<'input'> {
  label: string
  error?: string
}

export function InputField({ id, label, error, ...inputProps }: InputFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = \`\${inputId}-error\`

  return (
    <div>
      <label htmlFor={inputId}>{label}</label>
      <input
        {...inputProps}
        id={inputId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : inputProps['aria-describedby']}
      />
      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}`,
                explanation:
                  'Calling `useId()` unconditionally satisfies the Rules of Hooks while letting callers optionally pass an explicit `id` (for example, to integrate with URL hash links or analytics).',
                walkthrough: [
                  '`useId()` is always called before the `id ?? generatedId` fallback so hook call order never changes.',
                  'When `error` is absent, any caller-supplied `aria-describedby` is preserved instead of overwritten with `undefined`.',
                  '`ComponentProps<"input">` forwards standard input attributes and React 19 `ref` seamlessly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using `useId` to generate React list `key` props',
                wrong: `items.map((item) => <Row key={useId()} item={item} />)`,
                right: `items.map((item) => <Row key={item.id} item={item} />)`,
                why: 'First, calling `useId` inside a loop violates the Rules of Hooks. Second, keys must derive from stable data identity so React can track items across reorders, insertions, and deletions.',
              },
              {
                title: 'Calling `useId` five times for related elements in one component',
                wrong: `const labelId = useId()
const inputId = useId()
const hintId = useId()
const errorId = useId()`,
                right: `const baseId = useId()
const labelId = \`\${baseId}-label\`
const hintId = \`\${baseId}-hint\`
const errorId = \`\${baseId}-error\``,
                why: 'One shared prefix is cleaner, produces fewer Fiber hook slots, and keeps related DOM IDs visibly grouped when inspecting the Elements panel.',
              },
              {
                title: 'Generating DOM IDs with `Math.random()` or `crypto.randomUUID()`',
                wrong: `const id = useMemo(() => crypto.randomUUID(), [])`,
                right: `const id = useId()`,
                why: 'Random IDs differ between server-rendered HTML and the client’s first render, triggering hydration mismatches and broken label/ARIA bindings on initial load.',
              },
            ],
            bestPractices: [
              'Call `useId()` once per component instance and derive child element IDs with descriptive suffixes (`-label`, `-error`, `-panel`).',
              'Use `aria-describedby` for hints/errors and `aria-labelledby` for accessible names; omit empty attributes with `|| undefined`.',
              'Support explicit `id` prop overrides with `const finalId = id ?? generatedId` on design-system inputs.',
              'Configure `identifierPrefix` in `createRoot` / `renderToPipeableStream` when mounting multiple React apps on one HTML document.',
            ],
            realWorld: [
              'Design-system form libraries (`TextField`, `Checkbox`, `RadioGroup`, `Select`) where dozens of instances appear on settings pages.',
              'Inline SVG icons/charts that define `<linearGradient id={gradientId}>` or `<clipPath id={clipId}>`—without `useId`, hiding the first copy on the page breaks the gradient in all remaining copies.',
              'Accessible overlay widgets (`Dialog`, `Popover`, `Tooltip`) that wire trigger `aria-controls` and dialog `aria-labelledby` reliably.',
            ],
            performance:
              '`useId` is essentially free—a single lightweight Fiber hook reading a cached tree-path string. It introduces zero effects, zero subscriptions, and zero extra renders.',
            whenToUse: {
              use: [
                'Linking `<label htmlFor>` to form controls inside reusable components.',
                'Wiring ARIA relationships (`aria-describedby`, `aria-labelledby`, `aria-controls`, `aria-owns`).',
                'Scoping SVG `<defs>` IDs (`linearGradient`, `mask`, `clipPath`) rendered multiple times on a page.',
              ],
              avoid: [
                'Generating `key` props for mapped lists.',
                'Creating database IDs, API entity IDs, or persistent localStorage keys (the format is an internal React detail).',
                'Replacing `useRef` when you just need a direct DOM handle inside the same component.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why can’t you use `Math.random()` or a global counter instead of `useId` for accessibility IDs?',
                a: 'Both break SSR hydration because the server and client can generate different values. A global counter also drifts under concurrent rendering and streaming SSR, whereas `useId` derives deterministic strings from the component tree position.',
              },
              {
                q: 'Why does React explicitly warn against passing `useId()` to `key`?',
                a: 'Keys represent *data identity* across list mutations so React can preserve component state and DOM nodes during reordering. `useId` represents a component’s *tree position* and cannot even be called inside a dynamic loop without breaking the Rules of Hooks.',
              },
            ],
            insights: [
              'Duplicate SVG `<linearGradient id="bg">` bugs are notoriously stealthy: they look fine until the first instance unmounts or enters `display: none`, causing every other chart/icon on the page to suddenly turn transparent.',
              'If a component builds `aria-describedby`, test it with the element absent too—pointing `aria-describedby` at a non-existent ID is harmless in most browsers but adds clutter in accessibility audits.',
            ],
          },
          docs: [
            {
              label: 'React Reference: useId',
              url: 'https://react.dev/reference/react/useId',
            },
            {
              label: 'MDN: aria-describedby',
              url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby',
            },
          ],
        },
        {
          id: 'reusable-ui-primitives',
          title: 'Designing Reusable UI Primitives',
          level: 'Intermediate',
          readTime: '12 min',
          summary:
            'Build composable, strictly typed React 19 UI primitives with ref-as-prop, compound subcomponents, and slot patterns.',
          prerequisites: ['component-composition', 'use-id-accessibility'],
          related: ['design-systems-headless', 'custom-hook-patterns', 'controlled-uncontrolled'],
          quick: {
            explanation:
              'Reusable UI primitives behave like upgraded native HTML elements: they accept standard element attributes, forward `ref` directly as a prop in React 19, avoid leaking layout margins, and compose cleanly via `children` and compound subcomponents.',
            whatItMeans:
              'Instead of inventing giant configuration objects (`<Card title="..." subtitle="..." footer={...} hideBorder />`), expose small structural pieces (`<Card>`, `<Card.Header>`, `<Card.Body>`, `<Card.Footer>`) that accept normal HTML props.',
            whyItExists:
              'Prop-heavy monolithic components force constant breaking changes every time a new layout variant arrives. Composable primitives handle unforeseen designs without adding boolean flags.',
            whereUsed:
              'Design-system buttons, inputs, cards, badges, dialogs, tabs, accordions, dropdown menus, and layout stacks.',
            example: {
              title: 'React 19 Button Primitive with Typed Variants & Ref Prop',
              language: 'tsx',
              code: `import type { ComponentProps } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-slate-900 text-white hover:bg-slate-800',
  secondary: 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100',
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={\`inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 \${VARIANT_CLASSES[variant]} \${className}\`}
      {...props}
    />
  )
}`,
              explanation:
                'React 19 supports `ref` as a regular prop (no `forwardRef` boilerplate needed), `ComponentProps<"button">` inherits every native attribute including `disabled`, `aria-*`, and `ref`, and defaulting `type="button"` prevents accidental form submissions.',
            },
          },
          deep: {
            overview: [
              'Well-built UI primitives feel invisible because they respect web platform conventions. A `<Button>` accepts `onClick`, `disabled`, `aria-label`, `form`, and `ref` just like a native `<button>`. It defaults `type="button"` so placing it inside a `<form>` never submits unexpectedly, yet still honors `type="submit"` when passed explicitly.',
              'The second pillar is **composition over boolean configuration**. Every time a team adds `showDivider`, `headerRightIcon`, `compactSubtitle`, or `noPadding` to a `<Card>`, they tighten coupling and multiply untested visual states. Splitting structure into compound components (`Card.Header`, `Card.Body`, `Card.Footer`) or named slot children keeps each piece tiny while giving product engineers total layout freedom.',
              'The third pillar is **style ownership**. Primitives should own internal padding, focus rings, disabled feedback, and visual variants—not outer margins. Margin-free primitives can be placed inside CSS Grid, Flexbox, dialogs, or toolbars without fighting mysterious spacing offsets.',
            ],
            internals: [
              'In React 19, `ref` is delivered directly inside `props` on function components, and `ComponentProps<"button">` already includes the correctly typed `ref?: Ref<HTMLButtonElement>`. Note that when spreading `{...props}`, putting `ref` in `props` or destructuring `ref={ref}` both work; placing `{...props}` *after* default attributes lets callers override `type`, while merging `className` explicitly prevents callers from accidentally wiping out your base styles.',
              'Compound components share implicit state (like `isOpen` or `activeValue`) through a private React Context created inside the primitive’s module. That way `<Accordion.Trigger>` and `<Accordion.Content>` stay decoupled in JSX—product developers can insert wrapper `<div>`s, badges, or icons between them without breaking prop cloning (`React.cloneElement`).',
              'In Tailwind CSS apps, remember that naive string concatenation (`` `${base} ${className}` ``) cannot resolve conflicting utility overrides (like `px-3` vs `px-6`) reliably because CSS source order wins over class attribute order. Production design systems typically compose class names with a merger utility (`tailwind-merge` + `clsx` or `cva`) once scale warrants it.',
            ],
            examples: [
              {
                title: 'Compound Disclosure Component Using Private Context (React 19)',
                language: 'tsx',
                code: `import { createContext, use, useId, useState, type ReactNode } from 'react'

interface AccordionCtxValue {
  open: boolean
  toggle: () => void
  triggerId: string
  panelId: string
}

const AccordionCtx = createContext<AccordionCtxValue | null>(null)

function useAccordionCtx() {
  const ctx = use(AccordionCtx)
  if (!ctx) throw new Error('Accordion subcomponents must render inside <Accordion>')
  return ctx
}

function AccordionRoot({
  defaultOpen = false,
  children,
}: {
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const baseId = useId()

  return (
    <AccordionCtx
      value={{
        open,
        toggle: () => setOpen((prev) => !prev),
        triggerId: \`\${baseId}-trigger\`,
        panelId: \`\${baseId}-panel\`,
      }}
    >
      <div className="border-b border-slate-200">{children}</div>
    </AccordionCtx>
  )
}

function AccordionTrigger({ children }: { children: ReactNode }) {
  const { open, toggle, triggerId, panelId } = useAccordionCtx()
  return (
    <button
      id={triggerId}
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      onClick={toggle}
      className="flex w-full items-center justify-between py-3 text-left font-medium"
    >
      {children}
      <span aria-hidden="true">{open ? '−' : '+'}</span>
    </button>
  )
}

function AccordionPanel({ children }: { children: ReactNode }) {
  const { open, triggerId, panelId } = useAccordionCtx()
  if (!open) return null
  return (
    <div id={panelId} role="region" aria-labelledby={triggerId} className="pb-4 text-sm">
      {children}
    </div>
  )
}

export const Accordion = Object.assign(AccordionRoot, {
  Trigger: AccordionTrigger,
  Panel: AccordionPanel,
})`,
                explanation:
                  'Using a private context lets consumers nest arbitrary wrappers between `Accordion.Trigger` and `Accordion.Panel` while keeping ARIA attributes automatically synchronized.',
                walkthrough: [
                  '`AccordionCtx` is scoped inside the module and guarded with `useAccordionCtx()` so misplaced subcomponents throw clear errors.',
                  '`useId()` generates paired IDs once in `AccordionRoot`, keeping `aria-controls` and `aria-labelledby` linked.',
                  'Calling `Accordion.Trigger` and `Accordion.Panel` avoids fragile `cloneElement` magic and works with any intermediate layout markup.',
                ],
              },
              {
                title: 'Discriminated Union Props for Mutually Exclusive Modes',
                language: 'tsx',
                code: `import type { ReactNode } from 'react'

type BannerBaseProps = {
  title: string
  children: ReactNode
}

type DismissibleBannerProps = BannerBaseProps & {
  dismissible: true
  onDismiss: () => void
}

type StaticBannerProps = BannerBaseProps & {
  dismissible?: false
  onDismiss?: never
}

export type BannerProps = DismissibleBannerProps | StaticBannerProps

export function Banner(props: BannerProps) {
  return (
    <div role="status" className="flex items-start justify-between gap-4 rounded-lg border p-4">
      <div>
        <p className="font-semibold">{props.title}</p>
        <div className="text-sm">{props.children}</div>
      </div>
      {props.dismissible && (
        <button type="button" onClick={props.onDismiss} aria-label="Dismiss notice">
          ×
        </button>
      )}
    </div>
  )
}`,
                explanation:
                  'Discriminated unions enforce valid prop combinations at compile time: callers cannot pass `dismissible` without `onDismiss`, or supply a dead `onDismiss` when `dismissible` is false.',
                walkthrough: [
                  '`StaticBannerProps` marks `onDismiss?: never` to catch dead handler bugs at compile time.',
                  'Inside `if (props.dismissible)`, TypeScript narrows `props.onDismiss` to a required `() => void` with zero non-null assertions.',
                  'The same pattern works cleanly for polymorphic link-vs-button controls (`href?: string` vs `onClick`).',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Spreading `{...props}` before internal defaults or swallowing `className`',
                wrong: `export function Button(props: ComponentProps<'button'>) {
  return <button {...props} type="button" className="btn" />
}`,
                right: `export function Button({ type = 'button', className = '', ...props }: ComponentProps<'button'>) {
  return <button {...props} type={type} className={\`btn \${className}\`} />
}`,
                why: 'Placing hardcoded attributes *after* `{...props}` silently breaks `type="submit"` and discards caller `className` values.',
              },
              {
                title: 'Boolean prop explosion on a single monolithic component',
                wrong: `<Card title="Plan" badge="Pro" headerAction={btn} footer={actions} noPadding bordered />`,
                right: `<Card>
  <Card.Header>
    <h3>Plan</h3>
    <Badge>Pro</Badge>
    {btn}
  </Card.Header>
  <Card.Body>...</Card.Body>
  <Card.Footer>{actions}</Card.Footer>
</Card>`,
                why: 'Monolithic prop APIs grow linearly with every new screen requirement, making layouts rigid and obscuring semantic heading hierarchy.',
              },
              {
                title: 'Using `React.cloneElement` to inject props into arbitrary children',
                wrong: `return Children.map(children, (child) =>
  cloneElement(child, { isOpen, onToggle })
)`,
                right: `// Share state through a module-private Context instead so intermediate wrappers never break.`,
                why: '`cloneElement` breaks immediately when a consumer wraps a subcomponent in a custom component, `<div>`, or Fragment.',
              },
            ],
            bestPractices: [
              'Extend native prop types (`ComponentProps<"button">`) and preserve React 19 `ref` forwarding.',
              'Default `<Button>` to `type="button"` so buttons inside forms never submit accidentally.',
              'Keep primitives free of outer margins—let parent layout containers (`flex gap-2`, `grid gap-4`) control spacing.',
              'Favor compound subcomponents + private context over prop-bag APIs and `cloneElement`.',
              'Use TypeScript discriminated unions to make invalid prop combinations unrepresentable.',
            ],
            realWorld: [
              'Internal design systems wrapping native elements with accessible focus rings, loading states, and design tokens.',
              'Headless component libraries (Radix UI, React Aria, Base UI) exporting composable `Root`/`Trigger`/`Content` trees.',
              'Data-display shells (`Card`, `Section`, `Panel`, `EmptyState`) reused across dozens of product surfaces with varying content.',
            ],
            performance:
              'Compound components using context pass a single small state object. If a compound root re-renders frequently (e.g., dragging a slider or hovering across 100 menu items), memoize or split the context value and avoid allocating fresh inline components inside render functions.',
            whenToUse: {
              use: [
                'Elements used across 3+ screens that share visual tokens, accessibility semantics, or keyboard behavior.',
                'Interactive widgets where structural layout varies between callers (dialogs, menus, cards, toolbars).',
                'Wrapping third-party primitives behind your own domain-stable interface.',
              ],
              avoid: [
                'One-off page sections that are simpler as direct JSX.',
                'Over-abstracting layout wrappers before real repetition emerges (the “rule of three”).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What changed in React 19 for authoring primitive components that need DOM refs?',
                a: 'React 19 passes `ref` as a standard prop to function components, removing the need for `forwardRef` wrappers. Typing props with `ComponentProps<"input">` automatically includes the right `ref` type.',
              },
              {
                q: 'Why is the compound component pattern with Context preferred over `React.cloneElement`?',
                a: 'Context travels through arbitrary depth and custom wrapper components without modifying elements. `cloneElement` only reaches direct children and breaks as soon as a consumer wraps a subcomponent in a helper component or layout `<div>`.',
              },
            ],
            insights: [
              'Good primitive APIs feel boring: if a teammate knows HTML, they already know 80% of your `<Button>` and `<Input>` props.',
              'Never force a `<Card>` primitive to choose your heading tag (`<h2>` vs `<h3>`). Document outline hierarchy depends on where the card lives on the page, which only the caller knows.',
            ],
          },
          docs: [
            {
              label: 'React 19 Blog: ref as a prop',
              url: 'https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop',
            },
            {
              label: 'React Docs: Passing Data Deeply with Context',
              url: 'https://react.dev/learn/passing-data-deeply-with-context',
            },
          ],
        },
      ],
    },
    {
      id: 'routing-navigation',
      title: 'Routing & Navigation',
      summary:
        'Understand how client-side routing works on the History API, adopt React Router v7 nested routes, sync state to URLs, and design auth guards properly.',
      lessons: [
        {
          id: 'client-side-routing',
          title: 'Client-Side Routing & History API',
          level: 'Intermediate',
          readTime: '8 min',
          summary:
            'Learn how SPAs intercept link clicks, mutate browser history without full reloads, and coordinate deep links with server fallbacks.',
          prerequisites: ['component-composition', 'use-effect'],
          related: ['react-router-fundamentals', 'route-params-search-params', 'protected-routes-guards'],
          quick: {
            explanation:
              'Client-side routing intercepts same-origin link clicks, updates the URL with `window.history.pushState()`, and renders the matching React component tree in memory without discarding JavaScript state or re-downloading HTML.',
            whatItMeans:
              'The URL bar still changes and browser Back/Forward buttons still work via the `popstate` event—you simply replace a full document reload with a React state transition.',
            whyItExists:
              'Full-page reloads reset in-memory state, re-parse JS bundles, and flash blank screens between views. Client-side routing enables instant transitions while keeping URLs bookmarkable and shareable.',
            whereUsed:
              'Single-page applications (SPAs), dashboards, documentation sites, and hybrid React Router apps doing soft navigations after initial SSR load.',
            example: {
              title: 'Minimal History API Router (Conceptual)',
              language: 'tsx',
              code: `import { useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'

function subscribeToPathname(callback: () => void) {
  window.addEventListener('popstate', callback)
  return () => window.removeEventListener('popstate', callback)
}

function getPathname() {
  return window.location.pathname
}

export function navigate(to: string) {
  window.history.pushState({}, '', to)
  // pushState does not fire 'popstate' automatically
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function AppLink({ to, children }: { to: string; children: ReactNode }) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    navigate(to)
  }
  return (
    <a href={to} onClick={handleClick}>
      {children}
    </a>
  )
}

export function MiniRouter() {
  const path = useSyncExternalStore(subscribeToPathname, getPathname, () => '/')
  if (path === '/settings') return <main>Settings</main>
  return <main>Home</main>
}`,
              explanation:
                'Every React router builds on this core loop: read `location`, subscribe to history changes, render real `<a href>` elements, and skip interception for modified clicks (Cmd/Ctrl-click to open a new tab).',
            },
          },
          deep: {
            overview: [
              'In traditional multi-page apps (MPAs), clicking `<a href="/settings">` asks the browser to tear down the JavaScript runtime, fetch fresh HTML over HTTP, re-run scripts, and paint the new page. Client-side routing keeps the shell alive and uses the browser’s History API (`pushState` / `replaceState` and `popstate`) to synchronize URL changes with React state.',
              'Two browser subtleties catch developers off guard when deploying SPAs. First, `history.pushState()` does **not** emit a `popstate` event—only user Back/Forward actions (or `history.back()`/`go()`) do. Routers therefore dispatch their own internal update notification when calling `navigate()`. Second, hitting Refresh on `/projects/42` bypasses JavaScript initially and requests `/projects/42` straight from your static host. Without a server fallback (serving `index.html` for unknown non-asset paths), direct visits and refreshes return 404.',
              'Real-world routing libraries also solve accessibility details that naive hand-rolled routers miss: restoring or resetting scroll position, moving focus or announcing route titles to screen readers, matching nested dynamic segments, cancelling superseded route loads, and preserving Cmd/Ctrl/middle-click browser behavior.',
            ],
            internals: [
              'The browser maintains a session history stack of entries (`state`, `title`, `url`). Calling `pushState` appends a new entry (enabling Back navigation), whereas `replaceState` overwrites the current entry (ideal for redirects, search-filter typing, or canonicalizing URLs so Back does not trap the user in a redirect loop).',
              'Link click interception must check modifier keys (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`), mouse button (`e.button === 0`), `target` attributes (`_blank`), `download` attributes, and origin equality. Always render a real `<a href={to}>` instead of `<div onClick>` so keyboard Enter activation, screen-reader navigation, link previews, and right-click “Copy Link Address” continue working.',
              'Because the client URL is external browser state, subscribing to it cleanly requires `useSyncExternalStore` (or your router’s internal subscription layer) rather than fragile ad-hoc `useState` copies that drift when third-party code or browser Back mutates `location`.',
            ],
            examples: [
              {
                title: 'SPA Fallback Configuration for Static Hosts',
                language: 'json',
                code: `{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}`,
                explanation:
                  'A rewrite rule ensures deep links like `/settings/billing` serve `index.html` so React boots and matches the route—while leaving `/api/*` requests untouched.',
                walkthrough: [
                  'During local development, Vite’s dev server automatically serves `index.html` for unknown non-file routes.',
                  'In production static hosting (Vercel, Netlify, Nginx, CloudFront), you must configure that fallback explicitly or deep links will 404 on refresh.',
                  'Exclude `/api/*` and static asset paths so missing JS/CSS files return genuine 404s instead of HTML (which causes unexpected `MIME type "text/html"` errors).',
                ],
              },
              {
                title: 'Scroll Restoration & Document Title on Navigation',
                language: 'tsx',
                code: `import { useEffect } from 'react'

export function useRouteMetadata(title: string, pathname: string) {
  useEffect(() => {
    document.title = title
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [title, pathname])
}`,
                explanation:
                  'Updating `document.title` and resetting scroll position restores baseline browser ergonomics lost when skipping full-page reloads.',
                walkthrough: [
                  'Without resetting scroll, clicking a footer link on a tall page leaves the new view scrolled halfway down.',
                  'Updating `document.title` improves browser tabs, history labels, and screen-reader announcements.',
                  'Production routers like React Router provide `<ScrollRestoration />` to additionally restore saved scroll offsets when navigating *back*.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using clickable `<div>` or `<button>` elements for route navigation',
                wrong: `<div onClick={() => navigate('/pricing')}>Pricing</div>`,
                right: `<Link to="/pricing">Pricing</Link>`,
                why: 'Non-anchor elements break right-click “Open in new tab”, Cmd/Ctrl-click, hover URL previews, keyboard semantics, and search engine crawling.',
              },
              {
                title: 'Using `pushState` for redirects instead of `replaceState`',
                wrong: `if (!user) navigate('/login') // leaves protected URL on top of Back stack`,
                right: `if (!user) navigate('/login', { replace: true })`,
                why: 'When the user presses Back from `/login`, they bounce back to the protected route and immediately redirect forward to `/login` again—a Back-button trap.',
              },
              {
                title: 'Forgetting `index.html` fallback rules in production',
                wrong: `// Only tested via clicking <Link> from '/' during npm run dev`,
                right: `// Test refreshing directly on nested URLs like /projects/123/settings against vite preview / prod host`,
                why: 'In-app transitions never hit the server for HTML. Only a cold visit or refresh reveals a missing rewrite rule.',
              },
            ],
            bestPractices: [
              'Always render semantic `<a href>` links (via your router’s `<Link>`) and preserve modifier-key clicks.',
              'Use `replace: true` for redirects, canonical URL normalization, and high-frequency search-param typing.',
              'Configure SPA fallback rewrites on your production host while excluding `/api/*` and static assets.',
              'Handle 404 routes explicitly with a catch-all view and preserve browser scroll/title ergonomics.',
            ],
            realWorld: [
              'Dashboards keeping WebSocket connections, audio players, or unsaved sidebar filters alive across tab switches.',
              'Documentation portals enabling instant client-side navigation while keeping every heading and page URL shareable.',
            ],
            performance:
              'Client-side routing avoids re-downloading HTML and re-initializing JS, making transitions fast—but naive single-bundle SPAs slow down *initial* load. Pair routing with route-level code splitting (`lazy` routes or dynamic `import()`) so users only download the code for the active view.',
            whenToUse: {
              use: [
                'Multi-view applications needing persistent client shells, shared state across transitions, or app-like UX.',
                'Using a mature library (React Router v7, TanStack Router) for any real production app.',
              ],
              avoid: [
                'Hand-rolling a custom router for production apps—edge cases (nested layouts, race cancellation, focus, scroll) compound quickly.',
                'Pure content/marketing sites where a static or server-rendered MPA is simpler and faster to boot.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does a client-side routed SPA work during development and clicking links, yet 404 when refreshing `/dashboard/settings` in production?',
                a: 'Clicking `<Link>` calls `history.pushState()` and never requests HTML from the server. Refreshing sends an actual HTTP `GET /dashboard/settings`. Vite’s dev server automatically falls back to `index.html`, whereas production static hosts return 404 unless configured to rewrite non-asset paths to `index.html`.',
              },
              {
                q: 'Does calling `window.history.pushState()` trigger a `popstate` event?',
                a: 'No. `popstate` only fires on browser-initiated history traversal (Back/Forward buttons, `history.back()`, `history.go()`). Routers explicitly notify subscribers after calling `pushState` or `replaceState`.',
              },
            ],
            insights: [
              'The URL is your application’s oldest and most reliable state container: users can bookmark it, Slack it, open it in two tabs, and hit Back.',
              'Think of `push` vs `replace` as: “Would a user expect pressing Back to return here?” If no (redirect, typing a search letter, clearing a toast param), use `replace`.',
            ],
          },
          docs: [
            {
              label: 'MDN: History API',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/History_API',
            },
            {
              label: 'Vite Docs: Static Deploy',
              url: 'https://vite.dev/guide/static-deploy',
            },
          ],
        },
        {
          id: 'react-router-fundamentals',
          title: 'React Router v7 Fundamentals',
          level: 'Intermediate',
          readTime: '12 min',
          summary:
            'Wire nested layouts, Outlet, Link/NavLink, and Data Mode loaders and actions using unified React Router v7 imports.',
          prerequisites: ['client-side-routing'],
          related: ['route-params-search-params', 'protected-routes-guards', 'safe-data-fetching'],
          quick: {
            explanation:
              'React Router v7 unifies routing APIs under the single `react-router` package (no more `react-router-dom`). You compose UI as nested route trees where parent routes render shared chrome and an `<Outlet />` slot for matching child routes.',
            whatItMeans:
              'Declarative Mode uses `<BrowserRouter>`, `<Routes>`, and `<Route>`. Data Mode (`createBrowserRouter` + `<RouterProvider>`) adds route-level `loader`, `action`, `errorElement`, and automatic pending/error state handling.',
            whyItExists:
              'Matching URL segments directly to nested layouts eliminates duplicated header/sidebar wrappers and stops child-component request waterfalls by fetching data in parallel at the route boundary.',
            whereUsed:
              'App shells, tabbed sub-views, CRUD admin tools, SaaS workspaces, and full-stack React Router framework apps.',
            example: {
              title: 'React Router v7 Data Mode with Nested Layout & Loader',
              language: 'tsx',
              code: `import {
  createBrowserRouter,
  NavLink,
  Outlet,
  RouterProvider,
  useLoaderData,
} from 'react-router'

function RootLayout() {
  return (
    <div className="min-h-screen">
      <nav className="flex gap-4 border-b p-4">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'font-bold' : '')}>
          Home
        </NavLink>
        <NavLink to="/projects" className={({ isActive }) => (isActive ? 'font-bold' : '')}>
          Projects
        </NavLink>
      </nav>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}

async function projectsLoader({ request }: { request: Request }) {
  const res = await fetch('/api/projects', { signal: request.signal })
  if (!res.ok) throw new Response('Failed to load projects', { status: res.status })
  return res.json() as Promise<Array<{ id: string; name: string }>>
}

function ProjectsPage() {
  const projects = useLoaderData<typeof projectsLoader>()
  return (
    <ul>
      {projects.map((p) => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: () => <h1>Overview</h1> },
      { path: 'projects', loader: projectsLoader, Component: ProjectsPage },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}`,
              explanation:
                'Every import comes directly from `"react-router"`. Passing `request.signal` into `fetch` inside the loader automatically aborts stale requests if the user clicks away mid-navigation.',
            },
          },
          deep: {
            overview: [
              'React Router v7 collapsed the historic split between `react-router` and `react-router-dom`: you install and import from **`react-router`** directly. It supports three progressive modes: **Declarative Mode** (`<BrowserRouter>`), **Data Mode** (`createBrowserRouter` + `<RouterProvider>`), and **Framework Mode** (Vite plugin with SSR/SSG, route modules, and typed `loaderArgs`). For client-side Vite SPAs, Data Mode gives you the strongest foundation.',
              'The core mental model is **nested routing**: a URL like `/projects/42/settings` maps simultaneously to three active components—`RootLayout` → `ProjectLayout` → `ProjectSettings`. Each parent renders its persistent chrome (nav bar, sidebar, project tabs) and drops `<Outlet />` where the child route renders. Switching from `/projects/42/settings` to `/projects/42/members` unmounts only the leaf component while keeping both parent layouts mounted and their state intact.',
              'In Data Mode, routes also own their **data lifecycle** (`loader` for reads, `action` for mutations) and **failure boundary** (`errorElement` / `ErrorBoundary`). When the user navigates to `/projects/42/settings`, React Router runs the loaders for all newly matched segments *in parallel* before committing the screen—preventing the classic “parent spinner → mount child → child spinner” waterfall.',
            ],
            internals: [
              'When navigating in Data Mode, React Router tracks transition status via `useNavigation()` (`idle` | `loading` | `submitting`). Every `loader` and `action` receives a standard Web `Request` whose `signal` (`AbortSignal`) automatically aborts if the user triggers another navigation before the response settles—eliminating race conditions without manual `useEffect` cleanup.',
              'After any route `action` completes successfully (for instance, submitting React Router’s `<Form method="post">`), React Router automatically revalidates active `loader`s on the page so UI data stays in sync with the server—conceptually similar to automatic query invalidation.',
              'Route objects also support `lazy` properties in Data Mode, letting you dynamically `import()` a route’s component, loader, and error boundary on demand so initial Vite bundle size stays small.',
            ],
            examples: [
              {
                title: 'Layout Routes, Mutations with action, and Error Boundaries',
                language: 'tsx',
                code: `import {
  createBrowserRouter,
  Form,
  isRouteErrorResponse,
  Outlet,
  redirect,
  useActionData,
  useNavigation,
  useRouteError,
} from 'react-router'

function DashboardLayout() {
  const navigation = useNavigation()
  const isNavigating = navigation.state === 'loading'
  return (
    <div className={isNavigating ? 'opacity-70 transition-opacity' : ''}>
      <Outlet />
    </div>
  )
}

async function createProjectAction({ request }: { request: Request }) {
  const formData = await request.formData()
  const name = String(formData.get('name') ?? '').trim()
  if (!name) return { error: 'Project name is required' }

  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!res.ok) return { error: 'Could not create project' }
  const created = (await res.json()) as { id: string }
  return redirect(\`/projects/\${created.id}\`)
}

function NewProjectPage() {
  const actionData = useActionData<typeof createProjectAction>()
  const isSubmitting = useNavigation().state === 'submitting'
  return (
    <Form method="post" className="space-y-3">
      <input name="name" placeholder="Project name" />
      {actionData?.error && <p role="alert">{actionData.error}</p>}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creating…' : 'Create project'}
      </button>
    </Form>
  )
}

function RouteErrorBoundary() {
  const error = useRouteError()
  if (isRouteErrorResponse(error)) {
    return (
      <div role="alert">
        <h2>{error.status} {error.statusText}</h2>
        <p>{error.data}</p>
      </div>
    )
  }
  return <p role="alert">Unexpected application error.</p>
}

export const router = createBrowserRouter([
  {
    path: '/',
    Component: DashboardLayout,
    ErrorBoundary: RouteErrorBoundary,
    children: [{ path: 'projects/new', action: createProjectAction, Component: NewProjectPage }],
  },
])`,
                explanation:
                  'Using `<Form method="post">` wires straight to `createProjectAction`, exposes pending submission state via `useNavigation()`, returns inline validation errors with `useActionData()`, and handles thrown HTTP responses in `RouteErrorBoundary`.',
                walkthrough: [
                  '`isRouteErrorResponse(error)` distinguishes intentional `throw new Response(..., { status: 404 })` responses from unexpected JS runtime crashes.',
                  '`redirect(...)` inside an action performs a clean router transition and automatically revalidates active loaders.',
                  '`DashboardLayout` stays mounted and subtly dims during child route transitions instead of flashing blank.',
                ],
              },
              {
                title: 'Declarative Route-Level Code Splitting with lazy',
                language: 'tsx',
                code: `import { createBrowserRouter } from 'react-router'

export const router = createBrowserRouter([
  {
    path: '/reports',
    lazy: async () => {
      const mod = await import('./features/reports/ReportsPage')
      return {
        Component: mod.ReportsPage,
        loader: mod.reportsLoader,
        ErrorBoundary: mod.ReportsError,
      }
    },
  },
])`,
                explanation:
                  'In Data Mode, `lazy` splits both the component code *and* its loader logic into a separate chunk fetched only when a user visits `/reports`.',
                walkthrough: [
                  'Keeping loader code inside the lazy module avoids shipping route-specific data parsing in the initial bundle.',
                  'React Router resolves the lazy chunk and runs `loader` before mounting `Component`, avoiding nested waterfall spinners.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Importing from `react-router-dom` in React Router v7 projects',
                wrong: `import { Link, Outlet } from 'react-router-dom'`,
                right: `import { Link, Outlet } from 'react-router'`,
                why: 'React Router v7 merged `react-router-dom` into `react-router`. Mixing both packages causes version duplication or bundler mismatches.',
              },
              {
                title: 'Forgetting `end` on the root `<NavLink to="/">`',
                wrong: `<NavLink to="/">Home</NavLink> // stays active on /projects, /settings, everywhere!`,
                right: `<NavLink to="/" end>Home</NavLink>`,
                why: 'By default, `<NavLink>` matches prefixes so parent nav items stay highlighted on child routes. Without `end`, `"/"` matches every URL in the app.',
              },
              {
                title: 'Throwing away `request.signal` inside route loaders',
                wrong: `loader: async () => (await fetch('/api/items')).json()`,
                right: `loader: async ({ request }) => {
  const res = await fetch('/api/items', { signal: request.signal })
  if (!res.ok) throw new Response('Failed to load', { status: res.status })
  return res.json()
}`,
                why: 'Ignoring `request.signal` wastes bandwidth on cancelled navigations, and forgetting `res.ok` treats HTTP 404/500 responses as valid JSON payloads.',
              },
            ],
            bestPractices: [
              'Import everything directly from `"react-router"` in v7.',
              'Use `createBrowserRouter` (Data Mode) rather than `<BrowserRouter>` when you want route-level loaders, actions, error boundaries, or `lazy` route splitting.',
              'Always pass `end` to index `<NavLink to="/">` links and check `res.ok` inside loaders.',
              'Scope `ErrorBoundary` / `errorElement` to individual feature branches so a crashed chart route keeps the app sidebar working.',
              'When already using TanStack Query, call `queryClient.ensureQueryData(...)` inside loaders to combine parallel route loading with client caching.',
            ],
            realWorld: [
              'SaaS workspaces using persistent sidebars and top bars rendered via parent layout routes and `<Outlet />`.',
              'Admin CRUD tables using nested `/users/:id` detail drawers rendered in an `<Outlet />` beside the list.',
              'Enterprise Vite apps splitting heavy reporting and settings routes via `lazy` route definitions.',
            ],
            performance:
              'Route loaders run in parallel for all matched segments instead of waiting for parent components to mount before fetching children. Remember: loaders run on every matching navigation unless you pair them with caching (e.g., TanStack Query `ensureQueryData`) or HTTP `Cache-Control` headers.',
            whenToUse: {
              use: [
                'Nested application layouts with shared navigation chrome and route-scoped error handling.',
                'Teams wanting unified React Router v7 APIs that can scale from a Vite SPA to full-stack SSR Framework Mode.',
              ],
              avoid: [
                'Tiny single-screen widgets or embedded embeds that don’t own the page URL.',
                'Assuming loaders replace client caching when users switch tabs frequently—pair with TanStack Query if you need stale-while-revalidate caching.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the main advantage of React Router Data Mode (`createBrowserRouter`) over Declarative Mode (`<BrowserRouter>`)?',
                a: 'Data Mode decouples data fetching from component mounting: matched route loaders run in parallel on navigation (eliminating waterfalls), route actions automatically revalidate loaders, `request.signal` cancels stale fetches, and `ErrorBoundary` catches loader/action errors cleanly.',
              },
              {
                q: 'What does an `index: true` child route do?',
                a: 'An index route renders inside its parent’s `<Outlet />` when the URL matches the parent’s path exactly with no further child segment—acting as the default child view for that layout.',
              },
            ],
            insights: [
              'Pathless layout routes (a parent route with `Component` and `children` but no `path`) let you group routes under a shared auth wrapper, sidebar, or error boundary without polluting the URL.',
              'Notice the naming distinction: React Router `<Form>` intercepts submits and routes to a client/server `action`, whereas plain lowercase `<form>` performs a native browser navigation.',
            ],
          },
          docs: [
            {
              label: 'React Router v7 Docs: Picking a Mode',
              url: 'https://reactrouter.com/start/modes',
            },
            {
              label: 'React Router v7 Docs: Data Loading',
              url: 'https://reactrouter.com/start/data/data-loading',
            },
            {
              label: 'React Router v7 Docs: Routing',
              url: 'https://reactrouter.com/start/data/routing',
            },
          ],
        },
        {
          id: 'route-params-search-params',
          title: 'Route Params & URL Search Params',
          level: 'Intermediate',
          readTime: '9 min',
          summary:
            'Decide what belongs in path segments vs query strings, parse and validate untrusted URL input, and update search params without clobbering siblings.',
          prerequisites: ['react-router-fundamentals'],
          related: ['client-side-routing', 'safe-data-fetching', 'async-state-modeling'],
          quick: {
            explanation:
              'Use **path params** (`/projects/:projectId`) to identify a specific resource in the hierarchy, and **search params** (`?status=open&sort=updated&page=2`) for shareable view state like filters, sorting, tabs, and pagination.',
            whatItMeans:
              '`useParams()` reads dynamic path segments (`:projectId`), while `useSearchParams()` reads and updates the query string (`URLSearchParams`). Both values are always untrusted strings (or `undefined`) from the user’s address bar.',
            whyItExists:
              'Storing filter and pagination state in `useState` loses context on refresh, breaks Back navigation, and prevents teammates from sharing filtered views by copying the URL.',
            whereUsed:
              'Resource detail pages, e-commerce catalogs, search/filter bars, sortable tables, pagination, and deep-linked modal/drawer states.',
            example: {
              title: 'Reading Path Params & Updating Search Params Safely',
              language: 'tsx',
              code: `import { useParams, useSearchParams } from 'react-router'

export function ProjectIssuesPage() {
  const { projectId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()

  const status = searchParams.get('status') ?? 'all'
  const rawPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  function updateStatus(nextStatus: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (nextStatus === 'all') next.delete('status')
        else next.set('status', nextStatus)
        next.set('page', '1')
        return next
      },
      { replace: true },
    )
  }

  return (
    <section>
      <h1>Project {projectId} · Page {page}</h1>
      <select value={status} onChange={(e) => updateStatus(e.target.value)}>
        <option value="all">All</option>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
      </select>
    </section>
  )
}`,
              explanation:
                'Cloning `prev` inside the functional updater preserves unrelated query params (like `?sort=created` or `?q=bug`), deletes default values for cleaner URLs, and uses `replace: true` so switching filters doesn’t bloat Back history.',
            },
          },
          deep: {
            overview: [
              'Designing URLs is designing your application’s public state schema. **Path parameters** (`/orgs/:orgSlug/repos/:repoId`) represent required resource identity—without them, the route points to a different or non-existent entity. **Search parameters** (`?q=react&sort=stars&page=3`) represent optional, combinable view modifiers that have sensible defaults when omitted.',
              'Everything pulled from `useParams()` or `useSearchParams()` must be treated as **untrusted external input**. Users can bookmark old links, edit `?page=-999` or `?sort=drop_table`, or omit parameters altogether. Always parse numbers strictly, whitelist enum strings (`sort`, `status`), and fall back gracefully (or redirect/404 for invalid resource IDs).',
              'In React Router Data Mode, loaders also receive the full `request.url` and `params`, so reading `new URL(request.url).searchParams` inside the loader lets URL changes automatically trigger fresh data loads and cancel superseded requests.',
            ],
            internals: [
              'React Router’s `useSearchParams()` wraps the browser’s `URLSearchParams` API. Remember that `searchParams.get("tag")` returns only the *first* value when repeated (`?tag=a&tag=b`); multi-value filters require `searchParams.getAll("tag")`.',
              'Calling `setSearchParams({ status: "open" })` **replaces the entire query string**, wiping out `?page=2&sort=name&q=auth`. Passing a callback `setSearchParams((prev) => { const next = new URLSearchParams(prev); ... return next })` merges your change while keeping sibling parameters intact—and cloning avoids mutating the previous `URLSearchParams` instance in place.',
              'Every `setSearchParams` call triggers a router navigation, which re-runs active loaders matching that route. If you bind a text search input directly to `setSearchParams` on every keystroke, every letter can fire a backend request and pollute browser history—debounce the URL update or use `replace: true` on live typing.',
            ],
            examples: [
              {
                title: 'Validating Search Params into a Typed Filter Object',
                language: 'ts',
                code: `const VALID_SORTS = ['newest', 'oldest', 'popular'] as const
type SortOption = (typeof VALID_SORTS)[number]

export interface CatalogFilters {
  query: string
  sort: SortOption
  page: number
  tags: string[]
}

export function parseCatalogFilters(params: URLSearchParams): CatalogFilters {
  const rawSort = params.get('sort')
  const sort: SortOption = VALID_SORTS.includes(rawSort as SortOption)
    ? (rawSort as SortOption)
    : 'newest'

  const rawPage = Number(params.get('page'))
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  return {
    query: params.get('q')?.trim() ?? '',
    sort,
    page,
    tags: params.getAll('tag').filter(Boolean),
  }
}`,
                explanation:
                  'One pure parser shared between the route loader and the React component guarantees both agree on defaults and reject malformed URL values consistently.',
                walkthrough: [
                  '`VALID_SORTS` acts as a runtime allowlist so `?sort=invalid` falls back cleanly to `"newest"`.',
                  '`Number.isInteger(rawPage) && rawPage > 0` rejects `NaN`, `0`, `-5`, and `"1.5"`.',
                  '`params.getAll("tag")` handles multi-select checkboxes represented as `?tag=hooks&tag=routing`.',
                ],
              },
              {
                title: 'Driving a Data Mode Loader Directly from URL Search Params',
                language: 'tsx',
                code: `import type { LoaderFunctionArgs } from 'react-router'
import { parseCatalogFilters } from './parseCatalogFilters'

export async function catalogLoader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url)
  const filters = parseCatalogFilters(url.searchParams)

  const apiUrl = new URL('/api/catalog', window.location.origin)
  if (filters.query) apiUrl.searchParams.set('q', filters.query)
  apiUrl.searchParams.set('sort', filters.sort)
  apiUrl.searchParams.set('page', String(filters.page))
  for (const tag of filters.tags) apiUrl.searchParams.append('tag', tag)

  const res = await fetch(apiUrl, { signal: request.signal })
  if (!res.ok) throw new Response('Catalog unavailable', { status: res.status })
  return { filters, items: await res.json() }
}`,
                explanation:
                  'When the URL changes, React Router automatically aborts any in-flight catalog request via `request.signal` and re-runs `catalogLoader` with the updated query string.',
                walkthrough: [
                  'Rebuilding `apiUrl.searchParams` from the *validated* `filters` prevents arbitrary unknown query params from leaking to your backend API.',
                  '`request.signal` prevents older slow searches from overwriting newer results.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Overwriting sibling query params when updating one filter',
                wrong: `setSearchParams({ page: '2' }) // deletes ?q=react&sort=popular`,
                right: `setSearchParams((prev) => {
  const next = new URLSearchParams(prev)
  next.set('page', '2')
  return next
})`,
                why: 'Passing a plain object replaces the entire query string instead of merging with existing parameters.',
              },
              {
                title: 'Trusting `Number(searchParams.get("page"))` without validation',
                wrong: `const page = Number(searchParams.get('page')) // 0 when missing, NaN for "abc"`,
                right: `const parsed = Number(searchParams.get('page'))
const page = Number.isInteger(parsed) && parsed > 0 ? parsed : 1`,
                why: '`Number(null)` is `0` and `Number("abc")` is `NaN`, which silently sends `?page=0` or `?page=NaN` to your API.',
              },
              {
                title: 'Duplicating search params into `useState`',
                wrong: `const [params] = useSearchParams()
const [query, setQuery] = useState(params.get('q') ?? '')`,
                right: `// Read directly from URLSearchParams as the single source of truth;
// keep only transient draft input text local if debouncing.`,
                why: 'Pressing the browser Back button updates `searchParams`, leaving the stale `useState` copy out of sync with the URL bar.',
              },
            ],
            bestPractices: [
              'Put resource identity in path params and optional shareable view state (filters, sort, page, tab) in search params.',
              'Share one pure parser (or Zod schema) between loaders and components to validate untrusted URL input.',
              'Delete params that equal their default value (`if (nextSort === "newest") next.delete("sort")`) to keep shared URLs concise.',
              'Use `replace: true` for rapid edits (typing, sliders) and normal push navigation for deliberate steps (pagination, opening detail views).',
              'Use `getAll()` / `append()` for multi-value array filters instead of inventing custom comma-escaped formats unless your backend requires them.',
            ],
            realWorld: [
              'E-commerce search pages where users share `?category=shoes&size=10&sort=price_asc` links in group chats.',
              'B2B analytics dashboards storing date ranges, selected workspace tabs, and table sort order directly in the URL.',
            ],
            performance:
              'Every `setSearchParams` navigation triggers loader revalidation by default. Debounce keystroke-driven updates by 250–350ms (keeping a local draft value only for the controlled input while typing) or pass `{ preventScrollReset: true }` when updating table filters so the page doesn’t jump back to the top.',
            whenToUse: {
              use: [
                'Any view state a user would reasonably expect to survive a page refresh or share via link.',
                'Pagination, sorting, search queries, active tabs, and deep-linked inspection drawers.',
              ],
              avoid: [
                'Sensitive data (tokens, passwords, PII, private IDs not meant for browser history/server access logs).',
                'Ephemeral UI micro-state (hover tooltips, drag coordinates, dropdown open/closed menus, unsaved multiline form drafts).',
              ],
            },
            interviewQuestions: [
              {
                q: 'How do you decide whether state belongs in React state, a path param, or a search param?',
                a: 'Path params identify a *required resource* (`/invoices/123`). Search params hold *optional shareable view modifiers* (filters, sort, page, tab). Local React state holds *ephemeral or unsaved UI state* (menu open, draft text before submit). Never put secrets or PII in any part of the URL.',
              },
              {
                q: 'What subtle bug happens if you wire a controlled `<input>` directly to `setSearchParams` without `replace: true` or debouncing?',
                a: 'Typing `"react"` pushes 5 separate history entries (`?q=r`, `?q=re`, ...), forcing the user to press Back 5 times to leave the page, and fires 5 loader/API calls in rapid succession.',
              },
            ],
            insights: [
              'Think of the browser history stack as a UX surface: if a user opens a filter link from Slack and clicks Back, they should go back to the previous view—not step backward through single filter keystrokes.',
              'URL query strings are routinely logged in CDN logs, proxy access logs, and HTTP `Referer` headers. Never encode session tokens, emails, or sensitive payloads in search params.',
            ],
          },
          docs: [
            {
              label: 'React Router v7 API: useSearchParams',
              url: 'https://reactrouter.com/api/hooks/useSearchParams',
            },
            {
              label: 'React Router v7 API: useParams',
              url: 'https://reactrouter.com/api/hooks/useParams',
            },
            {
              label: 'MDN: URLSearchParams',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams',
            },
          ],
        },
        {
          id: 'protected-routes-guards',
          title: 'Protected Routes & Auth Guards',
          level: 'Intermediate',
          readTime: '9 min',
          summary:
            'Implement UX route guards with pathless layouts and loaders, preserve post-login return URLs safely, and never mistake client guards for security.',
          prerequisites: ['react-router-fundamentals', 'route-params-search-params'],
          related: ['auth-vs-authz', 'security-production-debugging', 'client-side-routing'],
          quick: {
            explanation:
              'A protected route guard redirects unauthenticated or unauthorized users before rendering a private UI shell—remembering the page they tried to visit so login returns them seamlessly.',
            whatItMeans:
              'In React Router v7 Data Mode, prefer a `loader` guard (`throw redirect(...)`) on a pathless layout route instead of flashing the private page first and redirecting inside `useEffect`.',
            whyItExists:
              'Without route guards, signed-out users see broken authenticated layouts, empty frames, or cascading 401 API errors. Guards deliver a clean UX—while the backend server remains the real security boundary.',
            whereUsed:
              'Dashboards, billing/account settings, admin consoles, onboarding gates, and role-specific views.',
            example: {
              title: 'Pathless Layout Route with Loader Auth Guard',
              language: 'tsx',
              code: `import { Outlet, redirect, type LoaderFunctionArgs } from 'react-router'
import { getCurrentUser } from './auth'

export async function requireUserLoader({ request }: LoaderFunctionArgs) {
  const user = await getCurrentUser(request.signal)
  if (!user) {
    const url = new URL(request.url)
    const next = encodeURIComponent(url.pathname + url.search)
    throw redirect(\`/login?next=\${next}\`)
  }
  return { user }
}

export function ProtectedLayout() {
  return <Outlet />
}`,
              explanation:
                'Redirecting inside the loader prevents the protected component from ever mounting or flashing on screen, while `?next=` preserves the exact path and query string the user wanted.',
            },
          },
          deep: {
            overview: [
              'The single most important rule of frontend route guards: **client-side route guards are UX, never security**. A user can open DevTools, bypass any React conditional, modify local state, or inspect lazy JS chunks directly. Real authentication and authorization must always happen on your backend API and return `401 Unauthorized` or `403 Forbidden` regardless of what the frontend renders.',
              'With that boundary clear, good frontend guards still matter enormously for UX. Placing a guard on a **pathless layout route** protects an entire subtree (`/dashboard`, `/projects/*`, `/settings/*`) in one place instead of duplicating `if (!user)` checks inside twenty components. Doing the check in a React Router `loader` rather than `useEffect` prevents private chrome from flashing before the redirect fires.',
              'Just as crucial is preserving destination context safely after login. Passing `?next=/projects/42?tab=billing` improves conversion and saves frustration—but blindly redirecting to `searchParams.get("next")` introduces an **open redirect vulnerability** (`?next=https://evil-phishing.example`). Always validate that the return target is a same-origin relative path.',
            ],
            internals: [
              'Because React Router v7 runs matched loaders in parallel, a child route loader inside a protected layout runs *at the same time* as the parent’s `requireUserLoader`—meaning an authenticated child loader could still fire a `/api/billing` request and receive a 401 before the parent’s redirect finishes. To strictly block child loaders, check auth in React Router **middleware** (if enabled) or have each protected API fetch handle 401 cleanly (or share a memoized session check helper).',
              'In Declarative Mode (`<BrowserRouter>`), `<RequireAuth>` wrapper components must distinguish three states—`checking`, `authenticated`, and `unauthenticated`—never just `isLoggedIn: boolean`. Treating initial session hydration (`checking`) as logged-out causes signed-in users refreshing `/settings` to be bounced straight to `/login` before `/api/me` resolves.',
              'When using `<Navigate to="/login" replace />` or `throw redirect(...)`, always replace the history entry or use loader redirects so pressing Back from `/login` doesn’t trap the user in a redirect loop.',
            ],
            examples: [
              {
                title: 'Sanitizing the Post-Login Return URL Against Open Redirects',
                language: 'ts',
                code: `export function getSafeRedirectPath(rawNext: string | null, fallback = '/dashboard'): string {
  if (!rawNext) return fallback
  // Must start with a single '/' and never '//' (protocol-relative URL) or contain backslash tricks
  if (!rawNext.startsWith('/') || rawNext.startsWith('//') || rawNext.includes('\\\\')) {
    return fallback
  }
  try {
    const parsed = new URL(rawNext, window.location.origin)
    if (parsed.origin !== window.location.origin) return fallback
    return parsed.pathname + parsed.search + parsed.hash
  } catch {
    return fallback
  }
}`,
                explanation:
                  'Attackers exploit unvalidated `?next=` parameters to send victims through a trusted domain straight to a phishing page. Validating origin and rejecting `//` neutralizes open redirects.',
                walkthrough: [
                  'Rejects `https://evil.com`, `javascript:...`, protocol-relative `//evil.com`, and backslash normalization bypasses like `/\\evil.com`.',
                  'Parses against `window.location.origin` and returns only `pathname + search + hash`.',
                  'Falls back safely to `/dashboard` for missing or malformed inputs.',
                ],
              },
              {
                title: 'Handling Role Checks with Explicit Forbidden State',
                language: 'tsx',
                code: `import { Navigate, Outlet, useLocation } from 'react-router'

interface SessionUser {
  id: string
  roles: string[]
}

interface AuthGuardProps {
  status: 'loading' | 'authenticated' | 'unauthenticated'
  user: SessionUser | null
  requiredRole?: string
}

export function AuthGuard({ status, user, requiredRole }: AuthGuardProps) {
  const location = useLocation()

  if (status === 'loading') {
    return <div role="status" aria-live="polite">Checking session…</div>
  }

  if (status === 'unauthenticated' || !user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={\`/login?next=\${next}\`} replace />
  }

  if (requiredRole && !user.roles.includes(requiredRole)) {
    return (
      <section role="alert">
        <h1>Access denied</h1>
        <p>You do not have permission to view this page.</p>
      </section>
    )
  }

  return <Outlet />
}`,
                explanation:
                  'Separating `loading` (unknown), `unauthenticated` (redirect to login), and `unauthorized` (signed in, wrong role → 403 view) prevents confusing redirect loops.',
                walkthrough: [
                  'Never redirect a signed-in user lacking `"admin"` back to `/login`—they *are* logged in; render a clear access-denied view instead.',
                  '`status === "loading"` prevents premature redirects during initial session hydration on page refresh.',
                  '`replace` avoids trapping the user on Back navigation.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Redirecting to raw `?next=` without validating same-origin',
                wrong: `navigate(searchParams.get('next') ?? '/dashboard')`,
                right: `navigate(getSafeRedirectPath(searchParams.get('next'), '/dashboard'), { replace: true })`,
                why: 'A crafted link like `/login?next=https://attacker.example` turns your real login screen into an open-redirect phishing launchpad.',
              },
              {
                title: 'Redirecting on a boolean `isAuthenticated` that defaults to `false`',
                wrong: `if (!user) return <Navigate to="/login" /> // user is null while /api/me is still loading!`,
                right: `if (status === 'loading') return <Spinner />
if (status === 'unauthenticated') return <Navigate to="/login" replace />`,
                why: 'Every logged-in user who refreshes a deep link gets kicked to `/login` before the session check finishes.',
              },
              {
                title: 'Treating frontend guards as actual access control',
                wrong: `// Only hiding the Admin button in React without checking role on POST /api/admin/delete`,
                right: `// Render UI based on role for UX, AND verify session + role on every backend endpoint.`,
                why: 'Anyone can call your API directly with `curl` or edit React state in DevTools. Security lives strictly on the server.',
              },
            ],
            bestPractices: [
              'Group private pages under a single pathless layout route instead of repeating guard logic on every leaf component.',
              'Model session state as a 3-state union (`loading` | `authenticated` | `unauthenticated`) to prevent refresh flicker redirects.',
              'Distinguish 401 (unauthenticated → redirect to login) from 403 (authenticated, wrong role → access-denied screen).',
              'Sanitize every `?next=` return URL to allow only same-origin relative paths.',
              'Handle expired sessions mid-session gracefully (e.g., global 401 interceptor clearing client cache and preserving return URL).',
            ],
            realWorld: [
              'SaaS workspaces gating `/app/*` behind login and `/app/billing` behind an `"owner"` or `"admin"` role.',
              'Multi-step onboarding gates routing verified users without a workspace straight to `/onboarding` before allowing `/dashboard`.',
            ],
            performance:
              'Avoid duplicating `/api/me` fetches across every guarded route transition: cache the active session check briefly in TanStack Query (or invalidate only on login/logout/401) and guard sensitive code chunks with route-level `lazy` imports (while remembering chunk URLs aren’t secret).',
            whenToUse: {
              use: [
                'Any route subtree requiring authentication, active onboarding, or specific user roles.',
                'Centralizing redirect and post-login return-URL behavior cleanly.',
              ],
              avoid: [
                'Relying on client guards to protect private data embedded inside JS bundles (never ship secrets or admin data to the client).',
                'Bouncing users to `/login` when they actually got a `403 Forbidden`.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Are client-side protected routes a security feature?',
                a: 'No—they are a UX feature. Users control the browser and can bypass client checks or call API endpoints directly. Real authentication and authorization must always be enforced server-side on every endpoint and data loader.',
              },
              {
                q: 'What is an open-redirect vulnerability in a login `?next=` flow, and how do you prevent it?',
                a: 'If your app blindly navigates to `?next=https://evil.com` after login, attackers can phish users via your trusted login URL. Prevent it by requiring the path to start with a single `/` (rejecting `//` and backslashes) and verifying `new URL(raw, origin).origin === origin`.',
              },
              {
                q: 'Why can a child route loader still execute even if a parent layout loader throws a redirect?',
                a: 'In React Router Data Mode, matched route loaders run in parallel for performance, so the child loader starts alongside the parent auth loader. Either verify auth inside each loader/API response (via a shared cached helper), handle 401 cleanly, or use server/route middleware.',
              },
            ],
            insights: [
              'Don’t embed sensitive copy, unreleased feature schemas, or admin-only business logic inside your frontend bundle assuming a route guard hides it—users can always read the downloaded JavaScript.',
              'Handle `401` on mutation responses thoughtfully: clearing unsaved form work silently on an expired session frustrates users far more than prompting inline re-authentication.',
            ],
          },
          docs: [
            {
              label: 'React Router v7 API: redirect',
              url: 'https://reactrouter.com/api/utils/redirect',
            },
            {
              label: 'React Router v7 API: Navigate',
              url: 'https://reactrouter.com/api/components/Navigate',
            },
          ],
        },
      ],
    },
    {
      id: 'data-fetching-persistence',
      title: 'Data Fetching, Auth & Persistence',
      summary:
        'Prevent race conditions, model async states without boolean soup, build resilient typed HTTP clients, sync web storage safely, and understand auth boundaries.',
      lessons: [
        {
          id: 'safe-data-fetching',
          title: 'Safe Data Fetching & Race Conditions',
          level: 'Intermediate',
          readTime: '10 min',
          summary:
            'Eliminate stale out-of-order responses, memory leaks, and Strict Mode double-fetch bugs using AbortController and ignore flags.',
          prerequisites: ['use-effect', 'use-state'],
          related: ['async-state-modeling', 'rest-api-error-handling', 'tanstack-query'],
          quick: {
            explanation:
              'When fetching inside `useEffect`, rapid dependency changes (like typing in a search box or switching tabs) can resolve out of order. Always cancel superseded requests with `AbortController` and guard state updates with an `ignore` flag.',
            whatItMeans:
              'Every effect cleanup creates a clean boundary: when `query` changes from `"re"` to `"react"`, the cleanup aborts the `"re"` HTTP request and ignores its result if it finishes anyway.',
            whyItExists:
              'Network latency is non-deterministic. Without cancellation, a slower earlier response can arrive *after* a faster newer response and silently overwrite fresh UI data with stale data.',
            whereUsed:
              'Typeahead search, detail panes switching between IDs, polling views, and any manual `fetch` inside `useEffect` (outside TanStack Query or route loaders).',
            example: {
              title: 'Cancellation-Safe Fetch Inside useEffect',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react'

export function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<{ name: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let ignore = false

    async function load() {
      setError(null)
      try {
        const res = await fetch(\`/api/users/\${encodeURIComponent(userId)}\`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(\`Request failed (\${res.status})\`)
        const data = (await res.json()) as { name: string }
        if (!ignore) setUser(data)
      } catch (err) {
        if (controller.signal.aborted || ignore) return
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    }

    load()
    return () => {
      ignore = true
      controller.abort()
    }
  }, [userId])

  if (error) return <p role="alert">{error}</p>
  if (!user) return <p>Loading…</p>
  return <h2>{user.name}</h2>
}`,
              explanation:
                'Pairing `controller.abort()` (saves network/server work) with `let ignore = true` (guarantees zero stale `setState` even if `res.json()` already resolved) closes every race window.',
            },
          },
          deep: {
            overview: [
              'Imagine a user clicking **Alice**, then quickly clicking **Bob** 50ms later. Alice’s API call takes 800ms while Bob’s takes 120ms. Bob’s profile renders cleanly at `t=170ms`—and then at `t=800ms`, Alice’s slower response resolves and overwrites the screen while the URL and header still say **Bob**. That classic **race condition** happens constantly in real apps because network latency fluctuates unpredictably.',
              'React’s Strict Mode in development intentionally runs every Effect **mount → cleanup → remount** specifically to expose missing cancellation logic. If your component relies on `fetch` inside `useEffect` without cleanup, you will see double requests and stale updates immediately.',
              'While production apps should usually reach for **TanStack Query** or **React Router loaders** (which handle cancellation, caching, deduplication, and retries automatically), understanding `AbortController` + `ignore` flags is essential both for low-level hooks and for debugging async flows in React.',
            ],
            internals: [
              'Calling `controller.abort()` signals cancellation to an in-flight `fetch()` with a `DOMException` whose `name` is `"AbortError"` (or custom `signal.reason` if provided) and tells the browser to terminate the underlying HTTP stream. However, there is still a tiny microtask window *after* headers/JSON parsing finishes where `await res.json()` has already resolved right as cleanup runs—that’s why checking `if (!ignore)` immediately before calling `setState` guarantees absolute safety.',
              'Always check `if (controller.signal.aborted)` rather than only `err.name === "AbortError"`, because custom abort reasons (`controller.abort(new Error("timeout"))`) throw the custom reason instead of a `DOMException`.',
              'Remember that `useEffect` callbacks themselves **cannot be `async` functions** (`useEffect(async () => ...)` returns a Promise instead of a cleanup function, which React ignores and flags in TypeScript). Define an inner `async function load()` and invoke it inside the effect.',
            ],
            examples: [
              {
                title: 'Handling AbortController Inside an Event-Driven Action',
                language: 'tsx',
                code: `import { useRef, useState } from 'react'

export function LiveSearch() {
  const [results, setResults] = useState<string[]>([])
  const abortRef = useRef<AbortController | null>(null)

  async function handleSearch(query: string) {
    abortRef.current?.abort()
    if (!query.trim()) {
      setResults([])
      return
    }

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch(\`/api/search?q=\${encodeURIComponent(query)}\`, {
        signal: controller.signal,
      })
      if (!res.ok) return
      const data = (await res.json()) as string[]
      if (abortRef.current === controller) {
        setResults(data)
      }
    } catch {
      if (controller.signal.aborted) return
      setResults([])
    }
  }

  return (
    <div>
      <input onChange={(e) => handleSearch(e.target.value)} placeholder="Search…" />
      <ul>{results.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  )
}`,
                explanation:
                  'When fetching directly from an event handler instead of an Effect, a `useRef<AbortController | null>` cancels the previous in-flight request before starting the next one.',
                walkthrough: [
                  'Calling `abortRef.current?.abort()` cancels the superseded search immediately when the user types again.',
                  'Checking `abortRef.current === controller` before `setResults` guards against any resolved-right-before-abort microtask race.',
                  'Clearing `query` resets results immediately without hitting the network.',
                ],
              },
              {
                title: 'Combining Cancellation with Debouncing',
                language: 'ts',
                code: `import { useEffect, useState } from 'react'

export function useSearchUsers(query: string) {
  const [items, setItems] = useState<Array<{ id: string; name: string }>>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setItems([])
      setLoading(false)
      return
    }

    const controller = new AbortController()
    let ignore = false

    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(\`/api/users?q=\${encodeURIComponent(trimmed)}\`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error('Search failed')
        const data = (await res.json()) as Array<{ id: string; name: string }>
        if (!ignore) setItems(data)
      } catch {
        // Ignore aborted requests
      } finally {
        if (!ignore) setLoading(false)
      }
    }, 250)

    return () => {
      ignore = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return { items, loading }
}`,
                explanation:
                  'The cleanup function cancels *both* a pending debounce timer (saving requests that never fired) and an in-flight HTTP request (stopping responses that already started).',
                walkthrough: [
                  'Fast typing cancels the `setTimeout` before `fetch` is even invoked, reducing backend load dramatically.',
                  'Once a request *does* start after 250ms, typing again aborts it via `controller.abort()` and sets `ignore = true`.',
                  'Guarding `setLoading(false)` inside `finally` with `if (!ignore)` stops an aborted older request from turning off the spinner for the newer active request.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Forgetting `if (!ignore)` inside `finally` when resetting loading state',
                wrong: `finally {
  setLoading(false) // an aborted older request flickers the spinner off!
}`,
                right: `finally {
  if (!ignore) setLoading(false)
}`,
                why: 'When request A aborts after request B begins, A’s `finally` runs *during* B’s flight and prematurely hides the loading indicator.',
              },
              {
                title: 'Making the `useEffect` callback itself `async`',
                wrong: `useEffect(async () => {
  const data = await fetchData()
  setData(data)
}, [])`,
                right: `useEffect(() => {
  let ignore = false
  async function load() {
    const data = await fetchData()
    if (!ignore) setData(data)
  }
  load()
  return () => { ignore = true }
}, [])`,
                why: 'An `async` function implicitly returns a Promise instead of a cleanup function (`() => void`), leaving React with no way to cancel the effect.',
              },
              {
                title: 'Rendering aborted fetches as user-facing error banners',
                wrong: `catch (err) {
  setError(err.message) // flashes "The user aborted a request" on fast clicks!
}`,
                right: `catch (err) {
  if (controller.signal.aborted || ignore) return
  setError(err instanceof Error ? err.message : 'Request failed')
}`,
                why: 'Cancellation is normal control flow—not a failure the user should see.',
              },
            ],
            bestPractices: [
              'Always pair `AbortController` with an `ignore` boolean inside `useEffect` fetches—including inside `finally` blocks.',
              'Check `controller.signal.aborted` in `catch` blocks so intentional cancellations never surface as error UI.',
              'Encode dynamic URL segments and query params with `encodeURIComponent` or `URLSearchParams`.',
              'Don’t ignore React Strict Mode double-fetches in dev by disabling Strict Mode; let it verify your cleanup works.',
              'Prefer TanStack Query or React Router loaders in real apps so you get caching, deduplication, and cancellation automatically.',
            ],
            realWorld: [
              'Autocomplete command palettes (`Cmd+K`) where users type rapidly and stale hits must never overwrite current matches.',
              'Master-detail inbox views where clicking rapidly between email threads must always show the selected thread’s body.',
            ],
            performance:
              'Aborting superseded fetches frees browser connection slots (HTTP/1.1 caps connections per origin) and avoids wasting CPU on JSON parsing and React reconciliation for discarded data. Even better, pairing debouncing with cancellation avoids issuing needless requests altogether.',
            whenToUse: {
              use: [
                'Any raw `fetch` or async request triggered inside `useEffect` or a custom hook.',
                'Typeahead/search handlers where users trigger overlapping requests.',
              ],
              avoid: [
                'Rebuilding full caching, retries, window-focus refetching, and pagination deduping by hand when TanStack Query fits your app.',
                'Disabling `StrictMode` just to silence a second dev-mode request.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why isn’t `AbortController` alone sometimes enough without an `ignore` flag inside `useEffect`?',
                a: 'If the HTTP response and `res.json()` already resolved in the microtask queue right as React ran the effect cleanup, `controller.abort()` won’t retroactively prevent the next line (`setData`) from executing. Checking `if (!ignore)` guarantees no stale state write happens after cleanup.',
              },
              {
                q: 'Why can’t you pass an `async` function directly to `useEffect`?',
                a: '`useEffect` expects its callback to return either `undefined` or a synchronous cleanup function. An `async` function always returns a `Promise`, so React cannot run cleanup and TypeScript rejects the signature.',
              },
              {
                q: 'What bug happens if you forget to guard `setLoading(false)` in a `finally` block?',
                a: 'When Request 1 is aborted after Request 2 starts, Request 1’s `finally` block still runs and flips `loading` to `false` while Request 2 is still in flight, making the UI flicker prematurely.',
              },
            ],
            insights: [
              'If your effect uses `fetch`, remember that `fetch()` only rejects on *network* failures and aborts—it **resolves** normally on HTTP 404 and 500 responses. Always check `if (!res.ok)`.',
              'In production apps, moving away from `useEffect` fetching toward TanStack Query or React Router loaders eliminates ~80% of async bugs and removes boilerplate `ignore`/`AbortController` wiring from components.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Fetching Data in Effects',
              url: 'https://react.dev/reference/react/useEffect#fetching-data-with-effects',
            },
            {
              label: 'MDN: AbortController',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
            },
          ],
        },
        {
          id: 'async-state-modeling',
          title: 'Async State Modeling (No Boolean Soup)',
          level: 'Intermediate',
          readTime: '9 min',
          summary:
            'Replace contradictory `isLoading`/`isError`/`data` booleans with TypeScript discriminated unions that make impossible UI states unrepresentable.',
          prerequisites: ['use-state', 'use-reducer'],
          related: ['safe-data-fetching', 'rest-api-error-handling', 'tanstack-query'],
          quick: {
            explanation:
              'Boolean soup (`isLoading`, `isError`, `error`, `data`) allows 16+ combinations when only 4 or 5 states are actually valid—causing bugs like showing a spinner *and* an error banner *and* stale data simultaneously. Model async workflows with a **discriminated union** on a `status` tag.',
            whatItMeans:
              'Instead of four separate `useState` calls, hold one state value typed as `{ status: "idle" } | { status: "loading" } | { status: "empty" } | { status: "success"; data: T } | { status: "error"; error: string }`.',
            whyItExists:
              'Making impossible states unrepresentable shifts bug detection from runtime QA to the TypeScript compiler and forces every UI branch to render intentional, unambiguous feedback.',
            whereUsed:
              'API fetch hooks, checkout/payment flows, file uploads, export jobs, search results, and multi-step mutation states.',
            example: {
              title: 'Discriminated Union Async State',
              language: 'tsx',
              code: `type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: string }

export function ProjectList({ state }: { state: AsyncState<Array<{ id: string; name: string }>> }) {
  switch (state.status) {
    case 'idle':
      return <p>Enter a search term to browse projects.</p>
    case 'loading':
      return <p role="status">Loading projects…</p>
    case 'empty':
      return <p>No projects match your filters.</p>
    case 'error':
      return <p role="alert">{state.error}</p>
    case 'success':
      return (
        <ul>
          {state.data.map((project) => (
            <li key={project.id}>{project.name}</li>
          ))}
        </ul>
      )
  }
}`,
              explanation:
                'Inside `case "success"`, TypeScript knows `state.data` exists and is non-null. Inside `case "error"`, `state.error` is guaranteed to be a string—and `state.data` cannot even be accessed by mistake.',
            },
          },
          deep: {
            overview: [
              'Every React developer has written the classic trio: `const [loading, setLoading] = useState(false)`, `const [error, setError] = useState<string | null>(null)`, and `const [data, setData] = useState<Item[] | null>(null)`. Those three values create **8+ combinations**, most of which are nonsense: `loading: true` AND `error: "Failed"`, or `loading: false` AND `error: null` AND `data: null` (is it idle, empty, or broken?).',
              'The subtle UX problem appears during *transitions*—for instance, forgetting to call `setError(null)` before a retry, leaving an old red error banner visible right next to the new data. Discriminated unions make that bug structurally impossible because transitioning to `{ status: "loading" }` or `{ status: "success", data }` **replaces** the entire object atomically.',
              'Also notice the critical UX distinction between **`idle`**, **`empty`**, **`loading`**, and **background refetching (`refreshing`)**. Showing “No results found” before the user has even searched (`idle`), or flashing a full-page blank spinner when refreshing already-loaded rows, hurts usability. Explicit state variants force your design and engineering to handle each real user moment cleanly.',
            ],
            internals: [
              'TypeScript narrows discriminated unions automatically when checking the literal tag property (`state.status`) via `switch` or `if/else`. Adding a `default: const _exhaustive: never = state; return _exhaustive` check ensures that if a teammate adds `{ status: "refreshing"; data: T }` six months later, the compiler immediately flags every component that forgot to render that state.',
              'Keep **initial load** (`{ status: "loading" }`) distinct from **background revalidation** (`{ status: "refreshing"; data: T }` or `{ status: "success"; data: T; isFetching: true }`) when keeping stale content visible during refetches feels smoother than wiping the screen with a skeleton.',
              'When modeling mutations with transitions (like a payment form: `idle` → `submitting` → `succeeded` | `failed`), pairing a discriminated union with `useReducer` gives you an explicit finite state machine where invalid transitions (e.g., submitting twice while `submitting`) are simply ignored inside the reducer.',
            ],
            examples: [
              {
                title: 'Preserving Stale Data During Refetch (No Layout Flash)',
                language: 'tsx',
                code: `type ListState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T[]; isRefreshing: boolean }
  | { status: 'error'; error: string; previousData?: T[] }

export function InvoiceTable({ state }: { state: ListState<{ id: string; total: number }> }) {
  if (state.status === 'loading') {
    return <div role="status">Loading invoices…</div>
  }

  if (state.status === 'error') {
    return (
      <div>
        <p role="alert">Could not refresh invoices: {state.error}</p>
        {state.previousData && (
          <p className="text-sm text-slate-500">
            Showing {state.previousData.length} previously loaded invoices.
          </p>
        )}
      </div>
    )
  }

  if (state.data.length === 0) {
    return <p>No invoices yet.</p>
  }

  return (
    <div className={state.isRefreshing ? 'opacity-70 transition-opacity' : ''}>
      <ul>
        {state.data.map((inv) => (
          <li key={inv.id}>#{inv.id} — \${inv.total}</li>
        ))}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Notice how this models the real world cleanly: initial fetch shows a full loader, subsequent refreshes keep existing rows visible while subtly dimming, and failed refreshes can still keep stale rows accessible with an alert banner.',
                walkthrough: [
                  'Separating `status: "loading"` (no data yet) from `status: "success", isRefreshing: true` prevents jarring blank-screen flashes on filter changes.',
                  'Holding optional `previousData` on the `error` variant avoids erasing useful data during a transient network hiccup.',
                  'Empty state is derived cleanly from `state.data.length === 0` once `status === "success"`—guaranteeing “No invoices” never renders during loading or errors.',
                ],
              },
              {
                title: 'Exhaustive Reducer State Machine for a File Upload',
                language: 'ts',
                code: `type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; fileName: string; progress: number }
  | { status: 'complete'; fileName: string; url: string }
  | { status: 'failed'; fileName: string; message: string }

type UploadEvent =
  | { type: 'start'; fileName: string }
  | { type: 'progress'; value: number }
  | { type: 'succeed'; url: string }
  | { type: 'fail'; message: string }
  | { type: 'reset' }

export function uploadReducer(state: UploadState, event: UploadEvent): UploadState {
  switch (event.type) {
    case 'start':
      if (state.status === 'uploading') return state // ignore double-submit
      return { status: 'uploading', fileName: event.fileName, progress: 0 }
    case 'progress':
      if (state.status !== 'uploading') return state
      return { ...state, progress: event.value }
    case 'succeed':
      if (state.status !== 'uploading') return state
      return { status: 'complete', fileName: state.fileName, url: event.url }
    case 'fail':
      if (state.status !== 'uploading') return state
      return { status: 'failed', fileName: state.fileName, message: event.message }
    case 'reset':
      return { status: 'idle' }
  }
}`,
                explanation:
                  'Guarding transitions on `state.status` makes out-of-order events harmless: a late `progress` event after `reset` or `fail` is cleanly dropped instead of resurrecting an uploading spinner.',
                walkthrough: [
                  'If a user double-clicks Upload, the second `start` event is ignored because `state.status === "uploading"`.',
                  'Only an active `uploading` state can transition to `complete` or `failed`, eliminating phantom state bugs.',
                  'Replacing the whole state object guarantees stale `message` or `url` fields never leak across uploads.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Forgetting to clear old errors when a new request begins',
                wrong: `setLoading(true)
// forgot setError(null) -> red error banner stays up during retry!`,
                right: `setState({ status: 'loading' }) // atomically drops previous error`,
                why: 'Separate `useState` setters require you to remember to reset every sibling flag on every transition.',
              },
              {
                title: 'Conflating `empty` with `loading` or `idle`',
                wrong: `if (!items.length) return <EmptyState /> // flashes "No items" while fetching!`,
                right: `if (state.status === 'loading') return <Skeleton />
if (state.status === 'success' && state.data.length === 0) return <EmptyState />`,
                why: 'An empty array `[]` before data arrives means “not loaded yet,” not “zero items exist on the server.”',
              },
              {
                title: 'Using optional bag types for async state',
                wrong: `interface RequestState<T> {
  loading: boolean
  data?: T
  error?: Error
}`,
                right: `type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }`,
                why: 'Optional fields force downstream components to scatter `data?.items` and non-null assertions (`data!`) everywhere.',
              },
            ],
            bestPractices: [
              'Always model 3+ mutually exclusive async phases with a discriminated union tagged by `status`.',
              'Handle `idle`, `loading`, `empty`, `error`, and `success` explicitly in user-facing data views.',
              'Keep previous data visible during background refreshes instead of flashing blank skeletons.',
              'Use `switch (state.status)` with exhaustiveness checks so new variants fail to compile until handled everywhere.',
            ],
            realWorld: [
              'Checkout payment confirmation flows (`idle` → `submitting` → `requires_3ds` → `succeeded` | `failed`).',
              'Search dashboards distinguishing “type to search” (`idle`) from “0 matches” (`empty`) and network failure (`error`).',
              'Background report export buttons transitioning through `idle` → `generating` → `ready` with download URL → `failed`.',
            ],
            performance:
              'Replacing three separate `useState` calls with one discriminated union also keeps state transitions atomic in a single object, cutting redundant setter calls and ensuring React renders one consistent snapshot per transition.',
            whenToUse: {
              use: [
                'Any UI workflow with 3+ mutually exclusive lifecycle states (fetching, uploading, submitting, connecting).',
                'Reducer-driven forms and wizards where invalid state combinations cause real bugs.',
              ],
              avoid: [
                'A simple isolated boolean toggle like modal `isOpen` (`useState(false)` is simpler and clearer).',
                'Manually re-implementing server-cache state objects where TanStack Query already exposes `status`, `fetchStatus`, `isPending`, and `isFetching`.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What does “make impossible states unrepresentable” mean in TypeScript + React?',
                a: 'Instead of multiple independent booleans (`isLoading`, `isError`, `data`, `error`) that allow invalid combos like loading+error simultaneously, you define a discriminated union where each `status` variant carries only the fields valid in that exact phase.',
              },
              {
                q: 'What is the difference between `isPending` (initial load) and `isFetching` (refresh) in UX terms?',
                a: '`isPending` means you have no data yet, so a skeleton/spinner makes sense. `isFetching` (when data already exists) means a background refresh is running—keeping the existing content visible with a subtle indicator avoids jarring layout flashes.',
              },
            ],
            insights: [
              'Look at TanStack Query’s own API design: it separates `status` (`pending | error | success`) from `fetchStatus` (`fetching | paused | idle`)—precisely because “do I have data?” and “is a request currently running?” are two orthogonal dimensions.',
              'Whenever you write `if (isLoading && !error && data !== null)`, pause—that condition is a strong signal your state shape wants a discriminated union.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Choosing the State Structure',
              url: 'https://react.dev/learn/choosing-the-state-structure',
            },
            {
              label: 'TypeScript Handbook: Narrowing & Discriminated Unions',
              url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions',
            },
          ],
        },
        {
          id: 'rest-api-error-handling',
          title: 'Resilient REST APIs & Error Handling',
          level: 'Intermediate',
          readTime: '11 min',
          summary:
            'Wrap fetch to enforce HTTP status checks, request timeouts, safe idempotent retries with exponential backoff, and typed error classes.',
          prerequisites: ['safe-data-fetching', 'async-state-modeling'],
          related: ['error-boundaries', 'tanstack-query', 'auth-vs-authz'],
          quick: {
            explanation:
              'Browser `fetch()` only rejects on network failures and aborts—it treats HTTP `400`, `401`, `403`, `404`, and `500` as resolved responses. Build a thin API client that validates `res.ok`, enforces timeouts, parses server errors safely, and throws typed errors.',
            whatItMeans:
              'Centralize HTTP policy (base headers, timeout via `AbortSignal.timeout` / `AbortSignal.any`, JSON parsing, and typed `ApiError`) in one module instead of repeating fragile `fetch` boilerplate across every component.',
            whyItExists:
              'Unwrapped `fetch` calls silently feed HTML 500 pages into `res.json()`, hang forever on stalled networks, and blindly retry non-idempotent `POST` requests (risking duplicate charges or records).',
            whereUsed:
              'Shared `apiClient.ts` wrappers, React Router loaders/actions, TanStack Query `queryFn`s, and form submission handlers.',
            example: {
              title: 'Typed ApiError & Fetch Wrapper with Timeout',
              language: 'ts',
              code: `export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 10_000, signal, headers, ...rest } = options
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal

  const res = await fetch(url, {
    ...rest,
    signal: combinedSignal,
    headers: { Accept: 'application/json', ...headers },
  })

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(
      res.status,
      body?.message ?? \`Request failed with status \${res.status}\`,
      body?.code,
    )
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}`,
              explanation:
                '`AbortSignal.any()` cleanly merges caller cancellation with a hard request timeout, `res.json().catch(() => null)` safely handles non-JSON error pages (like Nginx 502 HTML), and `204 No Content` won’t crash JSON parsing.',
            },
          },
          deep: {
            overview: [
              'Most REST bugs in React apps happen in the unhappy paths: a gateway returns an HTML `502 Bad Gateway` page, a `DELETE` returns `204 No Content` with an empty body, a mobile connection drops halfway through TLS negotiation, or a `401 Unauthorized` needs to trigger re-authentication instead of a generic toast.',
              'Wrapping `fetch` in a focused, typed API layer solves these uniformly. Every failed request surfaces either an `ApiError` (with HTTP `status`, optional machine-readable `code`, and user-safe message), a timeout/network error, or an intentional abort—allowing UI components and error boundaries to react appropriately without string-matching error messages.',
              'Retries require extra discipline: **retry only transient failures on safe/idempotent operations**. Retrying a `400 Bad Request`, `401`, `403`, or `404` wastes traffic and delays user feedback. Retrying a `POST /orders` without an `Idempotency-Key` header can charge a customer twice if the first request actually succeeded on the server before the connection dropped.',
            ],
            internals: [
              'Modern browsers support `AbortSignal.timeout(ms)` and `AbortSignal.any([signalA, signalB])` natively. Note that `AbortSignal.timeout` aborts with a `DOMException` named `"TimeoutError"`, whereas manual `controller.abort()` uses `"AbortError"`. Distinguishing them lets your UI show “Request timed out — please retry” instead of swallowing the timeout silently.',
              'When implementing exponential backoff (`baseDelay * 2 ** attempt`), always add **jitter** (randomness). Without jitter, if an API restarts and drops 10,000 clients simultaneously, every client retries at `t=1s`, `t=2s`, `t=4s` in lockstep—causing a “thundering herd” outage.',
              'Respect server `Retry-After` headers on `429 Too Many Requests` or `503 Service Unavailable` when present. Never swallow the HTTP status code or overwrite stack context when normalizing errors.',
            ],
            examples: [
              {
                title: 'Idempotent Retry Helper with Exponential Backoff & Jitter',
                language: 'ts',
                code: `import { ApiError } from './apiClient'

function isRetryable(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 408 || err.status === 429 || err.status >= 500
  }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return false // caller explicitly cancelled
  }
  // fetch commonly reports network failures as TypeError.
  return err instanceof TypeError ||
    (err instanceof DOMException && err.name === 'TimeoutError')
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason)
      return
    }
    const onAbort = () => {
      clearTimeout(id)
      reject(signal?.reason)
    }
    const id = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  { maxAttempts = 3, baseDelayMs = 300, signal }: { maxAttempts?: number; baseDelayMs?: number; signal?: AbortSignal } = {},
): Promise<T> {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError('maxAttempts must be a positive integer')
  }
  let lastError: unknown
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    signal?.throwIfAborted()
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (attempt === maxAttempts - 1 || !isRetryable(err) || signal?.aborted) {
        throw err
      }
      const expDelay = baseDelayMs * 2 ** attempt
      const jitter = Math.random() * expDelay * 0.5
      await sleep(expDelay + jitter, signal)
    }
  }
  throw lastError
}`,
                explanation:
                  'The helper retries selected transient statuses and network or timeout failures. Pass the caller signal to both fetch and this helper so cancellation stops the request and its backoff.',
                walkthrough: [
                  'Only `408`, `429`, `5xx`, and transient network/timeout errors qualify for retry.',
                  'Passing `signal` into `sleep()` ensures unmounting a component doesn’t leave zombie retry timers alive.',
                  'Keep `withRetry` strictly on `GET`/`HEAD` requests or mutations carrying an explicit `Idempotency-Key` header.',
                ],
              },
              {
                title: 'Mapping Typed Errors to User-Facing Copy',
                language: 'ts',
                code: `import { ApiError } from './apiClient'

export function getUserErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return 'The server took too long to respond. Please try again.'
  }
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your session has expired. Please sign in again.'
    if (error.status === 403) return 'You do not have permission to perform this action.'
    if (error.status === 404) return 'The requested item could not be found.'
    if (error.status === 429) return 'Too many requests. Please wait a moment and try again.'
    if (error.status >= 500) return 'Something went wrong on our side. Please retry shortly.'
    return 'The request could not be completed. Please try again.'
  }
  return 'Network error. Check your connection and try again.'
}`,
                explanation:
                  'Translating typed errors in one helper keeps UI messages calm, actionable, and free of leaked raw stack traces or database errors.',
                walkthrough: [
                  'Distinguishes `TimeoutError`, auth errors (`401`/`403`), rate limits (`429`), server outages (`5xx`), and offline network errors.',
                  'Provides consistent fallback copy when unexpected non-`ApiError` exceptions occur.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Assuming `fetch()` throws on HTTP 404 or 500',
                wrong: `const res = await fetch('/api/orders/999')
const order = await res.json() // parses {"error":"Not found"} as an Order!`,
                right: `if (!res.ok) throw new ApiError(res.status, 'Order not found')`,
                why: '`fetch()` only rejects on network failure or abort. Checking `res.ok` (status 200–299) is mandatory on every call.',
              },
              {
                title: 'Blindly retrying `POST` mutations on failure',
                wrong: `// Automatically retrying POST /api/payments 3 times on timeout`,
                right: `// Retry safe GET requests automatically; for POST/PATCH require user retry or an Idempotency-Key header.`,
                why: 'A timed-out `POST` may have actually succeeded on the server before the response dropped. Retrying it blindly creates duplicate records or double charges.',
              },
              {
                title: 'Calling `res.json()` unconditionally on `204 No Content` or HTML error pages',
                wrong: `const res = await fetch('/api/items/1', { method: 'DELETE' })
return res.json() // SyntaxError: Unexpected end of JSON input!`,
                right: `if (res.status === 204) return undefined`,
                why: '`DELETE` and some `PUT` endpoints return empty bodies, and reverse proxies often return plain HTML on 502/504 errors.',
              },
            ],
            bestPractices: [
              'Centralize `res.ok` checks, `204` handling, timeouts, and JSON error parsing in one `apiRequest` helper.',
              'Throw a typed `ApiError` carrying `status` and optional machine-readable `code` instead of plain strings.',
              'Retry only transient errors (`408`, `429`, `5xx`, network) on idempotent operations using exponential backoff + jitter.',
              'Use `AbortSignal.any([callerSignal, AbortSignal.timeout(ms)])` to respect both navigation cancellation and hard timeouts.',
              'Never display raw backend stack traces or SQL errors directly to end users; log technical details to observability tools instead.',
            ],
            realWorld: [
              'SaaS API clients pairing `apiRequest` with TanStack Query so Query handles caching/retries while `apiRequest` handles status normalization and timeouts.',
              'Payment and checkout endpoints attaching a generated `Idempotency-Key` UUID per submit attempt to protect against flaky mobile networks.',
            ],
            performance:
              'A 10-second default timeout prevents stalled requests from occupying browser connection pools indefinitely. Keep retry counts small (2–3 max) with backoff + jitter so degraded backends get breathing room to recover instead of collapsing under retry storms.',
            whenToUse: {
              use: [
                'Every frontend application communicating with REST or JSON HTTP APIs.',
                'Unifying error normalization before throwing into TanStack Query, React Router loaders, or Error Boundaries.',
              ],
              avoid: [
                'Retrying 4xx client errors (except `408`/`429`)—they will fail identically every time.',
                'Duplicating custom `try/catch` + `res.ok` parsing in every single component.',
              ],
            },
            interviewQuestions: [
              {
                q: 'When does `window.fetch()` reject its Promise, and when does it resolve?',
                a: '`fetch()` rejects only on network errors (DNS failure, offline, CORS block) or abort/timeout signals. It **resolves** normally for HTTP error statuses like 400, 401, 404, and 500—you must inspect `res.ok` (true for 200–299).',
              },
              {
                q: 'Why do you add jitter to exponential backoff retries?',
                a: 'If many clients fail together during a server blip, pure exponential backoff synchronizes their retries into recurring traffic spikes (a thundering herd). Random jitter spreads retry traffic evenly over time so the backend can recover.',
              },
              {
                q: 'Why is retrying a `POST` request dangerous without extra design?',
                a: 'A `POST` is not idempotent by default. If the server processed the request and then the response dropped, a retry creates a duplicate order, message, or payment unless the backend deduplicates via an `Idempotency-Key` header.',
              },
            ],
            insights: [
              'A surprisingly common production bug is forgetting to inspect `content-type` (or `.catch(() => null)`) when parsing error bodies—your UI ends up showing `SyntaxError: Unexpected token "<"` instead of “Service temporarily unavailable.”',
              'Coordinate `apiRequest` retries with TanStack Query: if *both* `apiRequest` retries 3 times AND TanStack Query retries 3 times, a single failing endpoint silently fires `4 × 4 = 16` requests!',
            ],
          },
          docs: [
            {
              label: 'MDN: Using the Fetch API',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
            },
            {
              label: 'MDN: AbortSignal.any()',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static',
            },
            {
              label: 'MDN: AbortSignal.timeout()',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static',
            },
          ],
        },
        {
          id: 'web-storage-sync',
          title: 'Web Storage & Cross-Tab Sync',
          level: 'Intermediate',
          readTime: '10 min',
          summary:
            'Persist preferences safely across reloads and browser tabs using useSyncExternalStore, the storage event, JSON validation, and SSR guards.',
          prerequisites: ['custom-hook-patterns', 'use-sync-external-store'],
          related: ['auth-vs-authz', 'env-config-boundaries', 'state-architecture-decisions'],
          quick: {
            explanation:
              'Use `localStorage` for small, non-sensitive preferences that survive browser restarts (theme, sidebar collapsed), and `sessionStorage` for tab-scoped drafts. Wire them into React with `useSyncExternalStore` so updates stay synchronized across both components *and* browser tabs.',
            whatItMeans:
              'Treat Web Storage as an external mutable store: handle SSR (`typeof window === "undefined"`), wrap reads/writes in `try/catch` (private mode/quota errors), validate parsed JSON, and dispatch same-tab notifications since the native `storage` event only fires in *other* tabs.',
            whyItExists:
              'Naive `useState` + `useEffect` storage hooks break during SSR hydration, crash when storage quota fills up or JSON is corrupted, and fall out of sync when the same key changes in another component or open tab.',
            whereUsed:
              'Theme preference, dismissed onboarding banners, table column widths, sidebar state, and unsaved form drafts.',
            example: {
              title: 'SSR-Safe Cross-Tab localStorage Hook with useSyncExternalStore',
              language: 'ts',
              code: `import { useCallback, useSyncExternalStore } from 'react'

const LOCAL_STORAGE_EVENT = 'app-local-storage-change'

function subscribe(key: string, callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) callback()
  }
  function onLocal(event: Event) {
    if ((event as CustomEvent<string>).detail === key) callback()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(LOCAL_STORAGE_EVENT, onLocal)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(LOCAL_STORAGE_EVENT, onLocal)
  }
}

export function useLocalStorageString(key: string, fallback: string) {
  const value = useSyncExternalStore(
    useCallback((cb: () => void) => subscribe(key, cb), [key]),
    () => {
      try {
        return window.localStorage.getItem(key) ?? fallback
      } catch {
        return fallback
      }
    },
    () => fallback, // SSR snapshot prevents hydration mismatches
  )

  const setValue = useCallback(
    (next: string) => {
      try {
        window.localStorage.setItem(key, next)
        window.dispatchEvent(new CustomEvent(LOCAL_STORAGE_EVENT, { detail: key }))
      } catch {
        // Ignore quota or disabled-storage errors gracefully
      }
    },
    [key],
  )

  return [value, setValue] as const
}`,
              explanation:
                'Returning primitive strings from `getSnapshot` ensures `Object.is` bailout works naturally without infinite re-renders, while dispatching a `CustomEvent` fills the browser gap where `storage` events don’t fire in the originating tab.',
            },
          },
          deep: {
            overview: [
              '`localStorage` and `sessionStorage` are synchronous, string-only key–value stores capped at ~5 MB per origin. `localStorage` persists across restarts and is shared across all same-origin tabs; `sessionStorage` dies when the tab closes and stays isolated per tab. Neither is appropriate for large datasets (use IndexedDB), binary blobs, or **authentication secrets** (readable by any XSS script).',
              'Integrating Web Storage cleanly into React requires navigating four classic traps: (1) **SSR crashes** when accessing `window.localStorage` on the server, (2) **hydration mismatches** if client initial render reads `"dark"` while server rendered `"light"`, (3) **corrupted JSON or quota exceptions** (`QuotaExceededError`, Safari/locked-down storage policies), and (4) **browser event asymmetry**: the native `window` `"storage"` event only fires in *other* tabs of the same origin, never in the tab that called `setItem()`.',
              'React’s `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` addresses SSR consistency and external-store tearing directly. Combined with a lightweight same-tab `CustomEvent`, every component in the current tab *and* every open sibling tab stays synchronized automatically.',
            ],
            internals: [
              'A critical `useSyncExternalStore` rule: `getSnapshot()` **must return a referentially stable value** when the underlying store hasn’t changed. If `getSnapshot` calls `JSON.parse(localStorage.getItem(key))` directly on every render, it returns a *new object reference* each time—causing React to think the store changed and loop infinitely! Keep the snapshot as the raw **string** (primitive) and parse/validate it in the hook with `useMemo` keyed on that raw string.',
              'The `getServerSnapshot` argument lets React render a consistent fallback (`fallback`) during both SSR and the client’s initial hydration pass, then smoothly switch to the client’s stored snapshot right after hydration—avoiding hydration mismatch warnings.',
              'Because Web Storage is synchronous on the browser’s main thread, storing multi-megabyte JSON blobs and parsing them repeatedly can noticeably stall rendering and typing latency. Keep stored entries small, schema-versioned (`v2:table-prefs`), and validated defensively.',
            ],
            examples: [
              {
                title: 'Storing Validated JSON Safely Without Infinite Snapshot Loops',
                language: 'ts',
                code: `import { useCallback, useMemo, useSyncExternalStore } from 'react'

const STORAGE_EVENT = 'app-storage-sync'

function subscribeKey(key: string, listener: () => void) {
  const onCrossTab = (e: StorageEvent) => {
    if (e.key === key || e.key === null) listener()
  }
  const onSameTab = (e: Event) => {
    if ((e as CustomEvent<string>).detail === key) listener()
  }
  window.addEventListener('storage', onCrossTab)
  window.addEventListener(STORAGE_EVENT, onSameTab)
  return () => {
    window.removeEventListener('storage', onCrossTab)
    window.removeEventListener(STORAGE_EVENT, onSameTab)
  }
}

export function useStoredJson<T>(
  key: string,
  fallback: T,
  validate: (raw: unknown) => raw is T,
) {
  // Snapshot is the raw STRING (referentially stable!), never a freshly parsed object
  const raw = useSyncExternalStore(
    useCallback((cb: () => void) => subscribeKey(key, cb), [key]),
    () => {
      try {
        return window.localStorage.getItem(key)
      } catch {
        return null
      }
    },
    () => null,
  )

  const value = useMemo<T>(() => {
    if (raw === null) return fallback
    try {
      const parsed: unknown = JSON.parse(raw)
      return validate(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  }, [raw, fallback, validate])

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next))
        window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: key }))
      } catch {
        // Storage unavailable or quota exceeded
      }
    },
    [key],
  )

  return [value, setValue] as const
}`,
                explanation:
                  'Separating the raw string snapshot from `useMemo` parsing completely eliminates `useSyncExternalStore` infinite loops while guaranteeing malformed or outdated schemas fall back safely.',
                walkthrough: [
                  '`getSnapshot` returns `string | null`, so `Object.is` holds whenever the stored string is unchanged.',
                  '`useMemo` only runs `JSON.parse` and `validate` when `raw` actually changes.',
                  'Calling `setValue` triggers both `localStorage.setItem` (notifying *other* tabs via `"storage"`) and `CustomEvent` (notifying *same* tab listeners).',
                ],
              },
              {
                title: 'Runtime Type Guard for Persisted Table Preferences',
                language: 'ts',
                code: `interface TablePrefs {
  version: 1
  compact: boolean
  pageSize: 10 | 25 | 50
}

const DEFAULT_PREFS: TablePrefs = { version: 1, compact: false, pageSize: 25 }

function isTablePrefs(value: unknown): value is TablePrefs {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    v.version === 1 &&
    typeof v.compact === 'boolean' &&
    (v.pageSize === 10 || v.pageSize === 25 || v.pageSize === 50)
  )
}

export { DEFAULT_PREFS, isTablePrefs }`,
                explanation:
                  'Versioning stored objects (`version: 1`) makes future migrations clean: when you ship `version: 2`, stale browsers automatically discard old incompatible shapes instead of crashing.',
                walkthrough: [
                  'Define `DEFAULT_PREFS` at module scope so the `fallback` reference stays stable across renders.',
                  'Validate every field explicitly (or use Zod/Valibot) because users or older app versions can leave unexpected shapes in `localStorage`.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling `JSON.parse()` inside `useSyncExternalStore`’s `getSnapshot`',
                wrong: `useSyncExternalStore(sub, () => JSON.parse(localStorage.getItem(key) ?? '{}'))`,
                right: `const raw = useSyncExternalStore(sub, () => localStorage.getItem(key), () => null)
const data = useMemo(() => (raw ? parse(raw) : fallback), [raw, fallback])`,
                why: '`JSON.parse()` returns a fresh object reference on every call, triggering React’s “The result of getSnapshot should be cached” error and infinite re-render loop.',
              },
              {
                title: 'Expecting the `window` `"storage"` event to fire in the current tab',
                wrong: `localStorage.setItem('theme', 'dark')
// Expecting a 'storage' listener in THIS tab to run`,
                right: `// Native 'storage' fires only in OTHER same-origin tabs.
// Dispatch a CustomEvent (or notify a listener Set) for the current tab.`,
                why: 'By spec, browsers never emit `StorageEvent` to the window that performed the write.',
              },
              {
                title: 'Storing sensitive tokens, passwords, or PII in `localStorage`',
                wrong: `localStorage.setItem('refresh_token', token)`,
                right: `// Use HttpOnly, Secure, SameSite cookies set by the backend server for sessions.`,
                why: 'Any XSS payload or compromised third-party script running on your origin can exfiltrate everything in `localStorage` in one line of JS.',
              },
            ],
            bestPractices: [
              'Wrap every `localStorage`/`sessionStorage` read, write, and `JSON.parse` in `try/catch`.',
              'Use `useSyncExternalStore` with a raw string snapshot + `getServerSnapshot` for SSR safety.',
              'Version and runtime-validate persisted JSON schemas so app upgrades never crash returning users.',
              'Keep entries small and non-sensitive—prefer `HttpOnly` cookies for auth sessions and IndexedDB for large offline datasets.',
              'Remember `event.key === null` inside `"storage"` listeners signals `localStorage.clear()` wiped all keys.',
            ],
            realWorld: [
              'Theme toggles (`light`/`dark`/`system`) staying synchronized across multiple open tabs of a docs site.',
              'Remembering a user’s collapsed sidebar preference and table density across sessions.',
              'Draft auto-save in `sessionStorage` so an accidental tab refresh doesn’t wipe a long comment.',
            ],
            performance:
              'Web Storage APIs are synchronous and block the main thread during read/write/serialization. Debounce draft saves (e.g., 300–500ms after typing) and never store large API response caches in `localStorage`.',
            whenToUse: {
              use: [
                'Small, non-sensitive UI preferences (theme, sidebar state, dismissed banners).',
                'Per-tab ephemeral form drafts (`sessionStorage`).',
              ],
              avoid: [
                'Auth session tokens, secrets, or sensitive user PII.',
                'Large datasets (>100 KB), search indexes, or binary files (use IndexedDB).',
                'State that needs to be shared in a link (use URL search params instead).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between `localStorage` and `sessionStorage`?',
                a: '`localStorage` persists across browser restarts and is shared across all tabs of the same origin. `sessionStorage` is scoped to a single browser tab/window and clears automatically when that tab closes (though it survives page reloads in that tab).',
              },
              {
                q: 'Why does the `storage` event fail to update another component in the same tab?',
                a: 'Per the HTML spec, `window` `"storage"` events only dispatch to *other* windows/tabs sharing the same origin, never the originating tab. You must trigger a same-tab subscription callback (e.g., via a `CustomEvent` or listener `Set`) alongside `setItem`.',
              },
              {
                q: 'Why should `getSnapshot` in `useSyncExternalStore` return the raw JSON string instead of the parsed object?',
                a: 'React checks snapshot equality with `Object.is`. Returning `JSON.parse(...)` creates a brand-new object reference every invocation, causing an infinite re-render loop. Returning the raw string keeps snapshots referentially stable, and you parse inside `useMemo`.',
              },
            ],
            insights: [
              'For dark-mode themes on SSR/static sites, even `useSyncExternalStore` updates after hydration—add a tiny inline `<script>` in `index.html` to apply the theme class before first paint and eliminate white flash.',
              'Handle `event.key === null` in your `"storage"` listener: clicking “Clear site data” or calling `localStorage.clear()` fires a single event with `key: null`.',
            ],
          },
          docs: [
            {
              label: 'MDN: Web Storage API',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API',
            },
            {
              label: 'MDN: Window storage event',
              url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event',
            },
            {
              label: 'React Reference: useSyncExternalStore',
              url: 'https://react.dev/reference/react/useSyncExternalStore',
            },
          ],
        },
        {
          id: 'auth-vs-authz',
          title: 'Authentication vs Authorization',
          level: 'Intermediate',
          readTime: '10 min',
          summary:
            'Distinguish identity from permissions, compare HttpOnly session cookies vs JWT trade-offs, and model RBAC/ABAC checks enforced on the server.',
          prerequisites: ['protected-routes-guards'],
          related: ['security-production-debugging', 'web-storage-sync', 'rest-api-error-handling'],
          quick: {
            explanation:
              '**Authentication (AuthN)** proves *who* you are (`401 Unauthorized` when missing/invalid). **Authorization (AuthZ)** checks *what* you are allowed to do (`403 Forbidden` when signed in without permission). In React, UI checks improve UX—the server is the only real security gate.',
            whatItMeans:
              'Keep session credentials out of JavaScript whenever possible by using `HttpOnly; Secure; SameSite` cookies. Expose clean user capabilities (e.g., `can("invoice:delete")`) to React components for rendering controls conditionally.',
            whyItExists:
              'Conflating AuthN and AuthZ causes UX loops (bouncing forbidden users to `/login`) and security flaws (storing raw JWTs in `localStorage`, trusting client-side role flags, or failing to revoke compromised sessions).',
            whereUsed:
              'Login/logout flows, API clients, role-gated admin consoles, multi-tenant team apps, and resource-level action buttons (Edit/Delete).',
            example: {
              title: 'Capability Helper for UI Rendering (Paired with Server Enforcement)',
              language: 'ts',
              code: `export type Permission = 'project:read' | 'project:write' | 'project:delete' | 'billing:manage'

export interface CurrentUser {
  id: string
  role: 'viewer' | 'editor' | 'admin'
  permissions: Permission[]
}

export function can(user: CurrentUser | null, permission: Permission): boolean {
  if (!user) return false
  return user.permissions.includes(permission)
}

export function canEditResource(
  user: CurrentUser | null,
  resource: { ownerId: string; locked: boolean },
): boolean {
  if (!user) return false
  if (user.role === 'admin') return true
  return resource.ownerId === user.id && !resource.locked
}`,
              explanation:
                'Expressing checks as **capabilities** (`can(user, "billing:manage")`) or **attribute policies** (`canEditResource`) keeps components clean and avoids scattering fragile `user.role === "admin" || user.role === "owner"` strings across JSX.',
            },
          },
          deep: {
            overview: [
              'Every access-control conversation starts with the distinction between **401** and **403**. Authentication (AuthN) establishes identity—via password, OAuth, passkey, or SSO—and fails with `401 Unauthorized` (unauthenticated). Authorization (AuthZ) evaluates whether that authenticated identity may read or mutate a specific resource—and fails with `403 Forbidden` (authenticated, not permitted).',
              'For **browser-based React apps**, **opaque server-side session cookies** (`HttpOnly`, `Secure`, `SameSite=Lax`) remain the gold standard for security and simplicity. Because JavaScript cannot read `HttpOnly` cookies, an XSS bug cannot easily steal your session token and exfiltrate it—and revoking a compromised session or logging out takes effect immediately on the server. Stateless **JWTs** shine for short-lived service-to-service calls or OAuth federation, but storing long-lived JWTs in `localStorage` exposes them to XSS, and revoking them before expiry requires server-side blocklists anyway.',
              'On the authorization side, teams typically evolve from **RBAC** (Role-Based Access Control: `viewer`, `editor`, `admin`) to **ABAC** (Attribute-Based Access Control: “may edit *only if* `resource.orgId === user.orgId` and `!resource.archived`”). Passing explicit computed `permissions` or per-resource `canEdit` flags from the API keeps React UI synchronized with backend policy.',
            ],
            internals: [
              'Sending cookies on cross-origin or same-site `fetch()` requests requires care: same-origin requests include cookies automatically, while cross-origin API requests require `credentials: "include"` on the client plus explicit `Access-Control-Allow-Credentials: true` and a non-wildcard `Access-Control-Allow-Origin` on the server.',
              'Cookies mitigate XSS token theft via `HttpOnly`, which introduces a different consideration: **CSRF** (Cross-Site Request Forgery), where a malicious site tricks the user’s browser into submitting a cookie-bearing request. Mitigate CSRF with `SameSite=Lax` (or `Strict`), checking `Origin`/`Referer` headers on state-changing requests, or adding CSRF tokens for cross-site architectures.',
              'Never decode a JWT payload in React (`atob(token.split(".")[1])`) and treat its claims as trusted authorization proof without server verification. In fact, a browser frontend does not need to store or parse raw tokens at all when the backend exposes a clean `GET /api/me` endpoint backed by an `HttpOnly` cookie.',
            ],
            examples: [
              {
                title: 'Sending Session Cookies Safely with fetch (Credentials + CSRF)',
                language: 'ts',
                code: `export async function fetchWithSession<T>(url: string, init: RequestInit = {}): Promise<T> {
  const isMutation = init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(isMutation ? { 'X-Requested-With': 'fetch' } : {}),
      ...init.headers,
    },
  })

  if (res.status === 401) {
    throw new Error('UNAUTHENTICATED')
  }
  if (res.status === 403) {
    throw new Error('FORBIDDEN')
  }
  if (!res.ok) {
    throw new Error(\`HTTP \${res.status}\`)
  }
  return res.json() as Promise<T>
}`,
                explanation:
                  'Using `credentials: "include"` lets the browser attach `HttpOnly` session cookies automatically while JS never touches a raw secret token.',
                walkthrough: [
                  'Note: if your React app and API share the same origin (or Vite dev proxy `/api`), `credentials: "same-origin"` (the default) already sends cookies cleanly.',
                  'Distinguishing `401` (prompt login) from `403` (show access denied) prevents confusing auth redirect loops.',
                  'A custom header like `X-Requested-With` triggers CORS preflight on cross-origin requests, adding defense-in-depth alongside `SameSite=Lax` cookies.',
                ],
              },
              {
                title: 'Declarative Permission Gate Component for UI Affordances',
                language: 'tsx',
                code: `import type { ReactNode } from 'react'
import { can, type CurrentUser, type Permission } from './permissions'

interface CanProps {
  user: CurrentUser | null
  permission: Permission
  fallback?: ReactNode
  children: ReactNode
}

export function Can({ user, permission, fallback = null, children }: CanProps) {
  return can(user, permission) ? <>{children}</> : <>{fallback}</>
}

// Usage:
// <Can user={user} permission="project:delete" fallback={<span>Ask an admin to delete</span>}>
//   <button onClick={handleDelete}>Delete project</button>
// </Can>`,
                explanation:
                  'Using `<Can permission="project:delete">` renders appropriate UI controls declaratively—and when the action *is* disabled instead of hidden, users understand *why* they can’t click it.',
                walkthrough: [
                  'Keep the `fallback` prop useful for explaining missing permissions rather than silently vanishing buttons users expect to see.',
                  'Remember: hiding `<button>` is purely UX. `DELETE /api/projects/:id` must still verify the session and `project:delete` permission server-side.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Storing long-lived JWTs or refresh tokens in `localStorage`',
                wrong: `localStorage.setItem('accessToken', jwt)
// Later: Authorization: Bearer \${localStorage.getItem('accessToken')}`,
                right: `// Have the server set Set-Cookie: session=...; HttpOnly; Secure; SameSite=Lax`,
                why: 'Any XSS vulnerability or compromised npm/analytics script can read `localStorage` and impersonate users indefinitely.',
              },
              {
                title: 'Redirecting `403 Forbidden` users back to `/login`',
                wrong: `if (res.status === 401 || res.status === 403) navigate('/login')`,
                right: `if (res.status === 401) navigate('/login')
if (res.status === 403) showForbiddenView()`,
                why: 'A `403` user *is already logged in*! Sending them to `/login` creates a confusing loop where logging in again lands right back on the same 403.',
              },
              {
                title: 'Sending `userId` or `role` in the request body and trusting it on the server',
                wrong: `fetch('/api/posts/1', { method: 'DELETE', body: JSON.stringify({ role: user.role }) })`,
                right: `// Server reads the verified session cookie/token to determine userId and role from its database.`,
                why: 'Any client can edit the request body to claim `role: "admin"`. Identity and permissions must derive strictly from server-verified credentials.',
              },
            ],
            bestPractices: [
              'Prefer `HttpOnly; Secure; SameSite=Lax` session cookies for browser apps over storing JWTs in `localStorage`.',
              'Separate `401` (unauthenticated → sign in) from `403` (authenticated but lacking permission → denied UI).',
              'Check *permissions/capabilities* (`can("invoice:delete")`) rather than hardcoding role strings across UI components.',
              'Enforce every AuthN and AuthZ rule—including resource ownership (preventing IDOR)—on the backend API.',
              'On logout, both invalidate the session server-side *and* clear client-side caches (e.g., `queryClient.clear()`) so the next user on a shared machine never sees cached data.',
            ],
            realWorld: [
              'Multi-tenant SaaS apps verifying both workspace membership and resource ownership (preventing user A from editing org B’s `/api/invoices/42` by changing the URL ID).',
              'Admin portals displaying disabled controls with “Requires Billing Admin role” tooltips backed by server-side `403` checks.',
            ],
            performance:
              'Avoid making separate permission-check API calls for every button on a page. Return the current user’s resolved role/permission set once from `/api/me` (or per-entity flags like `canEdit: true` inside list payloads).',
            whenToUse: {
              use: [
                'Opaque `HttpOnly` cookie sessions for standard web apps and SPAs.',
                'Short-lived in-memory access tokens paired with `HttpOnly` refresh cookies only when architectural constraints (cross-domain microservices/mobile) prevent direct session cookies.',
              ],
              avoid: [
                'Storing auth tokens in `localStorage`, `sessionStorage`, or URL query strings.',
                'Checking `user.role` only in React without verifying permissions in the database/API handler.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between `401 Unauthorized` and `403 Forbidden`?',
                a: 'Despite HTTP’s historic naming, `401` means *unauthenticated* (missing, expired, or invalid identity credentials—prompt sign-in). `403` means *authenticated but not authorized* (we know who you are, and you lack permission for this resource or action).',
              },
              {
                q: 'Why are `HttpOnly` cookies generally safer than storing JWTs in `localStorage` for React SPAs?',
                a: 'JavaScript cannot read `HttpOnly` cookies, which protects session tokens from being exfiltrated directly by XSS attacks. Server-backed opaque session cookies also allow instant revocation on logout or breach, unlike stateless JWTs. Pair cookies with `Secure`, `SameSite=Lax`, and CSRF protections.',
              },
              {
                q: 'What is an IDOR vulnerability and how does authorization prevent it?',
                a: 'Insecure Direct Object Reference occurs when an API trusts an ID like `/api/invoices/123` and only checks that the user is *logged in* (`401`), forgetting to verify that invoice `123` belongs to that user/tenant (`403`).',
              },
            ],
            insights: [
              'Always call `queryClient.clear()` (and reset in-memory stores) during logout! On shared laptops or QA accounts, leaving stale server cache in memory flashes the previous user’s data briefly to the next person logging in.',
              'If you model UI permissions with RBAC (`role === "editor"`), you will inevitably hit exceptions (“viewers who own the draft can edit it”). Capability helpers (`canEdit`) make ABAC rules painless to adopt later.',
            ],
          },
          docs: [
            {
              label: 'MDN: Using HTTP Cookies',
              url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies',
            },
            {
              label: 'MDN: HTTP 401 vs 403',
              url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403',
            },
          ],
        },
      ],
    },
    {
      id: 'architecture-fundamentals',
      title: 'Performance & Project Architecture',
      summary:
        'Eliminate unnecessary re-renders structurally via colocation and composition, organize scalable feature-based folders, and lock down Vite environment boundaries.',
      lessons: [
        {
          id: 'performance-fundamentals',
          title: 'Re-render Fundamentals & Colocation',
          level: 'Intermediate',
          readTime: '11 min',
          summary:
            'Understand what actually triggers React re-renders, and fix slow trees structurally with state colocation and children push-down before reaching for memoization.',
          prerequisites: ['use-state', 'component-composition', 'lifting-state-up'],
          related: ['reducer-with-context', 'state-architecture-decisions', 'folder-structures'],
          quick: {
            explanation:
              'In React, when a component’s state updates, **React re-renders that component and all of its descendants by default**—even if their props didn’t change. Fix expensive renders structurally first by **moving state down** (colocation) and **lifting content up** (`children` prop).',
            whatItMeans:
              'Before wrapping components in `React.memo`, ask: “Can I isolate the changing state into a smaller child component, or pass the expensive subtree in as `children`?” Both patterns skip re-renders with zero memoization overhead.',
            whyItExists:
              'Sprinkling `useMemo`, `useCallback`, and `memo` blindly across an app adds complexity, stale-closure risk, and comparison cost—often doing nothing because a parent still passes fresh objects or children.',
            whereUsed:
              'Scroll/hover trackers, live search inputs next to heavy tables or charts, resizable panels, modal toggles in large layouts, and drag-and-drop shells.',
            example: {
              title: 'Push State Down & Pass Heavy Content via children',
              language: 'tsx',
              code: `import { useState, type ReactNode } from 'react'

// Heavy subtree passed as children is created by the parent, NOT ScrollTracker.
function ScrollTracker({ children }: { children: ReactNode }) {
  const [scrollY, setScrollY] = useState(0)
  return (
    <div onScroll={(e) => setScrollY(e.currentTarget.scrollTop)} className="h-96 overflow-auto">
      <div className="sticky top-0 bg-white/90 px-4 py-1 text-xs">Scroll: {Math.round(scrollY)}px</div>
      {children}
    </div>
  )
}

export function DashboardPage() {
  return (
    <ScrollTracker>
      <ExpensiveAnalyticsGrid />
    </ScrollTracker>
  )
}`,
              explanation:
                'When `scrollY` changes on every scroll event, `ScrollTracker` re-renders—but `props.children` is the exact same React element reference previously created by `DashboardPage`, so React bails out and **skips** re-rendering `<ExpensiveAnalyticsGrid />` completely without `React.memo`.',
            },
          },
          deep: {
            overview: [
              'A widespread misconception is that React re-renders a child only when its props change. In reality, **the #1 trigger of re-renders is a parent component re-rendering**. Whenever a component updates state (or reads a changing context), React re-invokes that component and recursively re-invokes every component created inside its JSX—unless stopped by `React.memo`, unchanged element references (`children`), or React Compiler auto-memoization.',
              'Second, distinguish **re-rendering** (calling your JS component function to compute Virtual DOM) from **DOM commits** (actually mutating browser pixels). React’s diffing ensures unchanged DOM nodes aren’t rewritten; most re-renders take fractions of a millisecond and are completely harmless. Only optimize when profiling confirms real jank or wasted expensive work.',
              'When you *do* need to prevent cascading re-renders, structural composition beats manual memoization almost every time. **State colocation** pushes volatile state (hover, input text, tooltip open) into the smallest leaf component that owns it. **Content lifting (`children` / slot props)** moves static expensive trees above the state owner so React keeps the exact same element object across updates.',
            ],
            internals: [
              'Why does `<ScrollTracker>{children}</ScrollTracker>` skip re-rendering `children`? JSX `<ExpensiveAnalyticsGrid />` compiles to a React element object `{ $$typeof, type: ExpensiveAnalyticsGrid, props: ... }`. Because `DashboardPage` did *not* re-render when `ScrollTracker` updated `scrollY`, the `children` object passed into `ScrollTracker` is literally `===` (same reference in memory). React’s reconciler checks `oldProps === newProps` on the element reference and skips the entire subtree immediately.',
              'Note that inline components defined *inside* another component (`function Parent() { function Child() { ... }; return <Child /> }`) defeat reconciliation completely: every render creates a new `Child` function identity, so React **unmounts and remounts** `Child` from scratch—destroying all local state, focus, and DOM nodes!',
              'Context behaves similarly: when a context value changes, every consumer component re-renders even if it sits beneath a `React.memo` boundary. Splitting contexts by update cadence (or using an external store with selectors) keeps high-frequency updates isolated.',
            ],
            examples: [
              {
                title: 'Before & After: State Colocation for a Heavy Form Page',
                language: 'tsx',
                code: `import { useState } from 'react'

// BAD: typing a single character in "search" re-renders HeavyChart and SlowTable.
// GOOD: colocate the draft input state inside SearchBox!
function SearchBox({ onCommit }: { onCommit: (query: string) => void }) {
  const [draft, setDraft] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onCommit(draft)
      }}
    >
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Filter…" />
      <button type="submit">Apply</button>
    </form>
  )
}

export function ReportsPage() {
  const [committedQuery, setCommittedQuery] = useState('')
  return (
    <div>
      <SearchBox onCommit={setCommittedQuery} />
      <SlowReportsView query={committedQuery} />
    </div>
  )
}`,
                explanation:
                  'Moving `draft` inside `SearchBox` keeps every keystroke isolated to a tiny 10-line component. `ReportsPage` and `SlowReportsView` render only when the user actually submits.',
                walkthrough: [
                  'No `React.memo`, no `useCallback`, no `useMemo`—just putting state where it belongs.',
                  'Even for live filtering, keeping `draft` local and passing a debounced value upward avoids re-rendering heavy views on every keystroke.',
                ],
              },
              {
                title: 'Named Slot Composition When Multiple Regions Surround Volatile State',
                language: 'tsx',
                code: `import { useState, type ReactNode } from 'react'

function ResizableSidebar({
  sidebar,
  content,
}: {
  sidebar: ReactNode
  content: ReactNode
}) {
  const [width, setWidth] = useState(260)
  return (
    <div className="grid" style={{ gridTemplateColumns: \`\${width}px 1fr\` }}>
      <aside>{sidebar}</aside>
      <main>
        <input
          type="range"
          min={180}
          max={420}
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
          aria-label="Sidebar width"
        />
        {content}
      </main>
    </div>
  )
}

export function Workspace() {
  return <ResizableSidebar sidebar={<FileTree />} content={<CodeEditor />} />
}`,
                explanation:
                  'The `children` optimization isn’t limited to the literal prop named `children`—*any* JSX slot prop (`sidebar`, `content`, `header`) preserves element identity across state updates in the layout wrapper.',
                walkthrough: [
                  'Dragging the slider updates `width` at 60fps inside `ResizableSidebar`.',
                  'Because `<FileTree />` and `<CodeEditor />` were instantiated by `Workspace`, neither re-renders while the slider moves.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Defining a component inside another component’s render body',
                wrong: `function ProfilePage() {
  const [count, setCount] = useState(0)
  function BioEditor() {
    return <input defaultValue="hi" /> // unmounts & loses focus on every count update!
  }
  return <BioEditor />
}`,
                right: `function BioEditor() {
  return <input defaultValue="hi" />
}
function ProfilePage() {
  const [count, setCount] = useState(0)
  return <BioEditor />
}`,
                why: 'A nested component gets a brand-new function reference on every parent render. React sees `oldType !== newType` and destroys/recreates the entire subtree and DOM node.',
              },
              {
                title: 'Wrapping components in `React.memo` while passing inline objects or callbacks',
                wrong: `<MemoTable columns={[{ key: 'name' }]} onRowClick={() => open(id)} />`,
                right: `// First try colocation/children; if memo IS truly needed, keep props referentially stable.`,
                why: 'Fresh object literals and arrow functions fail `React.memo`’s shallow comparison on every render, giving you the cost of memoization with zero benefit.',
              },
              {
                title: 'Putting high-frequency UI state (mouse position, modal hover) at the top of `<App />`',
                wrong: `// Storing hoverId or searchInput in RootLayout / AppContext`,
                right: `// Colocate volatile state in the leaf component that actually reads it.`,
                why: 'Top-level updates force React to walk the entire application tree on every frame or keystroke.',
              },
            ],
            bestPractices: [
              'Always measure with React DevTools Profiler (or browser Performance panel) before adding manual memoization.',
              'Colocate state as low as possible in the tree; lift it only to the closest common ancestor that needs it.',
              'Use `children` and named slot props to wrap heavy subtrees inside interactive shells (scroll, drag, resize, hover).',
              'Never define components inside other components.',
              'Use React keys thoughtfully—avoid array index keys on reorderable lists, and never put `Math.random()` in `key`.',
            ],
            realWorld: [
              'Resizable IDE split-panes and sticky scroll headers keeping heavy editors/charts untouched during 60fps interaction.',
              'Complex checkout pages isolating live promo-code/address input state from order summary and payment SDK subtrees.',
            ],
            performance:
              'Even with React Compiler reducing manual `useMemo`/`useCallback` needs over time, state colocation and `children` push-down remain foundational because they shrink the *scope* of updates architecturally and keep component responsibilities clearer.',
            whenToUse: {
              use: [
                'State colocation and slot composition everywhere—they make code both cleaner and faster by default.',
                '`React.memo` / `useMemo` / `useCallback` *only* after profiling confirms a genuinely expensive render or unstable Effect/Context dependency.',
              ],
              avoid: [
                'Prematurely wrapping every component and helper in `memo`/`useCallback` “just in case.”',
                'Confusing a component function re-running with a DOM mutation—always verify actual frame time in the Profiler.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the exact reasons a React function component re-renders?',
                a: 'A component re-renders when: (1) its own state changes (`useState`/`useReducer`), (2) its parent re-renders (unless bailed out via `React.memo` or unchanged element ref like `children`), or (3) a Context value (or `useSyncExternalStore` snapshot) it subscribes to changes. Changing props *alone* never triggers a render without one of those happening first.',
              },
              {
                q: 'Why does passing `<HeavyChild />` via `children` prevent it from re-rendering when the wrapper’s state updates?',
                a: 'The JSX element object for `<HeavyChild />` is created by the wrapper’s *parent*, not the wrapper itself. When only the wrapper’s state changes, `props.children` remains the exact same object reference (`Object.is` is true), so React skips reconciling that subtree.',
              },
              {
                q: 'What happens if you declare a child component function inside a parent component?',
                a: 'On every parent render, JavaScript creates a new function reference for the child. React treats it as a completely different component type, unmounting the old instance (wiping state, effects, and DOM focus) and mounting a fresh one.',
              },
            ],
            insights: [
              'In React DevTools Profiler, enable “Highlight updates when components render” and “Record why each component rendered”—seeing the exact trigger eliminates guesswork in 30 seconds.',
              'Remember: if a state update feels slow because a component is *mounting* 5,000 table rows at once, `React.memo` won’t help—reach for virtualization (e.g., TanStack Virtual) or pagination.',
            ],
          },
          docs: [
            {
              label: 'React Docs: Passing JSX as children',
              url: 'https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children',
            },
            {
              label: 'React Reference: memo',
              url: 'https://react.dev/reference/react/memo',
            },
          ],
        },
        {
          id: 'folder-structures',
          title: 'Project & Feature Folder Structures',
          level: 'Intermediate',
          readTime: '9 min',
          summary:
            'Compare feature-based ("Screaming") architecture vs layer-based folders, keep imports unidirectional, and avoid barrel-file traps.',
          prerequisites: ['component-composition'],
          related: ['env-config-boundaries', 'performance-fundamentals', 'reusable-ui-primitives'],
          quick: {
            explanation:
              'Small apps can start flat or grouped by file type (`components/`, `hooks/`). As soon as an app has 3+ distinct product areas, switch to **feature-based folders** (`src/features/billing/`, `src/features/projects/`) so everything needed to change one feature lives together.',
            whatItMeans:
              'Each feature folder owns its components, hooks, API functions, types, and tests. Shared app-wide UI primitives live in `src/components/ui/`, and cross-feature glue lives in `src/app/`.',
            whyItExists:
              'In giant layer-based repos, implementing one feature forces you to bounce across 6 distant top-level folders (`components/`, `hooks/`, `api/`, `types/`, `utils/`, `tests/`). Feature folders maximize locality of change and make deletion safe.',
            whereUsed:
              'Any growing React/Vite application maintained by more than one developer or spanning multiple product domains.',
            example: {
              title: 'Scalable Feature-Based Vite + React Layout',
              language: 'text',
              code: `src/
├── app/                   # Entry wiring: router, providers, global layouts
│   ├── router.tsx
│   └── AppProviders.tsx
├── components/            # Truly shared, domain-agnostic UI primitives
│   └── ui/
│       ├── Button.tsx
│       └── Dialog.tsx
├── lib/                   # Shared infrastructure (apiClient, env, formatters)
│   ├── apiClient.ts
│   └── env.ts
└── features/              # Domain modules (Screaming Architecture)
    ├── auth/
    │   ├── api/
    │   ├── components/
    │   ├── hooks/
    │   └── LoginPage.tsx
    └── projects/
        ├── api/
        ├── components/
        ├── hooks/
        ├── types.ts
        └── ProjectsPage.tsx`,
              explanation:
                'Opening `src/` immediately tells you *what the app does* (`auth`, `projects`), not just what framework it uses. Changing or deleting a feature touches one cohesive directory.',
            },
          },
          deep: {
            overview: [
              'Robert C. Martin coined the phrase **Screaming Architecture**: when you open a repository’s root folder, it should scream its *business domain* (`billing`, `orders`, `projects`, `auth`), not its technical layers (`controllers`, `hooks`, `helpers`). Feature-based React architecture applies this principle directly so engineers spend less time hunting for files and more time shipping cohesive changes.',
              'The secret that makes feature-based architecture scale cleanly is **unidirectional dependency flow**: shared layers (`lib/`, `components/ui/`) never import from `features/`; features generally shouldn’t reach deep into another feature’s internal files; and `app/` composes features together into routes and layouts. When two features genuinely need to collaborate, either promote the shared domain contract into a small shared module or compose them at the route/page layer in `app/`.',
              'Finally, be pragmatic about **barrel files** (`index.ts` re-exporting everything in a folder). While barrels look tidy (`import { Button, Dialog, Table } from "@/components/ui"`), giant nested barrels often slow down Vite dev-server module resolution, break tree-shaking for non-pure modules, obscure dependency graphs, and create accidental **circular imports** that crash at runtime with `Cannot access X before initialization`.',
            ],
            internals: [
              'In Vite’s unbundled dev server, importing one named export from a huge `index.ts` barrel that re-exports 40 sibling files forces the browser and Vite to load and transform *all 40 files* just to render a single `<Button />`. Direct imports (`import { Button } from "@/components/ui/Button"`) let Vite load only the exact module graph needed for the active page.',
              'Circular dependencies (`features/auth` imports `features/billing`, which imports `features/auth`) frequently pass TypeScript compilation silently and fail at runtime when module evaluation order leaves a referenced constant `undefined`. Enforcing boundary rules via ESLint (`eslint-plugin-boundaries` or `no-restricted-imports`) catches illegal cross-feature imports automatically in CI.',
              'Using TypeScript/Vite path aliases (`@/` → `src/`) eliminates fragile `../../../../lib/apiClient` relative paths while keeping module refactoring clean inside your editor.',
            ],
            examples: [
              {
                title: 'Clean Vite + TypeScript Path Alias (`@/`)',
                language: 'ts',
                code: `// vite.config.ts
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
})

// Consumer import stays clean regardless of nesting depth:
// import { apiRequest } from '@/lib/apiClient'`,
                explanation:
                  'Pairing `@/` in `vite.config.ts` with matching `paths` in `tsconfig.json` keeps cross-layer imports readable and refactor-friendly.',
                walkthrough: [
                  'Prefer relative imports (`./ProjectRow`) for sibling files *inside* the same feature folder.',
                  'Use `@/` aliases when importing *upward/across* from shared layers (`@/components/ui/Button`, `@/lib/env`).',
                ],
              },
              {
                title: 'Enforcing Feature Boundaries with ESLint',
                language: 'json',
                code: `{
  "rules": {
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["@/features/*/*"],
            "message": "Import from a feature's explicit public entry or compose features in src/app."
          }
        ]
      }
    ]
  }
}`,
                explanation:
                  'A lightweight lint rule keeps a growing team from accidentally creating a tangled web of deep cross-feature imports.',
                walkthrough: [
                  'Restrict cross-feature imports while keeping sibling relative imports inside a feature unrestricted.',
                  'Pair with `import type` for type-only references to avoid accidental runtime dependency cycles.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Nesting folders 6 levels deep before the app even has 10 files',
                wrong: `src/features/todo/presentation/components/atoms/TodoCheckbox/TodoCheckbox.view.tsx`,
                right: `src/features/todos/TodoItem.tsx`,
                why: 'Over-nesting adds boilerplate without clarity. Start flat inside each feature and introduce subfolders (`components/`, `api/`, `hooks/`) only when a directory exceeds ~7–10 files.',
              },
              {
                title: 'Using `src/utils/` and `src/components/` as infinite junk drawers',
                wrong: `// src/components/InvoicePdfExportButton.tsx mixed next to src/components/Button.tsx`,
                right: `// Generic Button -> src/components/ui/Button.tsx
// Domain InvoicePdfExportButton -> src/features/invoices/InvoicePdfExportButton.tsx`,
                why: 'When domain-specific files live in global folders, nobody knows what’s safe to edit or reuse without breaking unrelated pages.',
              },
              {
                title: 'Creating giant recursive `index.ts` barrel files everywhere',
                wrong: `// src/components/index.ts re-exporting 50 files + icons + charts`,
                right: `// Import directly: import { Button } from '@/components/ui/Button'
// Keep barrels tiny and strictly for a feature's narrow public API if needed.`,
                why: 'Large barrels slow down Vite dev reloads, hurt cold-start performance, and breed circular dependency crashes.',
              },
            ],
            bestPractices: [
              'Optimize folder structure for **colocation of change**: files that change together should live together.',
              'Keep dependencies unidirectional: `lib` / `components/ui` → `features/*` → `app`.',
              'Promote code to shared folders only after genuine reuse across 2–3 unrelated features (rule of three).',
              'Keep feature internals flat until a folder gets noisy, then introduce `api/`, `components/`, or `hooks/`.',
              'Prefer direct file imports over large catch-all barrel files in Vite apps.',
            ],
            realWorld: [
              'Teams of 4–20 engineers owning distinct feature folders (`billing/`, `onboarding/`, `analytics/`) with minimal merge conflicts.',
              'Sunsetting a deprecated feature cleanly by deleting one folder and removing its route in `src/app/router.tsx`.',
            ],
            performance:
              'Avoiding giant `index.ts` barrels directly speeds up Vite dev server cold starts and Vitest test execution because Vite only parses the exact modules imported by the active route or test file.',
            whenToUse: {
              use: [
                'Feature-based folders once an app has 3+ distinct product areas or multiple contributors.',
                'Flat/simple layer folders only for tiny prototypes or single-feature micro-apps.',
              ],
              avoid: [
                'Dogmatically copying enterprise monorepo templates into a 5-file prototype.',
                'Deep cross-feature imports that couple unrelated product domains together.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the trade-offs of feature-based folder structure versus layer-based (`components/`, `hooks/`, `api/`)?',
                a: 'Layer-based is simple for tiny apps, but at scale editing one feature scatters changes across 5+ folders and hides ownership. Feature-based keeps everything for one domain colocated—making changes, code reviews, and deletions much easier—provided you enforce clean boundaries against cross-feature tangling.',
              },
              {
                q: 'Why can heavy barrel files (`index.ts`) hurt Vite and Vitest performance?',
                a: 'Because Vite serves unbundled ES modules in dev and Vitest executes module graphs per test file, importing one symbol from a barrel that re-exports dozens of sibling files forces resolution and transformation of every re-exported file—and easily introduces circular imports.',
              },
            ],
            insights: [
              'A quick health check for any folder structure: ask a new teammate “Where would I delete the Billing feature?” If the answer takes more than 10 seconds, locality is broken.',
              'Colocate unit tests (`filterReducer.test.ts`) right next to the file they test—you immediately see what’s tested and never maintain a mirror directory tree.',
            ],
          },
          docs: [
            {
              label: 'Vite Docs: Shared Config & Resolve Alias',
              url: 'https://vite.dev/config/shared-options#resolve-alias',
            },
          ],
        },
        {
          id: 'env-config-boundaries',
          title: 'Environment Config & Security Boundaries',
          level: 'Intermediate',
          readTime: '8 min',
          summary:
            'Understand Vite’s VITE_ public exposure rules, never leak secrets to client bundles, and validate runtime configuration at app startup.',
          prerequisites: ['folder-structures'],
          related: ['auth-vs-authz', 'security-production-debugging', 'rest-api-error-handling'],
          quick: {
            explanation:
              'Every environment variable prefixed with `VITE_` is **statically baked into your public browser JavaScript bundle** at build time—anyone can read it in DevTools. Put only non-secret public configuration in `VITE_*` variables, and keep real secrets strictly on your backend.',
            whatItMeans:
              'Vite ignores non-`VITE_` variables from client code (`import.meta.env`) to prevent accidental secret leaks. Validate required public env vars once in `src/lib/env.ts` so misconfigured deployments fail fast at startup.',
            whyItExists:
              'Pasting a database URL, Stripe secret key, or LLM API key into `.env` with a `VITE_` prefix publishes it permanently to every visitor’s browser.',
            whereUsed:
              'API base URLs, public analytics/Sentry DSNs, OAuth client IDs (public), Stripe publishable keys (`pk_...`), and build-mode feature flags.',
            example: {
              title: 'Validated Client Environment Module (src/lib/env.ts)',
              language: 'ts',
              code: `function requirePublicEnv(name: 'VITE_API_BASE_URL', value: string | undefined): string {
  if (!value || !value.trim()) {
    throw new Error(\`Missing required environment variable: \${name}\`)
  }
  return value.trim()
}

export const env = {
  apiBaseUrl: requirePublicEnv('VITE_API_BASE_URL', import.meta.env.VITE_API_BASE_URL),
  sentryDsn: import.meta.env.VITE_SENTRY_DSN || undefined,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
  mode: import.meta.env.MODE,
} as const`,
              explanation:
                'Reading `import.meta.env.VITE_*` **statically** (never dynamically via `import.meta.env[key]`) lets Vite replace values during bundling, while failing loudly on missing required config instead of hitting `fetch("undefined/users")`.',
            },
          },
          deep: {
            overview: [
              'In a client-side Vite + React app, there is **no private runtime environment**. Once `vite build` finishes, everything sent to the browser—HTML, CSS, JS chunks, source maps, and every referenced `import.meta.env.VITE_*` value—is completely public. Treat `VITE_` variables exactly the same way you treat a hardcoded string in `App.tsx`.',
              'If your frontend needs to call a third-party API requiring a secret key (OpenAI, Stripe secret key, database credentials, email service token), that call **must** go through a backend endpoint or serverless function you control. The browser calls `POST /api/chat` (authenticated with the user’s session cookie), and the server attaches the private key safely out of sight.',
              'Second, recognize that `import.meta.env` values are injected at **build time**, not runtime. Changing `VITE_API_BASE_URL` on your container after running `vite build` does nothing—you must rebuild (or serve a separate tiny runtime config endpoint / `window.__APP_CONFIG__` script when deploying one Docker image across staging and production).',
            ],
            internals: [
              'Vite uses static text replacement for `import.meta.env.VITE_FOO` during Rollup/Rolldown production builds. Accessing it dynamically—`const val = import.meta.env[dynamicKey]`—fails in production builds because the bundler cannot statically analyze which property to inline.',
              'Vite loads `.env` files in increasing specificity: `.env`, `.env.local`, `.env.[mode]`, `.env.[mode].local`. Remember to **always commit `.env.example`** (with placeholder values documenting required variables) and **never commit `.env.local`** or any `.env` file containing secrets.',
              'Only add `envPrefix` customizations in `vite.config.ts` with extreme caution—changing it to something broad like `""` exposes your entire CI machine’s environment variables (`AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`) directly into the browser bundle!',
            ],
            examples: [
              {
                title: 'Typing `import.meta.env` in `src/vite-env.d.ts`',
                language: 'ts',
                code: `/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_ENABLE_BETA_UI?: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}`,
                explanation:
                  'Declaring `ImportMetaEnv` gives autocomplete across your codebase and catches typos like `import.meta.env.VITE_API_URL` at compile time.',
                walkthrough: [
                  'Keep the `/// <reference types="vite/client" />` directive so built-in `DEV`, `PROD`, `MODE`, `SSR`, and asset import types remain available.',
                  'Mark properties `readonly` because env vars cannot be mutated at runtime.',
                  'Note that every value coming from `.env` files is always a **string**—even `"false"` is truthy in JS unless you compare `=== "true"`.',
                ],
              },
              {
                title: 'Pattern for Calling Secret-Protected APIs via a Backend Proxy',
                language: 'ts',
                code: `// Client code: calls YOUR backend, never the third-party secret endpoint directly.
export async function generateSummary(documentId: string, signal?: AbortSignal) {
  const res = await fetch('/api/ai/summarize', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentId }),
  })
  if (!res.ok) throw new Error(\`Summary failed (\${res.status})\`)
  return res.json() as Promise<{ summary: string }>
}

// Development convenience in vite.config.ts:
// server: { proxy: { '/api': 'http://localhost:3001' } }`,
                explanation:
                  'Routing secret-bearing calls through `/api/*` keeps provider keys strictly on the server, lets you enforce per-user rate limits and auth, and avoids CORS headaches during dev via Vite’s dev proxy.',
                walkthrough: [
                  'Only the backend holds `OPENAI_API_KEY` (without `VITE_`).',
                  'Because requests stay same-origin (`/api/...`), `HttpOnly` session cookies work cleanly without complex CORS setup.',
                  'Never trust a client-supplied API key or blindly accept arbitrary prompt cost without server-side quotas.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Putting a secret API key in a `VITE_*` variable',
                wrong: `# .env
VITE_OPENAI_API_KEY=sk-proj-...`,
                right: `# Server .env ONLY (no VITE_ prefix, never imported in src/)
OPENAI_API_KEY=sk-proj-...`,
                why: 'Vite embeds `VITE_*` strings verbatim into the compiled JavaScript served to every visitor. Automated bots scrape leaked keys from public bundles within minutes.',
              },
              {
                title: 'Checking boolean env flags with truthiness',
                wrong: `if (import.meta.env.VITE_ENABLE_BETA) showBeta()`,
                right: `if (import.meta.env.VITE_ENABLE_BETA === 'true') showBeta()`,
                why: 'Env variables are always strings. The string `"false"` is truthy in JavaScript, accidentally enabling disabled features in production!',
              },
              {
                title: 'Reading `import.meta.env` dynamically via bracket lookup',
                wrong: `export function getEnv(key: string) {
  return import.meta.env[key]
}`,
                right: `export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
}`,
                why: 'Vite performs static AST replacement on `import.meta.env.VITE_FOO` at build time; dynamic bracket access returns `undefined` in production builds.',
              },
            ],
            bestPractices: [
              'Assume every `VITE_*` value is public knowledge—ship only public IDs, URLs, and non-sensitive flags.',
              'Centralize and validate `import.meta.env` reads inside a single `src/lib/env.ts` module that fails fast on missing values.',
              'Commit `.env.example` with safe placeholder keys and keep `.env.local` gitignored.',
              'Compare boolean env strings strictly (`=== "true"`).',
              'Use backend API routes or serverless proxies for any integration requiring private secrets or rate limiting.',
            ],
            realWorld: [
              'Failing a CI/CD preview deploy immediately on boot if `VITE_API_BASE_URL` was omitted, rather than silently calling `/undefined/auth/me`.',
              'Maintaining separate public Sentry DSNs and Stripe publishable keys (`pk_test_` vs `pk_live_`) per environment while keeping `sk_live_` strictly server-side.',
            ],
            performance:
              'Validating `env.ts` once at module initialization adds zero ongoing runtime overhead and lets Vite dead-code-eliminate `if (import.meta.env.DEV)` dev-only branches completely from production bundles.',
            whenToUse: {
              use: [
                '`VITE_*` env vars for public URLs, public SDK keys (Stripe `pk_`, Sentry DSN), and build-time feature flags.',
                'Runtime JSON config (`/config.json` or server-injected config) if one compiled Docker image must promote identically across staging and production.',
              ],
              avoid: [
                'Secrets, private API keys, database URLs, or signing keys in any frontend `.env` file.',
                'Using `import.meta.env.VITE_*` directly inside dozens of scattered components instead of centralizing in `src/lib/env.ts`.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does Vite require the `VITE_` prefix to expose environment variables to React code?',
                a: 'To prevent accidentally leaking server/CI secrets (like `DATABASE_URL` or `AWS_SECRET_KEY`) into the public browser bundle. Only explicitly opted-in `VITE_*` variables are statically embedded in client JavaScript—and even those must be strictly non-secret.',
              },
              {
                q: 'Why does `if (import.meta.env.VITE_FEATURE_X)` unexpectedly run when `VITE_FEATURE_X=false`?',
                a: 'Environment variables are strings, and any non-empty string—including `"false"` and `"0"`—is truthy in JavaScript. Always compare explicitly: `import.meta.env.VITE_FEATURE_X === "true"`.',
              },
              {
                q: 'How do you safely call a paid third-party API (like OpenAI or SendGrid) from a React + Vite app?',
                a: 'Never put the provider key in the frontend bundle. Expose an authenticated endpoint on your own backend or serverless function; the React app calls your endpoint, and the server attaches the secret key, enforces authorization, and applies rate limits.',
              },
            ],
            insights: [
              'If you accidentally commit or deploy a secret into a `VITE_` variable, deleting it from git isn’t enough—**rotate/revoke the key immediately** because git history, CDN caches, and bots already saw it.',
              'Remember `if (import.meta.env.DEV)` is statically replaced with `false` in production builds, so Rollup/Rolldown tree-shakes dev-only mocks and logging helpers out of your bundle automatically.',
            ],
          },
          docs: [
            {
              label: 'Vite Docs: Env Variables and Modes',
              url: 'https://vite.dev/guide/env-and-mode',
            },
            {
              label: 'Vite Docs: Server Proxy',
              url: 'https://vite.dev/config/server-options#server-proxy',
            },
          ],
        },
      ],
    },
  ],
}
