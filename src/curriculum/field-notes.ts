// A mechanism and a falsifiable exercise for each lesson. Keep checks small enough
// to try in isolation. Expected results explain what the experiment establishes.
export type FieldNote = readonly [principle: string, experiment: string, result: string]

export const fieldNotes: Record<string, FieldNote> = {
  'what-is-react': [
    'A render computes a description from a snapshot of props and state. React commits only the host changes it determines are needed.',
    'Render an unread badge and clear it. Log the component body and inspect the button in the Elements panel.',
    'The function runs again, while the existing button can remain in the DOM.',
  ],
  'why-react': [
    'Declarative views reduce the number of places that must synchronize when one piece of data changes.',
    'Make a cart total and checkout button depend on the same item list. Remove the last item.',
    'Both views update from the same source, and checkout can be disabled without a second flag.',
  ],
  'react-vs-vanilla-js': [
    'Manual DOM updates give direct control over a small change. Shared state makes coordination harder as views multiply.',
    'Build a counter with textContent, then add a second display and a reset button.',
    'Track every write required to keep both displays consistent, then derive both from one React state value.',
  ],
  'react-use-cases': [
    'The amount of interaction and shared state matters more than the number of pages when choosing a UI runtime.',
    'Compare a static article with a dashboard containing filters, charts and saved views.',
    'The dashboard benefits from coordinated state. The article can be served as HTML with little client JavaScript.',
  ],
  'tooling-setup': [
    'The package manager resolves dependencies, the dev server transforms modules, and the browser runs the resulting JavaScript.',
    'Run the development server, then build and preview the production output.',
    'The production preview serves built assets, so development-only behavior and module loading can differ.',
  ],
  'vite-project-structure': [
    'The HTML entry loads the module entrypoint. That module creates the React root and imports global styles.',
    'Trace index.html to the entry module, then change a component and a global stylesheet.',
    'Both changes reach the page through the module graph, with different hot-update behavior.',
  ],
  'mounting-createroot': [
    'A root connects a React tree to a host container. Reuse the root for subsequent renders and unmount it when its host is removed.',
    'Create one root, render twice into it, then call root.unmount().',
    'The second render updates the tree. Unmount removes it and runs cleanup for mounted Effects.',
  ],
  'strictmode-devtools': [
    'Strict Mode adds development-only checks, including extra render and Effect setup/cleanup cycles to expose impure code.',
    'Subscribe to a window event in an Effect and count active listeners under Strict Mode.',
    'With a matching cleanup, only one listener remains after the development check.',
  ],
  'jsx-syntax': [
    'JSX describes elements with JavaScript expressions. Attribute names follow React conventions for DOM properties.',
    'Render a label and input using htmlFor and id, then pass a numeric value in braces.',
    'The browser receives an associated label and the expression is evaluated as JavaScript.',
  ],
  'jsx-expressions': [
    'An expression in JSX produces a value. Statements such as if need to run before the returned markup.',
    'Render a count using count && <Badge /> at zero, then use count > 0.',
    'The first expression renders 0. The comparison produces false, which React leaves empty.',
  ],
  'jsx-compilation': [
    'The automatic JSX transform imports helpers from the JSX runtime. The helper call creates an element description.',
    'Inspect the compiled output of a heading with one child and a list with several children.',
    'The output may use jsx or jsxs. The browser still needs React DOM to mount the elements.',
  ],
  'jsx-vs-html-fragments': [
    'Fragments group siblings without adding a DOM element. A keyed fragment needs the explicit Fragment form.',
    'Render two table cells inside a fragment within a row and inspect the DOM.',
    'The cells remain direct children of the row, preserving valid table structure.',
  ],
  'functional-components': [
    'React calls a component with props to calculate its output. Keep side effects outside render so work can be retried safely.',
    'Move a document title assignment out of a component body and into an Effect.',
    'Rendering can be repeated without writing to the document on every render attempt.',
  ],
  'props-defaults': [
    'Destructuring defaults apply to missing or undefined props. An explicit null remains null.',
    'Pass undefined, null and an empty string to a component with a default label.',
    'Only undefined selects the default. Decide separately whether null or an empty string is valid.',
  ],
  'children-composition-basics': [
    'A wrapper can accept a React node without knowing which component produced it. Its state updates need not recreate that node.',
    'Place an expensive report inside a collapsible wrapper and toggle only the wrapper state.',
    'The same child element can be reused. The report can still render for its own state or context updates.',
  ],
  'pure-rendering-basics': [
    'A pure render derives output from its inputs and leaves external state unchanged. Event handlers can perform user-requested work.',
    'Render a list twice using a sort, first with sort() on the prop array and then with a copied array.',
    'The first version mutates its input. The copied version leaves other consumers’ ordering intact.',
  ],
  'event-handling': [
    'An event handler runs in response to an interaction and reads the state snapshot from the render that created it.',
    'Pass a function to onClick, then compare it with calling the function while rendering.',
    'The handler version waits for a click. The call executes during render and can cause update loops.',
  ],
  'conditional-rendering': [
    'React preserves state for the same component type at the same tree position. Removing a branch can unmount its subtree.',
    'Hide a draft editor by removing it, then hide it with CSS while leaving it mounted.',
    'The removed editor loses local state. The hidden mounted editor retains it and may keep Effects active.',
  ],
  'lists-and-keys': [
    'Keys identify siblings across renders. Stable data IDs let React associate state with the right item after reordering.',
    'Give editable rows index keys, type into one row, then prepend a row. Repeat with ID keys.',
    'Index keys can attach the draft to the wrong item. ID keys preserve the intended identity.',
  ],
  'state-fundamentals': [
    'State belongs to a mounted component position. Each render receives a snapshot and creates handlers that close over it.',
    'Log a count immediately after setting it, then log it during the next render.',
    'The handler sees the old snapshot. The next render receives the updated value.',
  ],
  'use-state': [
    'A functional updater receives the pending state when React processes the queue, so multiple updates can compose.',
    'Call setCount(c => c + 1) three times in one click, then compare three setCount(count + 1) calls.',
    'The updater version adds three. The replacement version queues the same value three times.',
  ],
  'immutable-updates': [
    'Copy the path to the changed value and retain references for unchanged branches. React uses identity to detect equal state.',
    'Update one nested preference using a spread at each changed level, then compare old and new references.',
    'The changed path has new references while unrelated branches can retain theirs.',
  ],
  'use-effect': [
    'An Effect synchronizes a committed component with an external system. Cleanup runs before the next setup and on unmount.',
    'Subscribe to a room in an Effect, change rooms, then unmount the component.',
    'The old room is unsubscribed before the new subscription starts. Unmount removes the final subscription.',
  ],
  'you-might-not-need-effect': [
    'Values computable from current props and state can be derived during render. An Effect would introduce an extra update and a stale intermediate view.',
    'Replace an Effect that copies filtered items into state with a filter during render.',
    'The displayed list now follows the current inputs in the same render.',
  ],
  'use-ref': [
    'A ref retains a mutable object across renders. Changing current does not schedule a render.',
    'Store a timer ID in a ref and update a visible counter separately.',
    'The timer ID persists without a render. The counter setter updates the display.',
  ],
  'use-context': [
    'Consumers read the nearest matching provider. A changed provider value notifies consumers according to Object.is.',
    'Pass a fresh object as context value on each parent render, then stabilize it when its fields are unchanged.',
    'The fresh object can trigger consumer renders even when its fields match.',
  ],
  'use-reducer': [
    'A reducer maps the current state and an action to the next state. Dispatch queues an action and has stable identity.',
    'Test a reducer that resets pagination when the filter changes, including a repeated filter action.',
    'Each transition preserves the rule that a changed filter starts on page one.',
  ],
  'custom-hooks': [
    'A custom Hook shares stateful logic. Each call uses the calling component’s own Hook state.',
    'Call a useToggle Hook in two independent buttons and toggle one.',
    'Only the calling component’s toggle changes unless state was deliberately lifted or shared.',
  ],
  'lifecycle-concepts': [
    'Rendering calculates output. Committing applies changes. Effects synchronize afterward. A render attempt can be abandoned.',
    'Log render, Effect setup and cleanup while changing a dependency under Strict Mode.',
    'The logs expose repeated development checks and cleanup before resynchronization.',
  ],
  'lifting-state-up': [
    'Place shared state at the closest common owner and pass values and intent downward.',
    'Make two temperature inputs derive from one numeric value in their parent.',
    'Editing either input updates the other without a synchronization Effect.',
  ],
  'component-composition': [
    'Compose components around stable responsibilities and use slots when a wrapper should not know its content.',
    'Give a panel a heading slot and a content slot, then use it for a report and a form.',
    'The panel controls layout while each caller owns its content.',
  ],
  'preserving-resetting-state': [
    'State identity depends on component type, position and key. A changed key deliberately creates a new instance.',
    'Switch a profile editor between users with and without key={user.id}.',
    'The keyed editor resets its draft when the user changes. The unkeyed one may retain it.',
  ],
  'controlled-uncontrolled': [
    'A controlled input receives its current value from React state. An uncontrolled input keeps its value in the DOM.',
    'Submit one form using a controlled field and another using FormData.',
    'Both can submit values, while only the controlled field requires a state update on each change.',
  ],
  'form-validation': [
    'Client validation gives fast feedback. The server must independently validate submitted data and permissions.',
    'Submit an invalid email with browser validation disabled, then send the same payload directly to the endpoint.',
    'The server rejects the invalid payload even when client checks are bypassed.',
  ],
  'react-19-form-actions': [
    'A form action receives FormData. useActionState can expose the result and pending state of an action.',
    'Submit a form twice under a slow network and inspect pending state and server responses.',
    'The UI can disable repeat submission while pending, but the server still needs safe mutation handling.',
  ],
  'accessible-complex-forms': [
    'Labels name controls. Descriptions connect instructions and errors. Focus management helps users locate invalid fields.',
    'Submit a form with two errors using only the keyboard, then inspect each field’s accessible name and description.',
    'Each error is associated with its field and focus moves to a useful location.',
  ],
  'reducer-with-context': [
    'A reducer can enforce related state changes in one transition. Splitting state and dispatch contexts avoids notifications caused solely by a changed state value for dispatch-only consumers.',
    'Change a filter while on page four. Add a render log to a reset button that reads only dispatch.',
    'The reducer can reset the page atomically. The button avoids a context-triggered render, although its parent can still render it.',
  ],
  'custom-hook-patterns': [
    'A reusable Hook owns setup and cleanup for each call. Decide which inputs change the subscription and which values are only needed when it fires.',
    'Change a subscription’s room ID, then change a display theme while keeping the room fixed.',
    'A correctly separated Effect reconnects for the room change and uses the latest theme when handling a later event.',
  ],
  'use-id-accessibility': [
    'useId supplies IDs for accessibility relationships. Server and client trees must match for hydration to match those IDs.',
    'Render two labeled fields from the same component and inspect their label associations before and after hydration.',
    'Each label identifies its own field. IDs come from the component tree, so list keys still need data identity.',
  ],
  'reusable-ui-primitives': [
    'A reusable primitive should preserve native behavior while defining a small styling contract. Ref props in React 19 can reach the underlying element through a function component.',
    'Wrap a button, pass an aria-label and a ref, then focus it from a sibling control.',
    'The accessible name and focus reach the native button if the wrapper forwards both props and ref.',
  ],
  'client-side-routing': [
    'History API navigation changes the URL without a document request. Back and Forward emit popstate. PushState itself does not.',
    'Navigate with a client link, use Back, then paste the destination into a new tab.',
    'The router must update on history traversal, and the host must serve the app or route for a direct request.',
  ],
  'react-router-fundamentals': [
    'Nested routes compose through Outlet. Data routers can run matched loaders in parallel, so a parent loader is not an authorization gate for its children.',
    'Navigate between sibling routes with slow loaders and inspect navigation state and network requests.',
    'The shared layout can remain mounted while route data changes. Each protected data operation needs its own access check.',
  ],
  'route-params-search-params': [
    'URL parameters are untrusted strings. Parse defaults and bounds at the route boundary, and preserve unrelated search parameters when updating one.',
    'Open a URL with repeated tag parameters and an invalid page number, then change the sort order.',
    'Use getAll for repeated tags, normalize the page, and retain the tags when writing the new search string.',
  ],
  'protected-routes-guards': [
    'A client guard controls navigation and presentation. Only server-side checks can authorize access to protected records.',
    'Open a protected route directly while signed out, then call its data endpoint without a session.',
    'The UI can redirect to sign-in, while the endpoint independently rejects the unauthenticated request.',
  ],
  'safe-data-fetching': [
    'An old response can arrive after a newer request. Abort obsolete work where possible and prevent obsolete completions from updating state.',
    'Throttle the network, change the search twice quickly, and make the first request finish last.',
    'Only the latest search updates the visible results. Cleanup must also prevent updates after unmount.',
  ],
  'async-state-modeling': [
    'A discriminated union couples each request status to the data available in that status. Refreshing existing data may deserve its own state.',
    'Model idle, loading, success and error, then add a refresh that preserves previous results.',
    'The UI can distinguish initial loading from background refresh without contradictory flags.',
  ],
  'rest-api-error-handling': [
    'fetch resolves for HTTP errors, so inspect response.ok. Retry only when the operation and server policy make repetition safe.',
    'Simulate a 503 followed by success, then simulate a 400 and a user cancellation.',
    'A bounded retry can recover from the 503. The invalid request and cancellation should stop immediately.',
  ],
  'web-storage-sync': [
    'The storage event informs other same-origin documents. Same-document writes need an explicit notification, and external-store snapshots must be stable.',
    'Change a preference in one tab while another tab is open, then write malformed JSON to the storage key.',
    'Both tabs update through their respective notifications. Validation falls back safely and unchanged snapshots retain identity.',
  ],
  'auth-vs-authz': [
    'Authentication establishes identity. Authorization checks that identity against the requested resource and operation.',
    'Try reading another account’s record with a valid session.',
    'The server denies access even though authentication succeeded. A hidden UI control cannot enforce ownership.',
  ],
  'performance-fundamentals': [
    'A render is a calculation. A commit applies host changes. State placement determines which components are asked to render after an update.',
    'Profile typing with state in the page root, then move it into the search field’s owner.',
    'Compare committed render durations and the affected subtrees under the same interaction.',
  ],
  'folder-structures': [
    'Feature boundaries reduce the number of modules touched by a change. Dependency direction matters more than the folder names.',
    'Add a catalog filter and trace imports from the route to the feature and shared UI.',
    'The shared UI should not need to import the catalog feature. That direction would couple unrelated screens.',
  ],
  'env-config-boundaries': [
    'Vite exposes VITE_-prefixed values to client code at build time. Anything shipped in the bundle can be read by the user.',
    'Build with a harmless VITE_ value and search the generated assets for it.',
    'The public value is visible in the output. Keep credentials on a server and validate required configuration at its boundary.',
  ],
  'virtual-dom-elements': [
    'An element describes a type and props. It is neither a DOM node nor a mounted component. Fiber tracks the ongoing work associated with the tree.',
    'Create <Greeting /> without rendering it, then render it through a root.',
    'Creating the element does not call Greeting. React calls it when processing the rendered tree.',
  ],
  'reconciliation-diffing': [
    'React uses element type and sibling keys to match prior children. Identity decisions can preserve or reset state.',
    'Reorder two keyed editors after typing different drafts, then change one editor’s key.',
    'Reordering preserves the matching drafts. Changing the key resets that editor’s state.',
  ],
  'fiber-architecture': [
    'Fiber represents units of React work and connects them through parent, child and sibling links. These structures are implementation details and can change.',
    'Trace a state update from a leaf to its root, then compare render logs with committed DOM changes.',
    'The update schedules work through the tree. A render log alone does not prove that the DOM changed.',
  ],
  'render-commit-phases': [
    'Render work can be restarted or discarded. Commit applies host changes and runs layout Effects. Passive Effects have different timing.',
    'Log a render, a layout Effect and a passive Effect while measuring an element.',
    'The layout Effect runs before paint. Passive Effects often run after paint, but interaction-driven timing can differ.',
  ],
  'concurrent-rendering': [
    'Concurrent rendering lets React interrupt some render work between units. A long synchronous function still blocks the JavaScript thread.',
    'Compare a large synchronous calculation in a component with smaller child components rendered during a transition.',
    'The transition can yield between units. It cannot interrupt the middle of a single JavaScript calculation.',
  ],
  'use-transition': [
    'Transitions mark updates as non-urgent. Controlled text input must update urgently, while expensive results can transition.',
    'Type into a controlled input while a filtered result tree updates in a transition.',
    'The input remains responsive if the expensive work can yield. isPending indicates the transition is still in progress.',
  ],
  'use-deferred-value': [
    'A deferred value can lag behind its source during background rendering. It does not impose a fixed delay or prevent requests.',
    'Pass a search string through useDeferredValue to a memoized results component and type rapidly.',
    'The input can show the current string while results show the earlier one until the background render completes.',
  ],
  'suspense-boundaries': [
    'A Suspense boundary displays fallback when a supported child suspends. Ordinary fetching in an Effect does not activate it.',
    'Wrap a lazy component in Suspense and throttle its chunk request, then fetch data in an Effect.',
    'The lazy import shows fallback while loading. The Effect needs its own loading state.',
  ],
  'lazy-code-splitting': [
    'lazy defers the component loader until first use and caches its result. A split chunk adds a request on the critical path when first opened.',
    'Open a lazy dialog with the network cache disabled, then close and reopen it.',
    'The first open loads the chunk. Later opens reuse it. A failed import needs an error boundary strategy.',
  ],
  'react-use-api': [
    'use can read a context or a Promise during render. A pending Promise suspends, and a rejected one reaches an error boundary.',
    'Read a cached Promise under Suspense, then compare creating a new Promise on every render.',
    'A stable Promise can resolve across retries. Recreating it can repeatedly suspend and waste work.',
  ],
  'react-memo': [
    'memo compares props with Object.is per prop by default. State and context changes can still render the component.',
    'Pass a stable string to a memoized row, then pass a newly created object with the same fields.',
    'The new object fails the default comparison. Profile before adding a custom comparator.',
  ],
  'use-memo-callback': [
    'useMemo caches a calculation and useCallback caches a function reference. Both depend on a complete dependency list and are performance tools.',
    'Profile an expensive sort with unchanged inputs, then change one item in the source array.',
    'The cached sort can be reused while dependencies match and recomputes when the array changes.',
  ],
  'react-compiler': [
    'The compiler can memoize eligible expressions at build time. Its optimizations depend on valid React code and the configured compiler pipeline.',
    'Compare a compiled component with one opting out using the use no memo directive.',
    'Both must behave the same. Compare profiling results and generated output to assess the optimization.',
  ],
  'layout-insertion-effects': [
    'Layout Effects run before paint and can block it. Insertion Effects are intended for CSS-in-JS libraries to insert styles before layout Effects run.',
    'Measure a tooltip in a layout Effect, then inspect what happens if measurement is moved to a passive Effect.',
    'Pre-paint measurement can avoid a visible position jump, at the cost of blocking paint.',
  ],
  'use-effect-event': [
    'In React 19.2, an Effect Event reads the latest committed values without making those values reactive dependencies of the surrounding Effect.',
    'Connect to a room in an Effect, change the theme, then change the room ID.',
    'The theme is read when the Effect Event fires. The room change still reconnects. Keep the Effect Event local to its Effect logic.',
  ],
  'use-sync-external-store': [
    'The store must return the same snapshot while unchanged. React checks snapshots around rendering to keep external data consistent.',
    'Return a fresh object from getSnapshot, then replace it with a cached immutable snapshot.',
    'The fresh object can cause repeated updates. The cached snapshot changes identity only when the store changes.',
  ],
  'use-imperative-handle-ref-prop': [
    'An imperative handle exposes a narrow API through a ref. React 19 function components can receive ref as a prop.',
    'Expose focus() from a field instead of its full DOM node, then unmount it.',
    'The parent can request focus while mounted. The ref is cleared on unmount.',
  ],
  'error-boundaries': [
    'An error boundary can replace a failed descendant render with fallback UI. Ordinary event-handler and asynchronous errors need separate handling.',
    'Throw during a child render, then throw from a click handler in the same child.',
    'The render error reaches the boundary. The ordinary click-handler error does not.',
  ],
  'portals': [
    'A portal changes physical DOM placement while retaining React ancestry. Events bubble through the React tree.',
    'Render a dialog into document.body from inside a clickable parent and click within the dialog.',
    'The parent React handler can still receive the event. Manage focus and event propagation deliberately.',
  ],
  'hydration-streaming-ssr': [
    'Hydration attaches React behavior to server-rendered HTML. The initial client output must match the server output.',
    'Render a timestamp on the server and client independently, then pass the server value as a prop.',
    'Independent timestamps can mismatch. Sharing the initial value avoids that source of mismatch.',
  ],
  'lanes-scheduler': [
    'Lanes are an internal representation of pending work priorities. Scheduling can postpone transition work for urgent input. Exact bit assignments are implementation details.',
    'Record typing while a large transition renders, then compare with an expensive synchronous event handler.',
    'React can interrupt eligible rendering between units. It cannot preempt the synchronous handler or a long calculation.',
  ],
  'batching-tearing': [
    'Batching combines queued updates into fewer renders. Tearing occurs when different parts of a view observe different versions of external state.',
    'Update two state values in a timer, then subscribe to a mutable store during concurrent rendering.',
    'Modern roots batch the timer updates. A compatible external-store subscription checks snapshot consistency before commit.',
  ],
  'activity-component': [
    'React 19.2 Activity can hide a subtree while preserving its state. Hidden content has its Effects cleaned up and can render at lower priority.',
    'Hide a draft editor with Activity, change its parent props, then reveal it.',
    'The draft remains, and Effects are set up again when shown. Check subscriptions across the hide and reveal cycle.',
  ],
  'state-architecture-decisions': [
    'Choose a state owner by lifetime and authority. URL state is shareable, server state is remotely authoritative, and local UI state belongs near its users.',
    'Classify a search query, selected row, account record and unsaved draft in a data table.',
    'The query can live in the URL, the selection locally, the record in a server cache and the draft with its editor.',
  ],
  'redux-toolkit': [
    'Redux reducers calculate the next store snapshot from actions. Redux Toolkit uses Immer drafts to produce immutable results and preserve unchanged references.',
    'Update one entity in a normalized slice and compare references for a different entity and a filtered selector result.',
    'The untouched entity can retain its reference. A memoized selector reuses its result only when its inputs are unchanged.',
  ],
  'zustand': [
    'A Zustand selector selects the value a component observes. Object-valued selections need stable results or an appropriate equality strategy.',
    'Subscribe one component to a count and another to an object containing the count. Change an unrelated field.',
    'The primitive selection stays equal. An unstable object selector can cause unnecessary updates or snapshot warnings.',
  ],
  'jotai': [
    'Jotai tracks dependencies read by derived atoms. The store and Provider scope determine which values consumers share.',
    'Derive a total from two atoms, then switch a conditional dependency to a third atom.',
    'The derived atom follows the dependencies read on its latest evaluation. Separate stores keep their values isolated.',
  ],
  'tanstack-query': [
    'A query key identifies cached server data. staleTime controls freshness. GcTime controls retention of inactive queries.',
    'Mount two consumers with the same key, then change a filter included in the key and revisit the first filter.',
    'Consumers can share in-flight work for the same query. Each distinct key has its own cached result and freshness.',
  ],
  'optimistic-updates': [
    'An optimistic view is provisional. Concurrent mutations require a way to reconcile each pending change without undoing a different successful change.',
    'Apply two edits to different records, let the second succeed, then fail the first.',
    'A whole-cache rollback can erase the second edit. Reconcile by mutation or refetch authoritative data safely.',
  ],
  'server-vs-client-components': [
    'A client boundary defines modules available to the client build. Server Components can pass rendered content through a Client Component slot.',
    'Pass a server-rendered report as children to a client disclosure and inspect the client bundle.',
    'The disclosure handles interaction without importing the report module into the client graph.',
  ],
  'rsc-wire-format': [
    'The Flight payload describes a React tree and references client modules. Its wire representation is framework infrastructure and may change.',
    'Inspect the network response during an RSC navigation and compare it with the initial HTML response.',
    'The navigation can deliver a component payload for reconciliation. Initial HTML and the payload serve different roles.',
  ],
  'server-actions': [
    'A server action is remotely invocable. Validate arguments and authorize the specific resource inside the action before mutating it.',
    'Invoke a mutation with a valid session but an ID belonging to another account.',
    'The action rejects the operation before writing. Client-side visibility and hidden inputs provide no authorization.',
  ],
  'nextjs-app-router': [
    'App Router layouts can persist across sibling navigation, while templates create new instances at their routing boundary. Data access still needs authorization.',
    'Navigate between sibling pages with a counter in the shared layout and another in a template.',
    'Observe which instance persists for the selected route segments. Route structure determines the reset boundary.',
  ],
  'advanced-caching-signals': [
    'React cache is scoped to server rendering requests in supported environments. Framework caches and HTTP caches have separate keys and lifetimes.',
    'Read the same server-cached function twice with equal primitive arguments, then issue a new request.',
    'The first request can reuse the result. Cross-request reuse requires a separately configured cache.',
  ],
  'profiling-flamegraphs': [
    'Profiler actualDuration measures render work for a commit. BaseDuration estimates a full render without memoization. Neither measures browser paint time.',
    'Record the same interaction before and after a change, then inspect the browser performance timeline.',
    'Compare repeated measurements under equivalent conditions and check layout and paint as well as React work.',
  ],
  'memory-leaks-debugging': [
    'A leak requires an unwanted retaining path. A detached node alone is evidence to investigate, not proof of an unbounded leak.',
    'Open and close a panel repeatedly, take heap snapshots, and inspect retaining paths for old nodes.',
    'A lingering listener or timer can retain closures. Remove the subscription and repeat the measurement after collection.',
  ],
  'virtualization-large-lists': [
    'Windowing renders a subset of rows around the viewport. Variable heights require measurement and scroll-position correction.',
    'Scroll to a row whose height changes after an image loads, then navigate using the keyboard.',
    'The virtualizer should maintain a sensible anchor and keep focus usable as rows enter and leave the window.',
  ],
  'design-systems-headless': [
    'A headless primitive supplies interaction semantics while the consumer supplies presentation. Controlled state needs an explicit change callback.',
    'Use the same dialog behavior in two visual shells and test Escape, Tab and focus return.',
    'Both shells should preserve the dialog’s keyboard and focus contract despite different styling.',
  ],
  'security-production-debugging': [
    'React escapes text in normal JSX. HTML injection, unsafe URL schemes and server authorization require separate defenses.',
    'Render untrusted text as a child, then review an HTML injection sink and a URL attribute separately.',
    'Text stays text. HTML needs a trusted sanitization policy, and URLs need scheme validation appropriate to the destination.',
  ],
  'ts-props-events-refs': [
    'ComponentProps derives a native or component contract. Event currentTarget identifies the element with the handler. Target may be a descendant.',
    'Click an icon nested inside a typed button and inspect target and currentTarget.',
    'currentTarget is the button during the handler. Capture needed values before asynchronous work.',
  ],
  'ts-generics-unions-polymorphic': [
    'A discriminated union ties a prop to the selected variant. Generic inference should preserve the relationship between items and callbacks.',
    'Define link and button variants with mutually exclusive props, then pass href to the button variant.',
    'TypeScript should reject the invalid combination. Runtime input still requires validation at trust boundaries.',
  ],
  'ts-hooks-context-reducers': [
    'A typed action union documents legal transitions. A nullable context with a guarded Hook makes a missing provider fail at the boundary.',
    'Add a new reducer action and use a never check in the default branch.',
    'The compiler flags the unhandled action until the reducer handles it.',
  ],
  'testing-strategy': [
    'A test earns confidence by exercising a failure mode at the cheapest useful boundary. Integration tests cover wiring between units.',
    'Test a cart reducer directly, then submit the cart through the rendered UI.',
    'The first test isolates transition logic. The second catches broken event wiring or accessible controls.',
  ],
  'vitest-rtl': [
    'Role and accessible-name queries exercise the semantics users rely on. Await user interactions and observable async changes.',
    'Render a labeled form, type into its field and submit with userEvent.',
    'A role/name query should locate the control and the assertion should observe the submitted result.',
  ],
  'testing-async-msw': [
    'Network-level mocks preserve the application’s request path. Reset handlers between tests to prevent one scenario leaking into another.',
    'Return a delayed success, then override the handler with a 500 response in a separate test.',
    'The UI moves from loading to success in one test and to an actionable error in the other.',
  ],
  'playwright-e2e': [
    'Browser tests exercise navigation, focus and network behavior together. Locator actions wait for actionable elements.',
    'Complete a sign-in flow using role locators, then reload the protected page.',
    'The session should persist according to the application contract. Use observable assertions instead of fixed sleeps.',
  ],
  'core-web-vitals': [
    'LCP describes the largest contentful paint, INP interaction latency, and CLS unexpected layout shift. Field data captures real user conditions.',
    'Measure a slow page load and a delayed click, then reserve space for a late-loading image.',
    'Image dimensions can reduce layout shifts. Diagnose LCP and INP separately with network and performance traces.',
  ],
  'bundle-optimization': [
    'A dynamic import creates a potential split point. The bundler’s module graph determines what stays in the initial chunk.',
    'Move a chart library behind a lazy route and inspect the build output and network waterfall.',
    'Initial JavaScript can shrink while the first chart visit gains a request. Check shared chunks and caching.',
  ],
  'wcag-aria-focus': [
    'Native controls provide built-in semantics and keyboard behavior. ARIA describes behavior that custom widgets must implement.',
    'Navigate a dialog with Tab, Shift+Tab and Escape, then check focus after closing it.',
    'Focus stays within the modal while open and returns to an appropriate trigger when it closes.',
  ],
  'seo-metadata-react19': [
    'Search crawlers and social previews vary in JavaScript support. Server-rendered metadata makes route information available in the initial response.',
    'Inspect the raw HTML for two routes with different titles and canonical URLs.',
    'Each response should contain its own relevant metadata. Verify status codes and canonical targets as well.',
  ],
  'cicd-deployment': [
    'A delivery pipeline should promote the same tested artifact. Configuration and migrations need compatibility across rollout and rollback.',
    'Build once, run smoke tests against the artifact, then rehearse rollback in a staging environment.',
    'The previous version should start against the current configuration and schema or follow a documented recovery plan.',
  ],
  'monitoring-observability': [
    'Logs explain individual events, metrics reveal trends, and traces connect work across services. Correlation IDs tie the signals together.',
    'Trigger a failed API request and trace it from the browser through the server without logging credentials.',
    'The same request can be found across relevant telemetry while sensitive fields remain excluded.',
  ],
  'micro-frontends': [
    'Independent deployment creates integration contracts for routing, shared dependencies and design tokens. Each boundary adds operational cost.',
    'Deploy a compatible change to one feature and test navigation into it from the host.',
    'The host should accept the feature’s contract without a coordinated release. Check fallback behavior if it fails to load.',
  ],
  'component-libraries-npm': [
    'A component package needs a stable public API and explicit peer dependencies. Export maps define supported entry points.',
    'Install the packed package into a clean consumer and import a single component with its styles.',
    'Types, runtime exports and styles resolve without relying on the library’s development environment.',
  ],
  'interviews-reviews-oss': [
    'A strong review connects a concrete observation to user impact and a reproducible test. Separate correctness issues from preferences.',
    'Review a list editor that uses index keys and write a minimal reproduction with reordered rows.',
    'The review can show a draft moving to the wrong row and suggest a stable data ID as the fix.',
  ],
}
