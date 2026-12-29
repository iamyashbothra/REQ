import type { Stage } from './types'

export const stage1: Stage = {
  id: 'foundations',
  name: 'Absolute Foundations',
  shortName: 'Foundations',
  kanji: '基',
  beltName: 'White',
  beltColor: '#dfd4be',
  intro:
    'Understand React from first principles—declarative UI, JSX, components, props, events, lists, and state.',
  levelLabel: 'Level 01 · Beginner',
  topics: [
    {
      id: 'understanding-react',
      title: 'Understanding React',
      summary:
        'Build a clear mental model of what React actually does, why declarative UI scales, and when React is the right tool.',
      lessons: [
        {
          id: 'what-is-react',
          title: 'What Is React?',
          level: 'Beginner',
          readTime: '16 min',
          summary:
            'React is a JavaScript library for building user interfaces as pure descriptions derived from state.',
          related: ['why-react', 'react-vs-vanilla-js', 'virtual-dom-elements'],
          quick: {
            explanation:
              'React is a UI library where you write functions that take data (props and state) and return a description of what should appear on screen. When that data changes, React determines the host updates needed to keep the real interface in sync.',
            whatItMeans:
              'Instead of commanding the browser step by step ("create a div, add a class, update this text node"), you describe the target UI for a given state and let React handle the transitions.',
            whyItExists:
              'Manual DOM manipulation becomes fragile fast as interfaces grow interactive. State changes ripple across dozens of elements, making it easy to leave stale text, broken event listeners, or inconsistent UI states behind.',
            whereUsed:
              'Single-page applications, SaaS dashboards, interactive design tools, documentation sites, and—through renderers like React Native—mobile apps.',
            example: {
              title: 'A UI described as a function of state',
              language: 'tsx',
              code: `import { useState } from 'react'

export function NotificationBadge() {
  const [unread, setUnread] = useState(3)

  return (
    <button onClick={() => setUnread(0)}>
      {unread > 0 ? \`\${unread} unread messages\` : 'All caught up'}
    </button>
  )
}`,
              explanation:
                'You never query the button or set its textContent manually. Calling setUnread(0) updates state, React re-runs NotificationBadge, and the DOM text updates automatically.',
            },
          },
          deep: {
            overview: [
              'React is a JavaScript library for describing interactive user interfaces with components. A component receives inputs such as props and state, then returns a description of the UI for those inputs. A useful first mental model is UI = f(state): if the state says a message is unread, render the unread badge; if the state changes, calculate the description again. This replaces code that manually tracks every possible transition between screen shapes. React does not make the interface static or remove JavaScript; it gives developers a consistent way to connect application data to the visible result.',
              'The description returned by a component is made from React elements. JSX is syntax for creating those elements; it is not an HTML string and does not create DOM nodes when JavaScript evaluates it. For example, <Greeting name="Aoi" /> describes an element whose type is the Greeting component and whose props include name. React follows those descriptions, calls components as needed, and asks the active renderer to update the host environment. On the web, react-dom manages browser DOM nodes. This separation is why React code usually describes what should be present rather than issuing imperative instructions like append this node, change this text, and remember to undo the listener later.',
              'The main problem React addresses is consistency as the number of UI states grows. A cart summary, header badge, and checkout button may all depend on the same cart data. With independent DOM mutations, every event handler has to remember all dependent elements; missing one creates stale or contradictory UI. With React, the application stores a source of truth, derives each view from it, and sends user intent back through event handlers. Components make those views composable, while props make data dependencies explicit. State ownership still requires design: React cannot choose the correct source of truth or prevent duplicate state automatically.',
              'React focuses on the component and rendering model rather than prescribing a complete application architecture. Routing, server data loading, caching, form validation, and build configuration are supplied by other libraries or by a React framework. That flexibility is useful for adopting React incrementally, but it means a team must make deliberate ecosystem choices. The same component model can also be used by different renderers, including React Native for native mobile interfaces. Reuse of concepts does not imply that browser DOM components can be copied unchanged to every platform: host elements, accessibility APIs, navigation, and styling differ.',
              'A productive way to judge whether React is helping is to compare the cost of keeping a changing interface correct, not to assume React is inherently faster or smaller. A mostly static page may need no client-side UI runtime. A workspace with filters, dialogs, optimistic updates, permissions, and several views of shared records benefits more from explicit state ownership and component composition. In either case, React is a tool for managing UI complexity; the quality of the result still depends on sound state modeling, semantic markup, accessible interactions, and an appropriate rendering strategy.',
            ],
            internals: [
              'A render starts when React needs a current description of a component tree, for example after state changes or a parent supplies new props. React evaluates component functions and produces element descriptions. This render work is expected to be pure: a component should calculate JSX from its inputs rather than mutate the DOM, subscribe to a socket, or change a module-level variable. React may render more than once in development, and concurrent rendering can abandon render work before it commits, so side effects during render would be observable even for work that never becomes the screen.',
              'Reconciliation is React’s process for matching the new element tree with the previous tree. Element type, position, and keys help React determine which component instances can retain state and which host nodes need to be inserted, updated, or removed. This is not a promise that React computes a mathematically minimal set of DOM operations. It is a practical heuristic designed around predictable tree structure. Stable keys on collection items are part of that identity information; an index key can cause state to follow a position when items are reordered.',
              'After React has a render it can commit, the renderer applies host changes. On the web, react-dom performs DOM mutations during the commit phase and then React runs the relevant effects at their documented times. Keeping render separate from commit lets React prepare work without immediately exposing every intermediate result. It also explains why calling a state setter does not synchronously change the DOM or the state variable in the currently running function: the setter queues work, React renders a later snapshot, and a commit makes that snapshot visible.',
              'Fiber is React’s internal representation of work in the component tree. Fiber nodes hold information such as component identity, pending work, relationships to parent and child nodes, and state associated with hooks. The scheduler can use this structure to prioritize and coordinate rendering work. Developers should understand the observable contract—pure renders, queued updates, commit-time effects, stable identity—rather than depend on private Fiber fields or assume every render is interruptible. Internal data structures can change between React releases.',
              'The browser renderer and React core have distinct responsibilities. React’s reconciler decides what the component tree means and what work is needed; react-dom translates host work into browser APIs and coordinates features such as hydration for server-rendered markup. During server rendering there is no browser DOM to mutate, so components must avoid assuming that window or document exists during render. On the client, hydration attaches React behavior to matching server HTML; mismatches can require recovery and often signal that server and client rendered different initial output.',
            ],
            examples: [
              {
                title: 'Composing small UI pieces into a view',
                language: 'tsx',
                code: `interface StatusPillProps {
  online: boolean
}

function StatusPill({ online }: StatusPillProps) {
  return (
    <span className={online ? 'pill pill-ok' : 'pill pill-off'}>
      {online ? 'Online' : 'Offline'}
    </span>
  )
}

export function MemberRow({ name, online }: { name: string; online: boolean }) {
  return (
    <div className="member-row">
      <span>{name}</span>
      <StatusPill online={online} />
    </div>
  )
}`,
                explanation:
                  'React encourages breaking screens into small, named functions that pass data downward.',
                walkthrough: [
                  'StatusPill accepts a single boolean prop and maps it directly to CSS classes and label text.',
                  'MemberRow composes StatusPill alongside the member name without knowing how the pill renders internally.',
                  'When the parent passes a new online value, only the affected span text and className change in the DOM.',
                ],
              },
              {
                title: 'Inspecting what a React component actually returns',
                language: 'tsx',
                code: `function Greeting({ name }: { name: string }) {
  return <h1>Hello, {name}</h1>
}

// Calling the JSX syntax produces a plain element description:
const element = <Greeting name="Aoi" />
console.log(element)
// {
//   $$typeof: Symbol(react.transitional.element),
//   type: Greeting,
//   key: null,
//   props: { name: 'Aoi' }
// }`,
                explanation:
                  'JSX does not produce HTML strings or real DOM nodes—it creates plain JavaScript objects describing the UI.',
                walkthrough: [
                  'The type is the Greeting function because this element represents a component, rather than a native host tag such as "h1".',
                  'The props object carries the name input. When React renders this element, it calls Greeting with those props and reconciles the returned h1 element.',
                  'The element is a description, not a mounted component instance. Creating it does not call Greeting, create a DOM node, or attach an event listener.',
                  'Treat the exact console representation as an implementation detail. The useful public model is that JSX creates React elements which React can render.',
                ],
              },
              {
                title: 'Deriving several views from one source of truth',
                language: 'tsx',
                code: `import { useState } from 'react'

type Task = { id: string; title: string; done: boolean }

const initialTasks: Task[] = [
  { id: 'a', title: 'Review pull request', done: false },
  { id: 'b', title: 'Ship release notes', done: true },
]

export function TaskPanel() {
  const [tasks, setTasks] = useState(initialTasks)
  const openCount = tasks.filter((task) => !task.done).length

  function toggleTask(id: string) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    )
  }

  return (
    <section aria-labelledby="tasks-heading">
      <h2 id="tasks-heading">Tasks ({openCount} open)</h2>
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
          </li>
        ))}
      </ul>
    </section>
  )
}`,
                explanation:
                  'One task array drives the count, checkbox values, and labels. Toggling a task creates a new array, so the next render consistently derives every view from the updated data.',
                walkthrough: [
                  'tasks is the source of truth. openCount is derived during render instead of duplicated in a second state variable that could become stale.',
                  'toggleTask expresses the user intent as a state transition. map preserves every task except the one with the matching stable id.',
                  'The stable task id is used as the key so React can preserve the right item identity if tasks are later reordered.',
                  'The checkbox is a native labeled control. Its checked prop reflects state, while onChange sends the user action back to the state owner.',
                  'After the setter queues the new array, React renders the panel again and commits whichever text and checkbox properties changed.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling React a complete framework',
                wrong: 'Expecting React core to ship routing, global store conventions, form validation, and HTTP caching out of the box.',
                right: 'Use React as the UI runtime and pair it with chosen libraries (or a React framework like Next.js / React Router) for routing and data loading.',
                why: 'Conflating React with a specific framework leads to confusion about which features belong to React itself (state, context, transitions, hooks) versus third-party tooling.',
              },
              {
                title: 'Mixing manual DOM mutation with React rendering',
                wrong: `document.querySelector('#badge')!.textContent = '0'`,
                right: `setUnread(0)`,
                why: 'If you mutate a DOM node React owns, React will not know about the change and will silently overwrite or clash with it on the next render.',
              },
              {
                title: 'Assuming a render is a DOM update',
                wrong: 'Calling a component function yourself to "refresh" it, or expecting a setter to change the current local variable immediately.',
                right: 'Let React call components; model the change with state and read the new value in the next render.',
                why: 'A component invocation calculates a description for one render. React owns component identity, update queues, and commit timing; a direct function call bypasses that lifecycle and cannot update the mounted tree.',
              },
              {
                title: 'Treating React as a performance guarantee',
                wrong: 'Choosing React because every React page is automatically faster than a small vanilla implementation.',
                right: 'Choose based on interaction complexity, team needs, rendering requirements, and measured performance.',
                why: 'React adds runtime and build costs and has work of its own. Its value is a predictable model for composing and updating complex UI; browser output still needs profiling and optimization when measurements show a problem.',
              },
            ],
            bestPractices: [
              'Model the smallest meaningful source of truth, then derive counts, labels, and filtered views during render when the calculation is inexpensive.',
              'Keep rendering pure. Put user-driven changes in event handlers, external synchronization in effects, and DOM operations behind refs when an imperative browser API requires them.',
              'Use component boundaries to clarify ownership and reuse, not to split every line into a component. A component should have a meaningful responsibility or API.',
              'Keep state near the components that coordinate it. Lift it only when multiple parts of the interface need the same value, and pass callbacks to represent permitted changes.',
              'Choose a React framework or ecosystem library deliberately for routing, server rendering, data loading, forms, and caching; those are not automatically provided by React core.',
              'Use semantic HTML and native controls before recreating browser behavior with custom elements. React event handlers do not replace keyboard access, labels, focus behavior, or form semantics.',
              'Measure performance in a representative production build. Use memoization only when profiling identifies avoidable work or when stable identity is needed for a specific API contract.',
              'Treat renderer and reconciler internals as explanatory models rather than APIs. Build against documented behavior, not Fiber fields, console object shapes, or scheduler assumptions.',
            ],
            realWorld: [
              'A project management workspace can show the same task in a board card, a details panel, and a progress summary. A normalized task record acts as the source of truth, and each component derives the view it needs after an update.',
              'An e-commerce checkout uses state for the selected delivery option and derives totals, validation messages, and button availability from cart and address data. This prevents separate display flags from drifting away from the actual checkout inputs.',
              'A collaborative editor combines local UI state (open menus, selected tool) with remote document state. React renders the current snapshot while a data synchronization layer handles network ordering and conflict resolution; React itself does not provide collaboration semantics.',
              'A design system packages accessible buttons, dialogs, and form controls as components with explicit props. Teams gain consistent behavior while application code remains responsible for domain decisions such as permissions and loading states.',
              'A content site can use a React framework to render useful HTML on the server and hydrate interactive portions in the browser. Rendering location and caching are architectural choices made by the framework and deployment setup, not by a component alone.',
            ],
            performance:
              'A React update includes scheduling, rendering component functions, reconciliation, and a commit through the renderer. A small state update may cause React to evaluate a subtree even when only one text node changes; reconciliation is efficient in common cases but is not free and does not guarantee a globally minimal mutation set. Large lists, expensive calculations, unstable keys, and broad context values can create measurable costs. Start with correct state ownership and stable item identity, then profile production-like interactions before adding memoization or virtualization. Also account for startup cost: a static page may be better served without a client React bundle, while server rendering can improve initial HTML availability but still needs hydration and a suitable data strategy.',
            whenToUse: {
              use: [
                'Interfaces with rich client-side state, filters, forms, and live updates.',
                'Products built by teams who benefit from reusable, self-contained components.',
                'Apps that need to share UI logic or mental models across web and native platforms.',
              ],
              avoid: [
                'Static HTML pages with zero interactivity where plain HTML and CSS ship zero JavaScript.',
                'Tiny single-widget embeds where pulling in a full runtime adds unnecessary bundle weight.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What does "declarative UI" mean in React?',
                a: 'You describe the desired output for a given state rather than writing imperative instructions to transition from one DOM state to another. React computes and applies the difference between renders.',
              },
              {
                q: 'Is React a library or a framework?',
                a: 'React itself is a UI library focused on rendering components and managing state updates. It becomes framework-like when paired with meta-frameworks such as Next.js, React Router, or TanStack Start.',
              },
              {
                q: 'What happens after a state setter is called?',
                a: 'The setter queues an update for its component. React schedules render work, evaluates components using the next state snapshot, reconciles the resulting element tree, and commits host changes through the renderer. The variable in the currently executing render remains unchanged.',
              },
              {
                q: 'What are React elements, and how do they differ from DOM nodes?',
                a: 'A React element is an immutable description of a desired UI node, commonly created with JSX. It is not a mounted instance or a browser node. The renderer interprets the description and manages DOM nodes during commit.',
              },
              {
                q: 'Does React always update only the minimum possible number of DOM nodes?',
                a: 'No. React reconciles trees using practical heuristics based on element type, position, and keys, then commits the host changes it determines. It provides an efficient and consistent update model, not a guarantee of globally minimal operations. Profiling remains important.',
              },
              {
                q: 'Why should rendering be pure if React already calls components for us?',
                a: 'Pure rendering means the same props and state produce the same UI description without externally visible side effects. React may repeat or abandon render work, especially in development checks and concurrent features. Subscriptions and mutations belong in event handlers, effects, or dedicated external systems so abandoned renders cannot leak behavior.',
              },
            ],
            insights: [
              'React shifts bugs from "forgot to update DOM node X when Y changed" to "did I model my state cleanly?"—a far easier class of problem to reason about.',
              'Because React elements are ordinary JavaScript values, you can store them in variables, pass them as props, return them conditionally, and compose them like any other data.',
              'React 19 keeps the same fundamental model introduced years ago while adding built-in async primitives (Actions, transitions, use) without changing how you write components.',
              'The phrase "Virtual DOM" is a teaching shorthand, not the most useful architectural contract. Thinking in terms of element descriptions, reconciliation, and renderer commits is more precise and avoids implying React serializes HTML or always diffs two complete trees in a simplistic way.',
              'Component reuse does not mean sharing every piece of state. A component can share rendering logic while each mounted instance has independent state; state identity is associated with a component’s position and key in the rendered tree.',
              'React makes UI transitions easier to audit when the state model is clear, but it does not remove domain complexity. Server cache invalidation, optimistic concurrency, authorization, and data consistency require explicit design beyond rendering.',
            ],
            practiceScenarios: [
              {
                title: 'Choose the boundary for a live shipment tracker',
                challenge:
                  'A mostly server-rendered order page has a tracking panel that refreshes when new carrier events arrive. The panel shows a current status, a timestamp, and a timeline. The rest of the page rarely changes.',
                prompt:
                  'Would you render the entire route with a client-side React app, keep the page as HTML with a small script, or mount React only for the tracker? Identify which values are state and what should update when a carrier event arrives.',
                solution:
                  'All three approaches can work. A reasonable starting design keeps the route’s durable content server-rendered and gives the tracker an explicit boundary. If it has several coordinated views, interactive filtering, or shared design-system components, a React island can own a carrier-event snapshot and derive the status, timestamp, and timeline from that one value. If the tracker is a single simple disclosure or text replacement, a small native/vanilla enhancement may be easier to operate.',
                tradeoffs: [
                  'Do not store status, latest timestamp, and a separately updated timeline count if they can be derived from the same event data; duplicated values create synchronization paths.',
                  'Decide who owns polling or streaming and how stale or failed requests appear. React renders the resulting state but does not define transport, retries, or event ordering.',
                  'A React island preserves an existing page architecture but introduces a client bundle and a mount boundary. A full React route may make sense if the route is one part of a larger app shell.',
                  'Whichever approach you choose, use semantic headings and a restrained live region so frequent carrier updates do not overwhelm assistive technology.',
                ],
              },
            ],
          },
          docs: [
            { label: 'React Quick Start', url: 'https://react.dev/learn' },
            { label: 'Thinking in React', url: 'https://react.dev/learn/thinking-in-react' },
          ],
        },
        {
          id: 'why-react',
          title: 'Why React Exists',
          level: 'Beginner',
          readTime: '13 min',
          summary:
            'Explore the exact engineering problems—state synchronization, UI coupling, and team scalability—that motivated React.',
          prerequisites: ['what-is-react'],
          related: ['react-vs-vanilla-js', 'component-composition'],
          quick: {
            explanation:
              'Before React, web apps commonly used two-way data binding or manual jQuery-style DOM updates. Both approaches broke down as screens grew complex because changes could cascade unpredictably from anywhere.',
            whatItMeans:
              'React replaced cascading mutations with one-way data flow: data flows down through props, events flow up through callbacks, and UI is always freshly derived from the current state.',
            whyItExists:
              'When an app has dozens of counters, filters, modals, and permissions that interact, you need a deterministic rule for how state changes become pixels. One-way data flow makes bugs traceable.',
            whereUsed:
              'Any interface where multiple views read or edit overlapping data—notifications, shopping carts, collaborative documents, and multi-step forms.',
            example: {
              title: 'One-way data flow between parent and child',
              language: 'tsx',
              code: `import { useState } from 'react'

function FilterBar({ query, onChange }: { query: string; onChange: (v: string) => void }) {
  return (
    <input
      value={query}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Filter lessons..."
    />
  )
}

export function LessonSearch() {
  const [query, setQuery] = useState('')
  const results = ['JSX', 'Props', 'State'].filter((item) =>
    item.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <>
      <FilterBar query={query} onChange={setQuery} />
      <p>{results.length} matching</p>
    </>
  )
}`,
              explanation:
                'LessonSearch owns query, passes it down to FilterBar, and derives results on the fly—both the input and the count can never fall out of sync.',
            },
          },
          deep: {
            overview: [
              'React became compelling as web interfaces shifted from documents with a few scripts toward applications with many interacting states. Consider an inbox: marking a message read can affect the row style, unread count, navigation badge, and perhaps the page title. An imperative implementation needs a reliable path that updates every dependent view and needs to undo or replace that work when the user changes direction. As features accumulate, bugs often come from a view that was forgotten, not from the individual DOM operation being difficult.',
              'Different frameworks have proposed different solutions to synchronization. Two-way bindings can make input and model updates convenient, while event-driven systems can decouple producers and consumers. Those approaches are not inherently wrong, but they create more possible paths through which data can change. When a value can be updated from several views, the team needs clear answers to who owns it, who may change it, and which derived views should respond. React makes one-way flow the default convention: an owner passes values down as props, and children communicate intent through callbacks.',
              'React’s central simplification is to define the UI for a state, then ask React to reconcile that description with the previous one. Application code does not manually implement every screen-to-screen transition. A component can render a selected tab, disabled button, count, or empty state from current data. This does not mean the browser rebuilds the whole page after each event, nor that React guarantees the fewest possible DOM operations. React evaluates component code and uses reconciliation heuristics to decide what host updates to commit.',
              'The approach changes the main debugging question from "which DOM nodes did this handler forget?" to "where is this value owned, and what UI should that value produce?" That question can be followed through props, state, and component boundaries. It also puts more importance on modeling state well: duplicate state can still drift, asynchronous data can still arrive out of order, and a poorly chosen owner can make updates difficult to trace. React supplies a rendering discipline; the application still supplies domain rules.',
              'React also changed how teams organize UI code. A cohesive component can keep its rendering logic, event wiring, and local state near one another, while larger features can be grouped around product behavior. Colocation is a tool rather than a mandate to place every concern in one file. A component library, feature module, server data layer, and CSS system may all have different boundaries. The useful principle is to make dependencies and ownership visible so a developer can understand how a change travels through the interface.',
            ],
            internals: [
              'A React event handler usually expresses an action by scheduling an update to the state owner. React then renders components with the next state snapshot. During reconciliation it compares element descriptions using component and host types, positions, and keys. If an element can retain its identity, React can preserve its state and update its props; if its type or key changes, React may unmount the old instance and mount another. The renderer commits resulting host changes after render work is ready.',
              'Props establish a data path, but JavaScript does not make the props object magically immutable at runtime. React’s component contract treats props as read-only, and TypeScript can make accidental mutation harder to express. A child that needs a change calls a callback supplied by the owner; the owner decides how to update state. This preserves a traceable direction for changes while allowing the child to remain reusable. Context and external stores offer other access patterns, but they also have explicit ownership and subscription semantics.',
              'Rendering a component again is not equivalent to rebuilding all of its DOM. React may call a component function to obtain a new description, then reuse existing nodes when reconciliation finds matching identity. Conversely, a render does not guarantee a commit: work may be skipped, retried, or superseded. This is why render functions need to be pure and why measurements should distinguish component render time from browser layout, painting, and network costs.',
              'Colocation is primarily a maintainability idea, not a rule about folder structure. A form field can own its label, validation display, and event handlers because those concerns change together. A domain service or shared design token may belong elsewhere because many features depend on it. A good boundary reduces the number of places a developer must inspect for one behavior without hiding important dependencies behind global mutation.',
              'One-way flow also does not mean data can only move down the tree. Events, callbacks, state libraries, URL parameters, server responses, and external stores can all carry information. The key is that updates enter through defined interfaces and React receives a new snapshot to render. Teams can then inspect a state transition and ask which owner processed it and which subscribed views should reflect it.',
            ],
            examples: [
              {
                title: 'Replacing manual sync with derived state',
                language: 'tsx',
                code: `interface CartItem {
  id: string
  price: number
  qty: number
}

export function CartSummary({ items }: { items: CartItem[] }) {
  // Derived directly during render—never stored as duplicate state
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0)

  return (
    <footer>
      <span>{totalCount} items</span>
      <strong>\${subtotal.toFixed(2)}</strong>
    </footer>
  )
}`,
                explanation:
                  'Computing totals directly from items guarantees the summary always matches the cart contents.',
                walkthrough: [
                  'There is no separate totalCount or subtotal state that could drift out of date.',
                  'Adding, removing, or changing item quantities automatically updates both figures in one render.',
                  'Zero event subscriptions or manual recalculation hooks are required.',
                ],
              },
              {
                title: 'Isolating change inside a reusable component',
                language: 'tsx',
                code: `interface ConfirmButtonProps {
  label: string
  onConfirm: () => void
}

export function ConfirmButton({ label, onConfirm }: ConfirmButtonProps) {
  return (
    <button type="button" className="btn-danger" onClick={onConfirm}>
      {label}
    </button>
  )
}`,
                explanation:
                  'Markup, visual semantics, and click wiring live together so teams can update button behavior in one place.',
                walkthrough: [
                  'Callers only specify what the button says and what happens when confirmed.',
                  'Setting type="button" once prevents accidental form submissions across the entire app.',
                  'Styling or accessibility upgrades propagate automatically wherever ConfirmButton is used.',
                ],
              },
              {
                title: 'Keep a filter, count, and empty state in sync',
                language: 'tsx',
                code: `import { useState } from 'react'

type Ticket = { id: string; title: string; status: 'open' | 'closed' }

const tickets: Ticket[] = [
  { id: 't-1', title: 'Search times out', status: 'open' },
  { id: 't-2', title: 'Update profile photo', status: 'closed' },
]

export function OpenTicketList() {
  const [query, setQuery] = useState('')
  const openTickets = tickets.filter((ticket) =>
    ticket.status === 'open' && ticket.title.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <section>
      <label>
        Search open tickets
        <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <p>{openTickets.length} results</p>
      {openTickets.length === 0 ? (
        <p>No open tickets match this search.</p>
      ) : (
        <ul>{openTickets.map((ticket) => <li key={ticket.id}>{ticket.title}</li>)}</ul>
      )}
    </section>
  )
}`,
                explanation:
                  'The query is the only changing UI state. The result list, count, and empty message are derived from it, so each render produces a consistent set of views.',
                walkthrough: [
                  'The ticket collection is the source data; status is part of each ticket rather than a separate DOM class.',
                  'The event handler updates query through its state owner. The controlled input then reflects that snapshot.',
                  'Filtering runs from query and ticket data, so the count and empty state cannot lag behind a separately maintained result count.',
                  'Stable ticket ids let React preserve list item identity if the data later changes order.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Storing derived values in separate state',
                wrong: `const [items, setItems] = useState([])\nconst [count, setCount] = useState(0)`,
                right: `const [items, setItems] = useState([])\nconst count = items.length`,
                why: 'Duplicating state recreates the exact synchronization bugs React was invented to eliminate.',
              },
              {
                title: 'Splitting code strictly by file type instead of feature',
                wrong: 'Putting every template in /templates, all logic in /controllers, and all event binding in /events.',
                right: 'Co-locating related components, hooks, and helpers inside feature folders.',
                why: 'UI markup and the logic that drives it change together; keeping them apart slows down refactoring and obscures data dependencies.',
              },
              {
                title: 'Assuming one-way flow removes all coordination',
                wrong: 'Keeping a local copy in every child and assuming the values will stay synchronized automatically.',
                right: 'Choose an owner for shared data and pass the current value plus an intentional update callback to consumers.',
                why: 'React makes a data path explicit, but duplicate state and external sources can still disagree. One-way flow is a discipline for tracing updates, not an automatic global consistency system.',
              },
            ],
            bestPractices: [
              'Identify one owner for shared data and derive display values such as totals, counts, and filtered arrays when practical.',
              'Lift state to the closest common owner that needs to coordinate it, then keep unrelated state local.',
              'Organize files around meaningful features and responsibilities instead of imposing one folder per file type.',
              'Prefer explicit props and callbacks when they make a dependency clear; use context or an external store when the scale or access pattern justifies it.',
              'Keep domain rules near the data transition that enforces them, rather than spreading copies of those rules across event handlers.',
              'Use stable entity identifiers and immutable updates so React can reason about item identity and changed references.',
              'Keep components cohesive: move reusable behavior into a component or custom hook when it represents a real shared concept.',
              'Debug stale UI by tracing the rendered value back to its owner, then following the user intent or network result that should change it.',
            ],
            realWorld: [
              'Dashboards where filtering a table must simultaneously update summary KPIs, chart series, and URL query strings.',
              'Multi-pane editors where renaming a document updates the sidebar tree, header breadcrumb, and browser tab title together.',
              'Large engineering organizations where dozens of squads ship independent components into the same shell application.',
              'An account settings screen can show a saved profile summary beside editable fields. A single form state owner can control validation and submission, while the summary derives from the current values.',
              'A support dashboard can filter an incident queue and update a result count, chart, and empty state from the same filter and incident data instead of issuing separate DOM patches.',
            ],
            performance:
              'The declarative model trades some runtime work for simpler update logic. An update can involve event processing, state queue work, component execution, reconciliation, and renderer commits; browser style calculation, layout, and painting may add further cost. React does not reserve all expensive work for a guaranteed minimal set of changed DOM nodes, and calculating derived data can itself be expensive. Keep derivations straightforward, use stable keys and appropriate state boundaries, then profile the interaction that feels slow. Avoid premature memoization: it adds comparison and complexity, and only helps when it prevents work that costs more than the memoization. For very large collections, pagination or virtualization may matter more than component-level micro-optimizations.',
            whenToUse: {
              use: [
                'Apps where state synchronization bugs currently slow down feature development.',
                'Products requiring consistent, composable UI building blocks across multiple views.',
              ],
              avoid: [
                'Simple document-centric pages where content rarely changes after initial load.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does React reduce state synchronization bugs?',
                a: 'By rendering UI declaratively from a single source of truth with unidirectional data flow. Instead of writing separate update logic for every transition between states, you write one function mapping current state to UI.',
              },
              {
                q: 'Why does React encourage colocation of markup and JavaScript logic?',
                a: 'Because rendering logic and event handling are inherently coupled for any given UI widget. Keeping them together makes each component cohesive, reusable, and easier to delete or refactor.',
              },
              {
                q: 'How do you decide where shared state belongs?',
                a: 'Place it at the closest owner that coordinates all components needing it. If it belongs in the URL, a server cache, or an external store, use that source intentionally. Avoid lifting unrelated state to the root because broad ownership can obscure dependencies.',
              },
              {
                q: 'Why is derived state a common source of bugs?',
                a: 'A derived value stored separately must be updated whenever its inputs change, creating a second synchronization path. If the derivation is inexpensive, calculate it from the current source data during render; memoize only when measurement or referential identity requires it.',
              },
              {
                q: 'Does React enforce immutable props at runtime?',
                a: 'No. Read-only props are a component contract and can be expressed in TypeScript types, but JavaScript does not automatically freeze the object. Mutating props or state still violates React’s model and can cause missed or inconsistent updates.',
              },
              {
                q: 'How does one-way data flow help diagnose a stale view?',
                a: 'Start at the view and trace the prop or state that determines it to its owner. Then inspect the event or data update that should change that value. This narrows the problem to ownership, the update transition, or an omitted dependency instead of searching for arbitrary DOM mutations.',
              },
              {
                q: 'Does React render the entire application after every event?',
                a: 'No. React schedules updates for affected roots and evaluates components according to the update and tree structure. Components can run again while their matching DOM nodes are reused. Reconciliation and commit are separate, so a component render does not imply a full browser page replacement.',
              },
              {
                q: 'What problem does lifting state up solve, and what tradeoff does it introduce?',
                a: 'Lifting state to the closest common owner lets sibling views stay consistent because they read the same value and send changes to the same owner. Lifting it too high can make ownership less clear and increase the number of descendants that receive changing props, so state should live as close as practical to the components coordinating it.',
              },
            ],
            insights: [
              'The hardest part of React is rarely the syntax—it is designing a minimal, normalized state shape.',
              'One-way data flow makes debugging linear: if the screen looks wrong, trace the props upward until you find the owner producing the wrong value.',
              'Deleting a React component removes its markup, state, and event handlers together, avoiding orphaned listeners.',
              'A state owner is an architectural choice. The closest common ancestor is a useful default, but URL state, server cache, and cross-cutting client state may have owners outside a local component subtree.',
              'React reduces manual synchronization work; it does not eliminate synchronization in the whole system. Network requests, caches, browser storage, and collaborative data still need explicit consistency policies.',
            ],
            practiceScenarios: [
              {
                title: 'Decide where a shared search filter belongs',
                challenge:
                  'A support page has a search field, a result list, a total count, and an export button. The list and count need the current query. Export should use that same query, while a separate account menu does not depend on it.',
                prompt:
                  'Which component should own the query? Should the count or export data be separate state? How would you keep the account menu from re-rendering for unrelated search changes?',
                solution:
                  'Place query state in the closest shared owner that coordinates the search field, result list, count, and export action. Derive the visible results and count from the source data and query. The export handler can read the same query and data to build its request. Keep the account menu outside the changing subtree or behind an appropriate component boundary if profiling shows the query update causes costly work; do not lift the query to the app root without a reason.',
                tradeoffs: [
                  'If the query should be shareable or restored by browser navigation, URL search parameters may be the appropriate durable owner.',
                  'A memoized child is useful only when the props remain stable and avoiding its work matters; splitting components around genuine responsibilities is often the clearer first step.',
                  'For a remote search, the input query and server results are related but distinct. Model loading, stale results, errors, and request cancellation explicitly rather than pretending results are synchronously derived.',
                ],
              },
            ],
          },
          docs: [
            { label: 'Thinking in React', url: 'https://react.dev/learn/thinking-in-react' },
            { label: 'Sharing State Between Components', url: 'https://react.dev/learn/sharing-state-between-components' },
          ],
        },
        {
          id: 'react-vs-vanilla-js',
          title: 'React vs Vanilla JavaScript',
          level: 'Beginner',
          readTime: '12 min',
          summary:
            'Compare imperative DOM scripting side by side with React components to see the real tradeoffs in code clarity, bundle size, and maintainability.',
          prerequisites: ['what-is-react', 'why-react'],
          related: ['react-use-cases', 'jsx-syntax'],
          quick: {
            explanation:
              'Vanilla JavaScript talks directly to the browser DOM with APIs like createElement, classList, and addEventListener. React sits on top as an abstraction that lets you describe the desired DOM tree declaratively.',
            whatItMeans:
              'In vanilla JS you write the exact steps to mutate the page for every event. In React you update state and let the library reconcile the page.',
            whyItExists:
              'Comparing both side by side proves React is not magic—it solves specific scaling pain points at the cost of a small runtime and build step.',
            whereUsed:
              'Architectural decisions when starting a new web project, embedding widgets inside legacy pages, or migrating imperative jQuery codebases.',
            example: {
              title: 'Toggle button in Vanilla JS vs React',
              language: 'tsx',
              code: `// Vanilla JS (imperative)
let liked = false
const btn = document.createElement('button')
btn.textContent = 'Like'
btn.addEventListener('click', () => {
  liked = !liked
  btn.textContent = liked ? 'Liked' : 'Like'
  btn.setAttribute('aria-pressed', String(liked))
})

// React (declarative)
function LikeButton() {
  const [liked, setLiked] = useState(false)
  return (
    <button aria-pressed={liked} onClick={() => setLiked((v) => !v)}>
      {liked ? 'Liked' : 'Like'}
    </button>
  )
}`,
              explanation:
                'For a single button both are short. Notice how React expresses the relationship between liked, text, and aria-pressed in one place.',
            },
          },
          deep: {
            overview: [
              'Vanilla JavaScript means using the language and browser APIs directly without a UI framework. A small enhancement can be a single event listener that toggles a class, and the page can ship without a client-side component runtime or framework build pipeline. Direct DOM code is not inherently unmaintainable: for a small isolated behavior, a few explicit operations are easy to understand and keep fast. Knowing DOM APIs remains valuable in React because React components ultimately interact with browser capabilities through a renderer, refs, and event handlers.',
              'The tradeoff changes when one action affects many parts of an interface. A task may alter a list row, a result count, a toolbar action, and an empty state. Imperative code can handle that correctly, but the application must decide where state lives and keep every DOM representation in sync. React gives the team a reusable rule: represent the data, describe the UI from that data, and update the data in response to events. This shifts code from manual synchronization toward rendering logic, but introduces React concepts, runtime code, and tooling.',
              'The cost is project-specific, not a fixed bundle number. React and react-dom add download, parse, and execution work; the shipped amount depends on versions, production bundling, code splitting, and what else the application uses. A React app also needs a build or framework setup for JSX and modern module handling. In return, teams get component composition, state-driven rendering, ecosystem integrations, and a common model for complex client-side interactions. For static content, server-rendered HTML with a small vanilla enhancement may be simpler and faster.',
              'Security and accessibility need explicit treatment in either approach. React escapes string children when rendering text, reducing a common risk from inserting user text as HTML, but it does not make all inputs safe: dangerouslySetInnerHTML, unsafe URL handling, server security, and authorization still require care. Vanilla code can safely display untrusted text with textContent and can become vulnerable when it sends data to innerHTML. Both approaches should use semantic controls, labels, keyboard behavior, and focus management rather than relying on framework choice to supply them.',
              'This is an architectural choice that can be revisited. React can be mounted into an isolated element on a server-rendered or legacy page, while a React application can also contain imperative integrations for maps, charts, editors, or media. The important boundary is ownership: one system should clearly own a DOM subtree at a time. A gradual migration can preserve existing routes and replace one feature at a time, provided the integration boundary and data flow are explicit.',
            ],
            internals: [
              'In a vanilla implementation, the developer chooses exactly which DOM nodes to read or mutate and when to add or remove listeners. React instead evaluates components into element descriptions, reconciles those descriptions with the prior tree, and commits host updates through react-dom. Both paths eventually use browser capabilities; React adds a managed component identity and update lifecycle so application code can express a new state rather than manually patch each dependent node.',
              'React’s event system exposes familiar event handlers such as onClick and onChange, but its internal event implementation is not a reason to select React by itself. Exact event delegation details have changed over time and are renderer implementation details. Likewise, React cleans up work associated with a component when it unmounts only when that work is managed through React mechanisms such as effect cleanup. A listener manually attached to window or an external library still needs explicit cleanup.',
              'React text children are rendered as text rather than interpreted as markup, which is safer than concatenating untrusted values into innerHTML. That protection has a boundary: trusted HTML injection, unsafe navigation URLs, backend authorization, and other security concerns are not solved by JSX. In vanilla JavaScript, textContent is the corresponding safe choice for plain user-provided text; use an HTML sanitizer and a carefully reviewed policy if the product truly requires rendering HTML.',
              'The UI library decision is separate from the rendering and delivery decision. React can render client-side, be paired with server rendering or static generation, or mount only selected islands in a larger document. Each choice changes when HTML becomes visible, when JavaScript is downloaded, how hydration works, and what the server must do. Compare the complete user journey rather than comparing only event-handler code.',
            ],
            examples: [
              {
                title: 'Imperative todo insertion with XSS and sync risks',
                language: 'js',
                code: `const form = document.querySelector('#todo-form')
const input = document.querySelector('#todo-input')
const list = document.querySelector('#todo-list')
const count = document.querySelector('#todo-count')
const items = []

if (!(form instanceof HTMLFormElement) ||
    !(input instanceof HTMLInputElement) || !list || !count) {
  throw new Error('Todo form elements are missing')
}

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text) return
  items.push(text)

  const li = document.createElement('li')
  li.textContent = text
  list.appendChild(li)
  count.textContent = items.length + ' tasks'
  input.value = ''
})`,
                explanation:
                  'Notice how deleting, filtering, or checking off an item would require querying back into the DOM and updating list and count separately.',
                walkthrough: [
                  'Every feature manually looks up DOM nodes by ID and assumes those selectors stay valid.',
                  'State lives in two places: the items array and the rendered <li> nodes.',
                  'Adding a delete button requires wiring a new listener and remembering to keep count in sync.',
                ],
              },
              {
                title: 'Declarative todo list in React',
                language: 'tsx',
                code: `import { useState } from 'react'

export function TodoApp() {
  const [items, setItems] = useState<string[]>([])
  const [draft, setDraft] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setItems((prev) => [...prev, text])
    setDraft('')
  }

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <p>{items.length} tasks</p>
      <ul>
        {items.map((text, index) => (
          <li key={index}>{text}</li>
        ))}
      </ul>
    </section>
  )
}`,
                explanation:
                  'Adding, deleting, or filtering later only needs to update the items array; the rendered list and count update automatically.',
                walkthrough: [
                  'draft and items are the entire source of truth for the view.',
                  'JSX handles element creation and escapes text automatically.',
                  'The count paragraph reads items.length directly, so it cannot drift from the list.',
                ],
              },
              {
                title: 'Safe vanilla enhancement for a static disclosure',
                language: 'html',
                code: `<details>
  <summary>Shipping details</summary>
  <p>Orders usually ship within two business days.</p>
</details>

<label for="tracking-number">Tracking number</label>
<input id="tracking-number" />
<button id="lookup" type="button">Look up</button>
<output id="result" aria-live="polite"></output>

<script type="module">
  const input = document.querySelector('#tracking-number')
  const result = document.querySelector('#result')
  document.querySelector('#lookup').addEventListener('click', () => {
    result.textContent = input.value.trim()
      ? 'Tracking request queued'
      : 'Enter a tracking number first'
  })
</script>`,
                explanation:
                  'Native HTML handles the disclosure without JavaScript. A short vanilla module is enough for the isolated lookup response, so a React runtime would not add useful structure here.',
                walkthrough: [
                  'The details/summary elements provide disclosure behavior with browser keyboard and accessibility semantics built in.',
                  'The label is explicitly associated with its input, and the output announces dynamic feedback to assistive technology.',
                  'The script owns only the output behavior and uses textContent, so the entered value is never parsed as HTML.',
                  'If this feature later grows into a multi-step flow with shared state and several views, its complexity may justify a component framework.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using innerHTML with untrusted data in vanilla JS',
                wrong: `li.innerHTML = '<span>' + userInput + '</span>'`,
                right: `span.textContent = userInput // or {userInput} in React`,
                why: 'innerHTML executes injected scripts if userInput contains HTML tags. Both textContent and standard React text children escape content safely.',
              },
              {
                title: 'Reaching for React for a tiny progressive enhancement',
                wrong: 'Bundling React + ReactDOM just to toggle a single mobile hamburger menu on a static blog.',
                right: 'Using a 10-line vanilla JS module or the native HTML <details> / popover API.',
                why: 'Shipping tens of kilobytes of runtime to replace one event listener hurts page load performance with zero maintainability upside.',
              },
              {
                title: 'Assuming React automatically secures every output',
                wrong: 'Treating dangerouslySetInnerHTML or an untrusted URL as safe because the code is JSX.',
                right: 'Render plain values as text, validate navigation targets, and sanitize reviewed HTML before intentionally injecting it.',
                why: 'React escapes ordinary string children, but explicitly injected markup and unsafe URL schemes cross that protection boundary. Framework choice does not replace context-aware output handling.',
              },
              {
                title: 'Letting React and an imperative widget own the same DOM subtree',
                wrong: 'Render chart children with React, then let a chart library clear and replace those same children whenever data changes.',
                right: 'Give React a stable host element and let the chart library own its internal subtree, with updates crossing a documented ref/effect boundary.',
                why: 'Both renderers believe they control the same nodes. A later React commit can overwrite library changes, while the library can remove nodes React expects to reconcile.',
              },
            ],
            bestPractices: [
              'Choose the simplest tool that handles the complexity of your state and team size.',
              'Keep solid vanilla DOM fundamentals (events, focus, IntersectionObserver, History API)—you will still use them inside React effects and refs.',
              'When migrating legacy vanilla JS to React, mount React on an isolated root element and migrate feature by feature rather than rewriting everything at once.',
              'Compare production bundle and startup behavior with the actual build, including code splitting and hydration where applicable; do not rely on a fixed React size estimate.',
              'Give one renderer clear ownership of each subtree. Avoid having React and imperative code independently replace or mutate the same nodes.',
              'Prefer native HTML capabilities for small behaviors when they meet product requirements; browser semantics can reduce JavaScript and improve keyboard support.',
              'Use textContent for untrusted strings in vanilla code and understand the limits of React’s text escaping when rendering URLs or intentional HTML.',
              'Evaluate the whole lifecycle: maintenance, team familiarity, accessibility, SEO, startup, data loading, and future feature scope all matter alongside initial code size.',
            ],
            realWorld: [
              'Static marketing pages often stay vanilla HTML/CSS with tiny vanilla scripts for navigation toggles and accordions.',
              'Complex web apps such as checkout flows, analytics explorers, and kanban boards often benefit from React or a similar component library when their state and reusable UI patterns justify the runtime and tooling.',
              'Browser extensions and embedded widgets weigh bundle size carefully: a small library or vanilla JavaScript can fit an ultra-lightweight overlay, while React makes sense when the host already ships React or the widget shares an existing component system.',
              'A legacy server-rendered product can keep most pages as HTML and mount React for a multi-step configurator that shares state across a selection panel, price summary, and validation messages.',
            ],
            performance:
              'A short vanilla enhancement usually has lower startup cost because it avoids framework code, but performance depends on what the page does and when its JavaScript runs. Direct DOM code can also trigger repeated style/layout work if reads and writes are interleaved. React batches many state updates and coordinates host changes, but component execution, reconciliation, JavaScript download, and hydration have costs. For a complex app, optimizing the architecture and expensive data work matters more than assuming one framework is universally faster. Measure bundle size, interaction latency, rendering, and layout in production-like conditions, including on lower-powered devices.',
            whenToUse: {
              use: [
                'Multi-state UIs with dynamic lists, conditional panels, and cross-component data sharing.',
                'Codebases where multiple developers need a strict, predictable component contract.',
              ],
              avoid: [
                'Minimal interactive enhancements on otherwise static server-rendered HTML pages.',
                'Zero-build scripts where maintaining a bundler is disproportionate overhead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the main tradeoffs of React compared to vanilla JavaScript?',
                a: 'React adds a runtime, build/tooling choices, and an abstraction over the DOM. In return, it provides a component model, state-driven rendering, and a shared way to compose complex interfaces. The exact bundle cost depends on the app and build; React does not guarantee fewer bugs, so compare the total maintenance and user-performance costs for the specific product.',
              },
              {
                q: 'Can React coexist with vanilla JavaScript on the same page?',
                a: 'Yes. createRoot attaches React to any DOM node, so you can incrementally embed React islands inside an existing server-rendered or vanilla JS site without rewriting the entire page.',
              },
              {
                q: 'When would you choose vanilla JavaScript over React?',
                a: 'For a small isolated interaction on mostly static content, where the state is local, DOM updates are straightforward, and a framework runtime or build pipeline would add more cost than structure. I would revisit the decision if the feature grows into several coordinated views or a shared component system.',
              },
              {
                q: 'What does React add beyond writing DOM operations directly?',
                a: 'React provides component identity, state-driven render descriptions, reconciliation, and a consistent composition model. It lets feature code express the desired UI for a snapshot rather than manually coordinate every dependent node. Those benefits come with runtime and tooling costs.',
              },
              {
                q: 'Does JSX prevent cross-site scripting?',
                a: 'Ordinary string children are rendered as text, which avoids interpreting those strings as HTML. That is not a complete security guarantee: dangerouslySetInnerHTML, URL handling, backend validation, and authorization require separate review.',
              },
            ],
            insights: [
              'React is not a replacement for knowing JavaScript or the DOM—every hard bug eventually touches closures, promises, event bubbling, or browser layout.',
              'If your vanilla JS code starts inventing helper functions that wipe innerHTML and rebuild a subtree whenever data changes, you have started reinventing React without reconciliation or state preservation.',
              'Even inside React apps, native HTML elements (<dialog>, <details>, <form>) often replace dozens of lines of JavaScript.',
              'A framework is most valuable when its conventions eliminate repeated coordination work. If an interaction fits in one browser primitive and one local handler, introducing a component runtime may make the system harder to operate.',
              'Mixing approaches is normal, but DOM ownership must be clear. A React ref can connect a component to an imperative editor or map while the third-party engine owns its internal subtree.',
            ],
            practiceScenarios: [
              {
                title: 'Choose an implementation for a multi-step booking form',
                challenge:
                  'A booking page has three steps. Travelers select dates and passengers, the price summary updates in two places, validation depends on earlier answers, and users can navigate backward without losing their inputs. The public marketing pages are otherwise static.',
                prompt:
                  'Would you implement the full site with vanilla JavaScript, add React to the booking feature, or use a React application for everything? How would you define the DOM ownership boundary and decide if the runtime cost is justified?',
                solution:
                  'A reasonable option is to keep static marketing content in its current delivery system and use React for the booking flow, where state spans multiple steps and several coordinated views. The feature can be an isolated React root or a route in an existing React app. A vanilla implementation is also possible, but it must deliberately own the form state and synchronize validation, price, navigation, and persistence. The choice should account for existing tooling, accessibility, team skill, and measured bundle impact.',
                tradeoffs: [
                  'If the booking flow is already part of a React shell, composing the route into its existing root avoids loading a second copy or creating unnecessary roots.',
                  'An isolated widget can support gradual adoption, but the host and widget need a clear boundary for form submission, URL state, navigation, and cleanup.',
                  'Native form elements and browser validation can reduce custom code in either approach; application-specific cross-step rules still need explicit modeling.',
                  'Measure route-level JavaScript and startup latency on target devices before claiming the React cost is acceptable or unacceptable.',
                ],
              },
            ],
          },
          docs: [
            { label: 'Adding React to an Existing Project', url: 'https://react.dev/learn/add-react-to-an-existing-project' },
            { label: 'Describing the UI', url: 'https://react.dev/learn/describing-the-ui' },
          ],
        },
        {
          id: 'react-use-cases',
          title: 'Where React Shines (and Where It Doesn’t)',
          level: 'Beginner',
          readTime: '12 min',
          summary:
            'Develop realistic architectural judgment about the kinds of applications React handles well and where simpler or specialized tools fit better.',
          prerequisites: ['react-vs-vanilla-js'],
          related: ['tooling-setup', 'mounting-createroot'],
          quick: {
            explanation:
              'React excels at stateful, component-driven web applications and cross-platform UIs—especially when teams want a rich ecosystem. It is overkill for purely static brochures or tight 60fps pixel-level games.',
            whatItMeans:
              'Knowing when not to use React is as valuable as knowing how to write it. Pick React for interactive UI structure, not for every single rendering problem.',
            whyItExists:
              'Defaulting blindly to a single-page React app hurts SEO, startup speed, and complexity on projects that do not need client-side state orchestration.',
            whereUsed:
              'Technical kickoff decisions, greenfield architecture docs, and evaluating migrations.',
            example: {
              title: 'Mixing static content and interactive islands',
              language: 'tsx',
              code: `// React fits cleanly as an interactive island inside a larger site
import { createRoot } from 'react-dom/client'
import { PricingCalculator } from './PricingCalculator'

const mountNode = document.getElementById('pricing-calculator')
if (mountNode) {
  createRoot(mountNode).render(<PricingCalculator />)
}`,
              explanation:
                'You do not have to turn an entire website into a single-page app to use React where interactivity actually matters.',
            },
          },
          deep: {
            overview: [
              'React is a strong fit when an application has many related interactive views and the team benefits from modeling those views as reusable components. Dashboards, customer portals, workflow tools, editors, and commerce applications often share filters, forms, menus, tabs, and data-driven panels. React gives those interfaces a common rendering and state model; it does not provide the domain data layer, routing strategy, authorization model, or accessible behavior automatically. Those capabilities come from application design and chosen libraries.',
              'Content-heavy sites can use React without shipping an empty root and waiting for the browser to build the whole page. A React framework can render HTML on a server for each request (SSR), generate HTML ahead of time for content that changes infrequently (static generation), or combine these approaches by route and component. Client rendering can be appropriate for authenticated workspaces where useful content depends on user-specific data, while server rendering or static output may improve first response and indexing for public pages. These strategies carry different costs: server compute and caching, build freshness, hydration, and client JavaScript still need planning.',
              'React is a weaker fit as the engine for a workload whose core output changes continuously at frame rate, such as a physics simulation or a dense 3D viewport. Canvas, WebGL, WebGPU, or a domain-specific engine can own that rendering loop, while React manages controls, inspectors, dialogs, and application-level state around it. The boundary matters: updating React state for every pixel or frame can schedule excessive UI work, but React is entirely suitable for lower-frequency settings such as play/pause, selected object, or active tool.',
              'Team and deployment constraints can be as decisive as UI complexity. Consider whether the team knows the framework, whether the deployment platform supports the chosen rendering mode, whether offline or low-end-device behavior matters, and how much JavaScript the route needs. A React island inside a content site, a client-side application, and a server-rendered React route are different delivery designs around the same component model. Choosing React does not force one of them.',
              'A useful decision process starts with user-visible requirements: how quickly must the first meaningful content appear, which content is public, what must work without JavaScript, how interactive are the screens, and how often does data change? Then compare the simplest architecture that meets those requirements with a more capable framework. Avoid selecting React only because it is popular or rejecting it only because an interface is mostly content; the tradeoff depends on rendering strategy and the amount of interaction.',
            ],
            internals: [
              'React updates are scheduled work on a component tree. For a control panel or status display, event-driven renders are a natural fit. For animation, a requestAnimationFrame loop has its own timing and may update a visual target many times per second; routing each frame through component state can add scheduling, render, and reconciliation work. A ref or an imperative renderer can hold high-frequency mutable data, while React state represents lower-frequency decisions that should affect the broader UI. The right boundary depends on profiling and the rendering library.',
              'A React component can establish an imperative integration point with a DOM ref. An effect can create an external chart, map, editor, or animation engine after the node exists, update that engine when relevant configuration changes, and clean it up when dependencies change or the component unmounts. The external library should own the internal canvas or subtree it manages. Avoid letting React and that library independently replace the same descendants; decide which side owns each node and how updates cross the boundary.',
              'Server rendering and static generation produce HTML before browser JavaScript executes. Hydration then connects the client React tree to the existing markup so later interactions can run. This can make text and links available earlier, but it does not make hydration free: the browser still downloads and evaluates the JavaScript needed for interactive components. A static page can avoid much of that cost by shipping no client code, while route-level rendering can limit JavaScript to interactive areas.',
              'Data loading and rendering mode should be designed together. Client fetching can be appropriate for user-specific dashboards and rapidly changing data, while public product details may benefit from server or build-time output and cacheable responses. Sequential request waterfalls, stale caches, and client bundles are architectural concerns around React. A UI library cannot fix them without a data-loading and caching strategy.',
            ],
            examples: [
              {
                title: 'Pairing React UI chrome with an imperative Canvas loop',
                language: 'tsx',
                code: `import { useEffect, useRef } from 'react'

export function ParticleCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let frameId = 0
    let x = 0
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      x = (x + 2) % canvas.width
      ctx.fillRect(x, 40, 24, 24)
      frameId = requestAnimationFrame(draw)
    }

    frameId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameId)
  }, [active])

  return <canvas ref={canvasRef} width={320} height={120} />
}`,
                explanation:
                  'React manages mounting, unmounting, and toggling active—while animation frames stay outside React state.',
                walkthrough: [
                  'x is a plain local variable inside the effect, never React state.',
                  'Calling cancelAnimationFrame in the cleanup stops the loop cleanly when active flips false or the component unmounts.',
                  'Zero React re-renders happen per animation frame.',
                ],
              },
              {
                title: 'Choosing a React setup based on project shape',
                language: 'text',
                code: `Static brochure / blog         -> HTML + CSS or Astro (add React islands if needed)
Internal dashboard / SPA       -> Vite + React 19 + TypeScript
SEO + dynamic data web app     -> Next.js or React Router framework mode
Mobile iOS + Android app       -> React Native (often via Expo)
High-frequency 2D/3D graphics  -> Canvas / WebGL engine + React for menus & HUD`,
                explanation:
                  'Match the architecture to delivery, SEO, and runtime requirements before running create.',
                walkthrough: [
                  'Vite + React is fast and simple when SEO and server rendering are not needed (tools, dashboards, logged-in apps).',
                  'Full-stack React frameworks add SSR, streaming, and route-level data loading for public-facing web apps.',
                  'Canvas or WebGL handles frame-by-frame visuals while React keeps toolbars and sidebars maintainable.',
                ],
              },
              {
                title: 'Use React for a searchable operations queue',
                language: 'tsx',
                code: `import { useState } from 'react'

type Order = { id: string; customer: string; status: 'new' | 'packed' | 'shipped' }

export function OrderQueue({ orders }: { orders: Order[] }) {
  const [query, setQuery] = useState('')
  const visibleOrders = orders.filter((order) =>
    order.customer.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <section aria-labelledby="orders-heading">
      <h2 id="orders-heading">Orders ({visibleOrders.length})</h2>
      <label>
        Find customer
        <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {visibleOrders.length === 0 ? (
        <p>No orders match this search.</p>
      ) : (
        <ul>
          {visibleOrders.map((order) => (
            <li key={order.id}>
              <strong>{order.customer}</strong> · {order.status}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}`,
                explanation:
                  'This is a typical React-shaped workload: one input drives a changing list, count, and empty state. The component makes those dependencies visible in one render, while an API cache or router can remain a separate architectural layer.',
                walkthrough: [
                  'The caller provides the current order collection; this view owns only its local search query.',
                  'The visible list and count are derived from the same inputs rather than updated by separate DOM mutations.',
                  'Stable order ids give React identity for rows when results change.',
                  'If the full collection is large or remote, add a pagination, server-search, or virtualization strategy based on data and performance requirements.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Driving 60fps animation coordinates through useState',
                wrong: `requestAnimationFrame(() => setX((prev) => prev + 1))`,
                right: 'Update a ref, CSS transform via Web Animations API, or a canvas context directly inside requestAnimationFrame.',
                why: 'At frame rates, routing every coordinate update through React state can create avoidable scheduling, rendering, and reconciliation work. Use an animation API or rendering engine for the high-frequency visual loop, then profile the real interaction before drawing broad conclusions.',
              },
              {
                title: 'Assuming every React app must be a client-only SPA',
                wrong: 'Serving an empty <div id="root"></div> for a public marketing or documentation site that depends on instant first paint.',
                right: 'Use static output or server rendering when public content should be present in the initial HTML; choose based on freshness, caching, and runtime needs.',
                why: 'Users and crawlers see content faster when HTML is already rendered before JavaScript finishes downloading.',
              },
              {
                title: 'Choosing a framework from a label instead of requirements',
                wrong: 'Picking an SPA because the product is a dashboard, or picking SSR solely because a page needs SEO.',
                right: 'Compare data privacy, first-content timing, route needs, caching, server availability, and client JavaScript for each route.',
                why: 'A dashboard may still benefit from server rendering for its public landing route, and SEO is not the only reason to render HTML. Labels hide tradeoffs such as server latency, personalization, hydration, and operational cost.',
              },
            ],
            bestPractices: [
              'Decide rendering mode per product requirement: static output, server rendering, client rendering, or a combination can all be valid.',
              'Keep high-frequency graphics in a rendering engine when it better matches the workload; let React coordinate controls and lower-frequency application state.',
              'Measure JavaScript download, evaluation, hydration, and interaction latency on representative devices, not just desktop development builds.',
              'Check the framework’s deployment and caching model before choosing SSR or static output; HTML generation changes infrastructure and freshness tradeoffs.',
              'Treat accessibility, error states, loading states, and no-JavaScript behavior as part of the architecture decision rather than implementation details to add later.',
              'Use an imperative integration only across a deliberate ownership boundary, and document who creates, updates, and disposes the external instance.',
              'Start with the smallest solution that meets current requirements, but record the signals that would justify introducing a framework as the product grows.',
            ],
            realWorld: [
              'SaaS workspaces (Notion, Linear, Slack web) rely on React for dense interactive state and reusable widget systems.',
              'E-commerce storefronts pair server-rendered React pages for SEO with hydrated cart drawers and product configurators.',
              'Browser-based design tools use WebGL/Canvas for the viewport and React for inspector panels, layers, and command palettes.',
              'An operations queue can use React to coordinate filters, row actions, status badges, and empty/error states while a routing and data layer handles URL state and remote updates.',
            ],
            performance:
              'Performance depends on the delivery mode and work performed, not only on choosing React. A client-rendered page pays JavaScript download and execution costs before React can create its UI. Server-rendered output can put content in the first response but still pays for client hydration when interactions are needed. Static output can be highly cacheable but may need a rebuild or revalidation strategy as content changes. Inside the app, expensive calculations, large lists, network waterfalls, and high-frequency state updates can all dominate. Profile route startup and real interactions, then target the measured bottleneck: reduce client code, split routes, move rendering work, virtualize a long list, or keep animation work in a specialized engine.',
            whenToUse: {
              use: [
                'Interactive applications, dashboards, forms, and design systems.',
                'Teams that want broad hiring familiarity and mature UI library support.',
                'Projects sharing patterns between web and mobile (React Native).',
              ],
              avoid: [
                'Purely static pages with negligible interactivity.',
                'High-frame-rate game loops rendered directly as DOM elements.',
              ],
            },
            interviewQuestions: [
              {
                q: 'When would you choose NOT to use a client-side React SPA?',
                a: 'For a route where static HTML is sufficient and a client runtime adds little value; for public content where server or build-time rendering better meets initial-content and caching needs; or for a frame-by-frame graphics engine whose core rendering should stay in Canvas/WebGL. A product can still use React for interactive islands or neighboring routes.',
              },
              {
                q: 'How should React integrate with a charting or 3D library like Three.js?',
                a: 'Let React own the container element via a ref and pass declarative config props, while letting the library run its own imperative animation loop and clean up inside a useEffect return function.',
              },
              {
                q: 'How do SSR, static generation, and client rendering differ?',
                a: 'Client rendering builds the interface in the browser after JavaScript loads. SSR produces HTML on a server for a request, while static generation produces HTML ahead of time during a build. They can be combined by route or component. Compare freshness, caching, server cost, first response, hydration work, and client JavaScript requirements.',
              },
              {
                q: 'Can you use React for an application that has a canvas-based editor?',
                a: 'Yes. React can own the surrounding application shell, toolbars, selection state, and inspector panels while a canvas or WebGL engine owns frame-by-frame drawing. Use an explicit ref/effect boundary and avoid routing every pointer-move pixel through React state unless measured requirements support that design.',
              },
              {
                q: 'What requirements would you gather before recommending a React SPA?',
                a: 'I would ask about interaction density, public indexing, first-content timing, data freshness, route behavior, accessibility, offline requirements, team skills, deployment constraints, and the amount of client JavaScript users must download. Those answers determine whether a SPA, server framework, static output, or interactive island is appropriate.',
              },
            ],
            insights: [
              'React is a great UI shell even when the centerpiece of your app is a canvas, map, code editor, or terminal.',
              'Most real-world React projects eventually mix server-rendered HTML with client-side interactivity rather than picking one extreme.',
              'Ecosystem maturity is an underappreciated feature: accessible dialogs, comboboxes, and virtualization are already battle-tested in React.',
              'SSR improves the availability of initial HTML, not every performance metric. Hydration, client bundle size, server latency, and cache hit rates remain part of the end-to-end experience.',
              'The cleanest integration with an imperative library often has asymmetric ownership: React owns the host element and lifecycle, while the library owns descendants and its internal update loop.',
              'A useful architecture decision includes a migration path. A site can begin with static documents, add a React island where interaction justifies it, and later move a broader route into a framework if the product needs shared client navigation or data patterns.',
            ],
            practiceScenarios: [
              {
                title: 'Select a delivery model for a product catalog',
                challenge:
                  'A retailer publishes thousands of public product pages that change inventory every few minutes. Product copy changes daily. The same platform also has a private operations dashboard with live order queues and filters.',
                prompt:
                  'Would you use one client-side React SPA for both areas, static HTML, server rendering, or different approaches by route? Explain how freshness, caching, initial content, and user-specific data influence the decision.',
                solution:
                  'A mixed design is often appropriate. Product pages can use a React framework with server rendering or static generation plus revalidation so useful content appears in HTML while inventory stays reasonably fresh. The private operations dashboard can use an authenticated interactive React route with client data subscriptions. A single architecture could still be justified if the team has strong shared infrastructure, but it should meet each route’s delivery and caching needs.',
                tradeoffs: [
                  'Static generation improves cacheability but requires a deliberate refresh or revalidation plan for inventory that changes frequently.',
                  'Server rendering supports per-request data but adds server capacity, cache design, and failure-mode considerations.',
                  'A client-rendered dashboard is often reasonable behind authentication, but it still needs loading, error, authorization, and data freshness behavior.',
                  'Shared components can span both areas, but sharing a component library does not require forcing every route into the same rendering strategy.',
                ],
              },
            ],
          },
          docs: [
            { label: 'Creating a React App', url: 'https://react.dev/learn/creating-a-react-app' },
            { label: 'Build a React App from Scratch', url: 'https://react.dev/learn/build-a-react-app-from-scratch' },
          ],
        },
      ],
    },
    {
      id: 'development-environment',
      title: 'Development Environment',
      summary:
        'Set up a modern Vite + React 19 workspace, trace how the app mounts via createRoot, and catch bugs early with StrictMode and DevTools.',
      lessons: [
        {
          id: 'tooling-setup',
          title: 'Modern Tooling Setup (Vite & React 19)',
          level: 'Beginner',
          readTime: '11 min',
          summary:
            'Scaffold a fast, zero-bloat React 19 + TypeScript workspace with Vite and understand what each tool actually does.',
          prerequisites: ['what-is-react'],
          related: ['vite-project-structure', 'jsx-compilation'],
          quick: {
            explanation:
              'Browsers cannot execute JSX or TypeScript directly. You need a build tool like Vite to transform your source files into standard JavaScript during development and bundle them for production.',
            whatItMeans:
              'Vite serves files directly over native ES modules in development for near-instant startup and hot reload, then uses Rollup/Rolldown under the hood for optimized production builds.',
            whyItExists:
              'A build tool lets the browser run modern React source while giving developers a fast feedback loop and production asset output. Create React App is deprecated for new projects; current React guidance favors a framework for most production apps, with Vite remaining useful when a focused build-tool setup fits the constraints.',
            whereUsed:
              'Starting new React SPAs, building component prototypes, and developing interactive web tools locally.',
            example: {
              title: 'Creating a React 19 + TypeScript project with Vite',
              language: 'bash',
              code: `pnpm create vite my-react-app --template react-ts
cd my-react-app
pnpm install
pnpm dev`,
              explanation:
                'This scaffolds a working React + TypeScript project, installs dependencies, and launches a local dev server with Hot Module Replacement (HMR).',
            },
          },
          deep: {
            overview: [
              'A React workspace combines tools with different jobs. Node.js runs development tooling; a package manager resolves and installs dependencies while recording exact versions in a lockfile; a transformer converts JSX and strips TypeScript types; a development server serves modules and supports fast feedback; and a production build prepares assets for deployment. React and React DOM provide the UI runtime. TypeScript checks types when a type checker is run, but most bundlers do not perform full type checking while transforming files. Understanding which tool owns an error makes setup failures easier to diagnose.',
              'Vite combines a development server and production build interface, with plugins connecting framework-specific work such as React Fast Refresh. In development it serves transformed modules on demand using browser ES modules and handles dependency optimization; production uses Vite’s build pipeline to emit deployable assets. The exact internals depend on the installed Vite major version: Vite 8 uses Rolldown as its unified bundler, while earlier versions used a different build stack. A project’s lockfile and installed package version are the source of truth when debugging behavior.',
              'React’s current guidance recommends starting most production applications with a React framework because routing, data loading, code splitting, rendering modes, and deployment need to fit together. A build tool such as Vite remains a sound choice for a small SPA, a constrained client-only application, adding React to an existing system, or learning the fundamentals without framework conventions. Create React App is deprecated for new applications; that does not mean every existing app must be rewritten immediately. The right starter depends on the product and the team’s constraints.',
              'A local development command and a production deployment have different goals. The dev server favors quick feedback and useful diagnostics. A production build must be checked for type errors, generated correctly, served from the intended base path, and deployed with appropriate caching and environment configuration. The preview command helps inspect built output locally, but it is not a replacement for testing the actual hosting environment or server-side behavior.',
              'Dependency management is part of reproducibility. A lockfile records the resolved dependency graph so CI and teammates install compatible versions. Use one package manager consistently, avoid hand-editing the lockfile, and upgrade dependencies through reviewed changes. Node versions also affect tooling support; pin a supported version through the team’s version manager and keep CI aligned with local development.',
            ],
            internals: [
              'In development, Vite serves an HTML entry and lets the browser request modules through native ES module imports. It transforms source modules when they are requested and optimizes dependencies to avoid inefficient development loading. This means startup does not require bundling every application module up front, though large dependency graphs, plugins, or filesystem and network conditions can still affect performance. Hot Module Replacement sends updates into the running browser session when supported; React Fast Refresh can preserve state for compatible component edits, but some module changes cause a full reload.',
              'TypeScript and JSX are transformed to JavaScript so the browser can execute them. Transformation is not type checking: a fast compiler can remove type annotations without verifying that every property access or function call matches its declared type. Run `tsc --noEmit` or an equivalent checker in CI as well as the production build. Linters and accessibility checks cover other classes of defects and should be configured separately.',
              'For production, Vite builds a module graph and emits optimized output, including hashed asset names that support long-lived caching. Tree-shaking can remove unused exports when modules are structured to allow it, and minification reduces output size. These optimizations do not guarantee that the application has a small bundle or correct caching headers; review emitted chunks, deployment configuration, and route loading behavior.',
              'A plugin extends the build and development pipeline through documented hooks. The React plugin configures JSX transformation and React Fast Refresh behavior, while other plugins may process CSS, environment variables, or assets. Plugins can also introduce compatibility issues, so keep the plugin list intentional and check that versions support the Vite major version in use.',
            ],
            examples: [
              {
                title: 'Minimal Vite configuration for React',
                language: 'ts',
                code: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
})`,
                explanation:
                  'One plugin enables JSX compilation, automatic JSX runtime injection, and React Fast Refresh.',
                walkthrough: [
                  'defineConfig gives TypeScript autocomplete for Vite options.',
                  'react() configures the automatic react/jsx-runtime transform and HMR boundaries.',
                  'server.port pins the local development port consistently across machines.',
                ],
              },
              {
                title: 'Core scripts in package.json',
                language: 'json',
                code: `{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  }
}`,
                explanation:
                  'Vite strips TypeScript types for speed, so running tsc -b before vite build ensures type errors fail CI.',
                walkthrough: [
                  'dev starts the instant HMR development server.',
                  'tsc -b runs full TypeScript type-checking because Vite itself does not block on type errors.',
                  'preview serves the compiled dist/ bundle locally so you can verify production output before deploying.',
                ],
              },
              {
                title: 'Separate type checking from the production bundle',
                language: 'json',
                code: `{
  "scripts": {
    "dev": "vite",
    "typecheck": "tsc --noEmit",
    "build": "npm run typecheck && vite build",
    "preview": "vite preview"
  }
}`,
                explanation:
                  'This script makes type checking an explicit part of the production build workflow. Vite can transform TypeScript quickly without reporting every type error.',
                walkthrough: [
                  'dev starts the local Vite server and favors fast feedback.',
                  'typecheck runs the TypeScript compiler without emitting JavaScript files.',
                  'build stops before bundling if the type checker reports an error, then Vite emits production assets.',
                  'preview serves the built output locally so the team can inspect the production bundle and routing assumptions.',
                  'CI should use the same lockfile and Node version, then deploy the generated output to the actual hosting platform.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using deprecated Create React App tutorials',
                wrong: `npx create-react-app my-app`,
                right: `pnpm create vite my-app --template react-ts`,
                why: 'Create React App is deprecated for new projects and no longer receives the same active development as current framework and build-tool options. Existing applications can continue to run; choose a migration based on current maintenance needs rather than assuming an immediate rewrite is required.',
              },
              {
                title: 'Assuming Vite build runs full TypeScript type checking',
                wrong: 'Only running vite build in CI without tsc.',
                right: 'Run tsc --noEmit (or tsc -b) alongside vite build.',
                why: 'Vite transpiles TypeScript syntax quickly by stripping types; it will happily emit a broken bundle even when prop types do not match.',
              },
              {
                title: 'Using different Node or package manager versions in CI',
                wrong: 'Letting local developers and deployment use whichever Node release and package manager happen to be installed.',
                right: 'Document and pin a supported Node version, commit one package manager lockfile, and use a frozen lockfile install in CI.',
                why: 'Tool behavior and dependency resolution can vary across runtime and package-manager versions. A local-only setup can hide failures that appear during a clean install or deployment.',
              },
            ],
            bestPractices: [
              'Pin your Node.js version (.nvmrc or .mise.toml) so every teammate uses the same runtime.',
              'Keep the lockfile (pnpm-lock.yaml or package-lock.json) committed to version control for reproducible installs.',
              'Run type checking, linting, and vite build in CI before deploying.',
              'Use Node LTS and keep @types/react and @types/react-dom aligned with your installed React 19 version.',
              'Choose a framework for a new production app when its routing, data loading, rendering, and deployment support matches the requirements; use Vite directly when a simpler client build is an intentional fit.',
              'Keep the project on one package manager and use its frozen/immutable lockfile install in CI to detect drift.',
              'Separate public client configuration from secrets. Any variable embedded in browser code is visible to users, regardless of its name or build tool prefix.',
              'Inspect the Vite version and its migration guide before copying configuration from a tutorial; dev and production internals change between major versions.',
              'Keep the dev server and production deployment concerns distinct. Validate base paths, caching headers, environment values, and fallback routing in the target host.',
              'Treat HMR state preservation as a convenience rather than a guarantee; if a change affects module boundaries or initialization, verify the application after a full reload.',
            ],
            realWorld: [
              'A small internal dashboard can use Vite + React + TypeScript for an efficient local loop and deploy its built client assets behind an authenticated API, provided the team chooses routing and data-loading solutions.',
              'A design-system team can use Vite-powered component previews to iterate on isolated components, while a separate documentation or publishing framework handles public content and routing.',
              'A product needing nested routes, server data loading, mutations, and route-level code splitting may adopt a React framework so those concerns share conventions and work together.',
              'A mature server-rendered application can add a Vite-powered React island to one route or feature without migrating the entire backend-rendered site.',
            ],
            performance:
              'Vite’s on-demand module transforms can make development startup responsive because the server need not bundle the entire application before serving the first page. Performance still depends on dependency optimization, plugin work, module count, file-system access, and the browser’s module requests. Production performance is a separate question: inspect initial and route-level chunks, compression, caching, and JavaScript execution on realistic devices. A fast dev server cannot make an oversized client application load quickly, and a smaller bundle alone does not guarantee responsive interactions.',
            whenToUse: {
              use: [
                'Client-side SPAs, dashboards, prototypes, and embedded web apps.',
                'Any project where you want fast feedback loops and minimal config surface.',
              ],
              avoid: [
                'Apps that strictly need server-side rendering and streaming out of the box—start with a React framework instead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why is Vite faster in development than older webpack-based setups?',
                a: 'Vite serves source files over native ES modules on demand instead of bundling the whole application before starting the dev server, and pre-bundles heavy dependencies once.',
              },
              {
                q: 'Why does a Vite + TypeScript template run tsc before vite build?',
                a: 'Vite strips TypeScript types during transpilation without performing full type checking. Running tsc ensures type errors are caught before shipping.',
              },
              {
                q: 'What is the difference between the development server and a production build?',
                a: 'The development server serves transformed modules and supports fast feedback features such as HMR. A production build analyzes the module graph and emits optimized assets for deployment. Their startup behavior and output are different, so preview the build and validate it on the actual host.',
              },
              {
                q: 'When would you choose a React framework over Vite alone?',
                a: 'For most production apps that need routing, data loading, code splitting, server rendering, mutations, or integrated deployment conventions, a framework can coordinate these concerns. Vite alone is appropriate when a focused client build or custom integration is an intentional requirement.',
              },
              {
                q: 'Why should client environment variables never contain secrets?',
                a: 'Values embedded in client JavaScript can be inspected by users in the downloaded assets or browser runtime. A prefix controls which variables a tool exposes; it does not make exposed values private. Keep secrets on a server and expose only public configuration to the browser.',
              },
            ],
            insights: [
              'Fast Refresh only preserves state cleanly when component files export React components—mixing random constants or helpers into the same file can trigger full reloads.',
              'In React 19, TypeScript definitions live in @types/react@^19; older codebases upgrading from React 18 should verify JSX namespace and ref types.',
              'Never commit dist/ or node_modules/—always build artifacts cleanly in CI.',
              'A lockfile improves reproducibility but does not freeze the Node runtime, operating system, environment variables, or external services; align and document those inputs too.',
              'HMR can hide initialization bugs by preserving a running session. Recheck flows that depend on module initialization after a full page reload.',
            ],
            practiceScenarios: [
              {
                title: 'Diagnose a green build with failing TypeScript in CI',
                challenge:
                  'Your local `vite build` succeeds, but a component passes a nullable user record to a function that requires a complete user. The error is caught only after deployment, when a particular account opens the page.',
                prompt:
                  'Which tool should report this issue, where should it run, and what other deployment checks would you add before the assets go live?',
                solution:
                  'Add an explicit TypeScript check such as `tsc --noEmit` (or a project build mode appropriate to the tsconfig) and run it in CI before deployment. Vite’s fast transform is not a substitute for type checking. Keep the production bundle step, and include linting plus targeted runtime checks for behaviors that types cannot prove, such as server responses and authorization.',
                tradeoffs: [
                  'Type checking adds CI time, but it catches incompatible types before they become runtime failures. Incremental TypeScript builds can reduce repeat work.',
                  'Types do not validate external JSON by themselves. Parse network data at runtime with validation or explicit narrowing before treating it as a complete user.',
                  'Preview the generated build using the same base path and route fallback assumptions as production; a clean typecheck does not verify hosting configuration.',
                ],
              },
            ],
          },
          docs: [
            { label: 'Vite Guide: Getting Started', url: 'https://vite.dev/guide/' },
            { label: 'Build a React App from Scratch', url: 'https://react.dev/learn/build-a-react-app-from-scratch' },
          ],
        },
        {
          id: 'vite-project-structure',
          title: 'Understanding a Vite React Project Structure',
          level: 'Beginner',
          readTime: '11 min',
          summary:
            'Trace how index.html, src/main.tsx, src/App.tsx, and static assets connect into a single working React application.',
          prerequisites: ['tooling-setup'],
          related: ['mounting-createroot', 'functional-components'],
          quick: {
            explanation:
              'A Vite React app has a remarkably small boot chain: index.html defines an empty <div id="root"> and loads src/main.tsx as a module, which mounts src/App.tsx into the page.',
            whatItMeans:
              'Every file in src/ is processed by Vite (bundled, hashed, type-checked). Files in public/ are copied verbatim to the output root without processing.',
            whyItExists:
              'Knowing the entry path stops you from wondering "how does this code actually run?" and keeps static assets and styles properly organized.',
            whereUsed:
              'Every Vite + React project—from single-file prototypes to multi-team production repositories.',
            example: {
              title: 'Anatomy of a minimal Vite React project',
              language: 'text',
              code: `my-react-app/
├── index.html          # HTML shell with <div id="root">
├── package.json        # Dependencies and npm/pnpm scripts
├── tsconfig.json       # TypeScript compiler configuration
├── vite.config.ts      # Vite plugins and build config
├── public/             # Copied as-is (favicon, robots.txt)
└── src/
    ├── main.tsx        # Bootstraps React via createRoot
    ├── App.tsx         # Top-level root component
    └── index.css       # Global CSS entry imported by main.tsx`,
              explanation:
                'When you open localhost, Vite serves index.html, the browser loads /src/main.tsx, and React takes over rendering inside #root.',
            },
          },
          deep: {
            overview: [
              'A Vite React application has a browser entry point and a JavaScript entry point. The root `index.html` is an HTML document Vite serves and processes as part of the application. A module script loads `src/main.tsx`, which imports styles and the root component, finds the target element, and asks React DOM to render into it. This boot chain makes a useful debugging path: a blank page can come from the HTML shell, a failed module import, an exception during startup, a missing mount node, or an error in the component tree.',
              'The `src/` directory commonly contains application modules that are imported into that module graph. Imported components, styles, and assets can be transformed by the build system and referenced as dependencies, so a missing import can be caught during development or build. The `public/` directory serves a different purpose: it contains files that should retain a predictable URL and are copied as static assets rather than imported and hashed through the module graph. The right choice depends on whether the file is part of application code or needs a stable path.',
              '`main.tsx` is infrastructure: it establishes the React root and usually imports global CSS. `App.tsx` is a component and can be replaced with the product’s application shell. Keeping that distinction helps prevent root initialization from being mixed into feature rendering. For small prototypes these files may hold most of the code; as features grow, modules can be grouped by feature, shared UI, or domain responsibility. There is no file-count threshold that requires a particular folder structure.',
              'The package manifest and tool configuration describe the environment around the application. `package.json` lists dependency versions and scripts, the lockfile records the resolved graph, TypeScript config defines type-checking behavior, and `vite.config.ts` configures development and build behavior. These files affect how source code is interpreted and deployed, so they are part of the application’s architecture even though they are not rendered components.',
              'A production build usually emits an HTML file and referenced static assets into an output directory such as `dist/`. A static host can serve these assets directly, but client-side routing may require a fallback that returns the entry HTML for application routes. Deployment under a subpath may also require base-path configuration. Understanding how source paths become output URLs prevents broken images, blank routes, and assets that work on localhost but fail after deployment.',
            ],
            internals: [
              'Vite starts from the HTML entry and follows its module imports. During development it serves and transforms requested modules, while the production build processes the reachable graph and emits chunks, styles, and assets. Imported asset URLs are rewritten to their emitted location, and production assets can receive content hashes for cache invalidation. The inlining threshold and output layout are configuration details rather than guarantees learners should hard-code into application logic.',
              'Files under `public/` are copied without participating in the import graph and are addressed from the site root (or configured base). This is useful for artifacts such as a robots file or a file whose URL must be fixed. Because public files are not imported, references are not necessarily validated the same way as module imports, and their caching behavior may differ. In a deployed subpath application, root-absolute URLs like `/logo.svg` can point at the domain root instead of the app base, so use the Vite base-aware path mechanism where needed.',
              'The HTML shell is not a React component. The browser parses it and loads the module script; `createRoot` then takes ownership of the chosen container’s contents. If the element id in `index.html` does not match the lookup in `main.tsx`, React cannot mount. On server-rendered pages, use the hydration API instead of `createRoot` when the DOM already contains React-generated markup, because the two APIs have different expectations about existing content.',
              'Environment variables that are compiled into client modules are public output. A prefix such as `VITE_` is an allowlist convention for exposing a value to browser code, not a secret store or encryption layer. Keep credentials on a server and expose only values the browser is allowed to know. Environment-specific client values should be configured and validated in each deployment environment.',
            ],
            examples: [
              {
                title: 'index.html entry shell',
                language: 'html',
                code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,
                explanation:
                  'Vite rewrites the module script tag during production builds to point to the hashed JS bundle and injects corresponding CSS link tags.',
                walkthrough: [
                  'The single #root element is React’s mount container.',
                  'type="module" tells the browser to load native ES modules during local development.',
                  'No manual script bundle tags are needed—Vite manages production asset injection automatically.',
                ],
              },
              {
                title: 'Importing assets from src/ vs public/',
                language: 'tsx',
                code: `import heroImage from './assets/hero.png'

export function Header() {
  return (
    <header>
      {/* Processed & hashed by Vite */}
      <img src={heroImage} alt="Dashboard preview" />
      {/* Served verbatim from public/logo.svg */}
      <img src="/logo.svg" alt="Company logo" />
    </header>
  )
}`,
                explanation:
                  'Prefer importing assets from src/ so Vite validates the file exists at build time and adds cache-busting hashes.',
                walkthrough: [
                  'If hero.png is missing or renamed, Vite fails the build immediately instead of shipping a broken <img>.',
                  'public/logo.svg stays at the exact /logo.svg path without hashing.',
                  'Never prefix public/ paths with /public/ in JSX—files inside public/ are served from /.',
                ],
              },
              {
                title: 'Use a base-aware URL for a public asset',
                language: 'tsx',
                code: `const guideUrl = import.meta.env.BASE_URL + 'guides/quick-start.pdf'

export function DownloadGuide() {
  return (
    <a href={guideUrl} download>
      Download the quick start guide
    </a>
  )
}`,
                explanation:
                  'A site deployed below a path such as /docs/ cannot always use a domain-root URL like /guides/quick-start.pdf. Vite’s base URL lets the application construct a URL that follows its configured deployment prefix.',
                walkthrough: [
                  'The file can live in public/guides/quick-start.pdf when it needs a stable URL rather than an imported, hashed module asset.',
                  'The configured base URL reflects the deployment path that Vite uses for generated asset references.',
                  'The link remains semantic and keyboard accessible, and the download attribute communicates the intended action to the browser.',
                  'Verify the final URL in both local development and the actual production base path because root-relative URL assumptions often fail only after deployment.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using /public/ in image URLs',
                wrong: `<img src="/public/logo.svg" alt="Logo" />`,
                right: `<img src="/logo.svg" alt="Logo" />`,
                why: 'Vite copies the contents of public/ directly to the root of dist/, so the public segment does not exist at runtime.',
              },
              {
                title: 'Placing application behavior in the HTML shell',
                wrong: 'Adding feature state and event-handling scripts directly into index.html as the application grows.',
                right: 'Keep index.html focused on document metadata, the mount node, and the module entry; implement interactive UI in imported components.',
                why: 'Mixing the document boot contract with product behavior hides module dependencies, makes TypeScript and React boundaries unclear, and complicates the production build and maintenance.',
              },
              {
                title: 'Putting API secrets in VITE_ environment variables',
                wrong: `VITE_STRIPE_SECRET_KEY=sk_live_...`,
                right: 'Keep secret keys strictly on a backend server; only expose public configuration via VITE_.',
                why: 'Vite statically replaces import.meta.env.VITE_* directly inside your client JavaScript bundle, making it visible to every user.',
              },
            ],
            bestPractices: [
              'Keep the mount entry small: import global styles, establish the root, and render the application shell; put feature behavior in components and feature modules.',
              'Import assets from src when they belong to the module graph and benefit from build-time resolution or hashed output.',
              'Use public for fixed-path files that are not imported by JavaScript, and account for the configured base path when constructing links.',
              'Keep secrets out of every client bundle and treat all browser-visible environment values as public.',
              'Choose folders based on change ownership and dependencies, not on a rigid file-count rule. Feature-oriented organization is useful when related behavior changes together.',
              'Commit the lockfile and inspect the generated dist output when diagnosing deployment-only failures.',
              'Use hydration only when the existing HTML was rendered for React and should be reused; use createRoot for a client-created tree.',
              'Test routes and assets under the deployment base path, not only at the origin root in the dev server.',
            ],
            realWorld: [
              'A small product app keeps its HTML entry and bootstrap easy to inspect while feature modules are grouped under src/features. A developer can trace a failure from the browser document to the root component without learning a custom generator.',
              'A monorepo may place deployable Vite apps in `apps/web` and `apps/admin` while sharing UI primitives from `packages/ui`; the HTML entry and build config still belong to each application boundary.',
              'A site hosted under `/portal/` must align its Vite base configuration, generated asset references, public file URLs, and client router base so deep links load after deployment.',
              'An application that adds React islands to a server-rendered backend keeps the backend’s HTML and mounts React only in selected containers; each island needs a clear lifecycle and data contract.',
            ],
            performance:
              'Static imports let the bundler analyze the dependency graph for output and possible tree-shaking; dynamic imports can create separate chunks when the build and runtime loading strategy support them. Imported assets may receive content hashes that allow long-lived caching when deployment headers are configured correctly. These features depend on using the generated URLs and correct CDN cache headers. A public fixed filename typically needs a different cache policy because changing file contents does not change its URL. Measure chunk sizes and check network requests from a production build rather than inferring performance from source folder placement.',
            whenToUse: {
              use: [
                'Keeping Vite defaults when starting new SPAs—conventions beat custom directory schemes.',
              ],
              avoid: [
                'Leaving unused starter boilerplate assets or putting private secrets anywhere inside src/ or public/.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between putting an asset in src/assets/ versus public/?',
                a: 'Files imported from src/ are processed by Vite—validated at build time, optionally inlined, and given content hashes for safe caching. Files in public/ are copied verbatim to the output root with fixed filenames.',
              },
              {
                q: 'Why must client-side env variables start with VITE_ in Vite?',
                a: 'To prevent accidentally bundling server secrets into browser code. Only variables prefixed with VITE_ are exposed on import.meta.env.',
              },
              {
                q: 'Why is a client-visible root ID part of the React boot path?',
                a: 'The HTML entry creates the element that the bootstrap passes to createRoot or hydrateRoot. If the id lookup and HTML disagree, the renderer has no correct container and the application cannot mount or hydrate as intended.',
              },
              {
                q: 'When should an image be imported from src rather than kept in public?',
                a: 'Import it when it is part of the application module graph and should be resolved or rewritten by the build. Keep it in public when it needs a fixed URL or is referenced outside imports, while accounting for the configured base path and caching policy.',
              },
              {
                q: 'What is a common reason assets work on localhost and fail after deployment?',
                a: 'The deployment may use a subpath, different base URL, or different fallback routing behavior. A root-relative URL can point to the wrong location, and a static host may not return the app entry for nested routes. Verify generated paths and host configuration in the deployed build.',
              },
            ],
            insights: [
              'Understanding the index.html -> main.tsx -> App.tsx boot path demystifies blank-screen errors: check the root ID, console errors in main.tsx, and network status of the module script.',
              'Every CSS file you import in TSX is globally scoped unless you use CSS Modules (*.module.css), Tailwind utility classes, or scoping conventions.',
              'The HTML entry is a runtime dependency just like a React component: its root id, script path, metadata, and base URL must agree with the TypeScript bootstrap and deployment.',
              'Files in public are not automatically safer because they are static. Anything deployed to a browser-accessible public directory can be downloaded by a user.',
            ],
            practiceScenarios: [
              {
                title: 'Fix an app that works locally but loses its logo in production',
                challenge:
                  'The Vite app works at localhost:5173 but deploys under `https://example.com/portal/`. The logo is rendered with `src="/logo.svg"`, so production requests `https://example.com/logo.svg` and returns a 404.',
                prompt:
                  'Would you import the logo from src, keep it in public, or change the URL? What deployment behavior should you verify?',
                solution:
                  'If the logo is an application asset, importing it from src is usually the simplest because Vite can rewrite its generated URL for the configured base. If it must keep a fixed public path, construct a base-aware URL using the Vite base setting. Then inspect the production build and request the path under `/portal/` on the real host.',
                tradeoffs: [
                  'Imported assets join the build graph and can receive hashed names, which supports cache invalidation but means callers should use the imported URL rather than assume a filename.',
                  'Public assets retain fixed names and are useful for external references, but absolute root paths can escape a subpath deployment.',
                  'A successful local dev request is not enough; test nested routes, asset base paths, and SPA fallback behavior after production build.',
                ],
              },
            ],
          },
          docs: [
            { label: 'Vite Static Asset Handling', url: 'https://vite.dev/guide/assets' },
            { label: 'Vite Env Variables and Modes', url: 'https://vite.dev/guide/env-and-mode' },
          ],
        },
        {
          id: 'mounting-createroot',
          title: 'Mounting React with createRoot',
          level: 'Beginner',
          readTime: '10 min',
          summary:
            'Connect your React component tree to the browser DOM using react-dom/client createRoot and understand how root ownership works.',
          prerequisites: ['vite-project-structure'],
          related: ['strictmode-devtools', 'jsx-syntax'],
          quick: {
            explanation:
              'createRoot is the modern React 18/19 API from react-dom/client that takes ownership of a DOM container element and renders your root React component inside it.',
            whatItMeans:
              'You create a root once per mount container with createRoot(domNode), then call root.render(<App />) to tell React what tree to display.',
            whyItExists:
              'createRoot is the current client root API. It enables the modern root behavior used by features such as automatic batching and transitions; server streaming is handled by separate server rendering APIs.',
            whereUsed:
              'In src/main.tsx of every client-rendered React app, or wherever you embed an isolated React widget inside a host page.',
            example: {
              title: 'Standard src/main.tsx mount in React 19',
              language: 'tsx',
              code: `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

const container = document.getElementById('root')!
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)`,
              explanation:
                'createRoot claims #root, and render displays <App /> inside it with development checks enabled via StrictMode.',
            },
          },
          deep: {
            overview: [
              'A browser application needs a point where the React component tree connects to the HTML document. `createRoot` from `react-dom/client` creates that client root for a DOM element, and `root.render(<App />)` asks React to display the tree there. The `react` package provides component and hook APIs; `react-dom/client` is the browser renderer entry point. A typical application creates one root in its startup module and then places providers and UI inside that root rather than creating roots for every component.',
              'Creating a root establishes a boundary of DOM ownership. React manages the contents rendered through that root, so unrelated code should not replace those same descendants behind React’s back. A host page can have several roots for independent widgets during incremental adoption, but each root has its own React tree and context. If a widget host removes its container, the integration should call `root.unmount()` first so effects and subscriptions in that tree can clean up.',
              'Client rendering and hydration start from different conditions. Use `createRoot` when React should create the UI in a client container. Use `hydrateRoot` when the server has already generated React markup and the browser should attach React behavior while reusing that HTML. Hydration expects the initial client render to match the server output; it is not a general-purpose way to preserve arbitrary preexisting markup. Selecting the wrong root API can discard content or create mismatch bugs.',
              'The root API also establishes how the application participates in modern React scheduling. State updates, transitions, Suspense boundaries, and error reporting operate within the tree rendered by the root. The render call schedules React work; it is not a promise that every descendant has synchronously committed before the call returns. If code must focus an element or measure layout, use the appropriate ref and effect timing rather than reading immediately after `root.render`.',
              'A robust bootstrap checks its assumptions. The container should exist in the HTML, the application should render once into a root, and top-level errors should be reported through an Error Boundary and/or root error callbacks where supported. Keep startup code explicit and small. This makes a blank screen easier to diagnose and gives embedded widgets a clear mount/unmount contract.',
            ],
            internals: [
              'When `createRoot` is called, React associates root bookkeeping with the provided DOM container. `root.render` schedules work for the tree. React evaluates components, reconciles the resulting elements with the prior committed tree, and asks react-dom to commit the required DOM changes. The root object persists between updates, which is why it should be created once and reused rather than recreated every time application data changes.',
              'The root API does not make component functions synchronous DOM procedures. A render call can schedule work that React processes according to its update priorities, and the browser paints after the relevant DOM commit. Transitions can mark non-urgent updates as interruptible; they do not mean all work is always interruptible or that a state setter returns the committed result. This scheduling model is also why rendering must remain pure.',
              'Hydration performs a different reconciliation because browser DOM nodes already exist. React expects markup compatible with the initial client tree, then attaches the event behavior and manages subsequent updates. Nondeterministic values, different server/client data, or browser-only branches can create mismatches. Fix the source of the mismatch rather than treating hydration warnings as harmless noise.',
              'React 19 root options include callbacks for uncaught errors, caught errors, and recoverable errors. These callbacks are useful for telemetry, but error boundaries still define UI recovery for rendering failures in their subtree, and asynchronous failures need their own handling. A root callback reports an error; it does not automatically turn the failed UI into a useful fallback.',
              'Internal root and Fiber data structures are implementation details. The public contract is the root lifecycle, the expected container contents, the render scheduling behavior, and the documented error/hydration APIs. Avoid reading or depending on properties attached to private React objects when writing application code.',
            ],
            examples: [
              {
                title: 'React 19 createRoot with error reporting hooks',
                language: 'tsx',
                code: `import { createRoot } from 'react-dom/client'
import App from './App'

const root = createRoot(document.getElementById('root')!, {
  onUncaughtError(error, errorInfo) {
    console.error('Uncaught render error:', error, errorInfo.componentStack)
  },
  onCaughtError(error, errorInfo) {
    console.warn('Caught by ErrorBoundary:', error, errorInfo.componentStack)
  },
})

root.render(<App />)`,
                explanation:
                  'React 19 lets you observe both boundary-caught and uncaught errors directly at the root.',
                walkthrough: [
                  'onUncaughtError fires when an error escapes every Error Boundary in the tree.',
                  'onCaughtError fires for errors handled by an Error Boundary, useful for telemetry.',
                  'Both receive errorInfo.componentStack so you can see exactly which component failed.',
                ],
              },
              {
                title: 'Mounting and safely unmounting an embedded widget',
                language: 'tsx',
                code: `import { createRoot } from 'react-dom/client'
import { SupportWidget } from './SupportWidget'

export function mountSupportWidget(el: HTMLElement) {
  const root = createRoot(el)
  root.render(<SupportWidget />)
  return () => root.unmount()
}`,
                explanation:
                  'Returning a cleanup function lets non-React host code tear down the React root cleanly.',
                walkthrough: [
                  'Calling root.unmount() destroys the component tree and runs all effect cleanups.',
                  'Without unmounting, timers and subscriptions inside SupportWidget would keep running after el is removed.',
                ],
              },
              {
                title: 'Hydrate markup that React rendered on the server',
                language: 'tsx',
                code: `import { hydrateRoot } from 'react-dom/client'
import App from './App'

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

hydrateRoot(container, <App />, {
  onRecoverableError(error, errorInfo) {
    console.error('React recovered during hydration', error, errorInfo.componentStack)
  },
})`,
                explanation:
                  'The HTML inside #root must already have been rendered for the same initial App tree. hydrateRoot attaches React to that output; it should not be substituted for createRoot on an empty client-only page.',
                walkthrough: [
                  'The server sends the HTML before this client entry runs, so the user can see initial content without waiting for React to construct it in the browser.',
                  'hydrateRoot reuses compatible server markup and connects the client component tree to it.',
                  'The server and initial client render must agree. Avoid random values or browser-only assumptions in output that participates in hydration.',
                  'onRecoverableError is an observability hook for recoverable React errors; the application should still investigate mismatches and provide appropriate error handling.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using removed ReactDOM.render API',
                wrong: `import ReactDOM from 'react-dom'\nReactDOM.render(<App />, document.getElementById('root'))`,
                right: `import { createRoot } from 'react-dom/client'\ncreateRoot(document.getElementById('root')!).render(<App />)`,
                why: 'ReactDOM.render was deprecated in React 18 and completely removed in React 19.',
              },
              {
                title: 'Calling createRoot repeatedly on every update',
                wrong: `function update() {\n  createRoot(el).render(<App />)\n}`,
                right: 'Create the root once and call root.render(...) if you ever need to re-render from outside React.',
                why: 'Calling createRoot multiple times on the same container warns in development and destroys existing component state.',
              },
              {
                title: 'Mounting directly onto document.body',
                wrong: `createRoot(document.body).render(<App />)`,
                right: `createRoot(document.getElementById('root')!).render(<App />)`,
                why: 'Browser extensions, scripts, and modals often inject nodes into document.body; React needs an isolated container it solely controls.',
              },
            ],
            bestPractices: [
              'Check that the mount element exists and throw a clear startup error when HTML and bootstrap code disagree.',
              'Create the root once per container and keep its handle when host code needs to render updates or unmount the tree.',
              'Keep the bootstrap focused on global CSS, top-level providers, error callbacks, and rendering the application shell.',
              'Use createRoot for client-created UI and hydrateRoot only for compatible React-generated server markup.',
              'Give each root an isolated container and avoid external code mutating descendants that React owns.',
              'Call root.unmount before a host removes an embedded React container so effects and subscriptions can clean up.',
              'Send root error callbacks to observability tooling, but retain error boundaries for user-visible fallback behavior.',
              'When code needs to read layout or move focus, use refs and the appropriate effect timing instead of assuming root.render has finished synchronously.',
              'Keep server and initial client output deterministic for hydrated trees; investigate hydration mismatch warnings as data or rendering defects.',
            ],
            realWorld: [
              'A traditional server-rendered site can gradually add a React search widget or support panel as an isolated root, then unmount it when its host lifecycle ends.',
              'A documentation platform can keep articles as HTML and mount React-powered sandboxes or editors only where readers need interaction.',
              'A full client application usually creates a single root around the router and global providers, then composes route content inside that tree.',
              'A server-rendered application uses hydrateRoot to reuse HTML for navigation and content, while an error callback reports recoverable hydration problems to monitoring.',
              'A plugin host can expose a dedicated container to an embedded React widget and require an explicit cleanup function before navigation removes the widget.',
            ],
            performance:
              'The root call itself is not the main performance cost; the initial module graph, synchronous imports, component work, hydration, and browser rendering determine startup experience. Keep the bootstrap’s eager imports focused and code-split expensive features that are not needed on the first screen. Hydration avoids recreating compatible server HTML but still requires JavaScript to load and execute for interactive components. A root callback or additional root does not automatically improve performance, and separate roots add separate boundaries and provider trees. Measure first content, hydration time, and interaction responsiveness for the chosen rendering mode.',
            whenToUse: {
              use: [
                'All client-rendered React 19 applications and embedded interactive islands.',
              ],
              avoid: [
                'Server-rendered pages that already have HTML inside #root—use hydrateRoot from react-dom/client instead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between createRoot and hydrateRoot?',
                a: 'createRoot starts from an empty DOM container and creates all DOM nodes on the client. hydrateRoot attaches React event listeners and state to HTML that was already generated on the server.',
              },
              {
                q: 'Why was ReactDOM.render removed in React 19?',
                a: 'React 19 removes the legacy ReactDOM.render API, so client-only rendering uses createRoot and server-rendered markup uses hydrateRoot. Modern roots provide the current React update behavior; server streaming itself uses separate server rendering APIs.',
              },
              {
                q: 'Why should an application usually create one root?',
                a: 'One root gives the application one coherent React tree for context, routing, and state composition. Multiple roots can be useful for gradual adoption or independent widgets, but they have separate context trees and need explicit coordination.',
              },
              {
                q: 'Why can’t createRoot be used to attach to server-rendered React markup?',
                a: 'createRoot expects React to create the client tree in its container and can replace existing contents. hydrateRoot is designed to reconcile against compatible server-generated markup and attach client behavior to it.',
              },
              {
                q: 'What does root.unmount do for an embedded widget?',
                a: 'It tells React that the host is removing the tree, allowing component state to be discarded and effect cleanup functions to run. The host should unmount before removing the container so external resources can be released.',
              },
            ],
            insights: [
              'A root is a lifecycle boundary, not a convenient wrapper to create every time an external event arrives. Reusing one root preserves the mounted tree and its state.',
              'Having separate roots means separate React context trees; roots communicate via host APIs, browser events, URL state, or external stores rather than sharing React Context directly.',
              'Hydration mismatches often point to hidden nondeterminism: timezone formatting, random identifiers, browser-only state, or data that changed between server render and client startup.',
              'Error reporting and error recovery are separate responsibilities: telemetry records failures, while boundaries and route design determine what the user sees next.',
            ],
            practiceScenarios: [
              {
                title: 'A legacy host removes a widget container during navigation',
                challenge:
                  'A help panel is mounted with createRoot inside an existing support portal. When the user changes routes, the host removes the panel element directly. The React widget has a timer and a window-level keyboard listener.',
                prompt:
                  'What integration contract should the React widget expose, and what should happen before the host removes its element?',
                solution:
                  'The widget mount function should return or expose a cleanup operation that calls `root.unmount()`. React then runs effect cleanup functions, where the timer and global keyboard listener should be cleared. The host should call cleanup before removing the DOM container. If the host cannot provide that lifecycle hook, the integration boundary needs redesign because React cannot infer that an unrelated script removed its root.',
                tradeoffs: [
                  'A returned cleanup callback keeps the host independent of React internals and makes ownership explicit.',
                  'The component’s effect cleanup must remove resources using the same identities used during setup; unmounting cannot clean up unmanaged global effects.',
                  'If the host navigation can preserve the container, keeping the root mounted may preserve useful state, but that should be a deliberate product decision.',
                ],
              },
            ],
          },
          docs: [
            { label: 'createRoot API Reference', url: 'https://react.dev/reference/react-dom/client/createRoot' },
            { label: 'hydrateRoot API Reference', url: 'https://react.dev/reference/react-dom/client/hydrateRoot' },
          ],
        },
        {
          id: 'strictmode-devtools',
          title: 'StrictMode & React DevTools',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Understand why StrictMode double-invokes functions in development—and how to use React DevTools to inspect components, props, and renders.',
          prerequisites: ['mounting-createroot'],
          related: ['pure-rendering-basics', 'use-effect'],
          quick: {
            explanation:
              'StrictMode is a development-only wrapper component that intentionally stresses your components—running renders and effects twice—to expose accidental side effects, missing cleanups, and deprecated patterns before users hit them.',
            whatItMeans:
              'If your console logs run twice in dev, React is not broken. StrictMode is verifying that your components remain pure and your effects clean up properly. In production builds, StrictMode does nothing.',
            whyItExists:
              'React relies on pure rendering and resilient effects. Bugs caused by forgotten cleanup functions or mutated objects often appear intermittently in production unless tested aggressively in development.',
            whereUsed:
              'Wrapped around <App /> in src/main.tsx (or around a specific subtree you are refactoring).',
            example: {
              title: 'StrictMode catching a missing cleanup',
              language: 'tsx',
              code: `import { useEffect, useState } from 'react'

export function Timer() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    // Without this cleanup, StrictMode reveals a doubled timer immediately
    return () => clearInterval(id)
  }, [])

  return <p>Elapsed: {seconds}s</p>
}`,
              explanation:
                'StrictMode mounts Timer, runs cleanup, and mounts it again. If you forget clearInterval(id), two intervals run at once and seconds jumps by 2.',
            },
          },
          deep: {
            overview: [
              'StrictMode renders zero visible DOM elements. It activates three development-only checks for all descendants: (1) re-running component functions and state updater functions a second time to catch impure mutations, (2) re-running Effect setup and cleanup once on mount to verify symmetry, and (3) warning about deprecated APIs.',
              'Paired with StrictMode, the React Developer Tools browser extension is essential for debugging. Its Components tab lets you inspect the live React tree (not just raw HTML), view and live-edit props/state, and see which owner component rendered any node.',
              'DevTools also includes a Profiler tab that records why components rendered and how many milliseconds each commit took—helping you diagnose real slowness with evidence rather than guesswork.',
            ],
            internals: [
              'Why does React run effects twice specifically (setup -> cleanup -> setup)? Because React expects every component to survive being hidden, detached, and later restored (for instance in upcoming UI state preservation features and Fast Refresh).',
              'Note that in development console output, React DevTools can visually dim the second StrictMode log to help distinguish intentional double-invocation from genuine duplicate renders.',
              'When you build for production (vite build), NODE_ENV is set to production and all StrictMode double-invocations disappear completely—there is zero runtime cost for end users.',
            ],
            examples: [
              {
                title: 'How StrictMode exposes an impure array mutation',
                language: 'tsx',
                code: `// Bad: mutates prop array during render; StrictMode duplicates the item twice!
function BrokenList({ items }: { items: string[] }) {
  items.push('Footer')
  return <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
}

// Good: derives a new array without touching props
function PureList({ items }: { items: string[] }) {
  const displayItems = [...items, 'Footer']
  return <ul>{displayItems.map((item, i) => <li key={i}>{item}</li>)}</ul>
}`,
                explanation:
                  'Because StrictMode calls BrokenList twice in dev, "Footer" appears twice immediately—turning a subtle bug into an obvious one.',
                walkthrough: [
                  'BrokenList mutates the caller’s array in place every time it renders.',
                  'Calling BrokenList twice appends "Footer" twice, revealing the impurity immediately.',
                  'PureList spreads items into a fresh local array, so repeated renders always yield identical output.',
                ],
              },
              {
                title: 'Using React DevTools effectively in debugging',
                language: 'text',
                code: `Components tab:
  • Click any node -> inspect exact props, hooks, and "Rendered by" owner chain
  • Edit state/props live -> reproduce edge cases (empty string, 0, error) fast
  • Click the <> icon -> jump straight to the component source file in DevTools

Profiler tab:
  • Record a single interaction (e.g., typing in a search box)
  • Inspect the flamegraph to see which components took time vs were skipped
  • Enable "Record why each component rendered" in Profiler settings`,
                explanation:
                  'DevTools inspects React’s actual Fiber tree rather than forcing you to reverse-engineer flattened DOM tags.',
                walkthrough: [
                  'Checking "Rendered by" helps immediately trace where a surprising prop value originated.',
                  'Live-editing a hook value tests loading or empty UI states without modifying source code.',
                  'Profiling an interaction shows exact render durations before you reach for memoization.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Deleting StrictMode to "fix" double API calls',
                wrong: 'Removing <StrictMode> from main.tsx as soon as you see two network requests in dev.',
                right: 'Keep <StrictMode> enabled and cancel/ignore stale requests with AbortController or a boolean ignore flag (or use a data-fetching library).',
                why: 'Deleting StrictMode hides the exact race condition that will later bite users when props change quickly or they navigate back and forth.',
              },
              {
                title: 'Assuming double logs happen in production',
                wrong: 'Adding manual ref guards (if (hasRun.current) return) to suppress StrictMode.',
                right: 'Make effects idempotent with proper cleanup functions.',
                why: 'Double-invocation never runs in production builds; ad-hoc guards break Fast Refresh and legitimate remounts.',
              },
            ],
            bestPractices: [
              'Leave <StrictMode> enabled at the root of every project you create.',
              'If migrating a large legacy subtree, wrap new features in <StrictMode> incrementally.',
              'Install React Developer Tools early and get comfortable inspecting hooks and profiler flamegraphs.',
            ],
            realWorld: [
              'Teams catch leaked WebSocket connections, duplicate analytics listeners, and stale interval timers within minutes because StrictMode triggers cleanup right away.',
              'Debugging a slow dropdown in production starts by reproducing it locally and recording one click in the DevTools Profiler.',
            ],
            performance:
              'StrictMode has zero performance overhead in production builds. In development, its extra render pass is intentionally noticeable so overly expensive renders stand out early.',
            whenToUse: {
              use: [
                'Always in development for new React apps and newly built subtrees.',
              ],
              avoid: [
                'Never delete it simply to silence a warning—fix the underlying side effect or scope it while migrating legacy code.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React StrictMode call components and effects twice in development?',
                a: 'To surface impure rendering logic (like mutating props or external variables) and missing effect cleanups early. If a component behaves identically when rendered twice and cleaned up properly, it is resilient to concurrent rendering and remounts.',
              },
              {
                q: 'Does StrictMode affect production users or bundle size?',
                a: 'No. All StrictMode double-invocations and checks are stripped out in production builds.',
              },
            ],
            insights: [
              'A component that breaks under StrictMode is already subtly buggy—StrictMode just stops the bug from waiting until Friday afternoon in production.',
              'If an effect genuinely must run once per actual user action (like charging a card or submitting an order), it belongs in an event handler, not in useEffect.',
            ],
          },
          docs: [
            { label: 'StrictMode API Reference', url: 'https://react.dev/reference/react/StrictMode' },
            { label: 'React Developer Tools', url: 'https://react.dev/learn/react-developer-tools' },
          ],
        },
      ],
    },
    {
      id: 'jsx-and-elements',
      title: 'JSX & Rendering Elements',
      summary:
        'Master JSX syntax rules, JavaScript expression slots, how the automatic JSX runtime compiles markup, and why Fragments matter.',
      lessons: [
        {
          id: 'jsx-syntax',
          title: 'JSX Syntax Essentials',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Write clean, valid JSX by understanding its three core rules: one root element, close every tag, and use camelCase attributes.',
          prerequisites: ['what-is-react'],
          related: ['jsx-expressions', 'jsx-vs-html-fragments'],
          quick: {
            explanation:
              'JSX is a syntax extension for JavaScript that lets you write HTML-like markup right inside your component functions. Because it compiles into JavaScript, it follows stricter syntax rules than browser HTML.',
            whatItMeans:
              'Return a single parent element (or Fragment <>...</>), close every tag including <img /> and <input />, and write JavaScript property names like className and htmlFor instead of class and for.',
            whyItExists:
              'Rendering logic and markup belong together in React components. JSX gives you readable visual structure without verbose nested function calls.',
            whereUsed:
              'Virtually every React component file (.tsx or .jsx).',
            example: {
              title: 'Valid JSX applying the three core rules',
              language: 'tsx',
              code: `export function ProfileForm() {
  return (
    <form className="profile-form">
      <label htmlFor="display-name">Display name</label>
      <input id="display-name" type="text" autoComplete="name" />
      <img src="/avatar.png" alt="User avatar" />
    </form>
  )
}`,
              explanation:
                'One root <form>, camelCase attributes (className, htmlFor, autoComplete), and self-closing <input /> and <img /> tags.',
            },
          },
          deep: {
            overview: [
              'HTML is famously forgiving—browsers silently close unclosed <p> or <li> tags and accept inconsistent casing. JSX is not HTML: it is JavaScript syntax transformed at build time into function calls, so syntax ambiguities become immediate compile errors.',
              'The rule to return a single root element exists because every JSX block compiles to a single expression (one function call returning one object). A JavaScript function cannot return two sibling objects simultaneously unless they are wrapped in a parent element or a Fragment (<>...</>).',
              'Attribute names mirror DOM JavaScript properties rather than HTML attribute strings. Reserved JS keywords like class and for become className and htmlFor; multi-word attributes like tabindex and maxlength become tabIndex and maxLength. The exceptions are aria-* and data-*, which keep their hyphens for historical and accessibility compatibility.',
            ],
            internals: [
              'JSX treats tag casing semantically: lowercase tags like <div> or <svg> compile to string names representing built-in host elements, while capitalized tags like <Button> compile to identifier references to JavaScript functions.',
              'Passing a boolean attribute without a value (<input disabled />) is shorthand for disabled={true}. Omitting it leaves it undefined/false. Avoid passing strings like disabled="false" because non-empty strings are truthy in JavaScript.',
              'Void elements like <br />, <hr />, <img />, and <input /> must explicitly include the closing slash so the JSX parser knows where the element ends.',
            ],
            examples: [
              {
                title: 'Inline style objects and aria/data attributes',
                language: 'tsx',
                code: `export function ProgressBar({ percent }: { percent: number }) {
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      data-testid="upload-progress"
    >
      <div
        className="progress-fill"
        style={{ width: \`\${percent}%\`, backgroundColor: '#2563eb' }}
      />
    </div>
  )
}`,
                explanation:
                  'aria-* and data-* keep hyphens, while style takes a JavaScript object with camelCase CSS property keys.',
                walkthrough: [
                  'Double braces {{ ... }} are not special JSX syntax—the outer braces enter JavaScript, and the inner braces define a plain object literal.',
                  'CSS properties like background-color become backgroundColor.',
                  'Numeric attributes like aria-valuenow={percent} pass real numbers rather than strings.',
                ],
              },
              {
                title: 'Handling SVG attributes in JSX',
                language: 'tsx',
                code: `export function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M4 10.5L8 14.5L16 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}`,
                explanation:
                  'SVG attributes follow the same camelCase rule in JSX (stroke-width becomes strokeWidth).',
                walkthrough: [
                  'Pasting raw SVG icons from Figma or the web requires converting hyphenated attributes to camelCase.',
                  'Using stroke="currentColor" lets the icon inherit the parent text color cleanly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Returning two adjacent JSX elements without a wrapper',
                wrong: `return (\n  <h1>Title</h1>\n  <p>Subtitle</p>\n)`,
                right: `return (\n  <>\n    <h1>Title</h1>\n    <p>Subtitle</p>\n  </>\n)`,
                why: 'Two sibling JSX expressions have no single return value. Wrapping in <>...</> groups them without adding an extra DOM node.',
              },
              {
                title: 'Passing a string to style or a boolean attribute',
                wrong: `<div style="color: red" />`,
                right: `<div style={{ color: 'red' }} />`,
                why: 'React expects style to be an object mapping camelCase CSS properties to values, not a raw CSS string.',
              },
              {
                title: 'Lowercase component name',
                wrong: `function badge() { return <span>New</span> }\n// Used as <badge />`,
                right: `function Badge() { return <span>New</span> }\n// Used as <Badge />`,
                why: 'JSX compiles lowercase tags into string DOM tag names ("badge"), so React renders an unknown HTML tag instead of calling your function.',
              },
            ],
            bestPractices: [
              'Always capitalize custom React component names (PascalCase).',
              'Prefer CSS classes or Tailwind utilities over inline style objects except for truly dynamic values (like computed widths or coordinates).',
              'Use <>...</> Fragments rather than pointless wrapper <div> elements that break Flexbox, Grid, or HTML table semantics.',
              'Let ESLint or TypeScript catch JSX attribute typos immediately in your editor.',
            ],
            realWorld: [
              'Converting static Figma/HTML prototypes into React components routinely involves running through the exact three checks: single root, self-closed tags, and camelCase properties.',
              'Accessible forms rely heavily on matching htmlFor on <label> with id on <input>.',
            ],
            performance:
              'JSX syntax itself has zero runtime cost beyond creating small element objects—and inline static objects do not meaningfully slow down typical components.',
            whenToUse: {
              use: [
                'Almost every React component; JSX keeps nested UI trees easy to scan.',
              ],
              avoid: [
                'Complex dynamic HTML sanitization or raw strings—never build JSX by concatenating strings.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does React use className and htmlFor instead of class and for?',
                a: 'Because JSX compiles into JavaScript where attributes become keys on a props object matching DOM properties, and class/for were reserved keywords in JavaScript.',
              },
              {
                q: 'Why must custom component names start with an uppercase letter in JSX?',
                a: 'The JSX compiler distinguishes built-in HTML tags from custom components by casing: lowercase emits a string tag name ("div"), while uppercase emits a variable reference to your component function.',
              },
            ],
            insights: [
              'Remember the double-curly trick: style={{ color: "red" }} is simply an object literal sitting inside a single JSX expression slot.',
              'In React 19, native custom elements (Web Components) work much more smoothly with properties and custom events than in earlier React versions.',
            ],
          },
          docs: [
            { label: 'Writing Markup with JSX', url: 'https://react.dev/learn/writing-markup-with-jsx' },
            { label: 'Keeping Components Pure', url: 'https://react.dev/learn/keeping-components-pure' },
          ],
        },
        {
          id: 'jsx-expressions',
          title: 'JavaScript Expressions in JSX',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Use curly braces to embed dynamic values, calculations, function calls, and safe rendering rules inside JSX.',
          prerequisites: ['jsx-syntax'],
          related: ['conditional-rendering', 'lists-and-keys'],
          quick: {
            explanation:
              'Inside JSX, curly braces { ... } open a window back into JavaScript. Anything that evaluates to a value (an expression) can go inside—variables, math, template strings, ternary expressions, and .map() calls.',
            whatItMeans:
              'Expressions work (a ? b : c, user.name, formatDate(d)). Statements do not (if/else blocks, for loops, switch statements).',
            whyItExists:
              'Instead of learning a separate template language with custom loop directives (like v-for or *ngIf), React lets you use standard JavaScript directly.',
            whereUsed:
              'Everywhere dynamic text, computed attributes, formatted dates, or transformed lists appear in UI.',
            example: {
              title: 'Embedding expressions as text and attributes',
              language: 'tsx',
              code: `export function GreetingCard({ firstName, streak }: { firstName: string; streak: number }) {
  const label = \`\${firstName}'s streak\`

  return (
    <article aria-label={label}>
      <h2>Welcome back, {firstName.toUpperCase()}</h2>
      <p>{streak} {streak === 1 ? 'day' : 'days'} in a row</p>
    </article>
  )
}`,
              explanation:
                'Notice strings use quotes, while dynamic expressions use curly braces—never mix quotes around curly braces like aria-label="{label}".',
            },
          },
          deep: {
            overview: [
              'A helpful mental model is to think of every { ... } inside JSX as an argument passed to a JavaScript function. That immediately explains why if statements and for loops fail inside curly braces: you cannot pass an if block as a function argument in JS, only an expression that produces a value.',
              'React has specific rules for what each JavaScript value renders inside JSX children: strings and numbers render as text; arrays of renderable items render sequentially; booleans (true, false), null, and undefined render nothing at all.',
              'Plain objects (like { name: "Aoi" }) are NOT valid JSX children and throw a runtime error ("Objects are not valid as a React child"). If you want to inspect an object while debugging, serialize it with JSON.stringify(obj, null, 2).',
            ],
            internals: [
              'Because the number 0 is falsy in JavaScript yet IS a renderable value in React, writing {count && <Badge />} renders a literal stray "0" on screen whenever count is 0.',
              'React escapes every string placed inside { ... } before writing it to the DOM as a text node. If a user submits <script>alert(1)</script>, React prints those exact characters safely instead of executing them.',
              'Function values (like {() => ...}) are valid for event handler props such as onClick, not as JSX children—passing a function as a child warns and renders nothing.',
            ],
            examples: [
              {
                title: 'Computing complex values before the return statement',
                language: 'tsx',
                code: `interface InvoiceProps {
  items: { label: string; cents: number }[]
  taxRate: number
}

export function InvoiceTotal({ items, taxRate }: InvoiceProps) {
  const subtotal = items.reduce((sum, item) => sum + item.cents, 0)
  const total = subtotal * (1 + taxRate)
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(total / 100)

  return <strong className="tabular-nums">{formatted}</strong>
}`,
                explanation:
                  'Calculating and formatting in local variables keeps JSX readable and avoids deeply nested inline expressions.',
                walkthrough: [
                  'All arithmetic and Intl formatting happen in plain JavaScript above return.',
                  'The returned JSX stays a single clean line with clear semantics.',
                  'tabular-nums prevents layout jitter when digits update.',
                ],
              },
              {
                title: 'Safe rendering rules across JavaScript types',
                language: 'tsx',
                code: `export function TypeDemo({ count, user }: { count: number; user: { name: string } | null }) {
  return (
    <div>
      {/* Renders nothing for boolean / null / undefined */}
      {null}
      {false}
      {undefined}

      {/* Safe: converts count to boolean before && */}
      {count > 0 && <span>{count} pending</span>}

      {/* Safe: accesses a string property rather than rendering the object itself */}
      <p>{user ? user.name : 'Guest'}</p>
    </div>
  )
}`,
                explanation:
                  'Explicitly guard numeric counts with count > 0 and extract string/number properties from objects.',
                walkthrough: [
                  'null, false, and undefined produce zero DOM output.',
                  'count > 0 evaluates to a boolean, so 0 never accidentally appears on screen.',
                  'Rendering user directly would throw; rendering user.name outputs plain text.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Wrapping curly braces in quotes',
                wrong: `<img src="{avatarUrl}" alt="Avatar" />`,
                right: `<img src={avatarUrl} alt="Avatar" />`,
                why: 'Quotes tell JSX to pass the literal text "{avatarUrl}" as the image URL instead of evaluating the variable.',
              },
              {
                title: 'Rendering a plain object directly',
                wrong: `<p>{user}</p>`,
                right: `<p>{user.name}</p>`,
                why: 'React throws an error because it does not know how to convert an arbitrary object into DOM nodes.',
              },
              {
                title: 'Leaking 0 with logical AND',
                wrong: `{messages.length && <UnreadBadge count={messages.length} />}`,
                right: `{messages.length > 0 && <UnreadBadge count={messages.length} />}`,
                why: '0 && <UnreadBadge /> evaluates to 0, which React renders literally as the digit "0".',
              },
            ],
            bestPractices: [
              'Keep JSX expression slots short; compute complex values in variables above the return statement.',
              'Use Intl.NumberFormat and Intl.DateTimeFormat for locale-safe formatting rather than string concatenation.',
              'Always make the left side of && in JSX a strict boolean (Boolean(x) or count > 0).',
              'Use comments cleanly as {/* comment */} inside JSX.',
            ],
            realWorld: [
              'Financial tables format currencies and percentages cleanly inside reusable expression helpers.',
              'Dynamic class names assemble cleanly with template literals or small utilities like clsx.',
            ],
            performance:
              'Expressions inside a component re-run on every render. Simple math, string formatting, and short array filters are negligible; only move heavy parsing or large dataset sorting into memoization when profiling shows real cost.',
            whenToUse: {
              use: [
                'Any time markup depends on props, state, or derived calculations.',
              ],
              avoid: [
                'Deeply nested ternary expressions inside JSX—extract a helper function or early return instead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why does {count && <Badge />} print "0" when count is 0?',
                a: 'In JavaScript, 0 && <Badge /> short-circuits and returns the number 0. Unlike false, null, or undefined, React renders numbers directly as text nodes, so 0 appears on screen.',
              },
              {
                q: 'Why can’t you put an if statement directly inside JSX curly braces?',
                a: 'Curly braces represent function-argument expression positions in the compiled JS call. An if block is a statement that produces no value, so it is a syntax error in an expression slot.',
              },
            ],
            insights: [
              'Because React uses plain JavaScript expressions, standard JS debugging tools—breakpoints, const variables, and TypeScript narrowing—work automatically inside components.',
              'Automatic text escaping makes standard JSX remarkably resilient against XSS, unlike string-based templates or dangerouslySetInnerHTML.',
            ],
          },
          docs: [
            { label: 'JavaScript in JSX with Curly Braces', url: 'https://react.dev/learn/javascript-in-jsx-with-curly-braces' },
          ],
        },
        {
          id: 'jsx-compilation',
          title: 'How JSX Compiles (Automatic JSX Runtime)',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Look under the hood at how Vite, SWC, and Babel transform JSX into react/jsx-runtime calls and immutable React element objects.',
          prerequisites: ['jsx-syntax', 'jsx-expressions'],
          related: ['virtual-dom-elements', 'reconciliation-diffing'],
          quick: {
            explanation:
              'Browsers do not understand JSX. Before your code runs, your compiler converts every JSX tag into plain JavaScript calls to _jsx() or _jsxs() from react/jsx-runtime, which return lightweight element objects.',
            whatItMeans:
              'With the modern automatic JSX runtime, you no longer need import React from "react" at the top of every file—the compiler imports the runtime helper automatically.',
            whyItExists:
              'Understanding compilation removes all mystery from JSX: you instantly see why component names are capitalized, why key is separated from props, and why JSX creates no DOM nodes directly.',
            whereUsed:
              'Debugging build configs (tsconfig.json jsx option), interpreting stack traces, and building custom renderers or compiler plugins.',
            example: {
              title: 'Before and after the automatic JSX transform',
              language: 'tsx',
              code: `// What you write:
export function Banner({ title }: { title: string }) {
  return (
    <section className="banner">
      <h1>{title}</h1>
      <p>Ready to build</p>
    </section>
  )
}

// Separate file: what the compiler roughly emits.
import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime'

export function CompiledBanner({ title }: { title: string }) {
  return _jsxs('section', {
    className: 'banner',
    children: [
      _jsx('h1', { children: title }),
      _jsx('p', { children: 'Ready to build' }),
    ],
  })
}`,
              explanation:
                'Every tag becomes a _jsx (single/no child) or _jsxs (static array of multiple children) call returning a plain JS object.',
            },
          },
          deep: {
            overview: [
              'In React’s early years, the classic transform turned <div>hi</div> into React.createElement("div", null, "hi"). That forced every single file containing JSX to keep React in scope—even if the file never referenced React anywhere else.',
              'Modern React uses the automatic JSX runtime (configured via "jsx": "react-jsx" in tsconfig.json). Compilers like SWC, Babel, esbuild, and oxc automatically import jsx, jsxs, and Fragment from react/jsx-runtime (or react/jsx-dev-runtime in development, which attaches source file and line info for better warnings).',
              'Crucially, executing _jsx(...) does NOT touch the browser DOM and does NOT even call a child component function right away. It simply allocates a plain, frozen-in-dev description object holding type, key, and props. React decides when and whether to actually invoke child functions during reconciliation.',
            ],
            internals: [
              'Notice the subtle difference between _jsx and _jsxs: the compiler uses _jsxs when an element has a static list of multiple children (like <h1> and <p> inside <section>). That lets React know the children array came from static source structure and does not need dynamic key warnings like array.map() results do.',
              'In the automatic transform, key is extracted as the third argument to _jsx(type, props, key) rather than living inside the props object! That is why props.key is never accessible inside a child component, and why spreading {...props} that contains a key property became a special warning case in React 19.',
              'Every element object carries a $$typeof symbol (Symbol(react.transitional.element) in React 19). Because Symbols cannot be serialized through JSON.parse(), an attacker who injects raw JSON into your API response cannot trick React into treating that JSON object as a live component tree.',
            ],
            examples: [
              {
                title: 'TypeScript configuration for the automatic runtime',
                language: 'json',
                code: `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "jsx": "react-jsx",
    "strict": true
  }
}`,
                explanation:
                  'Setting "jsx": "react-jsx" matches Vite’s React plugin so TypeScript validates modern React 19 JSX without requiring default React imports.',
                walkthrough: [
                  '"react-jsx" targets the production automatic transform (react/jsx-runtime).',
                  'Use "react-jsx" (not "react" or "preserve" unless another framework specifically asks for "preserve").',
                  'Notice you do not import React just to write JSX; you only import specific hooks or types like useState or ReactNode.',
                ],
              },
              {
                title: 'Why key is never inside props and how ref works in React 19',
                language: 'tsx',
                code: `import type { Ref } from 'react'

interface TextFieldProps {
  label: string
  ref?: Ref<HTMLInputElement>
}

// In React 19, ref is passed as a regular prop (no forwardRef wrapper required).
// key is still reserved and stripped by the JSX runtime.
export function TextField({ label, ref }: TextFieldProps) {
  return (
    <label>
      <span>{label}</span>
      <input ref={ref} type="text" />
    </label>
  )
}`,
                explanation:
                  'React 19 lets function components accept ref directly as a prop, while key remains a special third argument to _jsx().',
                walkthrough: [
                  'Before React 19, both key and ref were stripped from props and required React.forwardRef.',
                  'Now only key stays outside props in _jsx(TextField, { label, ref }, key).',
                  'If you need an item’s ID inside the child component, pass it under a regular prop name like id or itemId.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Adding unnecessary import React from "react" everywhere',
                wrong: `import React from 'react'\n\nexport function Title() {\n  return <h1>Hello</h1>\n}`,
                right: `export function Title() {\n  return <h1>Hello</h1>\n}`,
                why: 'With the automatic JSX runtime, importing the default React object is unused boilerplate. Import only named exports you actually call (useState, useMemo, type ReactNode).',
              },
              {
                title: 'Trying to read props.key inside a component',
                wrong: `function Card({ key, title }: { key: string; title: string }) {\n  return <div data-id={key}>{title}</div>\n}`,
                right: `function Card({ id, title }: { id: string; title: string }) {\n  return <div data-id={id}>{title}</div>\n}`,
                why: 'The JSX runtime extracts key into its own argument slot for reconciliation; inside Card, key is always undefined.',
              },
              {
                title: 'Spreading an object containing key alongside props',
                wrong: `<Item {...itemPropsWithKey} />`,
                right: `<Item key={item.id} title={item.title} />`,
                why: 'Mixing key inside a spread object breaks static key extraction and triggers a React warning (and falls back to the slower legacy element path).',
              },
            ],
            bestPractices: [
              'Ensure tsconfig.json specifies "jsx": "react-jsx" so IDE checks match Vite’s transform.',
              'Import only named APIs from react rather than default-importing the whole React namespace.',
              'Pass explicit key attributes directly on JSX elements rather than spreading them from objects.',
              'Remember React elements are lightweight immutable values—never try to mutate element.props after creation.',
            ],
            realWorld: [
              'Custom design libraries (like Emotion or Theme UI) swap the jsxImportSource pragma to inject custom styling logic during JSX compilation.',
              'Security audits rely on React’s Symbol check ($$typeof) to verify JSON API payloads cannot synthesize executable React elements.',
            ],
            performance:
              'The automatic JSX runtime avoids creating unnecessary clones of props and separates static children (_jsxs) from dynamic arrays. Element objects are small and short-lived, making them friendly to modern JS garbage collectors.',
            whenToUse: {
              use: [
                'Use the default automatic transform ("react-jsx") in all modern React 19 applications.',
              ],
              avoid: [
                'Do not manually write React.createElement calls unless you are authoring runtime-agnostic code without a JSX compiler.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between the classic and automatic JSX transforms?',
                a: 'The classic transform compiled JSX to React.createElement(), requiring import React in every file. The automatic transform imports _jsx/_jsxs directly from react/jsx-runtime, eliminating boilerplate imports and enabling minor runtime optimizations like separating key from props.',
              },
              {
                q: 'Does evaluating <Child /> immediately execute the Child function?',
                a: 'No. Evaluating JSX only creates a plain React element object whose type property points to Child. React itself decides when to call Child during the render phase.',
              },
              {
                q: 'Why does React tag element objects with a Symbol ($$typeof)?',
                a: 'To protect against XSS attacks involving JSON payloads. Because JSON cannot represent JavaScript Symbols, an object deserialized from untrusted JSON can never forge a valid React element.',
              },
            ],
            insights: [
              'Seeing JSX as _jsx(type, props, key) immediately explains why JSX needs one root, why comments use {/* */}, and why keys stay out of props.',
              'React 19’s Symbol name transitioned to react.transitional.element as part of unifying client and server element handling.',
              'The upcoming React Compiler builds on the exact same JSX compilation step to insert fine-grained memoization automatically.',
            ],
          },
          docs: [
            { label: 'React Blog: The New JSX Transform', url: 'https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html' },
            { label: 'React 19 Release Notes', url: 'https://react.dev/blog/2024/12/05/react-19' },
          ],
        },
        {
          id: 'jsx-vs-html-fragments',
          title: 'JSX vs HTML & Fragments',
          level: 'Beginner',
          readTime: '5 min',
          summary:
            'Spot the exact differences between HTML and JSX—and group sibling elements cleanly with Fragments without bloating the DOM.',
          prerequisites: ['jsx-syntax'],
          related: ['lists-and-keys', 'jsx-compilation'],
          quick: {
            explanation:
              'Fragments (<>...</> or <Fragment key={...}>) let you return multiple sibling elements from a component without adding an unnecessary wrapper <div> to the real DOM.',
            whatItMeans:
              'Use shorthand <>...</> for normal grouping, and explicit <Fragment key={id}>...</Fragment> whenever you need to attach a key inside a .map() loop.',
            whyItExists:
              'Extra wrapper divs break semantic HTML (<dl>, <table>, <ul>) and disrupt CSS Flexbox and Grid layouts where direct parent-child relationships matter.',
            whereUsed:
              'Table rows/cells, definition list pairs (<dt>/<dd>), navigation groups, and component returns that contain sibling headings and bodies.',
            example: {
              title: 'Returning table cells without breaking HTML validity',
              language: 'tsx',
              code: `function UserCells({ name, role }: { name: string; role: string }) {
  return (
    <>
      <td>{name}</td>
      <td>{role}</td>
    </>
  )
}

export function UserRow({ name, role }: { name: string; role: string }) {
  return (
    <tr>
      <UserCells name={name} role={role} />
    </tr>
  )
}`,
              explanation:
                'Wrapping the two <td> elements in a <div> would create invalid table HTML. A Fragment leaves both <td> nodes as direct children of <tr>.',
            },
          },
          deep: {
            overview: [
              'While JSX looks almost identical to HTML, several everyday habits differ: comments use {/* ... */} instead of <!-- ... -->, whitespace across line breaks collapses differently than in hand-written HTML, and boolean attributes like checked or value behave as React-controlled values if passed directly.',
              'Extra wrapper <div> elements are one of the most common causes of subtle CSS bugs. Flexbox (display: flex) and CSS Grid (display: grid) only arrange direct children; inserting a random <div> between a grid container and its items collapses the layout unexpectedly.',
              'React’s Fragment API solves this cleanly at zero DOM cost. It satisfies JSX’s single-root rule during compilation while instructing the renderer to append the Fragment’s children straight into the parent DOM node.',
            ],
            internals: [
              'In compiled output, <>...</> simply passes Fragment (imported from react/jsx-runtime) as the element type. During reconciliation, React recognizes the react.fragment Symbol and traverses its children directly without creating an HTMLElement wrapper.',
              'The shorthand syntax <>...</> cannot accept any props at all—not even key. When rendering paired siblings inside a list (such as <dt> and <dd> inside a <dl>), import Fragment explicitly from react and write <Fragment key={item.id}>.',
              'Note that Fragments do NOT eliminate React’s tree structure: each Fragment still has a Fiber node in memory so React can track keys and reconcile child arrays accurately.',
            ],
            examples: [
              {
                title: 'Keyed Fragment inside a definition list',
                language: 'tsx',
                code: `import { Fragment } from 'react'

interface Spec {
  id: string
  term: string
  detail: string
}

export function SpecList({ specs }: { specs: Spec[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
      {specs.map((spec) => (
        <Fragment key={spec.id}>
          <dt className="font-medium">{spec.term}</dt>
          <dd className="text-neutral-600">{spec.detail}</dd>
        </Fragment>
      ))}
    </dl>
  )
}`,
                explanation:
                  'Using <Fragment key={spec.id}> preserves the two-column CSS Grid and valid <dl>/<dt>/<dd> semantics.',
                walkthrough: [
                  'Shorthand <> cannot carry a key prop—explicit Fragment is required inside .map().',
                  'Each <dt> and <dd> remains a direct child of the CSS Grid container.',
                  'Screen readers interpret the definition list properly with no stray div wrappers.',
                ],
              },
              {
                title: 'Quick HTML-to-JSX translation cheatsheet',
                language: 'text',
                code: `HTML                              JSX
────────────────────────────────  ─────────────────────────────
<div class="card">                <div className="card">
<label for="email">               <label htmlFor="email">
<input type="text" tabindex="2">  <input type="text" tabIndex={2} />
<div style="margin-top: 8px">     <div style={{ marginTop: 8 }}>
<!-- note -->                     {/* note */}
<textarea>hello</textarea>        <textarea defaultValue="hello" />`,
                explanation:
                  'Keep these six mappings in mind whenever translating static HTML snippets into components.',
                walkthrough: [
                  'Use defaultValue on uncontrolled <input>/<textarea> rather than nesting text inside <textarea>.',
                  'Numeric CSS unitless/pixel values like marginTop: 8 automatically become "8px" in React inline styles.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using shorthand <> inside .map() with no key',
                wrong: `items.map((item) => (\n  <>\n    <dt>{item.term}</dt>\n    <dd>{item.def}</dd>\n  </>\n))`,
                right: `items.map((item) => (\n  <Fragment key={item.id}>\n    <dt>{item.term}</dt>\n    <dd>{item.def}</dd>\n  </Fragment>\n))`,
                why: 'Shorthand <> cannot take a key prop, causing React’s missing-key warning and broken reconciliation during reorders.',
              },
              {
                title: 'Wrapping HTML comments around JSX',
                wrong: `<div><!-- sidebar --></div>`,
                right: `<div>{/* sidebar */}</div>`,
                why: 'HTML comments are invalid JSX syntax and immediately cause a compile error.',
              },
            ],
            bestPractices: [
              'Default to <>...</> when a component only needs to return multiple sibling elements without extra styling or semantics.',
              'Use semantic wrapper elements (<section>, <article>, <nav>, <ul>) when they carry meaning—do not replace meaningful landmarks with Fragments.',
              'Use explicit <Fragment key={...}> whenever a list item outputs more than one sibling node.',
            ],
            realWorld: [
              'Data grids and tables split complex row cells into modular subcomponents wrapped in Fragments so column alignment never breaks.',
              'Metadata panels pair labels and values in two-column CSS Grids using keyed Fragments inside <dl>.',
            ],
            performance:
              'Fragments avoid inserting unnecessary DOM nodes, which slightly reduces DOM size, CSS selector matching work, and layout cost on large tables and lists.',
            whenToUse: {
              use: [
                'Returning sibling elements inside tables, lists, flex/grid containers, or layout-less helper components.',
              ],
              avoid: [
                'When you actually need a DOM element for styling, positioning, focus, refs, or ARIA landmark roles.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between <>...</> and <Fragment>...</Fragment>?',
                a: 'They behave identically at runtime, except the explicit <Fragment> form accepts a key prop—required when returning multiple sibling nodes inside a .map() loop.',
              },
              {
                q: 'Why can’t you attach a ref or className to a Fragment?',
                a: 'A Fragment produces no DOM node of its own, so there is no element to apply CSS classes to or point a ref at.',
              },
            ],
            insights: [
              'Inspecting a rendered page in DevTools reveals "div soup" fast—Fragments are the easiest way to keep your HTML semantic and shallow.',
              'Because Fragments only allow key (and no other props), if you ever need to add spacing or gap between a component’s children, control layout from the parent flex/grid container.',
            ],
          },
          docs: [
            { label: 'Fragment API Reference', url: 'https://react.dev/reference/react/Fragment' },
            { label: 'Writing Markup with JSX', url: 'https://react.dev/learn/writing-markup-with-jsx' },
          ],
        },
      ],
    },
    {
      id: 'components-and-props',
      title: 'Components & Props',
      summary:
        'Design clean, composable function components with well-typed props, defaults, children slots, and pure rendering behavior.',
      lessons: [
        {
          id: 'functional-components',
          title: 'Function Components',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Author reusable UI building blocks as modern function components—learning naming, file organization, and why components must never be nested.',
          prerequisites: ['jsx-syntax'],
          related: ['props-defaults', 'children-composition-basics', 'pure-rendering-basics'],
          quick: {
            explanation:
              'A React component is a plain JavaScript function whose name starts with an uppercase letter and that returns JSX (or null). You compose an entire application by nesting components inside other components.',
            whatItMeans:
              'Every visible region—a button, navbar, chart card, or whole page—is a function you can reuse, test, and reason about independently.',
            whyItExists:
              'Components give UI architecture the same modularity that functions give regular code: encapsulation, clear inputs, and reuse without copy-pasting markup.',
            whereUsed:
              'Every screen and widget in modern React 19 applications. Class components are legacy and no longer written for new UI.',
            example: {
              title: 'A clean, modern function component',
              language: 'tsx',
              code: `export default function SectionHeader() {
  return (
    <header className="section-header">
      <h2>Release Notes</h2>
      <p>Recent updates across the platform.</p>
    </header>
  )
}`,
              explanation:
                'Uppercase name, single clear responsibility, plain JSX return value—and exported so other files can import and reuse it.',
            },
          },
          deep: {
            overview: [
              'In modern React 19, function components are the standard way to write components. (The only exception left in React is Error Boundaries, which still rely on class lifecycle methods unless you use a library like react-error-boundary.)',
              'Each component should live at module top level and do one cohesive job well. If a component grows past 150–200 lines mixing data fetching, layout, and three modals, split out named subcomponents until each piece reads clearly from top to bottom.',
              'Remember the golden rule of component declaration: never define a component function inside another component function. Doing so creates a brand-new function reference on every render, forcing React to destroy and remount that subtree—wiping out local state and input focus every time the parent updates.',
            ],
            internals: [
              'React identifies whether two elements at the same position represent the same component instance by checking element.type === previousElement.type by reference equality.',
              'When you nest function Child() inside function Parent(), Parent creates a fresh Child function object on every render. Even though the code looks identical, newChild !== oldChild, so React unmounts the old DOM subtree and mounts a brand-new one from scratch.',
              'Defining components at module scope keeps their function reference stable for the lifetime of the app, letting React update props in place while preserving state and focus.',
            ],
            examples: [
              {
                title: 'Named exports vs default export in a component module',
                language: 'tsx',
                code: `// Focused helper component kept private to the module (or named-exported)
function AvatarMark({ initials }: { initials: string }) {
  return <span className="avatar-mark">{initials}</span>
}

export function AuthorCard({ name, initials }: { name: string; initials: string }) {
  return (
    <div className="author-card">
      <AvatarMark initials={initials} />
      <span>{name}</span>
    </div>
  )
}

export default AuthorCard`,
                explanation:
                  'Small helper components can stay in the same file at top level until another module needs to reuse them.',
                walkthrough: [
                  'AvatarMark is declared at top level—NOT inside AuthorCard—so its reference stays stable.',
                  'Keeping tiny related helpers together reduces premature file fragmentation.',
                  'When a second feature needs AvatarMark, move it into its own shared file.',
                ],
              },
              {
                title: 'Extracting a clear component boundary',
                language: 'tsx',
                code: `export function DashboardPage() {
  return (
    <main className="dashboard">
      <SidebarNav />
      <section className="dashboard-content">
        <MetricsGrid />
        <RecentActivity />
      </section>
    </main>
  )
}

function SidebarNav() {
  return <nav aria-label="Main">Sidebar</nav>
}

function MetricsGrid() {
  return <div className="metrics">Metrics</div>
}

function RecentActivity() {
  return <div>Recent activity</div>
}`,
                explanation:
                  'Reading DashboardPage reads like an outline of the screen rather than a wall of nested divs.',
                walkthrough: [
                  'Each region has a descriptive, domain-specific name.',
                  'Layout structure stays obvious at a glance inside DashboardPage.',
                  'Each subcomponent can evolve state and tests independently.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Defining a component inside another component',
                wrong: `function Parent() {\n  function InnerInput() {\n    const [val, setVal] = useState('')\n    return <input value={val} onChange={(e) => setVal(e.target.value)} />\n  }\n  return <InnerInput />\n}`,
                right: `function InnerInput() {\n  const [val, setVal] = useState('')\n  return <input value={val} onChange={(e) => setVal(e.target.value)} />\n}\n\nfunction Parent() {\n  return <InnerInput />\n}`,
                why: 'Every render of Parent generates a new InnerInput function reference, causing React to unmount and remount the input—losing focus and wiping typed text.',
              },
              {
                title: 'Forgetting return parentheses after a line break',
                wrong: `export function Note() {\n  return\n    <p>Hello</p>\n}`,
                right: `export function Note() {\n  return (\n    <p>Hello</p>\n  )\n}`,
                why: 'JavaScript automatic semicolon insertion treats a bare return followed by a newline as return undefined.',
              },
            ],
            bestPractices: [
              'Always declare components at top level of a module.',
              'Start small and split components when a section gains its own state, repeats, or becomes hard to scan.',
              'Give components clear, domain-oriented PascalCase names (PricingTier, not Box2).',
              'Use function declarations (export function Card()) for clean stack traces in DevTools.',
            ],
            realWorld: [
              'Design systems expose predictable top-level function components (Button, Dialog, Tabs) composed together by product teams.',
              'Feature pages typically read like a table of contents delegating details to focused subcomponents.',
            ],
            performance:
              'Small, well-scoped components isolate state changes naturally: updating local state inside one leaf component only re-renders that branch instead of the entire page.',
            whenToUse: {
              use: [
                'For all new UI components in React 19.',
              ],
              avoid: [
                'Over-abstracting a 3-line one-off snippet into its own separate file before it adds clarity or reuse.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What happens if you declare a child component inside a parent component’s body?',
                a: 'A new function reference is created on every parent render. React sees a different component type, unmounts the previous instance (losing state, DOM focus, and running cleanups), and mounts a brand-new instance.',
              },
              {
                q: 'Why does React prefer function components over class components today?',
                a: 'Function components are simpler, avoid this-binding bugs, pair naturally with Hooks for reusing stateful logic, and align with React 19 features and compiler optimizations.',
              },
            ],
            insights: [
              'Every file that exports a component in Vite should ideally export only components so React Fast Refresh preserves state reliably during edits.',
              'Good component names describe what something is in the domain, not how it happens to be styled.',
            ],
          },
          docs: [
            { label: 'Your First Component', url: 'https://react.dev/learn/your-first-component' },
            { label: 'Importing and Exporting Components', url: 'https://react.dev/learn/importing-and-exporting-components' },
          ],
        },
        {
          id: 'props-defaults',
          title: 'Props & Default Values',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Pass data into components using typed, immutable props with clean JavaScript destructuring and default values.',
          prerequisites: ['functional-components'],
          related: ['children-composition-basics', 'pure-rendering-basics'],
          quick: {
            explanation:
              'Props are the single argument object passed into a component function. They let a parent customize how a child looks or behaves—just like function parameters configure regular functions.',
            whatItMeans:
              'Props flow strictly downward and are read-only (immutable). Use TypeScript interfaces for shape safety and JS default parameter syntax for sensible fallbacks.',
            whyItExists:
              'Without props, every component would be hardcoded to render the exact same content. Props make a single component serve hundreds of distinct instances.',
            whereUsed:
              'Configuring text, variants, disabled flags, numeric data, and event callbacks on every reusable component.',
            example: {
              title: 'Typed props with destructured default values',
              language: 'tsx',
              code: `interface BadgeProps {
  label: string
  tone?: 'neutral' | 'success' | 'warning'
  size?: 'sm' | 'md'
}

export function Badge({ label, tone = 'neutral', size = 'md' }: BadgeProps) {
  return (
    <span className={\`badge badge-\${tone} badge-\${size}\`}>
      {label}
    </span>
  )
}`,
              explanation:
                'Callers only have to supply label; tone and size fall back automatically when omitted or explicitly undefined.',
            },
          },
          deep: {
            overview: [
              'React always invokes a component function with a single props object: <Badge label="New" /> calls Badge({ label: "New" }). Destructuring right in the parameter list makes every expected input immediately visible at the top of the file.',
              'TypeScript transforms props into self-documenting contracts. Defining a literal union like tone?: "neutral" | "success" | "warning" gives editors instant autocomplete and prevents typos at compile time rather than leaving broken CSS classes at runtime.',
              'Critically, a component must never mutate its props. If a component needs data to change over time in response to user input, the parent owns that state and passes both the current value and an update callback down as props.',
            ],
            internals: [
              'JavaScript default parameters (size = "md") trigger only when the prop is omitted or strictly undefined. Passing size={null} or size="" keeps null or ""—which is useful when you want to distinguish "not specified" from "intentionally empty".',
              'Because props are frozen in React development mode, trying to assign props.label = "Changed" throws a TypeError immediately rather than silently corrupting the parent’s data.',
              'Note that legacy defaultProps on function components was completely removed in React 19 in favor of native JavaScript default parameters.',
            ],
            examples: [
              {
                title: 'Forwarding native HTML button props cleanly with rest syntax',
                language: 'tsx',
                code: `import type { ComponentPropsWithoutRef } from 'react'

interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'ghost'
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={\`btn btn-\${variant} \${className}\`.trim()}
      {...rest}
    />
  )
}`,
                explanation:
                  'Extending ComponentPropsWithoutRef<"button"> lets callers use every standard attribute (disabled, onClick, aria-label) without manually re-declaring them.',
                walkthrough: [
                  'Defaulting type="button" prevents unintended form submissions inside <form>.',
                  'Destructuring className lets you merge custom classes safely instead of overwriting btn classes.',
                  'Spreading ...rest forwards remaining native attributes cleanly.',
                ],
              },
              {
                title: 'Passing a new object prop intentionally vs spreading blindly',
                language: 'tsx',
                code: `interface UserSummaryProps {
  name: string
  email: string
  role: string
}

export function UserSummary({ name, email, role }: UserSummaryProps) {
  return (
    <div className="user-summary">
      <strong>{name}</strong>
      <span>{email}</span>
      <small>{role}</small>
    </div>
  )
}

// Clear, minimal call site: only pass what UserSummary actually reads
export function AccountHeader({ user }: { user: UserSummaryProps & { passwordHash: string } }) {
  return <UserSummary name={user.name} email={user.email} role={user.role} />
}`,
                explanation:
                  'Passing explicit props documents dependencies clearly and avoids accidentally forwarding sensitive or invalid attributes to DOM elements.',
                walkthrough: [
                  'UserSummary declares the exact minimal props it needs.',
                  'passwordHash never enters UserSummary.',
                  'Refactoring UserSummary’s interface later immediately highlights affected call sites via TypeScript.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using deprecated defaultProps on function components',
                wrong: `Badge.defaultProps = { size: 'md' }`,
                right: `function Badge({ label, size = 'md' }: BadgeProps) { ... }`,
                why: 'React 19 removed support for defaultProps on function components. Native JavaScript default parameters are faster, standard JS, and properly typed by TypeScript.',
              },
              {
                title: 'Mutating an object or array received via props',
                wrong: `function SortedList({ items }: { items: string[] }) {\n  items.sort()\n  return <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>\n}`,
                right: `function SortedList({ items }: { items: string[] }) {\n  const sorted = items.toSorted()\n  return <ul>{sorted.map((x) => <li key={x}>{x}</li>)}</ul>\n}`,
                why: 'items.sort() mutates the parent’s array in place, causing subtle UI inconsistencies. Use toSorted() or [...items].sort() instead.',
              },
              {
                title: 'Passing a default object literal when reference stability matters later',
                wrong: `function Chart({ options = {} }) { /* options is a new {} every render */ }`,
                right: `const DEFAULT_OPTIONS = {}\nfunction Chart({ options = DEFAULT_OPTIONS }) { ... }`,
                why: 'A default object literal creates a new reference on every render, which can trigger unnecessary useEffect runs if options is in a dependency array.',
              },
            ],
            bestPractices: [
              'Keep prop surfaces small and specific—prefer passing id/title/status instead of a massive unrelated database record when only three fields are used.',
              'Use native ES6 destructuring defaults instead of defaultProps.',
              'Use discriminated union types when two props only make sense together (e.g., mode: "link" with href vs mode: "button" with onClick).',
              'Avoid indiscriminate {...props} spreading on domain components; reserve it for thin wrappers around native HTML elements.',
            ],
            realWorld: [
              'Design system primitives (Button, Input, Select) extend native HTML prop types so accessibility attributes always pass through.',
              'Feature components accept minimal typed props so they remain easy to render in isolation inside tests or Storybook.',
            ],
            performance:
              'Props themselves are cheap references. Passing minimal explicit props also makes future memoization boundaries (if ever needed) far more effective.',
            whenToUse: {
              use: [
                'Passing data, configuration flags, or event callbacks from a parent to a child.',
              ],
              avoid: [
                'Threading the same prop passively through 6 intermediate layers that never read it ("prop drilling")—consider component composition or Context instead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Are props mutable inside a child component?',
                a: 'No. Props are strictly read-only. If a value needs to change, the owner manages it in state and passes down a new value along with a callback prop for requesting changes.',
              },
              {
                q: 'When does a destructured default prop value apply?',
                a: 'Only when the prop is omitted or explicitly undefined. Passing null, 0, false, or an empty string keeps those values rather than triggering the default.',
              },
            ],
            insights: [
              'In React 19, ref is now just another prop you can accept directly in your component signature without wrapping in forwardRef.',
              'Good TypeScript prop types often catch design flaws before you write a line of JSX: if a component has 15 optional booleans, it probably wants composition instead.',
            ],
          },
          docs: [
            { label: 'Passing Props to a Component', url: 'https://react.dev/learn/passing-props-to-a-component' },
            { label: 'Using TypeScript with React', url: 'https://react.dev/learn/typescript' },
          ],
        },
        {
          id: 'children-composition-basics',
          title: 'Composition & the children Prop',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Build flexible container components by accepting JSX through children and named slot props instead of piling up configuration flags.',
          prerequisites: ['props-defaults'],
          related: ['component-composition', 'functional-components'],
          quick: {
            explanation:
              'Whatever JSX you place between a component’s opening and closing tags is automatically passed to it as a prop named children. It lets wrapper components—cards, modals, layouts, tabs—stay completely agnostic about what lives inside them.',
            whatItMeans:
              'Instead of inventing rigid props like CardTitle, CardBody, CardButtonText, and showCardIcon, let callers compose arbitrary JSX right inside <Card>...</Card>.',
            whyItExists:
              'Composition is React’s primary reuse mechanism (replacing inheritance). Flexible slot components avoid the combinatorial explosion of boolean props.',
            whereUsed:
              'Layout shells, dialogs, drawers, sidebars, cards, toolbars, and error/loading wrappers.',
            example: {
              title: 'Flexible Panel component using children',
              language: 'tsx',
              code: `import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  children: ReactNode
}

export function Panel({ title, children }: PanelProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">{title}</h2>
      <div className="panel-body">{children}</div>
    </section>
  )
}

// Usage: any JSX works inside!
export function SettingsView() {
  return (
    <Panel title="Notifications">
      <p>Choose how we reach you.</p>
      <button type="button">Manage preferences</button>
    </Panel>
  )
}`,
              explanation:
                'Panel supplies consistent border, spacing, and title layout while remaining open to whatever content SettingsView passes inside.',
            },
          },
          deep: {
            overview: [
              'In object-oriented UI toolkits, you often subclassed a base Dialog class to create ConfirmDialog or SettingsDialog. React takes the opposite path: composition. You build a clean generic wrapper component that renders {children} and pass specific UI pieces into it from the outside.',
              'TypeScript’s ReactNode type covers everything React can safely render inside children: JSX elements, strings, numbers, arrays, Fragments, null, undefined, and booleans.',
              'When a wrapper needs more than one insertion point—for example a layout with a header, sidebar, and main area, or a modal with a body and footer actions—pass additional named JSX props (such as footer={<Button>Save</Button>}).',
            ],
            internals: [
              'children is not magic compiler state—it is literally props.children. Writing <Panel><span>Hi</span></Panel> compiles directly to _jsx(Panel, { children: _jsx("span", { children: "Hi" }) }).',
              'Composition also gives you a free performance advantage: if a stateful wrapper (like a hover card or scroll container) receives {children} from its parent, updating state inside the wrapper does NOT re-execute the parent or recreate the children elements, so React skips re-rendering that subtree automatically.',
              'And because children are passed straight from the page component into a deep layout slot, you often eliminate prop drilling completely without needing Context.',
            ],
            examples: [
              {
                title: 'Named slot props alongside children',
                language: 'tsx',
                code: `import type { ReactNode } from 'react'

interface CardProps {
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function Card({ header, footer, children }: CardProps) {
  return (
    <article className="card">
      {header && <div className="card-header">{header}</div>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </article>
  )
}`,
                explanation:
                  'Optional slot props let callers drop in buttons, badges, or entire headers without inventing dozens of string/boolean props.',
                walkthrough: [
                  'header and footer are typed as optional ReactNode slots.',
                  'Conditional wrappers ensure empty header/footer borders do not render when omitted.',
                  'Callers stay in full control of links, icons, and accessibility inside each slot.',
                ],
              },
              {
                title: 'Avoiding prop drilling with composition',
                language: 'tsx',
                code: `// Instead of passing user down through PageLayout -> Header -> UserMenu:
export function AppShell({ userName }: { userName: string }) {
  return (
    <PageLayout
      header={<UserMenu name={userName} />}
    >
      <main>Workspace content</main>
    </PageLayout>
  )
}

function PageLayout({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className="shell">
      <header>{header}</header>
      <div className="content">{children}</div>
    </div>
  )
}

function UserMenu({ name }: { name: string }) {
  return <button type="button">{name}</button>
}`,
                explanation:
                  'PageLayout never knows or cares that UserMenu needs userName—only AppShell and UserMenu couple to userName.',
                walkthrough: [
                  'Zero prop forwarding through intermediate layout components.',
                  'Swapping UserMenu for a LoginButton requires zero edits to PageLayout.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Prop explosion instead of children composition',
                wrong: `<Modal title="Delete" bodyText="Are you sure?" icon="trash" primaryLabel="Yes" secondaryLabel="No" showWarningBanner hasCheckbox />`,
                right: `<Modal title="Delete" footer={<><CancelBtn /><DeleteBtn /></>}><WarningBanner /><p>Are you sure?</p></Modal>`,
                why: 'Adding a new prop for every content variation makes components brittle and impossible to extend cleanly.',
              },
              {
                title: 'Typing children as JSX.Element instead of ReactNode',
                wrong: `interface BoxProps { children: JSX.Element }`,
                right: `interface BoxProps { children: ReactNode }`,
                why: 'JSX.Element rejects strings, numbers, null, Fragments, and multiple sibling elements. ReactNode accepts all valid renderable children.',
              },
            ],
            bestPractices: [
              'Type children and slot props as ReactNode.',
              'Reach for children composition before adding boolean customization props.',
              'Reach for composition before Context when eliminating simple 2–3 level prop drilling.',
              'Keep specialized wrappers thin: build a clean generic <Dialog>, then compose <DeleteAccountDialog> on top of it when needed.',
            ],
            realWorld: [
              'Modern headless UI libraries (Radix, React Aria, shadcn/ui) are built almost entirely around composed subcomponents (<Dialog.Trigger>, <Dialog.Content>, <Dialog.Footer>).',
              'Application shells accept navigation, header actions, and main content as clean slots.',
            ],
            performance:
              'Passing JSX through children naturally prevents unnecessary subtree re-renders when the wrapper’s own state changes (such as scroll position or open/close hover state).',
            whenToUse: {
              use: [
                'Layout containers, cards, modals, accordions, tooltips, and anywhere callers need flexible content.',
              ],
              avoid: [
                'Strict data-visualization or table cells where uniform schema formatting is the goal (e.g., passing typed row data arrays to a chart).',
              ],
            },
            interviewQuestions: [
              {
                q: 'How does passing children help prevent prop drilling?',
                a: 'A top-level component that already owns the data can instantiate the leaf component directly and pass it as a slot/child through intermediate layout components, which never need to know about or forward those props.',
              },
              {
                q: 'Why does updating state inside a wrapper component not re-render its children prop?',
                a: 'The children element object was created by the wrapper’s parent, so its reference stays unchanged when only the wrapper re-renders. React bails out of reconciling that unchanged subtree.',
              },
            ],
            insights: [
              'Composition is also the antidote to premature Context overuse: often passing <Avatar user={user} /> as a prop is simpler and more explicit than creating a UserProvider.',
              'A quick design smell: whenever you add a new renderSomething or extraButtonText prop, consider turning it into a ReactNode slot or children instead.',
            ],
          },
          docs: [
            { label: 'Passing JSX as Children', url: 'https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children' },
          ],
        },
        {
          id: 'pure-rendering-basics',
          title: 'Pure Rendering Fundamentals',
          level: 'Core',
          readTime: '7 min',
          summary:
            'Understand React’s single most important contract: rendering must be pure—same inputs produce the same JSX with no side effects.',
          prerequisites: ['props-defaults'],
          related: ['strictmode-devtools', 'use-effect', 'state-fundamentals'],
          quick: {
            explanation:
              'A pure component acts like a math formula: given the same props, state, and context, it always returns the exact same JSX and never changes preexisting variables, DOM nodes, or external state while rendering.',
            whatItMeans:
              'Do not fetch data, start timers, mutate outer variables, or read changing values like Math.random() directly in the body of a component function. Put side effects in event handlers or useEffect.',
            whyItExists:
              'React assumes it can call your component multiple times, discard stale renders, or pause and resume rendering under concurrent updates. Impure renders break those guarantees.',
            whereUsed:
              'Every single component render body in React—from simple badges to complex dashboards.',
            example: {
              title: 'Impure external mutation vs pure local derivation',
              language: 'tsx',
              code: `// Bad: mutating module variable changes output on every render!
let count = 0
function BrokenSeat() {
  count = count + 1
  return <span>Seat #{count}</span>
}

// Good: seat number comes strictly from props
export function Seat({ number }: { number: number }) {
  return <span>Seat #{number}</span>
}`,
              explanation:
                'Calling BrokenSeat multiple times—or under StrictMode—produces different seat numbers randomly. Seat is completely deterministic.',
            },
          },
          deep: {
            overview: [
              'Purity in functional programming has two straightforward rules: (1) mind your own business—never mutate objects or variables that already existed before the component function started running, and (2) same inputs, same output—given identical props and state, return identical JSX.',
              'Crucially, "local mutation" is completely fine! Creating a fresh array inside your component and pushing items into it before returning JSX is totally pure because nothing outside that single render call can ever observe it.',
              'When you genuinely need side effects—sending analytics, subscribing to a WebSocket, calling fetch, focusing an input, or setting document.title—put them in event handlers (for actions caused by a user click/submit) or inside useEffect (for synchronizing React state with an external system).',
            ],
            internals: [
              'React’s concurrent renderer relies on purity like a database relies on idempotent reads. When a user types rapidly while a heavy transition renders in the background, React may start rendering, pause midway, abandon the outdated work, and restart with fresh state. If rendering mutated shared objects or fired API requests, abandoned renders would leave corrupted data behind.',
              'StrictMode actively tests this invariant in development by invoking every component function twice and comparing behavior. Bugs like an incrementing module counter or mutated array prop blow up immediately during dev instead of haunting production.',
              'Pure components are also the foundation for memoization (React.memo) and the React Compiler: you can only safely cache a function’s return value if its output depends purely on its inputs.',
            ],
            examples: [
              {
                title: 'Local mutation is safe; mutating external objects is not',
                language: 'tsx',
                code: `interface Tag {
  id: string
  label: string
}

export function TagGroup({ tags, extra }: { tags: Tag[]; extra?: Tag }) {
  // Pure! visibleTags was created freshly during this exact render call.
  const visibleTags: Tag[] = []
  for (const tag of tags) {
    if (tag.label.trim().length > 0) {
      visibleTags.push(tag)
    }
  }
  if (extra) visibleTags.push(extra)

  return (
    <div className="tag-group">
      {visibleTags.map((tag) => (
        <span key={tag.id} className="tag">{tag.label}</span>
      ))}
    </div>
  )
}`,
                explanation:
                  'Calling visibleTags.push() mutates only a brand-new local array—never the caller’s tags prop.',
                walkthrough: [
                  'tags is only read, never modified.',
                  'Calling TagGroup twice with identical props produces identical JSX both times.',
                  'Nothing outside TagGroup can see visibleTags while it is being built.',
                ],
              },
              {
                title: 'Moving side effects out of render into an event handler',
                language: 'tsx',
                code: `// Bad: fires analytics on every re-render!
function BrokenShareButton({ url }: { url: string }) {
  fetch('/api/track-share', { method: 'POST', body: url })
  return <button type="button">Share</button>
}

// Good: fires only when the user actually clicks Share
export function ShareButton({ url }: { url: string }) {
  function handleClick() {
    fetch('/api/track-share', { method: 'POST', body: url })
  }

  return (
    <button type="button" onClick={handleClick}>
      Share
    </button>
  )
}`,
                explanation:
                  'Event handlers are explicitly allowed to have side effects because they run in response to a concrete user action, not during render.',
                walkthrough: [
                  'Rendering ShareButton performs zero network calls.',
                  'Even if ShareButton re-renders 50 times, /api/track-share runs once per click.',
                  'StrictMode double-rendering never triggers duplicate POST requests.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Calling Math.random() or Date.now() to create keys or UI during render',
                wrong: `<li key={Math.random()}>{item.name}</li>`,
                right: `<li key={item.id}>{item.name}</li>`,
                why: 'Random values produce a different output on every render—forcing React to destroy and recreate every DOM node and breaking SSR hydration.',
              },
              {
                title: 'Mutating document.title directly inside the render body',
                wrong: `function ProfilePage({ name }: { name: string }) {\n  document.title = name\n  return <h1>{name}</h1>\n}`,
                right: 'Use React 19’s native <title>{name}</title> metadata element or sync inside useEffect.',
                why: 'Directly writing to browser globals during render produces side effects on abandoned concurrent renders. React 19 natively hoists <title> safely.',
              },
              {
                title: 'Writing to a module-level cache or array during render',
                wrong: `const seenIds = new Set<string>()\nfunction Item({ id }: { id: string }) {\n  seenIds.add(id)\n  return <div>{id}</div>\n}`,
                right: 'Track collections in state or compute unique items upstream in the parent.',
                why: 'Render order and frequency are controlled by React; module-level mutation breaks determinism and causes hydration mismatches.',
              },
            ],
            bestPractices: [
              'Always treat props, state, and context as immutable snapshots during render.',
              'Put user-triggered side effects (POST requests, navigation, clipboard writes) inside event handlers.',
              'Put external synchronization (subscriptions, timers, imperative DOM calls) inside useEffect.',
              'Keep StrictMode enabled so accidental impurities surface immediately in development.',
              'For pure metadata like <title> and <meta>, use React 19’s built-in document metadata support.',
            ],
            realWorld: [
              'Server-side rendering (SSR) requires pure renders so the server HTML matches the client’s first render byte for byte—eliminating hydration errors.',
              'Concurrent UI features (useTransition, Suspense) safely discard slow intermediate renders only because components stay pure.',
            ],
            performance:
              'Purity unlocks React’s entire optimization stack—bailouts, React.memo, and the React Compiler—because caching only works when identical inputs guarantee identical outputs.',
            whenToUse: {
              use: [
                'Always—purity is a non-negotiable rule for every component’s render body.',
              ],
              avoid: [
                'Never put network mutations, logging side effects, or random ID generation directly in render.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the two rules of a pure React component?',
                a: 'First, do not mutate any objects or variables that existed before rendering (local mutation of freshly created variables is fine). Second, given the same props, state, and context, always return the same JSX.',
              },
              {
                q: 'Why does React care so much about pure rendering?',
                a: 'React may call your component multiple times (StrictMode, concurrent retries), skip renders, or discard work when newer updates arrive. Pure rendering guarantees those operations never corrupt data or cause duplicate side effects.',
              },
              {
                q: 'Where should side effects go instead of the render body?',
                a: 'User-initiated actions belong in event handlers (onClick, onSubmit). Effects that synchronize React with an external system belong in useEffect.',
              },
            ],
            insights: [
              'If you feel tempted to write a side effect inside render, ask: "What event caused this?" Usually the answer points straight to an event handler.',
              'React 19 lets you render <title>, <meta>, and <link> directly inside components—keeping metadata declarative and pure without external libraries.',
            ],
          },
          docs: [
            { label: 'Keeping Components Pure', url: 'https://react.dev/learn/keeping-components-pure' },
            { label: 'React 19 Document Metadata', url: 'https://react.dev/blog/2024/12/05/react-19#support-for-metadata-tags' },
          ],
        },
      ],
    },
    {
      id: 'interactivity-and-lists',
      title: 'Interactivity & Lists',
      summary:
        'Wire user events, render conditional branches clearly, keep list state stable with proper keys, and manage memory inside components with useState.',
      lessons: [
        {
          id: 'event-handling',
          title: 'Handling Events',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Respond to clicks, typing, and form submissions with React’s SyntheticEvent system, proper handler references, and bubbling control.',
          prerequisites: ['functional-components', 'props-defaults'],
          related: ['state-fundamentals', 'controlled-uncontrolled'],
          quick: {
            explanation:
              'React attaches event handlers via camelCase props like onClick, onChange, and onSubmit. Always pass a function reference (handleClick or () => ...), never call the function immediately during render.',
            whatItMeans:
              'Event handlers run only when the user actually interacts—making them the right place to update state, prevent default form navigation, and trigger side effects.',
            whyItExists:
              'React wraps browser events in a consistent cross-browser SyntheticEvent object and delegates listeners efficiently at the root container.',
            whereUsed:
              'Buttons, text inputs, dropdowns, forms, keyboard shortcuts, and drag interactions.',
            example: {
              title: 'Passing a handler function vs calling it',
              language: 'tsx',
              code: `export function AlertButton({ message }: { message: string }) {
  function handleClick() {
    alert(message)
  }

  return (
    <button type="button" onClick={handleClick}>
      Show message
    </button>
  )
}`,
              explanation:
                'onClick={handleClick} passes the function so React calls it later. Writing onClick={handleClick()} would fire the alert immediately on render.',
            },
          },
          deep: {
            overview: [
              'Event handlers in React are regular functions defined inside your component (so they can read current props and state directly) or passed down as props (often named onSelect, onClose, or onSave while internal handlers start with handle).',
              'Most events in React bubble upward just like native DOM events: clicking a button inside a clickable card triggers the button’s onClick first, then the card’s onClick. Use e.stopPropagation() when a nested button (like "Delete" inside a row link) should not trigger its parent.',
              'For browser default behaviors—most commonly <form onSubmit> reloading the entire page—call e.preventDefault() at the top of your handler (or use React 19 form actions via action={fn}, which handle submission automatically).',
            ],
            internals: [
              'React does not attach an onclick listener to every individual DOM node. Instead, it registers one delegated listener per event type on your createRoot container. When a click occurs, React walks the Fiber tree from the target element upward to invoke matching handlers.',
              'The event object e passed into your handler is a SyntheticEvent normalizing browser quirks while exposing the underlying native browser event on e.nativeEvent.',
              'Event handlers run outside the render phase, so they are free to perform side effects like calling APIs, logging analytics, or calling multiple state setters (which React generally batches updates from the same interaction).',
            ],
            examples: [
              {
                title: 'Preventing bubbling inside an interactive card',
                language: 'tsx',
                code: `interface FileRowProps {
  name: string
  onOpen: () => void
  onDelete: () => void
}

export function FileRow({ name, onOpen, onDelete }: FileRowProps) {
  function handleDeleteClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation()
    onDelete()
  }

  return (
    <div className="file-row" onClick={onOpen}>
      <span>{name}</span>
      <button type="button" onClick={handleDeleteClick}>
        Delete
      </button>
    </div>
  )
}`,
                explanation:
                  'Calling e.stopPropagation() ensures clicking Delete does not also open the file.',
                walkthrough: [
                  'Typing e as React.MouseEvent<HTMLButtonElement> gives full autocomplete for DOM properties.',
                  'stopPropagation() prevents the event from bubbling up to div.file-row.',
                  'Parent prop callbacks stay clean (onOpen, onDelete) without needing event details.',
                ],
              },
              {
                title: 'Form submit handling with e.preventDefault()',
                language: 'tsx',
                code: `import { useState } from 'react'

export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [saved, setSaved] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email.trim()) return
    setSaved(true)
    setEmail('')
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
      />
      <button type="submit">Subscribe</button>
      {saved && <p>Subscribed!</p>}
    </form>
  )
}`,
                explanation:
                  'onSubmit captures both clicking Subscribe and pressing Enter inside the email input.',
                walkthrough: [
                  'e.preventDefault() stops the browser from doing a full-page HTTP form reload.',
                  'Calling setSaved and setEmail inside the handler is automatically batched into one render.',
                  'Always listen to onSubmit on <form> rather than only onClick on the submit button.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Invoking the handler during render instead of passing it',
                wrong: `<button onClick={onDelete(item.id)}>Delete</button>`,
                right: `<button onClick={() => onDelete(item.id)}>Delete</button>`,
                why: 'Calling onDelete(item.id) immediately executes deletion every time the component renders, and passes its return value (usually undefined) to onClick.',
              },
              {
                title: 'Using onClick on a <div> for interactive controls',
                wrong: `<div onClick={handleSave}>Save</div>`,
                right: `<button type="button" onClick={handleSave}>Save</button>`,
                why: 'A clickable <div> lacks keyboard focus, Enter/Space activation, and button role semantics for screen readers.',
              },
              {
                title: 'Handling Enter only with button onClick',
                wrong: `<form><input /><button onClick={handleSubmit}>Go</button></form>`,
                right: `<form onSubmit={handleSubmit}><input /><button type="submit">Go</button></form>`,
                why: 'Using onSubmit on the form ensures pressing Enter inside the input submits consistently.',
              },
            ],
            bestPractices: [
              'Name internal functions handle* (handleClick, handleChange) and callback props on* (onSelect, onSubmit).',
              'Use semantic HTML controls (<button>, <a>, <input>) so keyboard and screen-reader accessibility work natively.',
              'Type React event parameters cleanly (React.MouseEvent, React.ChangeEvent<HTMLInputElement>, React.FormEvent<HTMLFormElement>).',
              'Keep stopPropagation() rare and intentional so global listeners (like Escape/outside-click menus) keep working reliably.',
            ],
            realWorld: [
              'Table rows with clickable previews plus inline action menus use stopPropagation() so clicking "Archive" does not trigger row navigation.',
              'Form components wrap inputs in <form onSubmit> so keyboard submission and native validation work seamlessly.',
            ],
            performance:
              'React’s root event delegation means adding onClick to 500 list rows registers zero extra native DOM listeners per row. Inline arrow functions like onClick={() => onSelect(id)} are fast and completely fine in almost all components.',
            whenToUse: {
              use: [
                'Any user-triggered interaction: clicks, input changes, key presses, focus, blur, and form submissions.',
              ],
              avoid: [
                'Do not reach for addEventListener on document inside components unless listening globally (e.g., window resize or Escape key outside React focus).',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between e.preventDefault() and e.stopPropagation()?',
                a: 'preventDefault() cancels the browser’s built-in default action (like reloading the page on form submit or following a link). stopPropagation() stops the event from bubbling up to ancestor React elements.',
              },
              {
                q: 'How does React optimize event listeners when rendering large lists?',
                a: 'React uses event delegation at the root container created by createRoot rather than attaching individual DOM listeners to every button or row element.',
              },
            ],
            insights: [
              'Remember React’s onChange on <input> fires on every single keystroke—unlike the native HTML onchange event, which only fires on blur.',
              'In React 19, <form action={handleAction}> works seamlessly on the client too, passing FormData directly without needing e.preventDefault().',
            ],
          },
          docs: [
            { label: 'Responding to Events', url: 'https://react.dev/learn/responding-to-events' },
          ],
        },
        {
          id: 'conditional-rendering',
          title: 'Conditional Rendering',
          level: 'Beginner',
          readTime: '6 min',
          summary:
            'Express loading, empty, error, and authorized UI states clearly using early returns, ternaries, and safe logical AND patterns.',
          prerequisites: ['jsx-expressions'],
          related: ['state-fundamentals', 'lists-and-keys'],
          quick: {
            explanation:
              'React has no special template directives like v-if or ng-if. You conditionally show or hide UI using standard JavaScript: early returns, if/else statements, ternary (? :), and logical AND (&&).',
            whatItMeans:
              'Choose the branching pattern that stays easiest to read: early returns for screen-level states (loading/error), ternaries for either/or swaps, and && for show/hide blocks.',
            whyItExists:
              'Real interfaces rarely show only the happy path. Clear conditional rendering ensures every state—empty, loading, failed, signed out—is deliberately handled.',
            whereUsed:
              'Auth gates, skeletons, error states, empty list placeholders, badges, and feature flags.',
            example: {
              title: 'Picking clear branches for different UI states',
              language: 'tsx',
              code: `interface StatusProps {
  loading: boolean
  error: string | null
  count: number
}

export function InboxStatus({ loading, error, count }: StatusProps) {
  if (loading) return <p>Loading messages...</p>
  if (error) return <p role="alert">Error: {error}</p>

  return (
    <div>
      <span>{count === 0 ? 'Inbox zero' : \`\${count} unread\`}</span>
      {count > 0 && <span className="dot" aria-hidden="true" />}
    </div>
  )
}`,
              explanation:
                'Early returns clear away loading/error edge cases immediately so the happy-path JSX stays flat and readable.',
            },
          },
          deep: {
            overview: [
              'Each JavaScript conditional tool shines in a specific shape: early returns (if (!user) return <Login />) shine when entire screens diverge; ternary operators (isPro ? "Pro" : "Free") shine when choosing between exactly two alternatives; logical AND (hasWarning && <Banner />) shines when rendering something or nothing.',
              'Watch out for the subtle trap with &&: in JavaScript, A && B evaluates to A when A is falsy. That works cleanly when A is a boolean (false renders nothing), null, or undefined—but fails loudly when A is the number 0, because React renders 0 as visible text!',
              'Also pay attention to component identity when branching. If two branches return the exact same component type at the same position in the tree, React preserves its state across the toggle unless you differentiate them with a key or distinct wrapper.',
            ],
            internals: [
              'Returning null from a component tells React to render zero DOM nodes for that branch while still keeping the component slot clean inside the parent tree.',
              'When a condition toggles from true to false (for example hiding <Modal />), React unmounts the hidden component completely—destroying its state, removing its DOM nodes, and running all effect cleanup functions. When it flips back to true, React mounts a fresh instance with initial state.',
              'If you instead hide an element using CSS (hidden / display: none), React keeps the component mounted and preserves its internal state (like typed form drafts or scroll position).',
            ],
            examples: [
              {
                title: 'Using a lookup map instead of deeply nested ternaries',
                language: 'tsx',
                code: `type BuildState = 'queued' | 'running' | 'passed' | 'failed'

const STATUS_META: Record<BuildState, { label: string; tone: string }> = {
  queued: { label: 'Queued', tone: 'neutral' },
  running: { label: 'Building…', tone: 'info' },
  passed: { label: 'Passed', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
}

export function BuildBadge({ status }: { status: BuildState }) {
  const { label, tone } = STATUS_META[status]
  return <span className={\`badge badge-\${tone}\`}>{label}</span>
}`,
                explanation:
                  'A typed Record lookup replaces a messy 4-level ternary with exhaustive, compile-checked configuration.',
                walkthrough: [
                  'Adding a fifth status to BuildState forces TypeScript to remind you to update STATUS_META.',
                  'The JSX return stays a single clean line.',
                  'This pattern scales cleanly across badges, icons, and tab panels.',
                ],
              },
              {
                title: 'Conditional unmounting vs CSS hiding',
                language: 'tsx',
                code: `export function NotesDrawer({ open }: { open: boolean }) {
  // Unmounts completely when closed -> draft state resets each time it opens
  if (!open) return null

  return (
    <aside className="drawer">
      <textarea placeholder="Quick note..." />
    </aside>
  )
}`,
                explanation:
                  'Returning null destroys the DOM and local state when closed; CSS display: none keeps them alive.',
                walkthrough: [
                  'Pick conditional rendering (if (!open) return null) when you want fresh state and zero DOM cost while closed.',
                  'Pick CSS hiding (hidden={!open}) when preserving unsaved input or scroll position matters.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using raw numbers on the left side of &&',
                wrong: `{items.length && <ItemList items={items} />}`,
                right: `{items.length > 0 && <ItemList items={items} />}`,
                why: 'When items is empty, 0 && <ItemList /> returns 0, which renders a literal "0" on screen.',
              },
              {
                title: 'Chaining nested ternaries inside JSX',
                wrong: `{isLoading ? <Spinner /> : hasError ? <Error /> : isEmpty ? <Empty /> : <List />}`,
                right: 'Use early returns (if/return) or a lookup object for 3+ branches.',
                why: 'Deeply nested ternaries force readers to mentally parse precedence and hide edge cases.',
              },
            ],
            bestPractices: [
              'Use early returns for loading, error, and empty guard states.',
              'Keep the left side of && strictly boolean (count > 0, Boolean(error)).',
              'Use Record lookup objects or switch helper functions when mapping 3+ enum values to UI.',
              'Decide intentionally whether hiding a panel should reset its state (unmount via conditional) or keep it alive (CSS hidden).',
            ],
            realWorld: [
              'Data-driven panels consistently handle four states: loading skeleton, error banner with retry, empty state with call to action, and populated view.',
              'Feature-flagged widgets return null cleanly when disabled for a user’s workspace.',
            ],
            performance:
              'Unmounting unused heavy views (like chart tabs or modals) saves memory and DOM nodes, whereas CSS hiding avoids remount cost for panels users toggle rapidly.',
            whenToUse: {
              use: [
                'Whenever UI output depends on auth, network status, user toggles, or empty data.',
              ],
              avoid: [
                'Avoid accidentally swapping wrapper types just to toggle visibility if you want to preserve child component state.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the difference between conditionally returning null and hiding with CSS display: none?',
                a: 'Returning null unmounts the component—removing DOM nodes, clearing state, and running effect cleanups. CSS display: none keeps the component mounted with its state and DOM nodes intact.',
              },
              {
                q: 'How do you avoid accidentally rendering "0" with conditional && in JSX?',
                a: 'Ensure the left operand evaluates to a strict boolean—e.g. count > 0 && <Badge /> or !!count && <Badge />—or use a ternary returning null.',
              },
            ],
            insights: [
              'Modeling mutually exclusive UI states as a discriminated union (status: "idle" | "loading" | "error" | "ready") eliminates impossible combinations like isLoading && isError.',
              'Every component can legally return null—perfect for headless logic components or conditionally hidden controls.',
            ],
          },
          docs: [
            { label: 'Conditional Rendering', url: 'https://react.dev/learn/conditional-rendering' },
          ],
        },
        {
          id: 'lists-and-keys',
          title: 'Rendering Lists & Keys',
          level: 'Core',
          readTime: '8 min',
          summary:
            'Render dynamic arrays with .map() and understand exactly how React keys preserve identity, state, and DOM focus during reorders and deletions.',
          prerequisites: ['jsx-expressions', 'conditional-rendering'],
          related: ['reconciliation-diffing', 'preserving-resetting-state', 'state-fundamentals'],
          quick: {
            explanation:
              'To render a list in React, transform an array of data into an array of JSX elements using .map(). Every element returned from .map() needs a stable, unique key prop identifying that specific item among its siblings.',
            whatItMeans:
              'Keys are not just for silencing a console warning—they tell React "which item is which" when items are inserted, sorted, filtered, or deleted.',
            whyItExists:
              'Without stable keys, React falls back to matching list items by position (0, 1, 2...). Reordering or deleting the first item scrambles component state, checkboxes, and animations across the wrong rows.',
            whereUsed:
              'Tables, feeds, search results, dropdown menus, kanban cards, and editable form rows.',
            example: {
              title: 'Mapping data to keyed list items',
              language: 'tsx',
              code: `interface LessonItem {
  id: string
  title: string
}

export function LessonList({ lessons }: { lessons: LessonItem[] }) {
  return (
    <ul>
      {lessons.map((lesson) => (
        <li key={lesson.id}>{lesson.title}</li>
      ))}
    </ul>
  )
}`,
              explanation:
                'Each <li> carries lesson.id—a stable identifier tied to the data itself, not its temporary array position.',
            },
          },
          deep: {
            overview: [
              'In JavaScript, Array.prototype.map() turns data records into React elements cleanly, and .filter() narrows them first before mapping. Keys must be unique among siblings (they do not need to be globally unique across two separate lists on the same page).',
              'The single most common misconception about keys is treating index as a harmless default. Using index works ONLY when the list is completely static: never reordered, never filtered, never inserted into at the front or middle, and containing no stateful inputs or animations.',
              'The moment a user deletes row 0 in an index-keyed list of inputs, row 1 becomes index 0, row 2 becomes index 1, and React reuses the old DOM nodes and local state at index 0—leaving the deleted row’s typed text stuck inside the wrong record!',
            ],
            internals: [
              'During list reconciliation, React scans the old children and new children side by side. With stable string/number keys (like database IDs or UUIDs), React builds a key-to-Fiber map so moving item "b" from position 2 to position 0 moves its existing Fiber and DOM node instead of overwriting text and destroying state.',
              'Where should keys be placed? Always on the outermost JSX element directly returned inside the .map() callback—never inside the child component’s returned markup. If a list item returns multiple sibling nodes (like <dt> and <dd>), wrap them in <Fragment key={item.id}>.',
              'Remember keys are consumed strictly by React’s reconciler and stripped before props reach the component. Changing a component’s key intentionally (even outside a list!) tells React "this is a brand-new instance", forcing an unmount/remount that cleanly resets all internal state.',
            ],
            examples: [
              {
                title: 'Filtering then mapping with stable IDs',
                language: 'tsx',
                code: `interface Task {
  id: string
  title: string
  done: boolean
}

export function OpenTasks({ tasks }: { tasks: Task[] }) {
  const openTasks = tasks.filter((t) => !t.done)

  if (openTasks.length === 0) {
    return <p>No open tasks.</p>
  }

  return (
    <ul>
      {openTasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  )
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li>
      <input type="text" defaultValue={task.title} />
    </li>
  )
}`,
                explanation:
                  'Because key={task.id} sits directly on <TaskRow>, checking off the first task preserves the exact DOM input state of every remaining task.',
                walkthrough: [
                  'Filtering happens before mapping so empty state is easy to check with openTasks.length.',
                  'TaskRow itself does NOT put key on its <li>—the key belongs at the .map() call site.',
                  'Each TaskRow receives task.id strictly as reconciliation identity; pass task.id via task or an explicit id prop if TaskRow needs to read it.',
                ],
              },
              {
                title: 'Generating stable IDs when creating client-side items',
                language: 'tsx',
                code: `import { useState } from 'react'

interface DraftItem {
  id: string
  text: string
}

export function EditableChecklist() {
  const [items, setItems] = useState<DraftItem[]>([])

  function addItem() {
    // Generate the ID once at creation time—NOT inside render!
    const newItem: DraftItem = { id: crypto.randomUUID(), text: '' }
    setItems((prev) => [newItem, ...prev])
  }

  return (
    <div>
      <button type="button" onClick={addItem}>Add to top</button>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <input placeholder="Step..." />
          </li>
        ))}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Generating crypto.randomUUID() once inside the event handler produces a rock-solid key even when prepending items to the front of the list.',
                walkthrough: [
                  'addItem prepends new items to index 0, which would completely scramble typed inputs if index were used as key.',
                  'Because the ID is created once inside the click handler, React keeps every existing input bound to its exact item.',
                  'Never call crypto.randomUUID() or Math.random() inside JSX render directly.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Using array index as key on mutable or sortable lists',
                wrong: `{items.map((item, index) => <EditableRow key={index} item={item} />)}`,
                right: `{items.map((item) => <EditableRow key={item.id} item={item} />)}`,
                why: 'Deleting, sorting, or prepending shifts every subsequent index, causing React to attach local state and uncontrolled input text to the wrong records.',
              },
              {
                title: 'Generating random keys on every render',
                wrong: `{items.map((item) => <Row key={crypto.randomUUID()} item={item} />)}`,
                right: 'Attach a stable ID when the item is created or comes from the database.',
                why: 'A new key every render forces React to unmount and remount every row on every update—destroying focus, animations, and performance.',
              },
              {
                title: 'Putting key inside the child component instead of the .map() call',
                wrong: `function Row({ item }) { return <li key={item.id}>{item.name}</li> }`,
                right: `items.map((item) => <Row key={item.id} item={item} />)`,
                why: 'React reconciles the siblings returned by .map(); a key buried inside Row’s return value is invisible to the parent list reconciler.',
              },
            ],
            bestPractices: [
              'Always derive keys from stable data IDs (database primary keys, slugs, or creation-time UUIDs).',
              'Place key on the outermost element returned directly by .map() (or <Fragment key={...}> for multi-element items).',
              'Remember keys only need to be unique among siblings in the same array.',
              'If a list item’s child needs the ID for a callback or API call, pass it as a separate prop (id={item.id}).',
              'Treat index as acceptable only for genuinely static, non-editable, never-reordered lists.',
            ],
            realWorld: [
              'Dynamic form builders (invoice line items, survey questions) break catastrophically with index keys because removing row 2 shifts row 3’s validation errors and typed input values.',
              'Drag-and-drop kanban boards rely on stable keys to move cards cleanly between columns without resetting animations.',
            ],
            performance:
              'Good keys let React minimize DOM mutations during inserts and reorders. Random keys destroy performance by throwing away and rebuilding every DOM node and Fiber in the list on every single parent render.',
            whenToUse: {
              use: [
                'Unique data-derived keys on every dynamically rendered list.',
                'Intentional key={entityId} on a non-list component when you specifically want to reset its internal state when switching entities (e.g., switching chat threads or user profile forms).',
              ],
              avoid: [
                'Never use Math.random(), Date.now(), or crypto.randomUUID() inside render as a key.',
                'Avoid index keys whenever items can be inserted, removed, filtered, or sorted.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What actually goes wrong when you use array index as a key on a dynamic list?',
                a: 'When items are inserted at the top, deleted, or reordered, array indices shift. React matches old and new components by key, so it reuses component instances and DOM state (like uncontrolled input text, checkboxes, or focus) for the wrong data items.',
              },
              {
                q: 'Why is key={Math.random()} even worse than key={index}?',
                a: 'It generates a brand-new key on every render, forcing React to unmount every single list item, destroy its DOM and state, and remount from scratch—killing both correctness and performance.',
              },
              {
                q: 'Why must keys be unique among siblings rather than globally?',
                a: 'Reconciliation only compares children within the same parent array. Two different <ul> lists on the same page can both contain an item with key="1" without conflict.',
              },
            ],
            insights: [
              'Think of key as a component’s passport across renders: same key means "update this existing instance"; different key means "destroy the old instance and mount a fresh one."',
              'If your API items genuinely lack IDs, normalize them once when fetching rather than patching keys awkwardly inside JSX.',
              'Note that you can also use key outside lists—for example <EditProfileForm key={user.id} user={user} />—to cleanly reset a form whenever the selected user changes without writing a useEffect.',
            ],
          },
          docs: [
            { label: 'Rendering Lists', url: 'https://react.dev/learn/rendering-lists' },
            { label: 'Preserving and Resetting State', url: 'https://react.dev/learn/preserving-and-resetting-state' },
          ],
        },
        {
          id: 'state-fundamentals',
          title: 'State Fundamentals (useState)',
          level: 'Beginner',
          readTime: '9 min',
          summary:
            'Give components memory with useState—understanding snapshots, immutability, batching, and functional updater callbacks.',
          prerequisites: ['event-handling', 'pure-rendering-basics'],
          related: ['use-state', 'preserving-resetting-state', 'reconciliation-diffing'],
          interactive: 'counter',
          quick: {
            explanation:
              'Local variables reset every time a component function finishes rendering. useState gives a component persistent memory across renders and tells React to re-render whenever that memory changes.',
            whatItMeans:
              'const [count, setCount] = useState(0) returns two items: the current snapshot value (count) and a setter function (setCount) that schedules a new render with a new value.',
            whyItExists:
              'Interactive apps need to remember user actions—open modals, typed text, selected filters, cart items—and automatically reflect updates on screen.',
            whereUsed:
              'Almost every interactive React component from simple toggles and counters to form drafts and UI filters.',
            example: {
              title: 'Basic counter using a functional updater',
              language: 'tsx',
              code: `import { useState } from 'react'

export function Counter() {
  const [count, setCount] = useState(0)

  return (
    <div className="counter">
      <button type="button" onClick={() => setCount((c) => c - 1)}>-</button>
      <span>{count}</span>
      <button type="button" onClick={() => setCount((c) => c + 1)}>+</button>
    </div>
  )
}`,
              explanation:
                'Calling setCount schedules a re-render with the new count. Passing (c) => c + 1 guarantees updates build cleanly on the latest queued value.',
            },
          },
          deep: {
            overview: [
              'Every render gets its own immutable snapshot of state. Inside a single click handler, calling setCount(count + 1) does NOT change the count variable on the very next line—it queues a future render where count will equal the new number. If you log count immediately after calling setCount, you still see the old snapshot value.',
              'React also batches multiple state updates inside the same event handler (or promise/timeout) into a single re-render. Calling setCount(count + 1) three times in a row uses the same snapshot value (say 0) three times and produces 1, not 3! To compute the next state from the previous queued state, pass an updater function: setCount((c) => c + 1).',
              'Finally, always treat objects and arrays stored in state as immutable. Mutating user.name = "Ren" or items.push(newItem) keeps the exact same object reference, so React compares Object.is(prev, next), assumes nothing changed, and skips re-rendering completely.',
            ],
            internals: [
              'Under the hood, React stores a linked list of hook state slots on the component’s Fiber node. Each call to useState reads the next slot by call order—which is the mechanical reason for the Rules of Hooks: always call Hooks at the top level of your component, never inside conditions, loops, or nested functions.',
              'When you call a setter, React checks Object.is(oldState, newState). If they are identical, React can bail out without committing unnecessary work. That is why returning a new object/array copy ({ ...user, name: "Ren" } or [...items, next]) is required to signal change.',
              'Lazy initialization (useState(() => expensiveCompute())) lets you pass a function instead of a value when the initial state is expensive to calculate (such as reading and parsing localStorage). React calls the initializer only once on mount and skips it on subsequent renders.',
            ],
            examples: [
              {
                title: 'Snapshot trap vs functional updater queueing',
                language: 'tsx',
                code: `import { useState } from 'react'

export function StepCounter() {
  const [count, setCount] = useState(0)

  function addThreeBuggy() {
    // All three read the same snapshot (0) -> final result is 1!
    setCount(count + 1)
    setCount(count + 1)
    setCount(count + 1)
  }

  function addThreeRight() {
    // Each updater receives the pending state from the previous line -> final result is 3!
    setCount((c) => c + 1)
    setCount((c) => c + 1)
    setCount((c) => c + 1)
  }

  return (
    <div>
      <p>Count: {count}</p>
      <button type="button" onClick={addThreeBuggy}>+1 (buggy)</button>
      <button type="button" onClick={addThreeRight}>+3 (correct)</button>
    </div>
  )
}`,
                explanation:
                  'Functional updaters receive the latest queued value rather than closing over the stale snapshot from the current render.',
                walkthrough: [
                  'Both handlers batch into a single re-render—React does not paint intermediate values 1 and 2.',
                  'In addThreeRight, React queues three updater functions and runs them in sequence during the next render pass.',
                  'Note updater functions must stay pure because StrictMode calls them twice in dev.',
                ],
              },
              {
                title: 'Updating objects and arrays immutably',
                language: 'tsx',
                code: `import { useState } from 'react'

interface Todo {
  id: string
  title: string
  done: boolean
}

export function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([
    { id: '1', title: 'Learn JSX', done: true },
    { id: '2', title: 'Master useState', done: false },
  ])

  function toggleTodo(id: string) {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo,
      ),
    )
  }

  function removeTodo(id: string) {
    setTodos((prev) => prev.filter((todo) => todo.id !== id))
  }

  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>
          <button type="button" onClick={() => toggleTodo(todo.id)}>
            {todo.done ? '✓ ' : '○ '}
            {todo.title}
          </button>
          <button type="button" onClick={() => removeTodo(todo.id)}>
            Remove
          </button>
        </li>
      ))}
    </ul>
  )
}`,
                explanation:
                  'Use .map() to replace one item, .filter() to remove, and spread [...prev, item] to append—never push/splice directly on state arrays.',
                walkthrough: [
                  'Object spread { ...todo, done: !todo.done } creates a fresh object only for the toggled row.',
                  'Untouched todo objects keep their existing references.',
                  'setTodos receives a new array reference, so React can schedule an update. The current handler still reads its original snapshot.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Mutating an array or object in state directly',
                wrong: `todos.push(newTodo)\nsetTodos(todos)`,
                right: `setTodos((prev) => [...prev, newTodo])`,
                why: 'Passing the same array reference fails React’s Object.is check—React assumes nothing changed and skips the re-render.',
              },
              {
                title: 'Reading state right after calling its setter',
                wrong: `setCount(count + 1)\nconsole.log(count) // still logs old value!`,
                right: `const next = count + 1\nsetCount(next)\nconsole.log(next)`,
                why: 'State variables are immutable constants within the current render snapshot; setters schedule the NEXT render.',
              },
              {
                title: 'Calling useState inside a condition or loop',
                wrong: `if (isLoggedIn) {\n  const [name, setName] = useState('')\n}`,
                right: 'Declare all useState calls unconditionally at the top level of the component.',
                why: 'React tracks hook state by call order on every render. Conditional hooks shift slot positions and corrupt state.',
              },
            ],
            bestPractices: [
              'Keep state minimal—compute derived values (totals, filtered lists, full names) during render instead of storing duplicate state.',
              'Use functional updaters (prev => ...) whenever the next value depends on the previous one.',
              'Use lazy initialization (useState(() => JSON.parse(...))) for expensive initial calculations.',
              'Name state pairs clearly: [open, setOpen], [query, setQuery], [selectedId, setSelectedId].',
              'Each component instance owns independent state—two <Counter /> elements never share count.',
            ],
            realWorld: [
              'Interactive filters, search bars, and pagination controls keep minimal UI state in useState while deriving visible rows during render.',
              'Multi-field forms store draft inputs in state (or combine into React 19 form actions when server submission is the main goal).',
              'Try the live Counter Lab below to watch snapshot updates and batched functional updaters directly.',
            ],
            performance:
              'Keep state as close as possible to the components that read it. Placing a rapidly changing search query high at the App root re-renders far more of the tree than keeping it inside the search component itself.',
            whenToUse: {
              use: [
                'Any value owned by a component that changes over time and must trigger a UI update.',
              ],
              avoid: [
                'Constants that never change, values derived cleanly from props/other state, or non-visual values like timer IDs (use useRef for those).',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why doesn’t console.log(count) show the updated value right after setCount(count + 1)?',
                a: 'State behaves like a snapshot per render. Calling setCount schedules a new render with the updated value rather than mutating the count constant inside the currently executing function.',
              },
              {
                q: 'When should you pass a function to a state setter instead of a direct value?',
                a: 'Whenever the next state depends on the previous state—especially when multiple updates can be queued within the same event handler or async callback.',
              },
              {
                q: 'What does lazy initialization in useState(() => ...) solve?',
                a: 'Passing a value directly (useState(readStorage())) executes readStorage() on every single render even though React ignores the result after mount. Passing a function reference ensures React invokes it only once on initial mount.',
              },
            ],
            insights: [
              'Try the interactive Counter lab on this lesson to verify state snapshots, +1 vs +3 batching, and resets firsthand.',
              'State lives at a position in the React UI tree, not inside the JavaScript function itself. Removing a component from the tree erases its state.',
              'When state logic grows into complex transitions across many interdependent fields, graduate from multiple useState calls to useReducer.',
            ],
          },
          docs: [
            { label: 'State: A Component’s Memory', url: 'https://react.dev/learn/state-a-components-memory' },
            { label: 'State as a Snapshot', url: 'https://react.dev/learn/state-as-a-snapshot' },
            { label: 'Queueing a Series of State Updates', url: 'https://react.dev/learn/queueing-a-series-of-state-updates' },
          ],
        },
      ],
    },
  ],
}
