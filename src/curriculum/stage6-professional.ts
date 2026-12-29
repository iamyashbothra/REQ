import type { Stage } from './types'

export const stage6: Stage = {
  id: 'professional-development',
  name: 'Professional Development',
  shortName: 'Professional',
  kanji: '実',
  beltName: 'Black',
  beltColor: '#272b27',
  intro:
    'Ship production React with strict TypeScript, user-centric testing, Core Web Vitals, accessibility, CI/CD, and engineering leadership.',
  levelLabel: 'Level 06 · Professional',
  topics: [
    {
      id: 'typescript-react',
      title: 'TypeScript with React',
      summary:
        'Model component contracts, generics, hooks, reducers, and React 19 refs so invalid UI states fail at compile time instead of production.',
      lessons: [
        {
          id: 'ts-props-events-refs',
          title: 'Props, Events & Refs in React 19',
          level: 'Professional',
          readTime: '11 min',
          summary:
            'Type component children, native element wrappers, synthetic event handlers, and React 19 ref props without fighting @types/react.',
          prerequisites: ['props-defaults', 'use-ref', 'use-imperative-handle-ref-prop'],
          related: ['ts-generics-unions-polymorphic', 'ts-hooks-context-reducers'],
          quick: {
            explanation:
              'React 19 lets function components accept ref as a regular prop, while @types/react 19 refines RefObject and ReactNode so wrapper components compose cleanly with strict TypeScript.',
            whatItMeans:
              'You extend native HTML attributes with ComponentProps, type DOM events with React synthetic event generics, and pass ref directly inside props without forwardRef boilerplate.',
            whyItExists:
              'Untyped wrappers silently drop accessibility attributes, mis-type event targets, or force unsafe casts around nullable DOM refs.',
            whereUsed:
              'Design system primitives (Button, Input, Dialog), form field wrappers, focus-management utilities, and shared UI libraries.',
            example: {
              title: 'Typed Button Wrapper with React 19 ref Prop',
              language: 'tsx',
              code: `import type { ComponentProps, MouseEvent, ReactNode } from 'react'

interface ActionButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'ghost'
  leadingIcon?: ReactNode
  onConfirm?: (event: MouseEvent<HTMLButtonElement>) => void
}

export function ActionButton({
  variant = 'primary',
  leadingIcon,
  onConfirm,
  type = 'button',
  onClick,
  children,
  ...rest
}: ActionButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event)
    if (!event.defaultPrevented) {
      onConfirm?.(event)
    }
  }

  return (
    <button
      type={type}
      data-variant={variant}
      onClick={handleClick}
      {...rest}
    >
      {leadingIcon}
      {children}
    </button>
  )
}`,
              explanation:
                'ComponentProps<"button"> inherits every native attribute including React 19’s ref prop, while explicit props add domain semantics and safe defaults.'
            }
          },
          deep: {
            overview: [
              'Strong prop typing starts with matching React’s own mental model: prefer ReactNode for renderable slots, ComponentProps<"tag"> for DOM wrappers, and ComponentPropsWithoutRef only when you intentionally disallow ref forwarding or maintain legacy React 18 libraries.',
              'In React 19 with @types/react@19, function components accept ref as a standard prop, so forwardRef is rarely needed for new code. Equally important, useRef<HTMLInputElement>(null) now returns RefObject<HTMLInputElement | null> rather than a subtly lying non-null overload for DOM refs, aligning the type system with runtime reality during initial mount and unmount.',
              'For events, lean on React’s ChangeEvent<HTMLInputElement>, FormEvent<HTMLFormElement>, MouseEvent<HTMLButtonElement>, and KeyboardEvent<HTMLElement> instead of Event or Function. The event generic types currentTarget as the element receiving the handler. Read it synchronously and capture needed values before asynchronous work.'
            ],
            internals: [
              'ComponentProps<T> is a conditional type that extracts the exact JSX attribute interface for intrinsic tags ("button", "input", "a") or custom components (typeof Modal). Because React 19 places ref inside ComponentProps<"button">, spreading ...rest automatically forwards ref with the correct Ref<HTMLButtonElement> type.',
              'In TypeScript, event.currentTarget is strongly typed to the generic parameter you pass (for example HTMLButtonElement), whereas event.target stays EventTarget because DOM bubbling means a click can originate on a nested <span> or <svg>. Reading event.currentTarget.dataset or event.currentTarget.value stays type-safe without runtime type guards.',
              'ReactNode includes ReactElement, string, number, bigint, iterable nodes, boolean, null, undefined, and Promises (for React 19 async Server Components). By contrast, ReactElement rejects primitives like strings and null, and JSX.Element is global-namespace dependent—removed from global scope in @types/react 19 in favor of React.JSX.Element.'
            ],
            examples: [
              {
                title: 'Search Input with React 19 Ref Prop and Controlled Events',
                language: 'tsx',
                code: `import { useRef, type ChangeEvent, type FormEvent, type Ref } from 'react'

interface SearchFieldProps {
  query: string
  onQueryChange: (value: string) => void
  onSubmitSearch: (value: string) => void
  ref?: Ref<HTMLInputElement>
}

export function SearchField({
  query,
  onQueryChange,
  onSubmitSearch,
  ref
}: SearchFieldProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onQueryChange(event.currentTarget.value)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmitSearch(query.trim())
  }

  return (
    <form role="search" onSubmit={handleSubmit}>
      <label htmlFor="site-search">Search docs</label>
      <input
        ref={ref}
        id="site-search"
        type="search"
        value={query}
        onChange={handleChange}
      />
      <button type="submit">Go</button>
    </form>
  )
}

export function SearchToolbar() {
  const inputRef = useRef<HTMLInputElement>(null)

  function focusSearch() {
    inputRef.current?.focus()
  }

  return (
    <>
      <button type="button" onClick={focusSearch}>
        Focus search
      </button>
      <SearchField
        ref={inputRef}
        query=""
        onQueryChange={() => {}}
        onSubmitSearch={() => {}}
      />
    </>
  )
}`,
                explanation:
                  'Demonstrates passing a typed React 19 ref prop directly without forwardRef alongside exact ChangeEvent and FormEvent handlers.',
                walkthrough: [
                  'Ref<HTMLInputElement> accepts callback refs, RefObject<HTMLInputElement | null>, or undefined, matching every way callers attach refs.',
                  'handleChange reads event.currentTarget.value, which TypeScript guarantees is a string because the listener sits on an <input>.',
                  'useRef<HTMLInputElement>(null) produces a nullable RefObject, forcing optional chaining (inputRef.current?.focus()) before mount or after unmount.'
                ]
              },
              {
                title: 'Overriding Native Props Safely with Omit',
                language: 'tsx',
                code: `import type { ComponentProps } from 'react'

type NativeInputProps = Omit<ComponentProps<'input'>, 'onChange' | 'type' | 'value'>

interface CurrencyInputProps extends NativeInputProps {
  valueCents: number
  onChangeCents: (nextCents: number) => void
  currency?: 'USD' | 'EUR' | 'JPY'
}

export function CurrencyInput({
  valueCents,
  onChangeCents,
  currency = 'USD',
  ...rest
}: CurrencyInputProps) {
  const formatted = (valueCents / 100).toFixed(currency === 'JPY' ? 0 : 2)

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      aria-label={rest['aria-label'] ?? \`Amount in \${currency}\`}
      value={formatted}
      onChange={(event) => {
        const parsed = Number.parseFloat(event.currentTarget.value)
        if (Number.isFinite(parsed)) {
          onChangeCents(Math.round(parsed * 100))
        }
      }}
    />
  )
}`,
                explanation:
                  'Uses Omit to replace conflicting native props (value, onChange, type) while preserving aria-*, id, disabled, placeholder, and ref.',
                walkthrough: [
                  'Extending ComponentProps<"input"> directly with a conflicting onChange signature creates an impossible intersection type unless you Omit it first.',
                  'Preserving aria-* and data-* attributes ensures consumers never lose accessibility or testing hooks.',
                  'Spreading ...rest before explicit props prevents callers from accidentally breaking type="text" or inputMode="decimal".'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Using React.FC to get children implicitly',
                wrong: `const Card: React.FC<{ title: string }> = ({ title, children }) => (
  <section><h2>{title}</h2>{children}</section>
)`,
                right: `interface CardProps {
  title: string
  children?: ReactNode
}

function Card({ title, children }: CardProps) {
  return <section><h2>{title}</h2>{children}</section>
}`,
                why:
                  'Since @types/react 18+, React.FC no longer injects children, and it complicates generic components and default props.'
              },
              {
                title: 'Typing event.target as the element instead of using event.currentTarget',
                wrong: `function handleClick(event: MouseEvent<HTMLButtonElement>) {
  const id = (event.target as HTMLButtonElement).dataset.id
}`,
                right: `function handleClick(event: MouseEvent<HTMLButtonElement>) {
  const id = event.currentTarget.dataset.id
}`,
                why:
                  'If the user clicks an icon nested inside the button, event.target is the <svg> or <path>, whose dataset may be undefined. event.currentTarget is always the button.'
              },
              {
                title: 'Leaving mutable ref vs DOM ref types confused',
                wrong: `const timerRef = useRef<number>(null)
timerRef.current = window.setTimeout(() => {}, 300)`,
                right: `const timerRef = useRef<number | null>(null)
timerRef.current = window.setTimeout(() => {}, 300)`,
                why:
                  'In @types/react 19, useRef<number>(null) returns a RefObject whose current is mutable only when the type explicitly includes null (number | null) or is initialized with an argument matching T.'
              }
            ],
            bestPractices: [
              'Prefer named prop interfaces over React.FC so components stay generic-friendly and readable.',
              'Accept ref as a regular prop in React 19 codebases and only keep forwardRef when supporting React 18 consumers.',
              'Use Omit when narrowing or replacing native HTML props like onChange, size, or value to avoid never intersections.',
              'Type renderable slots as ReactNode unless your code explicitly clones or inspects a single ReactElement.',
              'Default native <button> wrappers to type="button" so they do not accidentally submit enclosing forms.'
            ],
            realWorld: [
              'Design system teams wrapping native controls with ComponentProps<"button"> eliminate dozens of repetitive PRs requesting missing aria-* or form attributes.',
              'Form libraries expose typed Ref<HTMLInputElement> props so validation runners can focus the first invalid field across custom components.',
              'Multi-brand component libraries rely on strict event handler types to keep analytics wrappers consistent across dozens of product squads.'
            ],
            performance:
              'Type annotations are erased completely at build time with zero runtime overhead, and preferring ComponentProps over giant hand-written attribute interfaces also keeps TypeScript IDE checking responsive.',
            whenToUse: {
              use: [
                'Use ComponentProps<"tag"> whenever building a thin wrapper around a native HTML element.',
                'Use React 19 ref props for new reusable components that expose a DOM node or imperative handle.',
                'Use specific React synthetic event types whenever extracting named handlers outside JSX.'
              ],
              avoid: [
                'Avoid extending HTMLAttributes<HTMLElement> blindly when a specific tag like "input" or "a" has crucial extra attributes (href, value, disabled).',
                'Avoid spreading un-omitted props onto DOM nodes if those props are custom domain keys—React warns and leaks invalid attributes to HTML.',
                'Avoid typing every prop as ReactElement when strings, fragments, or null should also be valid.'
              ]
            },
            interviewQuestions: [
              {
                q: 'What is the difference between event.target and event.currentTarget in React TypeScript handlers?',
                a: 'event.target is the deepest DOM node where the event originated, so TypeScript types it broadly as EventTarget because it could be a nested child element. event.currentTarget is the element to which the React handler is attached, so TypeScript narrows it to the generic parameter you specify (for example HTMLButtonElement).'
              },
              {
                q: 'How did ref typing change between React 18 and React 19?',
                a: 'React 19 lets function components declare ref?: Ref<HTMLInputElement> directly in props, removing the need for forwardRef in most cases. In @types/react 19, useRef also requires an initial value argument, and useRef<HTMLInputElement>(null) produces RefObject<HTMLInputElement | null> so null checks accurately reflect mount and unmount lifecycles.'
              },
              {
                q: 'When should you pick ReactNode vs ReactElement vs ComponentType?',
                a: 'Use ReactNode for anything React can render (children, labels, icons including strings or null). Use ReactElement only when you must call cloneElement or inspect props of a single JSX element. Use ComponentType<Props> when accepting a component reference to render yourself rather than already-created JSX.'
              }
            ],
            insights: [
              'If an event handler stays inline in JSX (onChange={(e) => ...}), let TypeScript infer e automatically—explicit annotations are mainly for extracted functions and shared prop interfaces.',
              'TypeScript 5.7+ with @types/react 19 replaces global JSX.Element assumptions with React.JSX.Element; avoid polluting new APIs with bare JSX.Element.',
              'For libraries that must support both React 18 and 19, keep forwardRef temporarily in public primitives while migrating internal app components directly to ref props.'
            ]
          },
          docs: [
            {
              label: 'React 19: ref as a Prop',
              url: 'https://react.dev/reference/react/forwardRef'
            },
            {
              label: 'React TypeScript Cheatsheet: Basic Props & Events',
              url: 'https://react-typescript-cheatsheet.netlify.app/docs/basic/getting-started/basic_type_example'
            },
            {
              label: 'React Docs: Using TypeScript',
              url: 'https://react.dev/learn/typescript'
            }
          ]
        },
        {
          id: 'ts-generics-unions-polymorphic',
          title: 'Generics, Discriminated Unions & Polymorphic Components',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Build generic data components like Select<T>, enforce mutually exclusive props with discriminated unions, and choose cleanly between as and asChild Slot composition.',
          prerequisites: ['ts-props-events-refs', 'design-systems-headless'],
          related: ['ts-hooks-context-reducers', 'component-libraries-npm'],
          quick: {
            explanation:
              'Generics preserve caller data types through reusable components, discriminated unions make invalid prop combinations unrepresentable, and polymorphic composition controls which underlying element renders.',
            whatItMeans:
              'A Select<User> returns a User—not string or unknown—in onChange; a Dialog prop union prevents passing both href and onClick accidentally; and asChild lets callers supply the exact rendered element.',
            whyItExists:
              'Optional boolean bags ("isLink?", "href?", "onClick?", "loadingText?") multiply runtime bugs because TypeScript allows contradictory combinations.',
            whereUsed:
              'Data tables, comboboxes, multi-variant buttons, cards/alerts/banners, and headless design system primitives.',
            example: {
              title: 'Generic Select<T> Component',
              language: 'tsx',
              code: `interface SelectProps<T> {
  items: readonly T[]
  value: T | null
  getKey: (item: T) => string
  getLabel: (item: T) => string
  onChange: (item: T) => void
  placeholder?: string
}

export function Select<T>({
  items,
  value,
  getKey,
  getLabel,
  onChange,
  placeholder = 'Choose an option'
}: SelectProps<T>) {
  return (
    <select
      value={value ? getKey(value) : ''}
      onChange={(event) => {
        const match = items.find((item) => getKey(item) === event.currentTarget.value)
        if (match) onChange(match)
      }}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {items.map((item) => (
        <option key={getKey(item)} value={getKey(item)}>
          {getLabel(item)}
        </option>
      ))}
    </select>
  )
}`,
              explanation:
                'TypeScript infers T from items, so value, getKey, getLabel, and onChange all stay synchronized with the exact domain object type.'
            }
          },
          deep: {
            overview: [
              'In production codebases, the highest-leverage TypeScript pattern for UI APIs is replacing bags of optional props with discriminated unions. Instead of allowing a Banner to be rendered with both dismissible={false} and onDismiss={fn}, model the two legal states as distinct branches of a union so misuse becomes a compiler error.',
              'Generic components shine for collection UIs—tables, virtualized lists, autocomplete menus, filter bars—where erasing T to Record<string, unknown> or string forces casts at every call site. Constraining generics lightly (for instance <T extends { id: string }>) or using accessor callbacks (getKey, getLabel) avoids coupling UI primitives to one backend schema.',
              'When a single styled component must render as different elements (<button>, <a>, or a router <Link>), teams choose between the polymorphic as prop and Radix-style asChild composition. The as prop looks convenient at small scale but hurts TypeScript compile speed and breaks down with deeply generic targets; asChild keeps types flat, local, and fast.'
            ],
            internals: [
              'TypeScript narrows discriminated unions using a shared literal tag—or via never properties on mutually exclusive branches (onDismiss?: never). Adding onDismiss?: never ensures callers cannot sneak disallowed props into the other branch through excess property checking.',
              'In .tsx files, arrow-function generic syntax <T>(props: Props<T>) collides with JSX tag parsing, so you either write function Select<T>(props: SelectProps<T>) or add a trailing comma <T,>(...). Plain function declarations read cleanly and avoid parser ambiguity.',
              'Polymorphic as components rely on conditional generics like As extends ElementType = "button" combined with Omit<ComponentProps<As>, keyof OwnProps>. Every instantiation forces tsc to recompute large mapped types, which noticeably slows autocomplete and CI typechecks once a design system has dozens of primitives. By contrast, asChild merges props onto a single ReactElement child via Slot, keeping each component’s prop type small and constant.'
            ],
            examples: [
              {
                title: 'Discriminated Union Props for Mutually Exclusive Modes',
                language: 'tsx',
                code: `import type { ReactNode } from 'react'

type ButtonAsAction = {
  href?: never
  onClick: () => void
  children: ReactNode
}

type ButtonAsLink = {
  href: string
  external?: boolean
  onClick?: never
  children: ReactNode
}

type ActionOrLinkProps = ButtonAsAction | ButtonAsLink

export function ActionOrLink(props: ActionOrLinkProps) {
  if (typeof props.href === 'string') {
    return (
      <a
        href={props.href}
        target={props.external ? '_blank' : undefined}
        rel={props.external ? 'noreferrer noopener' : undefined}
      >
        {props.children}
      </a>
    )
  }

  return (
    <button type="button" onClick={props.onClick}>
      {props.children}
    </button>
  )
}`,
                explanation:
                  'Guarantees at compile time that callers supply either href (link) or onClick (button), never both or neither.',
                walkthrough: [
                  'Setting href?: never on ButtonAsAction and onClick?: never on ButtonAsLink blocks mixed props even when optional.',
                  'Checking typeof props.href === "string" narrows the union cleanly inside the component body so props.external and props.onClick are both type-safe.',
                  'For external links, rel="noreferrer noopener" is derived automatically without trusting every caller to remember security attributes.'
                ]
              },
              {
                title: 'Minimal asChild Slot Pattern vs Polymorphic as',
                language: 'tsx',
                code: `import {
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode
} from 'react'

interface SlotProps {
  children: ReactElement<Record<string, unknown>>
  className?: string
}

function Slot({ children, className }: SlotProps) {
  const existing = typeof children.props.className === 'string'
    ? children.props.className
    : ''
  return cloneElement(children, {
    ...children.props,
    className: [className, existing].filter(Boolean).join(' ')
  })
}

type TriggerProps = ComponentProps<'button'> & {
  asChild?: boolean
  children: ReactNode
}

export function StyledTrigger({ asChild, className = 'btn', children, ...rest }: TriggerProps) {
  if (asChild && isValidElement<Record<string, unknown>>(children)) {
    return <Slot className={className}>{children}</Slot>
  }

  return (
    <button type="button" className={className} {...rest}>
      {children}
    </button>
  )
}

// Usage stays fast for tsc and keeps router <Link> props strongly typed:
// <StyledTrigger asChild><a href="/billing">Billing</a></StyledTrigger>`,
                explanation:
                  'Shows why asChild keeps TypeScript signatures shallow and works seamlessly with third-party router links.',
                walkthrough: [
                  'Callers pass their own <a> or <Link> element directly, so TypeScript validates link-specific props (to, prefetch, href) at the call site.',
                  'Unlike polymorphic as props, StyledTrigger itself only types button attributes plus asChild, cutting instantiation overhead in tsc.',
                  'Production libraries use @radix-ui/react-slot or similar to also compose refs and event handlers safely.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Modeling exclusive modes as independent optional props',
                wrong: `interface DialogProps {
  controlled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}`,
                right: `type DialogProps =
  | { open: boolean; onOpenChange: (open: boolean) => void; defaultOpen?: never }
  | { open?: never; onOpenChange?: (open: boolean) => void; defaultOpen?: boolean }`,
                why:
                  'Allowing both open and defaultOpen lets callers accidentally mix controlled and uncontrolled modes, causing stale UI state.'
              },
              {
                title: 'Using any or Record<string, unknown> in reusable collection components',
                wrong: `interface TableProps {
  rows: Record<string, unknown>[]
  onRowClick: (row: Record<string, unknown>) => void
}`,
                right: `interface TableProps<TRow> {
  rows: readonly TRow[]
  getRowId: (row: TRow) => string
  onRowClick: (row: TRow) => void
}`,
                why:
                  'Erasing the row type forces every consumer to cast row properties inside callbacks and hides refactoring breakages when API fields change.'
              },
              {
                title: 'Overusing deep polymorphic as generics on every primitive',
                wrong: `export function Box<E extends ElementType = 'div'>(props: BoxProps<E>) { /* ... */ }`,
                right: `// Prefer explicit semantic components or asChild Slot when styling arbitrary elements
export function Surface({ asChild, children, className }: SurfaceProps) { /* ... */ }`,
                why:
                  'Deep polymorphic generics degrade IDE autocomplete latency and produce unreadable error messages when a single prop mismatches.'
              }
            ],
            bestPractices: [
              'Use discriminated unions with never guards whenever two props must never be combined.',
              'Accept readonly T[] for array props so callers with as const tuples or frozen state pass them without copying.',
              'Write generic components with function Name<T>() declarations instead of <T,> arrow-function syntax.',
              'Prefer asChild composition over polymorphic as for design system primitives that wrap third-party links or triggers.',
              'Export explicit public prop types (SelectProps<T>) alongside the component so consumers can wrap or extend them.'
            ],
            realWorld: [
              'Radix UI and shadcn/ui popularized asChild specifically to avoid polymorphic TypeScript regressions when pairing buttons with Next.js or React Router links.',
              'TanStack Table uses generics end-to-end so column definitions catch renamed API fields at compile time before tests even run.',
              'Enterprise alert and banner components use discriminated unions so "dismissible" variants require an accessible onDismiss handler.'
            ],
            performance:
              'Unnecessary polymorphic as generics are one of the top culprits behind slow tsc --noEmit times in large monorepos; keeping prop types flat with asChild or explicit components keeps editor diagnostics snappy.',
            whenToUse: {
              use: [
                'Use generics for container components that pass caller data back through render props or callbacks (Select, Table, List).',
                'Use discriminated unions for finite visual or behavioral modes (loading vs ready vs error, link vs button).',
                'Use asChild when a styled trigger must merge behavior onto a consumer-supplied element.'
              ],
              avoid: [
                'Avoid adding generics to components that never expose T in props or callbacks.',
                'Avoid deeply nested conditional types in public prop interfaces—error messages become unactionable for teammates.',
                'Avoid custom cloneElement slots if you need multiple children or fail to compose refs and event handlers cleanly.'
              ]
            },
            interviewQuestions: [
              {
                q: 'Why do modern React design systems often prefer asChild over the polymorphic as prop?',
                a: 'The as prop forces complex generic mapped types that slow down TypeScript, produce cryptic errors, and struggle with components that are already generic (like a router Link). asChild keeps prop types flat and lets the caller render and type-check their exact target element directly.'
              },
              {
                q: 'How do you prevent callers from passing conflicting props in a TypeScript union?',
                a: 'Add optional never properties (for example href?: never on the button branch and onClick?: never on the link branch). Without never, TypeScript may still accept excess properties or widen an object literal into a valid match across branches.'
              },
              {
                q: 'What problem does readonly T[] solve on generic component props?',
                a: 'It promises the component will not mutate the array and allows callers to pass immutable state or as const literal arrays without creating shallow clones or suppressing assignability errors.'
              }
            ],
            insights: [
              'If a discriminated union grows beyond 4 branches, consider splitting into separate named components—readability beats clever type gymnastics.',
              'When testing complex generic props, pair unit tests with Vitest expectTypeOf assertions to catch type regressions during CI.',
              'Never forget that Slot-based asChild requires forwarding refs and merging className, style, and event handlers (calling child handler then slot handler unless defaultPrevented).'
            ]
          },
          docs: [
            {
              label: 'React TypeScript Cheatsheet: Generics & Advanced Patterns',
              url: 'https://react-typescript-cheatsheet.netlify.app/docs/advanced/types_utility'
            },
            {
              label: 'TypeScript Handbook: Narrowing & Discriminated Unions',
              url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html'
            },
            {
              label: 'Radix Primitives: Composition (asChild)',
              url: 'https://www.radix-ui.com/primitives/docs/guides/composition'
            }
          ]
        },
        {
          id: 'ts-hooks-context-reducers',
          title: 'Strict Hooks, Context & Reducers',
          level: 'Professional',
          readTime: '11 min',
          summary:
            'Eliminate widened tuple returns with as const, create non-null typed context hooks, model reducer transitions as discriminated unions, and validate configs with satisfies.',
          prerequisites: ['custom-hooks', 'use-context', 'use-reducer'],
          related: ['ts-props-events-refs', 'async-state-modeling'],
          quick: {
            explanation:
              'Small TypeScript features—as const, strict context factory hooks, discriminated union actions, and satisfies—eliminate almost every non-null assertion (!) and unsafe type cast in stateful React code.',
            whatItMeans:
              'Custom hooks preserve tuple order, context hooks throw immediately outside their Provider instead of returning undefined everywhere, and reducers stay exhaustively checked.',
            whyItExists:
              'Without these patterns, teams litter components with optional chaining (auth?.user?.id), stale switch branches, and silent union widening.',
            whereUsed:
              'Shared auth/theme/feature-flag contexts, complex multi-step forms, undo/redo editors, and typed design token maps.',
            example: {
              title: 'Tuple Return Hook with as const',
              language: 'ts',
              code: `import { useCallback, useState } from 'react'

export function useToggle(initial = false) {
  const [isOpen, setIsOpen] = useState(initial)

  const toggle = useCallback(() => setIsOpen((prev) => !prev), [])
  const setOpen = useCallback((next: boolean) => setIsOpen(next), [])

  // Without "as const", TypeScript widens this to (boolean | (() => void) | ((next: boolean) => void))[]
  return [isOpen, toggle, setOpen] as const
}`
              ,
              explanation:
                'as const preserves exact positional tuple types so destructuring [open, toggle] gives boolean and () => void with zero ambiguity.'
            }
          },
          deep: {
            overview: [
              'Stateful React code breaks down quietly when TypeScript loses precision. Returning an array from a custom hook widens the result to a union array; initializing createContext(null) forces every consumer to check for null; typing reducer actions with optional payload?: any hides typos across dispatch calls.',
              'The fix is a small kit of idiomatic patterns. Use createContext<Value | null>(null) paired with a custom hook that throws a descriptive Error if null—narrowing the return type once for the entire app. Use discriminated unions with a never exhaustiveness check in useReducer so adding a new action immediately flags every unhandled switch branch.',
              'TypeScript’s satisfies operator completes the picture for configuration objects and lookup maps (status badge styles, keyboard shortcut tables, analytics events). It verifies that a value conforms to a contract without widening away literal keys or exact property types.'
            ],
            internals: [
              'Inside a createStrictContext helper, React 19 allows rendering <Ctx value={value}> directly instead of <Ctx.Provider value={value}>, and calling use(Ctx) works conditionally inside branches when needed—though useContext(Ctx) remains completely idiomatic for standard hooks.',
              'With satisfies, TypeScript checks assignability against the target type (e.g. Record<Status, BadgeStyle>) while keeping the inferred literal type of the expression intact. That means badgeStyles.pending.tone stays "amber" rather than widening to string, and missing a new Status key is a compile error.',
              'In reducers, combining a discriminated union State with a discriminated union Action lets TypeScript catch impossible transitions at compile time and guarantees exhaustiveness via a helper function accepting never in the default branch.'
            ],
            examples: [
              {
                title: 'Strict Non-Null Context Helper (React 19)',
                language: 'tsx',
                code: `import { createContext, use, useState, type ReactNode } from 'react'

function createStrictContext<T>(name: string) {
  const Context = createContext<T | null>(null)
  Context.displayName = name

  function useStrictContext(): T {
    const value = use(Context)
    if (value === null) {
      throw new Error(\`use\${name} must be used within <\${name}Provider>\`)
    }
    return value
  }

  return [Context, useStrictContext] as const
}

interface WorkspaceContextValue {
  activeOrgId: string
  setActiveOrgId: (id: string) => void
}

const [WorkspaceContext, useWorkspace] = createStrictContext<WorkspaceContextValue>('Workspace')

export function WorkspaceProvider({ initialOrgId, children }: { initialOrgId: string; children: ReactNode }) {
  const [activeOrgId, setActiveOrgId] = useState(initialOrgId)
  return (
    <WorkspaceContext value={{ activeOrgId, setActiveOrgId }}>
      {children}
    </WorkspaceContext>
  )
}

export { useWorkspace }`,
                explanation:
                  'Uses a typed context factory with React 19’s <Context value={...}> and use(Context) so consumers always receive a guaranteed WorkspaceContextValue.',
                walkthrough: [
                  'Context stores T | null honestly because no meaningful default exists outside a Provider.',
                  'useStrictContext throws an actionable runtime error naming the missing provider, narrowing the return type cleanly to T.',
                  'Returning [Context, useStrictContext] as const preserves the exact pair for provider and hook exports.'
                ]
              },
              {
                title: 'Exhaustive Reducer + satisfies Token Map',
                language: 'ts',
                code: `type UploadState =
  | { status: 'idle'; progress: 0 }
  | { status: 'uploading'; fileName: string; progress: number }
  | { status: 'done'; fileName: string; url: string }
  | { status: 'error'; fileName: string; message: string }

type UploadAction =
  | { type: 'start'; fileName: string }
  | { type: 'progress'; value: number }
  | { type: 'complete'; url: string }
  | { type: 'fail'; message: string }
  | { type: 'reset' }

function assertNever(value: never): never {
  throw new Error(\`Unhandled reducer action: \${JSON.stringify(value)}\`)
}

export function uploadReducer(state: UploadState, action: UploadAction): UploadState {
  switch (action.type) {
    case 'start':
      return { status: 'uploading', fileName: action.fileName, progress: 0 }
    case 'progress':
      return state.status === 'uploading'
        ? { ...state, progress: Math.min(100, Math.max(0, action.value)) }
        : state
    case 'complete':
      return state.status === 'uploading'
        ? { status: 'done', fileName: state.fileName, url: action.url }
        : state
    case 'fail':
      return state.status === 'uploading'
        ? { status: 'error', fileName: state.fileName, message: action.message }
        : state
    case 'reset':
      return { status: 'idle', progress: 0 }
    default:
      return assertNever(action)
  }
}

export const STATUS_BADGE = {
  idle: { label: 'Ready', tone: 'neutral' },
  uploading: { label: 'Uploading', tone: 'info' },
  done: { label: 'Uploaded', tone: 'success' },
  error: { label: 'Failed', tone: 'danger' }
} as const satisfies Record<UploadState['status'], { label: string; tone: string }>`
                ,
                explanation:
                  'Pairs a discriminated union reducer with assertNever exhaustiveness and a satisfies lookup table tied directly to UploadState["status"].',
                walkthrough: [
                  'Guarding transitions like state.status === "uploading" stops late progress events from overwriting a completed or reset upload.',
                  'assertNever(action) forces a compile error immediately if a teammate adds a new UploadAction without updating the switch.',
                  'STATUS_BADGE uses as const satisfies Record<...> to require every status key while keeping tone literals intact.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Using non-null assertion in createContext(null!)',
                wrong: `const AuthContext = createContext<AuthValue>(null!)
export const useAuth = () => useContext(AuthContext)`,
                right: `const AuthContext = createContext<AuthValue | null>(null)
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}`,
                why:
                  'null! silences TypeScript while letting components crash with obscure "Cannot read properties of null" errors when rendered in tests or outside the provider.'
              },
              {
                title: 'Typing reducer actions with optional generic payload',
                wrong: `type Action = { type: string; payload?: any }`,
                right: `type Action =
  | { type: 'increment'; by: number }
  | { type: 'reset' }`,
                why:
                  'A loose action type defeats autocomplete, hides misspelled action names, and allows dispatching payloads with the wrong shape.'
              },
              {
                title: 'Annotating config maps instead of using satisfies',
                wrong: `const ROUTES: Record<string, string> = {
  home: '/',
  settings: '/settings'
}
// ROUTES.hom compiles silently as string!`,
                right: `const ROUTES = {
  home: '/',
  settings: '/settings'
} as const satisfies Record<string, \`/\${string}\`>`,
                why:
                  'Wide Record<string, string> annotations throw away exact keys and literal values, whereas satisfies validates the shape while keeping autocomplete strict.'
              }
            ],
            bestPractices: [
              'Use as const whenever a custom hook returns a 2- or 3-item array tuple; switch to an object return once there are 4+ values.',
              'Export only the strict custom hook (useWorkspace) and Provider—keep the raw Context internal unless unit tests or special consumers need it.',
              'Model reducer state and actions as separate discriminated unions and enforce exhaustiveness with assertNever.',
              'Check lookup tables and theme maps with satisfies Record<UnionKey, Shape> so adding a union variant immediately flags missing UI copy or icons.',
              'Type useState lazily when initial state is computed from props or localStorage, and explicitly pass useState<User | null>(null) when starting empty.'
            ],
            realWorld: [
              'Checkout and multi-step onboarding wizards rely on discriminated union reducers so payment errors cannot accidentally coexist with success confirmation state.',
              'Design token packages use as const satisfies to keep exact hex/spacing autocomplete while enforcing schema compliance across light and dark themes.',
              'Large test suites catch missing context wrappers immediately when createStrictContext throws descriptive component names.'
            ],
            performance:
              'Typed reducers and strict hooks add zero runtime cost, while modeling context values cleanly makes it easier to split read state from dispatch into separate contexts so frequent updates do not re-render dispatch-only consumers.',
            whenToUse: {
              use: [
                'Use createStrictContext whenever a provider is genuinely required and no safe fallback default exists.',
                'Use discriminated union reducers when multiple state fields must transition atomically.',
                'Use satisfies for static configuration objects, status badge maps, and route registries.'
              ],
              avoid: [
                'Avoid throwing in context hooks for truly optional enhancements (like an optional analytics reporter) where a safe no-op default is better.',
                'Avoid returning long positional tuples (4+ entries) from hooks—named object returns are harder to misorder.',
                'Avoid stuffing server-cached data into hand-rolled reducers when a dedicated server-state library handles invalidation and deduplication.'
              ]
            },
            interviewQuestions: [
              {
                q: 'Why does returning [value, setter] from a custom hook need as const?',
                a: 'Without as const, TypeScript widens an array literal to an unordered union array like (boolean | Dispatch<...>)[] instead of a fixed-length tuple [boolean, Dispatch<...>], forcing callers to narrow every destructured variable.'
              },
              {
                q: 'What is the practical difference between : Type and satisfies Type?',
                a: 'A type annotation (: Type) replaces the inferred expression type with the wider annotation, losing literal keys and exact values. satisfies Type validates that the expression conforms to Type while preserving the narrow inferred type.'
              },
              {
                q: 'How do you make a reducer impossible to get wrong when someone adds a new action?',
                a: 'Define actions as a discriminated union and call an assertNever(action) helper accepting never in the switch default branch. Adding a new action variant without a case turns into a compile-time error because the unhandled branch is no longer assignable to never.'
              }
            ],
            insights: [
              'If your context hook is used across 50 components, throwing a clear error message mentioning the provider name saves hours during test setup and refactors.',
              'Splitting state and dispatch into two strict contexts keeps memoized children that only trigger actions from re-rendering on every state update.',
              'Enable noUncheckedIndexedAccess in tsconfig.json for production apps so array lookups in reducers and selectors surface undefined explicitly.'
            ]
          },
          docs: [
            {
              label: 'React TypeScript Cheatsheet: Context',
              url: 'https://react-typescript-cheatsheet.netlify.app/docs/basic/getting-started/context'
            },
            {
              label: 'TypeScript 4.9+ Release Notes: The satisfies Operator',
              url: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html'
            },
            {
              label: 'React Docs: Extracting State Logic into a Reducer',
              url: 'https://react.dev/learn/extracting-state-logic-into-a-reducer'
            }
          ]
        }
      ]
    },
    {
      id: 'testing-qa',
      title: 'Testing & Quality Assurance',
      summary:
        'Invest in high-confidence tests across the Testing Trophy using Vitest, React Testing Library, MSW v2, and Playwright.',
      lessons: [
        {
          id: 'testing-strategy',
          title: 'Testing Strategy & the Testing Trophy',
          level: 'Professional',
          readTime: '9 min',
          summary:
            'Allocate engineering time across static analysis, unit, integration, and E2E tests to maximize confidence per minute of CI.',
          prerequisites: ['folder-structures', 'error-boundaries'],
          related: ['vitest-rtl', 'testing-async-msw', 'playwright-e2e'],
          quick: {
            explanation:
              'The Testing Trophy flips the classic pyramid for frontend apps: invest heavily in static checks and user-centric integration tests, selectively add unit tests for pure logic, and reserve E2E tests for critical end-to-end journeys.',
            whatItMeans:
              'Instead of asserting internal component state or mocking every child, test whole features the way users interact with them—and let TypeScript, ESLint, and Playwright cover the edges.',
            whyItExists:
              'Teams that chase 100% shallow unit coverage end up with brittle tests that pass while checkout is broken and break whenever a component is refactored.',
            whereUsed:
              'Test architecture planning, PR review standards, CI runtime optimization, and legacy migration safety nets.',
            example: {
              title: 'Testing Trophy Allocation Script (Example Policy)',
              language: 'text',
              code: `Layer          | Primary Tooling                     | What Belongs Here
---------------+-------------------------------------+------------------------------------------
Static (~base) | tsc --noEmit, ESLint, oxfmt         | Types, hook rules, a11y lint, formatting
Unit           | Vitest                              | Pure math, formatters, reducers, parsers
Integration    | Vitest + RTL + MSW v2               | Forms, filters, modals, multi-step flows
E2E            | Playwright                          | Auth, checkout, uploads, SSR + routing`,
              explanation:
                'A practical frontend test matrix minimizes duplicate assertions and puts each behavior at the lowest layer that still exercises real integration risks.'
            }
          },
          deep: {
            overview: [
              'Every test suite balances three forces: confidence (does it catch real user-facing bugs?), resilience (does it stay green during internal refactors?), and speed (does it run fast enough to guide developers locally and in CI?). Traditional unit-heavy pyramids underestimate how much risk in React apps lives in the glue between components, hooks, context, state, and network responses.',
              'The Testing Trophy addresses that reality. Static analysis (strict TypeScript, eslint-plugin-react-hooks, eslint-plugin-jsx-a11y) catches entire classes of bugs in seconds. Integration tests render a real feature tree with realistic mocked network boundaries via MSW and drive it through accessible roles. Unit tests target high-branching pure logic where exhaustive edge-case input tables excel. Playwright E2E tests verify the real browser, bundling, cookies, CORS, routing, and server integrations on the journeys that pay the bills.',
              'Just as important is knowing what not to test. Do not re-test React itself, third-party library internals, CSS class names, static copy, or private hook call counts. When every assertion maps to a visible user outcome or a public contract, refactoring stays effortless.'
            ],
            internals: [
              'Confidence scales nonlinearly with realism: mocking a child component removes integration checks for prop names, event wiring, context providers, and ARIA labels. Only mock boundaries you do not own or cannot run deterministically—such as system time, payment gateways, or third-party HTTP APIs intercepted at the network layer.',
              'Code coverage metrics measure which lines executed, not whether assertions were meaningful. A render test with no expect can report 80% line coverage while catching zero regressions. Treat coverage drops as a conversation starter about untested branches—never as a rigid 95% gate that incentivizes trivial snapshot spam.',
              'Flaky tests destroy trust faster than missing tests because developers start hitting "re-run" blindly. Isolating test state, using deterministic fake clocks only where timers matter, and waiting on visible UI states rather than fixed timeouts keep flake rates near zero.'
            ],
            examples: [
              {
                title: 'Pure Unit Test for Pricing Logic (Where Unit Tests Shine)',
                language: 'ts',
                code: `import { describe, expect, it } from 'vitest'

interface CartLine {
  unitPriceCents: number
  quantity: number
  taxable: boolean
}

export function calculateOrderTotal(lines: readonly CartLine[], discountPct = 0, taxRate = 0.08) {
  const subtotal = lines.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0)
  const discount = Math.round(subtotal * (discountPct / 100))
  const taxableSubtotal = lines
    .filter((item) => item.taxable)
    .reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0)
  const tax = Math.round(Math.max(0, taxableSubtotal - discount) * taxRate)
  return { subtotal, discount, tax, total: subtotal - discount + tax }
}

describe('calculateOrderTotal', () => {
  it('applies discount before tax and ignores tax on exempt items', () => {
    const result = calculateOrderTotal(
      [
        { unitPriceCents: 2000, quantity: 2, taxable: true },
        { unitPriceCents: 1000, quantity: 1, taxable: false }
      ],
      10,
      0.1
    )

    expect(result).toEqual({
      subtotal: 5000,
      discount: 500,
      tax: 350,
      total: 4850
    })
  })
})`,
                explanation:
                  'Pure domain logic with rounding and edge cases belongs in fast, exhaustive unit tests with zero DOM overhead.',
                walkthrough: [
                  'No React rendering or mocking is needed because business rules live in a pure TypeScript function.',
                  'Table-driven cases with it.each make verifying 0%, 100%, empty cart, and exempt-item edge cases cheap and readable.',
                  'Integration tests then only need to verify the UI displays the formatted total returned by this calculation.'
                ]
              },
              {
                title: 'Deciding Where a Feature Test Lives',
                language: 'text',
                code: `Scenario                                 | Best Layer   | Reason
-----------------------------------------+--------------+------------------------------------
Missing prop or invalid union mode       | Static (tsc) | Instant feedback before tests run
Date range & timezone boundary math      | Unit         | Many edge cases, no DOM required
Search box debounces, fetches & shows UI | Integration  | Exercises React + state + MSW
"Add to cart" -> refresh -> still there  | E2E          | Needs real cookies/API/browser
Tailwind class string changed            | Do not test  | Pure implementation detail
Does React call useState setter?         | Do not test  | Assert visible output instead`,
                explanation:
                  'Gives teams a concrete rubric during code review when deciding whether to add a unit, integration, or E2E test—or skip a low-value test altogether.',
                walkthrough: [
                  'Push combinatorial logic downward to unit tests so integration tests stay focused on user flows.',
                  'Keep E2E tests thin and focused on journeys spanning real browser APIs, auth sessions, and persistence.',
                  'Explicitly reject tests that lock down styling tokens or internal state variable names.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Writing brittle snapshot tests for whole page markup',
                wrong: `it('renders dashboard', () => {
  const { asFragment } = render(<Dashboard />)
  expect(asFragment()).toMatchSnapshot()
})`,
                right: `it('shows active project revenue and overdue alerts', async () => {
  render(<Dashboard />)
  expect(await screen.findByRole('heading', { name: 'Q4 Revenue' })).toBeVisible()
  expect(screen.getByText('2 overdue invoices')).toBeVisible()
})`,
                why:
                  'Large JSX snapshots fail on harmless wrapper or class tweaks, training reviewers to pass --update blindly without inspecting diffs.'
              },
              {
                title: 'Mocking every internal hook and child component',
                wrong: `vi.mock('./PriceSummary', () => ({ PriceSummary: () => <div /> }))`,
                right: `// Render the real feature tree and intercept only the HTTP boundary with MSW
render(<CheckoutPage />)`,
                why:
                  'If PriceSummary breaks or its props are renamed, mocked tests stay green while production fails.'
              },
              {
                title: 'Treating 100% coverage as the goal',
                wrong: `// Adding tests that only call render(<Footer />) to lift line coverage`,
                right: `// Track coverage on critical business modules and branch-heavy utilities`,
                why:
                  'Chasing an arbitrary global percentage produces noisy tests that slow CI without increasing confidence.'
              }
            ],
            bestPractices: [
              'Invest first in strict TypeScript, ESLint React/a11y rules, and formatting—they are the cheapest tests to run.',
              'Write the majority of component tests as feature-level integration tests backed by MSW v2.',
              'Extract tricky business logic (pricing, permissions, date parsing) out of components into pure unit-testable functions.',
              'Reserve Playwright E2E tests for revenue-critical and cross-system journeys (auth, billing, SSR, file uploads).',
              'Quarantine and root-cause flaky tests immediately rather than masking them with infinite retries.'
            ],
            realWorld: [
              'High-performing product teams run tsc + lint + Vitest integration tests on every PR in under 2 minutes, then shard a focused Playwright suite covering core user journeys.',
              'During major React upgrades (18 to 19), user-centric integration suites stay green while internal Enzyme/state-spy tests have to be rewritten from scratch.',
              'Before refactors of legacy dashboards, teams add 3–5 integration tests covering real user workflows as a characterization safety net.'
            ],
            performance:
              'Good test placement directly reduces CI spend: replacing 40 redundant Playwright tests with 5 E2E smoke flows plus 35 Vitest/RTL integration tests often cuts CI runtime by 60–80%.',
            whenToUse: {
              use: [
                'Use the Testing Trophy as the default mental model for React SPAs and full-stack web apps.',
                'Use unit tests for pure functions, reducers, parsers, and algorithmic helpers.',
                'Use integration tests for user flows inside a page or feature boundary.'
              ],
              avoid: [
                'Avoid testing trivial pass-through wrappers or static marketing copy.',
                'Avoid large inline or file snapshots for dynamic React components.',
                'Avoid duplicating the exact same 20 validation permutations in slow E2E browsers when unit/integration tests already verify them.'
              ]
            },
            interviewQuestions: [
              {
                q: 'How does the Testing Trophy differ from the traditional Testing Pyramid for frontend apps?',
                a: 'The traditional pyramid emphasizes many isolated unit tests and fewer integration tests. The Testing Trophy adds static analysis as the foundation and puts the largest investment into integration tests because React bugs most often happen where components, state, hooks, and network data interact.'
              },
              {
                q: 'What are examples of things you should explicitly avoid testing in React?',
                a: 'Avoid testing internal component state names, hook call counts, CSS utility classes, third-party library internals, and large DOM snapshots. Every assertion should reflect behavior a user or downstream contract actually observes.'
              },
              {
                q: 'Why can high code coverage still hide severe production bugs?',
                a: 'Coverage only records whether lines executed, not whether outputs were asserted meaningfully, whether async errors were handled, or whether integrations work with real network schemas and browser APIs.'
              }
            ],
            insights: [
              'If a bug escapes to production, add a regression test at the lowest layer capable of reproducing the exact failure mode.',
              'Delete low-signal tests proactively—a test suite is production code that must earn its maintenance cost.',
              'Test titles should read like user specifications ("shows an inline error when coupon is expired"), never component implementation notes.'
            ]
          },
          docs: [
            {
              label: 'Kent C. Dodds: Write Tests. Not Too Many. Mostly Integration.',
              url: 'https://kentcdodds.com/blog/write-tests'
            },
            {
              label: 'Testing Library: Guiding Principles',
              url: 'https://testing-library.com/docs/guiding-principles'
            },
            {
              label: 'Vitest Guide: Features & Architecture',
              url: 'https://vitest.dev/guide/'
            }
          ]
        },
        {
          id: 'vitest-rtl',
          title: 'Vitest & React Testing Library',
          level: 'Professional',
          readTime: '11 min',
          summary:
            'Configure Vitest with jsdom or happy-dom, query by accessible roles, simulate real interactions with userEvent, and avoid brittle implementation-detail tests.',
          prerequisites: ['testing-strategy', 'use-id-accessibility'],
          related: ['testing-async-msw', 'wcag-aria-focus'],
          quick: {
            explanation:
              'Vitest provides a fast Vite-native test runner while React Testing Library encourages querying the rendered DOM through accessible roles, labels, and realistic userEvent interactions.',
            whatItMeans:
              'Your tests interact with buttons, textboxes, and headings the same way a keyboard or screen-reader user does—catching accessibility regressions alongside functional bugs.',
            whyItExists:
              'If a button lacks an accessible name or a form input is missing its label, RTL queries fail automatically, nudging teams toward semantic HTML.',
            whereUsed:
              'Component and feature integration tests, form validation specs, keyboard navigation tests, and custom test utilities.',
            example: {
              title: 'User-Centric Form Test with userEvent',
              language: 'tsx',
              code: `import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { LoginForm } from './LoginForm'

it('submits trimmed credentials when the form is valid', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()

  render(<LoginForm onSubmit={onSubmit} />)

  await user.type(screen.getByLabelText(/email/i), '  ada@example.com  ')
  await user.type(screen.getByLabelText(/password/i), 'correct-horse-battery')
  await user.click(screen.getByRole('button', { name: /sign in/i }))

  expect(onSubmit).toHaveBeenCalledWith({
    email: 'ada@example.com',
    password: 'correct-horse-battery'
  })
})`,
              explanation:
                'Queries by label and role, drives input via async userEvent.setup(), and asserts the observable callback payload.'
            }
          },
          deep: {
            overview: [
              'Vitest reuses your existing vite.config.ts aliases, plugins, and TypeScript transforms, making component test startup dramatically faster than separate Jest/Babel pipelines. Choosing between jsdom and happy-dom is usually a trade-off between fidelity and speed: jsdom is the mature default with broader DOM edge-case fidelity, while happy-dom runs faster on lightweight component trees.',
              'React Testing Library enforces one core discipline: query like a user. Reach first for getByRole (with the accessible name option), then getByLabelText, getByPlaceholderText, getByText, and getByDisplayValue. Treat getByTestId as a genuine last resort when no semantic role or visible text uniquely identifies the element.',
              'Always prefer @testing-library/user-event over fireEvent. fireEvent dispatches a single synthetic DOM event, whereas userEvent.setup() models full browser interaction sequences—pointerdown, focus, keydown, input, keyup, pointerup, click—respecting disabled controls and tab order.'
            ],
            internals: [
              'Test isolation depends on cleanup() running after each test so previous portals and trees do not leak. With Vitest globals: true, RTL auto-registers afterEach(cleanup); if globals is false (the cleaner explicit default), call cleanup() in your test setup file.',
              'Importing @testing-library/jest-dom/vitest extends Vitest’s expect with DOM matchers like toBeVisible(), toHaveAccessibleDescription(), toBeDisabled(), and toHaveValue(). These fail with readable HTML diffs instead of bare boolean mismatches.',
              'Create a shared renderWithProviders helper in tests/test-utils.tsx that wraps children with your Router, Theme, QueryClient (with retry: false), and i18n providers. That keeps individual tests short and mirrors real application wiring.'
            ],
            examples: [
              {
                title: 'Vitest Config & Setup File',
                language: 'ts',
                code: `// vitest.config.ts (or inside vite.config.ts under test: { ... })
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    clearMocks: true,
    css: false
  }
})

// src/test/setup.ts
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})`,
                explanation:
                  'Configures Vitest with jsdom, explicit cleanup, jest-dom matchers, and automatic mock resets between tests.',
                walkthrough: [
                  'Setting restoreMocks: true and clearMocks: true prevents spies created in one test from polluting assertions in the next.',
                  'css: false avoids parsing CSS modules or Tailwind styles on every test run when layout math is not under test.',
                  'Explicit cleanup() guarantees isolation even when globals: false is used for strict TypeScript imports.'
                ]
              },
              {
                title: 'Custom renderWithProviders Test Utility',
                language: 'tsx',
                code: `import { render, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'
import { ThemeProvider } from '@/theme/ThemeProvider'

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialTheme?: 'light' | 'dark'
}

export function renderWithProviders(
  ui: ReactElement,
  { initialTheme = 'light', ...options }: CustomRenderOptions = {}
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
  }

  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: Wrapper, ...options })
  }
}

// In a test file:
// const { user } = renderWithProviders(<SettingsPanel />, { initialTheme: 'dark' })`,
                explanation:
                  'Returns a pre-configured userEvent instance alongside RTL’s render utilities and realistic app providers.',
                walkthrough: [
                  'Centralizing wrappers avoids repeating nested providers across hundreds of test files.',
                  'Returning user from renderWithProviders ensures every test initializes userEvent.setup() properly before interacting.',
                  'Option overrides let individual specs test alternate themes, locales, or initial routes cleanly.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Using querySelector or test IDs before accessible queries',
                wrong: `const submit = container.querySelector('.btn-primary')!
fireEvent.click(submit)`,
                right: `const submit = screen.getByRole('button', { name: /save changes/i })
await user.click(submit)`,
                why:
                  'querySelector ignores accessibility names, disabled state, and visibility—and breaks silently when class names change.'
              },
              {
                title: 'Using fireEvent instead of userEvent',
                wrong: `fireEvent.change(input, { target: { value: 'React' } })
fireEvent.click(disabledButton)`,
                right: `await user.type(input, 'React')
await user.click(disabledButton) // correctly does nothing when disabled`,
                why:
                  'fireEvent.click can still trigger handlers or miss focus/keyboard bugs that real userEvent sequences immediately expose.'
              },
              {
                title: 'Forgetting to await userEvent interactions',
                wrong: `user.click(screen.getByRole('button', { name: 'Open' }))
expect(screen.getByRole('dialog')).toBeVisible()`,
                right: `await user.click(screen.getByRole('button', { name: 'Open' }))
expect(screen.getByRole('dialog')).toBeVisible()`,
                why:
                  'In user-event v14+, every interaction returns a Promise. Skipping await causes race conditions and flaky assertions.'
              }
            ],
            bestPractices: [
              'Follow RTL’s query priority: getByRole -> getByLabelText -> getByPlaceholderText -> getByText -> getByTestId last.',
              'Use within(section) to scope queries when multiple cards or rows share identical button labels like "Edit" or "Delete".',
              'Use screen instead of destructuring render() queries so refactoring markup stays clean and debugging dumps are automatic.',
              'Use queryBy* only for asserting absence (expect(screen.queryByRole("alert")).not.toBeInTheDocument()).',
              'Keep jsdom as the safe default and evaluate happy-dom carefully if your components rely on CSS selectors or form validation quirks.'
            ],
            realWorld: [
              'Teams migrating from Enzyme to RTL regularly discover dozens of unlabeled icon buttons and clickable <div>s that failed getByRole immediately.',
              'Shared test-utils modules let monorepo apps spin up realistic Router + Query + Auth contexts in one line.',
              'Vitest’s watch mode runs only tests impacted by changed modules, giving instant feedback during TDD loops.'
            ],
            performance:
              'Setting css: false, using happy-dom for pure UI suites, and avoiding importing huge barrel files in test setup files can cut Vitest execution time by half on large repositories.',
            whenToUse: {
              use: [
                'Use Vitest + RTL for component behavior, forms, modals, keyboard navigation, and client state flows.',
                'Use getByRole with { name } as the default locator for interactive elements.',
                'Use userEvent.setup() for realistic clicks, typing, tabbing, and select interactions.'
              ],
              avoid: [
                'Avoid asserting real pixel layout, sticky headers, z-index stacking, or CSS media queries in jsdom—use Playwright instead.',
                'Avoid calling userEvent inside synchronous tests without async/await.',
                'Avoid testing custom hooks in isolation with renderHook when they are only consumed by one simple component—test the component directly.'
              ]
            },
            interviewQuestions: [
              {
                q: 'Why does React Testing Library prefer getByRole over getByTestId?',
                a: 'getByRole verifies the exact contract exposed to assistive technologies and users—semantic tag, ARIA role, and accessible name. getByTestId tests an invisible attribute users never see, so a button could become an inaccessible <div> with no label and still pass.'
              },
              {
                q: 'When should you use getBy*, queryBy*, and findBy*?',
                a: 'Use getBy* when the element must already be present (it throws immediately if missing). Use queryBy* only when asserting an element is absent (returns null instead of throwing). Use findBy* when waiting asynchronously for an element to appear (it retries until a timeout).'
              },
              {
                q: 'What is the difference between userEvent and fireEvent?',
                a: 'fireEvent dispatches a single low-level DOM event synchronously. userEvent simulates the full browser interaction sequence—focus, hover, pointer, keyboard, and input events—and respects disabled/hidden constraints, returning a Promise that must be awaited.'
              }
            ],
            insights: [
              'If you want to know what roles exist inside a component, call logRoles(container) from @testing-library/dom instead of squinting at raw HTML.',
              'Always assert visible state changes after interactions—not just that a mock callback was invoked.',
              'jsdom does not perform real layout or implement every browser API (like ResizeObserver or IntersectionObserver); stub missing observers minimally in setup.ts.'
            ]
          },
          docs: [
            {
              label: 'React Testing Library: About Queries',
              url: 'https://testing-library.com/docs/queries/about'
            },
            {
              label: 'user-event v14 Documentation',
              url: 'https://testing-library.com/docs/user-event/intro'
            },
            {
              label: 'Vitest Configuration Reference',
              url: 'https://vitest.dev/config/'
            }
          ]
        },
        {
          id: 'testing-async-msw',
          title: 'Async Testing & MSW v2',
          level: 'Professional',
          readTime: '11 min',
          summary:
            'Test loading, success, empty, and error states cleanly with findBy*, waitFor, and Mock Service Worker v2 network-level request interception.',
          prerequisites: ['vitest-rtl', 'safe-data-fetching', 'async-state-modeling'],
          related: ['playwright-e2e', 'testing-strategy'],
          quick: {
            explanation:
              'Mock Service Worker (MSW v2) intercepts real fetch/HTTP requests at the network layer instead of stubbing fetch or API helper modules, so your components execute their real serialization, error-handling, and caching code.',
            whatItMeans:
              'You define realistic REST or GraphQL handlers with http.get and HttpResponse.json, reuse them across Vitest, Storybook, and local dev, and override a single handler per test for 500 errors or empty lists.',
            whyItExists:
              'Mocking fetch or custom API clients skips URL construction, headers, status-code checks, and JSON parsing—hiding real integration bugs.',
            whereUsed:
              'Async search/autocomplete UIs, TanStack Query/SWR views, retry/error boundary flows, pagination, and optimistic mutations.',
            example: {
              title: 'MSW v2 Handler & Error Override in Vitest',
              language: 'tsx',
              code: `import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest'
import { ProjectsList } from './ProjectsList'

const server = setupServer(
  http.get('/api/projects', () =>
    HttpResponse.json([{ id: '1', name: 'Apollo' }])
  )
)

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

it('renders an error alert when the server returns 500', async () => {
  server.use(
    http.get('/api/projects', () =>
      HttpResponse.json({ error: 'Database unavailable' }, { status: 500 })
    )
  )

  render(<ProjectsList />)

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not load projects/i)
})`,
              explanation:
                'Intercepts /api/projects cleanly at the HTTP boundary, verifies unhandled requests fail loudly, and overrides just one test case to return HTTP 500.'
            }
          },
          deep: {
            overview: [
              'Async UI code fails in subtle ways: stuck spinners after a 500 response, missing empty states when an array comes back [], stale requests overwriting newer search results, and unhandled act(...) warnings. Testing those flows reliably requires realistic network simulation plus patient DOM queries.',
              'MSW v2 replaced v1’s rest/ctx API with web-standard Request and HttpResponse primitives (http.get("/api/users", ({ request, params }) => HttpResponse.json(...))). In Node/Vitest, setupServer intercepts outgoing fetch calls without modifying application code, and calling server.listen({ onUnhandledRequest: "error" }) catches forgotten endpoints immediately.',
              'On the assertion side, prefer findBy* (which wraps waitFor around getBy*) when waiting for a single element to appear. Use waitFor only when waiting on a non-element condition—such as an element disappearing (paired with waitForElementToBeRemoved) or a mock assertion after an async mutation.'
            ],
            internals: [
              'MSW v2 works via Node’s request interception in tests and a Service Worker in the browser, meaning the exact same handlers array can power Vitest, Storybook stories, and local offline development. Because handlers parse real Request objects, you can assert query params, Authorization headers, and POST JSON bodies just like a real backend.',
              'MSW’s server.use(...) prepends one-off runtime overrides to the handler list. Calling server.resetHandlers() in afterEach removes only those overrides and restores your default happy-path handlers—preventing error tests from leaking into later passing tests.',
              'waitFor retries its callback on an interval until it stops throwing or times out (default 1000ms). Putting side effects like user.click() inside waitFor repeats the click multiple times, creating baffling race conditions; keep waitFor strictly for assertions.'
            ],
            examples: [
              {
                title: 'Testing Loading, Empty, and Mutation States with Request Inspection',
                language: 'tsx',
                code: `import { render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest'
import { InvitesPanel } from './InvitesPanel'

const server = setupServer(
  http.get('/api/invites', async () => {
    await delay(30)
    return HttpResponse.json([])
  })
)

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

it('transitions from loading to empty state, then sends an invite payload', async () => {
  let receivedBody: unknown = null
  server.use(
    http.post('/api/invites', async ({ request }) => {
      receivedBody = await request.json()
      return HttpResponse.json({ id: 'inv-1', email: 'grace@example.com' }, { status: 201 })
    })
  )

  const user = userEvent.setup()
  render(<InvitesPanel />)

  await waitForElementToBeRemoved(() => screen.queryByText(/loading invites/i))
  expect(screen.getByText(/no pending invites/i)).toBeVisible()

  await user.type(screen.getByLabelText(/invite email/i), 'grace@example.com')
  await user.click(screen.getByRole('button', { name: /send invite/i }))

  expect(await screen.findByText(/invite sent/i)).toBeVisible()
  expect(receivedBody).toEqual({ email: 'grace@example.com' })
})`,
                explanation:
                  'Verifies the full async state machine—loading indicator removal, empty state copy, real POST JSON payload, and success confirmation.',
                walkthrough: [
                  'MSW’s delay(30) ensures the loading state is observable instead of resolving in a microtask before the assertion runs.',
                  'waitForElementToBeRemoved confirms the spinner leaves cleanly rather than remaining stuck alongside the empty message.',
                  'Capturing request.json() inside the POST handler validates the exact wire payload sent by fetch.'
                ]
              },
              {
                title: 'Shared MSW v2 Handlers Structure',
                language: 'ts',
                code: `// src/test/mocks/handlers.ts
import { http, HttpResponse } from 'msw'

export interface ProjectDto {
  id: string
  name: string
  archived: boolean
}

export const handlers = [
  http.get('/api/projects', ({ request }) => {
    const url = new URL(request.url)
    const archived = url.searchParams.get('archived') === 'true'
    const data: ProjectDto[] = [
      { id: '1', name: 'Apollo', archived: false },
      { id: '2', name: 'Mercury', archived: true }
    ].filter((project) => project.archived === archived)

    return HttpResponse.json(data)
  }),

  http.delete('/api/projects/:id', ({ params }) => {
    if (params.id === 'missing') {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }
    return new HttpResponse(null, { status: 204 })
  })
]`,
                explanation:
                  'Organizes typed, reusable MSW v2 handlers that mirror real query-parameter filtering and status codes across tests and Storybook.',
                walkthrough: [
                  'Reading url.searchParams ensures query-string regressions (like sending ?archive=true instead of ?archived=true) fail tests.',
                  'Returning new HttpResponse(null, { status: 204 }) accurately models empty DELETE responses so buggy response.json() calls are caught immediately.',
                  'Keeping default handlers in a shared module prevents every test file from copy-pasting mock payloads.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Putting side effects or clicks inside waitFor',
                wrong: `await waitFor(async () => {
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  expect(screen.getByText('Loaded')).toBeVisible()
})`,
                right: `await user.click(screen.getByRole('button', { name: 'Retry' }))
expect(await screen.findByText('Loaded')).toBeVisible()`,
                why:
                  'waitFor invokes its callback repeatedly until assertions pass, so putting clicks inside it triggers duplicate requests.'
              },
              {
                title: 'Stubbing global.fetch directly instead of using MSW',
                wrong: `vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify([])))`,
                right: `server.use(http.get('/api/items', () => HttpResponse.json([])))`,
                why:
                  'Manual fetch spies ignore URLs, HTTP methods, and headers—and quickly become unreadable when a page fires 3–4 concurrent requests.'
              },
              {
                title: 'Using arbitrary sleeps in tests',
                wrong: `render(<Users />)
await new Promise((r) => setTimeout(r, 500))
expect(screen.getByText('Ada')).toBeVisible()`,
                right: `render(<Users />)
expect(await screen.findByText('Ada')).toBeVisible()`,
                why:
                  'Fixed sleeps waste time when responses resolve in 5ms and turn flaky on busy CI runners when work takes 520ms.'
              }
            ],
            bestPractices: [
              'Start MSW with onUnhandledRequest: "error" so unexpected network calls fail tests loudly instead of hitting the internet or silently stalling.',
              'Always call server.resetHandlers() in afterEach and disable data-fetching library retries (retry: false) in test wrappers.',
              'Test all four async UI states: loading, populated success, empty list, and error (500 or HttpResponse.error() network drop).',
              'Use findBy* for appearing elements, waitForElementToBeRemoved for disappearing spinners, and avoid empty waitFor blocks.',
              'Assert request URLs, query parameters, and JSON payloads inside MSW handlers when testing mutations or filters.'
            ],
            realWorld: [
              'Teams using TanStack Query + MSW catch broken error boundaries, infinite retry loops, and wrong 204 response parsing before code reaches staging.',
              'Frontend engineers reuse the exact same MSW handlers in Storybook and local development when backend endpoints are still being built.',
              'Simulating slow out-of-order responses with delay() reliably verifies AbortController cancellation in typeahead search inputs.'
            ],
            performance:
              'MSW intercepts requests in-process with sub-millisecond overhead; running one shared server instance per test setup file (instead of creating/closing servers inside every test) keeps async suites fast.',
            whenToUse: {
              use: [
                'Use MSW v2 whenever a component or hook fetches HTTP/GraphQL data.',
                'Use delay() selectively to test loading states or out-of-order race conditions.',
                'Use findBy* and waitForElementToBeRemoved for all asynchronous UI assertions.'
              ],
              avoid: [
                'Avoid wrapping synchronous renders in manual act(...)—RTL’s render, userEvent, and findBy* already handle act.',
                'Avoid leaving MSW handlers returning outdated mock shapes; derive response types from shared DTOs or OpenAPI schemas.',
                'Avoid calling waitFor(() => expect(foo).toBe(1)) with multiple unrelated assertions inside one callback—wait for the single readiness signal first, then assert.'
              ]
            },
            interviewQuestions: [
              {
                q: 'What changed in MSW v2 compared to v1, and why does MSW beat mocking fetch directly?',
                a: 'MSW v2 uses web-standard Fetch API primitives (http, Request, HttpResponse) instead of rest/ctx callbacks. It beats mocking fetch because your app executes its real URL builders, headers, status checks, and parsing logic, and the same handlers work across Node tests, browsers, and Storybook.'
              },
              {
                q: 'Why does server.listen({ onUnhandledRequest: "error" }) matter in CI?',
                a: 'It fails the test immediately if code makes a request to a missing, renamed, or unexpected endpoint instead of silently hanging or leaking traffic to an external host.'
              },
              {
                q: 'How would you test a race condition where an older search request finishes after a newer one?',
                a: 'Return different MSW delay() durations per query param (for example 150ms for "re" and 20ms for "react"), type both queries, wait for the "react" results, verify the older response does not overwrite them once its delay elapses (or that AbortSignal cancels it).'
              }
            ],
            insights: [
              'If a test prints an act(...) warning, it usually means a component triggered a state update after the test assertion already finished—await the final UI state instead of silencing the warning.',
              'MSW also exposes HttpResponse.error() to simulate offline/DNS failures that throw a TypeError rather than returning an HTTP status.',
              'In TanStack Query tests, create a fresh QueryClient per test with retry: false so cache state never leaks and 500-error tests finish instantly.'
            ]
          },
          docs: [
            {
              label: 'MSW v2 Documentation: Quick Start & Node Setup',
              url: 'https://mswjs.io/docs/getting-started'
            },
            {
              label: 'Testing Library: Appearance and Disappearance (Async)',
              url: 'https://testing-library.com/docs/guide-disappearance'
            },
            {
              label: 'Vitest Mocking Guide',
              url: 'https://vitest.dev/guide/mocking'
            }
          ]
        },
        {
          id: 'playwright-e2e',
          title: 'Playwright End-to-End Testing',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Write fast, flake-free browser tests with Playwright role locators, auto-waiting assertions, reusable auth fixtures, network interception, visual snapshots, and CI sharding.',
          prerequisites: ['testing-strategy', 'vitest-rtl'],
          related: ['cicd-deployment', 'core-web-vitals', 'wcag-aria-focus'],
          quick: {
            explanation:
              'Playwright drives real Chromium, Firefox, and WebKit engines with built-in auto-waiting, isolated browser contexts, web-first assertions, and trace viewers that make debugging CI failures straightforward.',
            whatItMeans:
              'Instead of sprinkling waitForTimeout sleeps or CSS selectors, you locate elements by role, assert with expect(locator).toBeVisible(), and parallelize across CI shards.',
            whyItExists:
              'jsdom cannot verify real CSS layout, cookies, Service Workers, SSR hydration, or cross-origin redirects—Playwright tests the shipped bundle in real browsers.',
            whereUsed:
              'Critical path smoke tests (login, checkout, onboarding), visual regression checks, SSR hydration checks, and post-deploy verification.',
            example: {
              title: 'Playwright Test with Role Locators & Auto-Waiting',
              language: 'ts',
              code: `import { expect, test } from '@playwright/test'

test('filters invoices and downloads the selected receipt', async ({ page }) => {
  await page.goto('/billing')

  await page.getByRole('searchbox', { name: /search invoices/i }).fill('INV-1042')
  const row = page.getByRole('row', { name: /INV-1042/i })
  await expect(row).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await row.getByRole('button', { name: /download pdf/i }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('INV-1042.pdf')
})`,
              explanation:
                'Uses accessible role locators, web-first retrying assertions, and deterministic download event waiting without a single hardcoded timeout.'
            }
          },
          deep: {
            overview: [
              'Playwright’s core superpower is architecture: each test gets a fresh, isolated BrowserContext (separate cookies, localStorage, and session) in milliseconds rather than rebooting an entire browser process. Combined with strict auto-waiting actionability checks (visible, stable, enabled, unobstructed), tests stay dramatically less flaky than legacy Selenium or sleep-driven scripts.',
              'Write Playwright specs using resilient locators—getByRole, getByLabel, getByPlaceholder, getByText—and web-first assertions like await expect(locator).toHaveText(...) or toHaveURL(...). Unlike one-shot reads (textContent()), web-first assertions retry automatically until the DOM catches up.',
              'At scale, Playwright features shine in CI: storageState authenticates once and shares cookies across tests, page.route mocks flaky third-party APIs, expect(page).toHaveScreenshot() catches visual regressions, traces record full DOM snapshots plus network logs on retry, and --shard=1/4 splits suites across parallel runners.'
            ],
            internals: [
              'Every Playwright Locator is lazy and re-evaluates against the live DOM on each action or assertion, eliminating stale element errors during React re-renders or hydration swaps. Actions automatically wait for CSS animations to finish and ensure no overlay intercepts pointer events.',
              'Trace Viewer records before/after DOM snapshots, console logs, network requests, screenshots, and action timelines into a zip archive. Enabling trace: "on-first-retry" keeps passing runs fast while giving engineers complete post-mortem context on any CI flake.',
              'For visual regression testing, toHaveScreenshot() compares PNG buffers pixel-by-pixel inside the same OS/browser container (ideally pinned in Docker or CI Ubuntu images) so font rendering differences between macOS and Linux do not cause false positives.'
            ],
            examples: [
              {
                title: 'Production playwright.config.ts with CI Sharding Settings',
                language: 'ts',
                code: `import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['blob'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'setup', testMatch: /.*\\.setup\\.ts/ },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json'
      },
      dependencies: ['setup']
    }
  ],
  webServer: {
    command: 'pnpm preview --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI
  }
})`,
                explanation:
                  'Configures isolated setup authentication, preview-server boot, failure traces, forbidOnly protection, and blob reporting ready for CI shard merging.',
                walkthrough: [
                  'forbidOnly fails CI immediately if a developer accidentally leaves test.only in a PR.',
                  'The setup project runs login once and saves cookies/storage into storageState so feature tests skip repetitive login forms.',
                  'Running against pnpm preview tests the actual production build instead of the Vite dev server.'
                ]
              },
              {
                title: 'Network Interception Fixture & Visual Check',
                language: 'ts',
                code: `import { expect, test } from '@playwright/test'

test('handles payment outage gracefully and matches layout', async ({ page }) => {
  await page.route('**/api/checkout', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Payment gateway offline' })
    })
  )

  await page.goto('/checkout')
  await page.getByRole('button', { name: /pay now/i }).click()

  const banner = page.getByRole('alert')
  await expect(banner).toContainText(/temporarily unavailable/i)

  await expect(page).toHaveScreenshot('checkout-outage.png', {
    maxDiffPixelRatio: 0.01,
    animations: 'disabled'
  })
})`,
                explanation:
                  'Combines page.route to deterministically simulate a third-party outage with a stable screenshot regression assertion.',
                walkthrough: [
                  'page.route intercepts browser traffic cleanly without needing to bring down a real payment sandbox.',
                  'Passing animations: "disabled" prevents caret blinks or loading spinners from triggering false screenshot diffs.',
                  'Registering page.route before page.goto() ensures initial mount requests are caught.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Using hardcoded sleeps instead of web-first assertions',
                wrong: `await page.click('button.save')
await page.waitForTimeout(2000)
expect(await page.textContent('.status')).toBe('Saved')`,
                right: `await page.getByRole('button', { name: /save/i }).click()
await expect(page.getByRole('status')).toHaveText('Saved')`,
                why:
                  'waitForTimeout slows every run and fails intermittently on slower runners; textContent() snapshots once without retrying.'
              },
              {
                title: 'Running login through the UI in every single test',
                wrong: `test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.fill('#email', 'user@example.com')
  // ...
})`,
                right: `// Authenticate once in auth.setup.ts and reuse storageState across tests`,
                why:
                  'Repeated UI logins add seconds to every test and couple 100 unrelated specs to login-page timing.'
              },
              {
                title: 'Generating screenshot baselines on macOS and verifying on Linux CI',
                wrong: `// Committing Darwin PNG baselines for an Ubuntu GitHub Actions runner`,
                right: `// Generate and compare baselines in the official Playwright Docker image or CI workflow`,
                why:
                  'OS-level font hinting and subpixel anti-aliasing differ between macOS and Linux, producing noisy pixel diffs on unchanged UI.'
              }
            ],
            bestPractices: [
              'Always test against the built production preview (vite preview / production deploy URL), not dev mode.',
              'Keep E2E assertions focused on end-to-end user journeys; use Vitest/RTL for dense component permutations.',
              'Save auth once with storageState setup projects and test the login page itself in one dedicated spec.',
              'Turn on trace: "on-first-retry" and screenshot: "only-on-failure" in CI for zero-guesswork debugging.',
              'Shard larger suites with --shard=1/4..4/4 and merge blob reports into a single HTML report artifact.'
            ],
            realWorld: [
              'E-commerce teams run Playwright against every PR preview deployment to confirm checkout, tax calculation, and hydration succeed on real Chromium and WebKit.',
              'Design system teams generate Storybook visual regression baselines in Playwright Docker containers to catch unintended spacing shifts automatically.',
              'SaaS teams monitor production with a tiny read-only Playwright synthetic suite verifying login and core dashboards stay up after deploys.'
            ],
            performance:
              'Reusing storageState, running fullyParallel: true, mocking slow external SaaS widgets, and sharding across 4 CI runners keeps even 200 E2E tests finishing in roughly 2–4 minutes.',
            whenToUse: {
              use: [
                'Use Playwright for critical multi-page journeys, auth/session cookies, real uploads/downloads, and SSR hydration checks.',
                'Use Playwright visual regression checks on stable key templates and component states.',
                'Use Playwright against preview URLs before merging high-risk releases.'
              ],
              avoid: [
                'Avoid testing pure formatting functions or 50 form edge cases inside Playwright browsers.',
                'Avoid committing CSS-selector-heavy tests tied to generated Tailwind or Styled Component classes.',
                'Avoid running toHaveScreenshot() against live timestamps, ads, or unmasked avatars without masking dynamic regions.'
              ]
            },
            interviewQuestions: [
              {
                q: 'Why is Playwright typically less flaky than older E2E tools?',
                a: 'Locators are lazy and auto-wait for actionability (attached, visible, stable, enabled, unobstructed), web-first assertions retry until timeout, and isolated BrowserContexts prevent cookies or localStorage from leaking between tests.'
              },
              {
                q: 'How do you handle authentication efficiently across 80 Playwright tests?',
                a: 'Run a dedicated setup project that authenticates once (via UI or API), saves cookies/localStorage using context.storageState(), and configure feature projects to load that file—while keeping one unauthenticated spec to test the login flow itself.'
              },
              {
                q: 'How would you speed up a Playwright suite that takes 20 minutes in CI?',
                a: 'Move exhaustive validation cases down to Vitest/RTL, switch UI logins to storageState, mock slow third-party widgets with page.route, run fullyParallel with tuned workers, and split across CI shards using --shard with blob report merging.'
              }
            ],
            insights: [
              'Use playwright codegen to inspect accessible roles quickly, then clean up generated selectors into semantic getByRole locators and clear assertions.',
              'Mask dynamic regions (mask: [page.getByTestId("live-clock")]) instead of loosening screenshot diff thresholds globally.',
              'Test against WebKit in addition to Chromium if your audience includes significant iOS Safari traffic—many date, flexbox, and scroll bugs only appear there.'
            ]
          },
          docs: [
            {
              label: 'Playwright Documentation: Best Practices',
              url: 'https://playwright.dev/docs/best-practices'
            },
            {
              label: 'Playwright: Authentication & storageState',
              url: 'https://playwright.dev/docs/auth'
            },
            {
              label: 'Playwright: Sharding in CI',
              url: 'https://playwright.dev/docs/test-sharding'
            }
          ]
        }
      ]
    },
    {
      id: 'web-performance-standards',
      title: 'Web Performance, Accessibility & SEO',
      summary:
        'Optimize Core Web Vitals, trim JavaScript bundles, ship WCAG 2.2 AA accessible interfaces, and leverage React 19 native metadata hoisting.',
      lessons: [
        {
          id: 'core-web-vitals',
          title: 'Core Web Vitals: LCP, INP & CLS',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Diagnose real-user LCP, INP, and CLS bottlenecks and apply React-specific fixes including resource preloading, startTransition, and aspect-ratio skeletons.',
          prerequisites: ['profiling-flamegraphs', 'use-transition', 'lazy-code-splitting'],
          related: ['bundle-optimization', 'seo-metadata-react19', 'monitoring-observability'],
          quick: {
            explanation:
              'Core Web Vitals measure real user experience across three axes: Largest Contentful Paint (loading <= 2.5s), Interaction to Next Paint (responsiveness <= 200ms), and Cumulative Layout Shift (visual stability <= 0.1).',
            whatItMeans:
              'Improve LCP by preloading hero media and shrinking blocking JS, improve INP by breaking up heavy updates with startTransition and fewer commits, and prevent CLS by reserving explicit dimensions.',
            whyItExists:
              'Synthetic Lighthouse scores on a fast laptop rarely reflect mid-tier mobile CPUs, cellular latency, and live third-party scripts that users actually experience.',
            whereUsed:
              'Landing pages, product catalogs, interactive dashboards, search filters, and RUM performance budgets.',
            example: {
              title: 'React 19 Hero Image Preload + Reserved Aspect Ratio',
              language: 'tsx',
              code: `import { preload } from 'react-dom'

interface HeroBannerProps {
  imageUrl: string
  title: string
}

export function HeroBanner({ imageUrl, title }: HeroBannerProps) {
  preload(imageUrl, { as: 'image', fetchPriority: 'high' })

  return (
    <section className="relative overflow-hidden">
      <div className="aspect-[16/9] w-full">
        <img
          src={imageUrl}
          alt={title}
          width={1600}
          height={900}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
      <h1>{title}</h1>
    </section>
  )
}`,
              explanation:
                'React 19’s preload hints start downloading the LCP image early while explicit width/height and aspect-[16/9] lock the layout box to zero CLS.'
            }
          },
          deep: {
            overview: [
              'Google’s Core Web Vitals evaluate the 75th percentile of real user visits (CrUX/RUM). Good thresholds are LCP <= 2.5s, INP <= 200ms, and CLS <= 0.1. In React apps, each metric points to a distinct engineering layer rather than a single "make it faster" knob.',
              'LCP measures when the largest visible image or text block finishes painting. Client-rendered SPAs hurt LCP whenever the browser must download, parse, and execute a giant JS bundle just to discover the hero image URL inside a fetch waterfall. Server rendering (or streaming HTML), preloading critical fonts/images, and avoiding lazy-loading above-the-fold images fix LCP dramatically.',
              'INP replaced FID in 2024 and captures every click, tap, and keypress across the entire page session—measuring input delay, processing time (event handlers + React render/commit), and presentation delay (layout/paint). CLS tracks unexpected visual jumps caused by unsized images, injected banners, or late webfont swaps.'
            ],
            internals: [
              'For LCP, browsers assign the preload scanner to HTML discovered before JS executes. A hero <img> hidden behind loading="lazy" or fetched via useEffect delays the request by hundreds of milliseconds or multiple seconds. Using react-dom’s preload(url, { as: "image", fetchPriority: "high" }) hoists a <link rel="preload"> tag straight into <head>.',
              'For INP, React’s useTransition / startTransition yields back to the browser main thread between rendering chunks, letting urgent input feedback (like typing in an input or toggling a button active state) paint immediately while expensive filtered lists update in the background. Note that large synchronous work inside a single event handler still blocks paint until broken up or moved off the main thread.',
              'For CLS, reserving exact intrinsic space via width/height attributes, CSS aspect-ratio, or matching skeleton dimensions prevents content reflows. Fonts benefit from font-display: swap paired with size-adjust fallback metrics so fallback text occupies roughly the same line breaks as the loaded webfont.'
            ],
            examples: [
              {
                title: 'Improving INP with startTransition on Heavy Filters',
                language: 'tsx',
                code: `import { useMemo, useState, useTransition } from 'react'

interface CatalogItem {
  id: string
  name: string
  category: string
}

export function FilterableCatalog({ items }: { items: readonly CatalogItem[] }) {
  const [query, setQuery] = useState('')
  const [deferredQuery, setDeferredQuery] = useState('')
  const [isPending, startTransition] = useTransition()

  function handleSearchChange(nextValue: string) {
    setQuery(nextValue)
    startTransition(() => {
      setDeferredQuery(nextValue)
    })
  }

  const matches = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase()
    if (!normalized) return items
    return items.filter((item) => item.name.toLowerCase().includes(normalized))
  }, [items, deferredQuery])

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(event) => handleSearchChange(event.currentTarget.value)}
        placeholder="Filter catalog..."
        aria-label="Filter catalog"
      />
      {isPending && <span role="status">Updating results…</span>}
      <ul>
        {matches.slice(0, 100).map((item) => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
    </div>
  )
}`,
                explanation:
                  'Separates urgent keystroke feedback (query) from non-urgent list filtering (deferredQuery), keeping INP snappy even on large datasets.',
                walkthrough: [
                  'setQuery updates synchronously so the browser paints the newly typed character in the next frame.',
                  'startTransition marks the heavy filter render as interruptible—if the user types another key mid-render, React abandons stale work.',
                  'Capping rendered rows (or virtualizing) ensures presentation delay (DOM layout/paint) stays just as low as React render time.'
                ]
              },
              {
                title: 'Zero-CLS Skeleton Matching Real Card Geometry',
                language: 'tsx',
                code: `export function ProductCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="flex flex-col rounded-xl border border-neutral-200 p-4"
    >
      <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-neutral-200" />
      <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-neutral-200" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-neutral-200" />
    </article>
  )
}

export function ProductCard({ title, price, imageUrl }: { title: string; price: string; imageUrl: string }) {
  return (
    <article className="flex flex-col rounded-xl border border-neutral-200 p-4">
      <img
        src={imageUrl}
        alt={title}
        width={400}
        height={300}
        loading="lazy"
        className="aspect-[4/3] w-full rounded-lg object-cover"
      />
      <h3 className="mt-3 h-5 truncate text-base font-medium">{title}</h3>
      <p className="mt-2 h-4 text-sm text-neutral-600">{price}</p>
    </article>
  )
}`,
                explanation:
                  'Matches exact image aspect ratio, padding, and text line heights between skeleton and loaded card so swapping data produces 0.00 CLS.',
                walkthrough: [
                  'Both skeleton and final image reserve aspect-[4/3], preventing vertical jumps when images arrive over slow networks.',
                  'Fixed line box heights (h-5, h-4) prevent content below the card from shifting down during hydration.',
                  'Above-the-fold cards should omit loading="lazy" so only off-screen catalog cards defer image fetches.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Adding loading="lazy" to the LCP hero image',
                wrong: `<img src="/hero.webp" alt="Hero" loading="lazy" />`,
                right: `<img src="/hero.webp" alt="Hero" fetchPriority="high" width={1600} height={900} />`,
                why:
                  'Lazy-loading defers fetching until layout completes and the browser confirms viewport visibility, directly adding hundreds of milliseconds to LCP.'
              },
              {
                title: 'Animating layout properties (top/height/width) instead of transforms',
                wrong: `.drawer { transition: height 300ms ease, top 300ms ease; }`,
                right: `.drawer { transition: transform 300ms ease, opacity 300ms ease; }`,
                why:
                  'Animating layout properties triggers expensive reflows and can register CLS shifts or push INP presentation delay over 200ms.'
              },
              {
                title: 'Inserting cookie or promo banners above already-painted content',
                wrong: `// Async flag resolves 800ms later and pushes <main> down by 64px`,
                right: `// Render dismissible promos as fixed overlays or reserve banner space from initial paint`,
                why:
                  'Shifting visible primary content after initial render produces high CLS penalties on every visit.'
              }
            ],
            bestPractices: [
              'Measure real field data (web-vitals library -> analytics/RUM) alongside lab tools like Lighthouse and Chrome Performance Panel.',
              'Preload critical LCP images and fonts early using React 19 preload() or server Link headers.',
              'Use fetchPriority="high" on the single LCP hero image—never on 10 images at once.',
              'Profile slow INP interactions in Chrome DevTools Performance tab with 4x–6x CPU throttling to distinguish input delay, JS render, and layout/paint.',
              'Always reserve space for images, embeds, ads, and async skeletons with aspect-ratio or explicit width/height.'
            ],
            realWorld: [
              'E-commerce teams frequently see conversion lifts after dropping mobile LCP from 4.2s to under 2.0s by SSR-ing hero markup and removing lazy-load from the top product photo.',
              'SaaS dashboards cut INP spikes by 60%+ by wrapping heavy table filtering in startTransition and virtualizing rows over 200 items.',
              'News publishers eliminate CLS by reserving explicit aspect ratios for every media slot and sticky header.'
            ],
            performance:
              'Treat Core Web Vitals as continuous budgets: optimize the worst sub-part first (TTFB, resource load delay, render delay for LCP; input delay, processing time, presentation delay for INP).',
            whenToUse: {
              use: [
                'Use preload and fetchPriority="high" for the page’s primary above-the-fold hero asset.',
                'Use startTransition or useDeferredValue when user input triggers expensive React re-renders.',
                'Use CSS aspect-ratio and matching skeletons for any asynchronously loaded content.'
              ],
              avoid: [
                'Avoid blind useMemo/useCallback everywhere as a substitute for measuring the actual INP bottleneck.',
                'Avoid optimizing purely for a synthetic Lighthouse 100 while ignoring 75th-percentile mobile field metrics.',
                'Avoid shipping heavy analytics/chat widgets synchronously in the initial critical path.'
              ]
            },
            interviewQuestions: [
              {
                q: 'What are the three components of INP, and how do you debug each in React?',
                a: 'INP equals input delay + processing time + presentation delay. High input delay means the main thread was busy before the handler ran (chunk long tasks, defer third-party scripts). High processing time means event code or React renders took too long (use startTransition, memoize hot subtrees, reduce state churn). High presentation delay means DOM layout/paint was expensive (virtualize large lists, avoid layout thrashing).'
              },
              {
                q: 'Why does a client-only SPA often struggle with LCP compared to SSR?',
                a: 'In a client-only SPA, the browser receives a near-empty HTML shell and must fetch, parse, and execute JS before discovering the hero markup and image URL—creating a serial request waterfall. SSR sends the hero DOM and preload hints in the initial HTML byte stream.'
              },
              {
                q: 'How can font loading cause CLS, and how do you minimize it?',
                a: 'When a custom webfont swaps in with different character widths or ascenders than the fallback font, text reflows and pushes surrounding elements. Mitigate it with preloaded woff2 fonts, font-display: swap (or optional), and metric-adjusted fallback @font-face rules (size-adjust, ascent-override).'
              }
            ],
            insights: [
              'In DevTools Performance panel, look at the "Interactions" lane while throttling CPU 4x—you will immediately see whether React’s commit or browser style recalculation caused the INP spike.',
              'The single most overlooked LCP fix is checking the HTML/network waterfall for a hero image that waits on a JS bundle or API response before starting.',
              'Remember CLS is cumulative per session window, not just page load; dynamically expanding accordions count as CLS only if they move content without a recent user interaction (within 500ms).'
            ]
          },
          docs: [
            {
              label: 'web.dev: Core Web Vitals Overview',
              url: 'https://web.dev/articles/vitals'
            },
            {
              label: 'web.dev: Optimize Interaction to Next Paint (INP)',
              url: 'https://web.dev/articles/optimize-inp'
            },
            {
              label: 'React 19 Docs: react-dom preload()',
              url: 'https://react.dev/reference/react-dom/preload'
            }
          ]
        },
        {
          id: 'bundle-optimization',
          title: 'Bundle Analysis & Optimization',
          level: 'Professional',
          readTime: '11 min',
          summary:
            'Inspect real Vite/Rollup chunks with visualizer tools, preserve tree-shaking, eliminate barrel-file bloat, split routes cleanly, and enforce CI dependency budgets.',
          prerequisites: ['lazy-code-splitting', 'profiling-flamegraphs'],
          related: ['core-web-vitals', 'cicd-deployment', 'component-libraries-npm'],
          quick: {
            explanation:
              'Every kilobyte of shipped JavaScript costs download, decompression, parse, and compile time—especially on mobile CPUs. Bundle optimization measures what actually lands in production chunks and trims dead weight systematically.',
            whatItMeans:
              'You visualize Rollup output with rollup-plugin-visualizer, lazy-load heavy routes/editors, import directly instead of through massive barrel files, and fail PRs that blow past size budgets.',
            whyItExists:
              'A single careless import (like moment, full lodash, or an icon barrel) can silently double your initial JS bundle and regress LCP/INP for every visitor.',
            whereUsed:
              'Vite production builds, design system packaging, analytics/charting dashboards, and CI performance gates.',
            example: {
              title: 'Vite Manual Vendor Chunks & Visualizer Setup',
              language: 'ts',
              code: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    react(),
    process.env.ANALYZE === 'true' &&
      visualizer({
        filename: 'dist/bundle-stats.html',
        gzipSize: true,
        brotliSize: true,
        open: false
      })
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            name: 'react',
            test: (id) => id.includes('node_modules') &&
              (id.includes('/react/') || id.includes('/react-dom/'))
          }]
        }
      }
    }
  }
})`,
              explanation:
                'The visualizer runs when ANALYZE=true. Vite 8 uses Rolldown code-splitting groups; inspect the output before forcing a vendor chunk.'
            }
          },
          deep: {
            overview: [
              'Byte size is not created equal: 200 KB of compressed JavaScript costs far more on a mid-tier Android phone than 200 KB of JPEG because the browser must decompress, parse, compile, and execute every function before hydrating your UI. That is why reducing initial-route JS is one of the highest-leverage improvements available to frontend teams.',
              'Start with evidence, never guesswork. Generate a treemap with rollup-plugin-visualizer (or vite-bundle-visualizer) and inspect gzip/brotli sizes of your entry chunk. Typically, 80% of bloat comes from a handful of culprits: heavy date/chart/PDF/editor libraries loaded eagerly, icon or UI barrel files defeating tree-shaking, duplicate copies of the same dependency across versions, or locale packs bundled globally.',
              'Once the initial payload is lean, lock in the win with automated budgets in CI using tools like size-limit or bundlesize. Visibility stops gradual bundle creep before it compounds across dozens of sprints.'
            ],
            internals: [
              'Tree-shaking only works on static ES module imports/exports (import { foo } from "pkg") when the package declares "sideEffects": false (or an explicit CSS array) in package.json. CommonJS packages (require/module.exports) and packages with top-level side effects force Rollup to retain entire subtrees conservatively.',
              'Barrel files (index.ts re-exporting hundreds of modules) force bundlers and dev servers to parse and resolve the entire dependency graph even when you import one icon or helper. Worse, if any re-exported sibling has a top-level side effect, Rollup may pull extra modules into the chunk—and Vitest/Vite cold starts slow dramatically.',
              'Route-level code splitting via React.lazy(() => import("./AdminPage")) pairs naturally with Rollup’s dynamic import chunking. Keep manualChunks conservative: splitting out huge, rarely changing runtimes (like react/react-dom) helps long-term browser caching, while over-splitting into 100 tiny chunks hurts HTTP multiplexing and adds waterfall overhead.'
            ],
            examples: [
              {
                title: 'Lazy-Loading Heavy Features on Demand',
                language: 'tsx',
                code: `import { lazy, Suspense, useState } from 'react'

// Only downloaded when the user actually opens the CSV/Chart export modal
const RevenueChart = lazy(() =>
  import('./RevenueChart').then((mod) => ({ default: mod.RevenueChart }))
)

export function AnalyticsHeader() {
  const [showChart, setShowChart] = useState(false)

  return (
    <section>
      <button
        type="button"
        onMouseEnter={() => {
          // Warm the chunk on hover intent for instant modal open
          void import('./RevenueChart')
        }}
        onClick={() => setShowChart((prev) => !prev)}
      >
        {showChart ? 'Hide chart' : 'Show revenue chart'}
      </button>

      {showChart && (
        <Suspense fallback={<div className="h-64 animate-pulse rounded bg-neutral-100" />}>
          <RevenueChart />
        </Suspense>
      )}
    </section>
  )
}`,
                explanation:
                  'Keeps charting libraries out of the initial route chunk while prefetching on hover intent so opening the modal still feels instantaneous.',
                walkthrough: [
                  'Mapping named exports via .then((mod) => ({ default: mod.RevenueChart })) works with React.lazy without forcing default exports everywhere.',
                  'Calling import("./RevenueChart") on hover or focus warms the HTTP cache before the user finishes clicking.',
                  'Wrapping the lazy component in a sized Suspense fallback prevents layout shifts while the chunk arrives.'
                ]
              },
              {
                title: 'CI Bundle Budget Config (package.json + size-limit)',
                language: 'json',
                code: `{
  "scripts": {
    "build": "vite build",
    "analyze": "ANALYZE=true vite build",
    "size": "size-limit"
  },
  "size-limit": [
    {
      "name": "Initial JS Entry (brotli)",
      "path": "dist/assets/index-*.js",
      "limit": "120 kB",
      "brotli": true
    },
    {
      "name": "Initial CSS (brotli)",
      "path": "dist/assets/index-*.css",
      "limit": "25 kB",
      "brotli": true
    }
  ]
}`,
                explanation:
                  'Enforces hard brotli byte budgets against actual production Vite build artifacts so accidental regressions fail PR checks.',
                walkthrough: [
                  'Measuring brotli (or gzip) mirrors real CDN wire transfer sizes rather than raw minified text.',
                  'Separating JS and CSS budgets catches runaway stylesheets or Tailwind safelists independently from script bloat.',
                  'Running pnpm size inside GitHub Actions lets reviewers debate intentional trade-offs before merging.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Importing whole CJS libraries instead of tree-shakable ESM alternatives',
                wrong: `import _ from 'lodash'
import moment from 'moment'
const label = _.capitalize(moment(date).format('MMM D'))`,
                right: `import { format } from 'date-fns/format'
const label = format(date, 'MMM d')`,
                why:
                  'Full lodash and moment (plus all locales) add tens of kilobytes gzipped to every page; native Intl.DateTimeFormat or targeted ESM imports keep chunks tiny.'
              },
              {
                title: 'Assuming barrel re-exports are always free',
                wrong: `// src/components/index.ts re-exports 120 components, icons, and chart wrappers
import { Button } from '@/components'`,
                right: `import { Button } from '@/components/Button'`,
                why:
                  'Large barrel files slow down Vite dev server startup, Vitest test runs, and TypeScript checks—and can defeat tree-shaking if any sibling has side effects.'
              },
              {
                title: 'Checking raw minified size instead of gzip/brotli + parse cost',
                wrong: `// Optimizing a 2 KB string constant while ignoring a 180 KB charting dependency`,
                right: `// Sort visualizer treemap by brotli size and audit top 5 dependencies in the entry chunk`,
                why:
                  'Micro-optimizing app code rarely matters when a single third-party package accounts for 60% of the initial bundle.'
              }
            ],
            bestPractices: [
              'Run bundle visualization before and after adding any new dependency over ~10 KB gzipped.',
              'Split by route first, then lazy-load heavy secondary UIs (charts, rich-text editors, PDF viewers, modals, maps).',
              'Check package.json "sideEffects" and ESM support before adopting UI/utility packages.',
              'Prefer built-in Web APIs (Intl.DateTimeFormat, Intl.NumberFormat, crypto.randomUUID, structuredClone) over utility dependencies.',
              'Automate size-limit checks in CI and audit duplicate dependency versions in pnpm-lock.yaml with pnpm why <pkg>.'
            ],
            realWorld: [
              'Replacing moment + full lodash with Intl + native array methods routinely removes 100–250 KB gzipped from legacy enterprise React apps.',
              'Removing a single root barrel file inside a 400-component monorepo often cuts Vitest cold start and Vite dev reload times dramatically.',
              'Prefetching lazy route chunks on link hover/viewport keeps multi-page navigation snappy while preserving a tiny first-load bundle.'
            ],
            performance:
              'Keep the initial JS entry under ~100–150 KB compressed for content-heavy web apps; if your entry crosses 300 KB+ gzipped, mobile TTI and INP degrade sharply regardless of memoization.',
            whenToUse: {
              use: [
                'Use route-level code splitting in virtually every multi-route React application.',
                'Use lazy-loading for heavy, conditionally rendered libraries (editors, maps, charts, exports).',
                'Use automated CI size budgets on customer-facing apps and published npm libraries.'
              ],
              avoid: [
                'Avoid lazy-loading tiny above-the-fold UI (headers, hero buttons, small icons)—the extra network round-trip hurts LCP.',
                'Avoid splitting every single vendor package into its own manualChunk without measuring HTTP cache hit rates.',
                'Avoid importing internal deep paths of third-party packages unless officially exported in their package.json "exports" map.'
              ]
            },
            interviewQuestions: [
              {
                q: 'What conditions must be met for Rollup/Vite to tree-shake a library effectively?',
                a: 'The library must ship ES modules (import/export, not CommonJS require/module.exports), avoid top-level side effects during module evaluation, and ideally declare "sideEffects": false (or list only CSS files) in package.json so the bundler can safely drop unused modules.'
              },
              {
                q: 'Why can barrel files (index.ts) hurt both dev experience and bundle size?',
                a: 'When you import one symbol from a barrel, TypeScript, Vitest, and Vite must still load and traverse every re-exported module in that barrel graph. In production builds, if any sibling module has side effects or CJS wrappers, it can prevent optimal tree-shaking and pull extra code into the entry chunk.'
              },
              {
                q: 'How do you identify duplicate copies of a dependency bloating your Vite bundle?',
                a: 'Inspect the rollup-plugin-visualizer treemap for repeated package names at different paths, then run pnpm why <package> (or npm ls) to find which transitive dependencies pinned incompatible semver ranges and deduplicate or upgrade them.'
              }
            ],
            insights: [
              'Always measure on production builds (vite build), never dev server modules—Vite dev intentionally leaves code unbundled and un-minified.',
              'Dynamic import() works best when paired with user-intent prefetching (hover, focus, or IntersectionObserver), giving both small initial load and zero perceived lag.',
              'Check whether source maps are accidentally served publicly in production; upload them privately to your error tracker instead of linking them for every user.'
            ]
          },
          docs: [
            {
              label: 'Vite Guide: Building for Production',
              url: 'https://vite.dev/guide/build'
            },
            {
              label: 'web.dev: Reduce JavaScript Payloads with Code Splitting',
              url: 'https://web.dev/articles/reduce-javascript-payloads-with-code-splitting'
            },
            {
              label: 'React Docs: lazy()',
              url: 'https://react.dev/reference/react/lazy'
            }
          ]
        },
        {
          id: 'wcag-aria-focus',
          title: 'WCAG 2.2 AA, ARIA & Focus Management',
          level: 'Professional',
          readTime: '13 min',
          summary:
            'Ship inclusive React apps following WCAG 2.2 AA: semantic HTML first, modal focus traps, roving tabindex widgets, live region announcements, and prefers-reduced-motion.',
          prerequisites: ['use-id-accessibility', 'portals', 'design-systems-headless'],
          related: ['vitest-rtl', 'playwright-e2e', 'component-libraries-npm'],
          quick: {
            explanation:
              'Accessible React starts with native semantic HTML, adds minimal correct ARIA only when HTML falls short, and explicitly manages keyboard focus and dynamic screen-reader announcements.',
            whatItMeans:
              'Every interactive control works via keyboard alone, modals trap and restore focus cleanly, async status changes announce via live regions, and animations respect prefers-reduced-motion.',
            whyItExists:
              'Over 1 billion people experience disabilities—and inaccessible UI locks out keyboard users, screen readers, mobile zoom users, and people sensitive to motion while creating real legal compliance risk.',
            whereUsed:
              'Modals/dialogs, dropdown menus, tabs, comboboxes, toast notifications, forms, data tables, and navigation drawers.',
            example: {
              title: 'Accessible Form Error & Live Status Announcement',
              language: 'tsx',
              code: `import { useId } from 'react'

interface EmailFieldProps {
  value: string
  error?: string
  onChange: (value: string) => void
}

export function EmailField({ value, error, onChange }: EmailFieldProps) {
  const inputId = useId()
  const errorId = useId()

  return (
    <div>
      <label htmlFor={inputId}>Work email</label>
      <input
        id={inputId}
        type="email"
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}`,
              explanation:
                'Pairs useId() with semantic <label>, aria-invalid, aria-describedby, and role="alert" so screen readers announce validation errors immediately on focus or submit.'
            }
          },
          deep: {
            overview: [
              'The first rule of ARIA is simple: do not use ARIA if a native HTML element already provides the semantics and keyboard behavior you need. A <button> automatically gets focus, Enter/Space activation, disabled behavior, and button role; a <div onClick> loses all four and creates bugs.',
              'WCAG 2.2 AA (the standard baseline for modern commercial and public-sector web apps) raises the bar with key additions you should build into your design system: Focus Not Obscured (sticky headers/cookie bars must not cover the focused element), Target Size Minimum (at least 24×24 CSS px for pointer targets), Dragging Movements (provide single-pointer alternatives to drag-and-drop), and Consistent Help / Accessible Authentication.',
              'For composite widgets that HTML lacks—tabs, menu bars, comboboxes, custom dialogs—accessibility lives in keyboard and focus management. Use tested headless primitives (Radix, React Aria, AriaKit) when possible, and understand focus traps, roving tabindex, and ARIA live regions so you can audit and fix any custom component.'
            ],
            internals: [
              'A focus trap keeps Tab/Shift+Tab cycling inside an open modal dialog, prevents background content from being read (via inert or aria-hidden on sibling roots), closes on Escape, and crucially restores focus back to the trigger button when closed. The native HTML <dialog> opened with showModal() handles focus trapping, backdrop, Escape, and top-layer stacking automatically—making it an increasingly strong default.',
              'Roving tabindex powers composite widgets like tabs and toolbars so pressing Tab enters the whole widget once (avoiding 20 tedious Tab stops), while ArrowLeft/ArrowRight move focus inside by updating tabIndex={isActive ? 0 : -1} and calling element.focus().',
              'ARIA live regions announce dynamic updates without stealing focus: use aria-live="polite" (or role="status") for non-urgent updates like "3 results found" or "Saved", and aria-live="assertive" (or role="alert") sparingly for critical errors. Keep the live region container mounted in the DOM ahead of time and update its text content—mounting a brand-new element with aria-live sometimes skips announcements in older screen reader/browser pairs.'
            ],
            examples: [
              {
                title: 'Roving Tabindex for Accessible Tablist',
                language: 'tsx',
                code: `import { useRef, useState, type KeyboardEvent } from 'react'

const TABS = [
  { id: 'overview', label: 'Overview', content: 'Project summary and status.' },
  { id: 'activity', label: 'Activity', content: 'Recent deployments and commits.' },
  { id: 'settings', label: 'Settings', content: 'Permissions and webhooks.' }
] as const

export function SettingsTabs() {
  const [activeIndex, setActiveIndex] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  function focusTab(index: number) {
    const next = (index + TABS.length) % TABS.length
    setActiveIndex(next)
    tabRefs.current[next]?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        focusTab(index + 1)
        break
      case 'ArrowLeft':
        event.preventDefault()
        focusTab(index - 1)
        break
      case 'Home':
        event.preventDefault()
        focusTab(0)
        break
      case 'End':
        event.preventDefault()
        focusTab(TABS.length - 1)
        break
    }
  }

  const active = TABS[activeIndex]!

  return (
    <div>
      <div role="tablist" aria-label="Project sections">
        {TABS.map((tab, index) => {
          const selected = index === activeIndex
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              id={\`tab-\${tab.id}\`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={\`panel-\${tab.id}\`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div
        id={\`panel-\${active.id}\`}
        role="tabpanel"
        aria-labelledby={\`tab-\${active.id}\`}
        tabIndex={0}
      >
        {active.content}
      </div>
    </div>
  )
}`,
                explanation:
                  'Implements WAI-ARIA APG roving tabindex with ArrowLeft/Right, Home/End navigation, and proper tab/tabpanel linkages.',
                walkthrough: [
                  'Only the active tab has tabIndex={0}; inactive tabs get tabIndex={-1} so users press Tab once to enter and once to exit the tablist.',
                  'aria-controls and aria-labelledby connect each tab button cleanly to its corresponding tabpanel.',
                  'Home and End keys jump directly to the first and last tab per the WAI-ARIA Authoring Practices Guide.'
                ]
              },
              {
                title: 'CSS Respecting prefers-reduced-motion & Scroll Padding (WCAG 2.2)',
                language: 'css',
                code: `@layer base {
  html {
    /* Prevents sticky headers from obscuring focused targets (WCAG 2.4.11) */
    scroll-padding-top: 5rem;
  }

  :focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
}`,
                explanation:
                  'Addresses visible focus rings, sticky-header focus obstruction (WCAG 2.2 SC 2.4.11), and vestibular motion sensitivity in one global base layer.',
                walkthrough: [
                  'scroll-padding-top ensures keyboard scrolling keeps focused inputs and links clear of fixed top navigation bars.',
                  ':focus-visible preserves high-contrast focus outlines for keyboard users without showing noisy rings on mouse clicks.',
                  'Honoring prefers-reduced-motion disables aggressive parallax, spinning, or sliding transitions for users who opt out at the OS level.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Removing focus outlines with outline: none and no replacement',
                wrong: `button:focus { outline: none; }`,
                right: `button:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }`,
                why:
                  'Keyboard-only users lose all visual indication of where they are on the page—an immediate WCAG AA failure.'
              },
              {
                title: 'Making clickable divs instead of buttons or links',
                wrong: `<div className="card" onClick={openDetails}>View plan</div>`,
                right: `<button type="button" className="card" onClick={openDetails}>View plan</button>`,
                why:
                  'A plain <div> is unreachable by Tab, ignored by Enter/Space, and announced as static text by screen readers.'
              },
              {
                title: 'Leaving icon-only buttons without an accessible name',
                wrong: `<button onClick={onClose}><CloseIcon /></button>`,
                right: `<button type="button" onClick={onClose} aria-label="Close dialog"><CloseIcon aria-hidden="true" /></button>`,
                why:
                  'Screen readers announce "button" with no purpose, and RTL getByRole("button", { name: /close/i }) cannot find it.'
              }
            ],
            bestPractices: [
              'Use native HTML elements (<button>, <a>, <label>, <fieldset>, <dialog>) before adding ARIA roles.',
              'Always restore focus to the triggering element after closing a modal, drawer, or popover.',
              'Use automated checks (eslint-plugin-jsx-a11y + axe-core in Playwright) to catch the ~30–40% of issues automation detects, then test keyboard + VoiceOver/NVDA manually.',
              'Ensure color contrast meets at least 4.5:1 for normal text and 3:1 for large text and UI boundaries/focus indicators.',
              'Give every interactive pointer target at least 24×24 CSS px clickable area (44×44 px recommended on touch).'
            ],
            realWorld: [
              'Enterprise SaaS buyers routinely require a VPAT/WCAG 2.2 AA audit before signing annual contracts—building accessibility into design system primitives pays off immediately.',
              'Checkout and search flows with keyboard-accessible comboboxes and proper live-region updates reduce friction for both assistive tech and power users.',
              'Playwright + @axe-core/playwright CI gates prevent regressions like missing form labels or contrast violations from shipping silently.'
            ],
            performance:
              'Semantic HTML and native <dialog> actually shrink JavaScript bundles compared to hand-rolled focus-trap and keyboard polyfills, while keeping event handling fast and browser-native.',
            whenToUse: {
              use: [
                'Use semantic HTML, visible :focus-visible rings, and WCAG 2.2 AA contrast on every page.',
                'Use battle-tested headless libraries (Radix, React Aria) for complex widgets like menus, comboboxes, and popovers.',
                'Use live regions for async status updates (toasts, save confirmations, search result counts).'
              ],
              avoid: [
                'Avoid overriding native semantics unnecessarily (never add role="button" to an <a> just to run onClick).',
                'Avoid auto-focusing elements unexpectedly on background data updates—it disorients screen reader users.',
                'Avoid relying on color alone (red border with no icon/text) to convey errors or statuses.'
              ]
            },
            interviewQuestions: [
              {
                q: 'What are the key new requirements introduced in WCAG 2.2 AA that affect React UI?',
                a: 'Notable additions include Focus Not Obscured (Minimum) so sticky headers/banners never cover the focused control, Target Size (Minimum) requiring at least 24×24 px targets, Dragging Movements requiring single-pointer alternatives to drag-and-drop, and Accessible Authentication avoiding unnecessary cognitive puzzles.'
              },
              {
                q: 'How does roving tabindex work, and why is it better than leaving tabIndex={0} on every item?',
                a: 'With roving tabindex, only the currently active item inside a composite widget (tabs, toolbar, menu) has tabIndex={0} and siblings have tabIndex={-1}. Pressing Tab enters and leaves the widget in a single stop while Arrow keys move focus internally.'
              },
              {
                q: 'What is the difference between aria-live="polite" and aria-live="assertive"?',
                a: 'polite waits until the screen reader finishes speaking its current phrase (ideal for "Saved" or "12 results loaded"). assertive interrupts speech immediately and should be reserved for urgent errors or session timeouts.'
              }
            ],
            insights: [
              'Automated axe scans catch missing labels, contrast bugs, and invalid ARIA—they cannot verify logical Tab order, helpful alt text, or whether a custom drag-and-drop flow makes sense.',
              'The native HTML inert attribute simplifies modal focus management immensely by making background subtrees unfocusable and invisible to screen readers in one line.',
              'Spend 2 minutes unplugging your mouse and completing your PR’s core flow via keyboard alone—it catches more UX bugs than any checklist.'
            ]
          },
          docs: [
            {
              label: 'W3C WAI: What’s New in WCAG 2.2',
              url: 'https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/'
            },
            {
              label: 'WAI-ARIA Authoring Practices Guide (APG)',
              url: 'https://www.w3.org/WAI/ARIA/apg/'
            },
            {
              label: 'React Docs: useId()',
              url: 'https://react.dev/reference/react/useId'
            }
          ]
        },
        {
          id: 'seo-metadata-react19',
          title: 'SEO & Native Metadata in React 19',
          level: 'Professional',
          readTime: '10 min',
          summary:
            'Use React 19’s built-in <title>, <meta>, and <link> hoisting, resource preload hints, JSON-LD structured data, and SSR strategies so crawlers index content reliably.',
          prerequisites: ['hydration-streaming-ssr', 'server-vs-client-components'],
          related: ['core-web-vitals', 'cicd-deployment'],
          quick: {
            explanation:
              'React 19 natively hoists <title>, <meta>, and <link> tags rendered anywhere inside a component tree into the document <head>, removing the need for third-party head managers like react-helmet in many apps.',
            whatItMeans:
              'Co-locate page titles, Open Graph tags, canonical URLs, and font/image preloads directly inside the route or feature component that owns the data.',
            whyItExists:
              'Previously, setting dynamic head tags required context wrappers, imperative DOM effects, or SSR extraction libraries that broke easily under streaming.',
            whereUsed:
              'Public marketing sites, documentation portals, e-commerce product pages, blogs, and social link preview cards.',
            example: {
              title: 'React 19 Native Document Metadata Hoisting',
              language: 'tsx',
              code: `interface ArticlePageProps {
  title: string
  description: string
  canonicalUrl: string
  coverImage: string
}

export function ArticlePage({ title, description, canonicalUrl, coverImage }: ArticlePageProps) {
  return (
    <article>
      <title>{\`\${title} | Engineering Docs\`}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={coverImage} />
      <link rel="preload" as="image" href={coverImage} fetchPriority="high" />

      <h1>{title}</h1>
      <img src={coverImage} alt={title} width={1200} height={630} />
    </article>
  )
}`,
              explanation:
                'React 19 automatically moves title, meta, and link elements to <head> during both SSR streaming and client-side navigation.'
            }
          },
          deep: {
            overview: [
              'React 19 replaces the classic react-helmet pattern with first-class support for document metadata tags. Whenever React renders <title>, <meta>, or <link> inside a component, it hoists them directly into <head>—even if the component lives deep inside a Suspense boundary or Server Component.',
              'For search engines and social media scrapers, metadata is only half the story. Bots for Slack, X/Twitter, Discord, LinkedIn, and many search crawlers do not execute JavaScript before reading <meta property="og:*"> tags or article text. If a page must rank organically or generate rich link previews, you need SSR, SSG/prerendering, or React Server Components so complete HTML and metadata arrive in the initial response.',
              'Pairing clean semantic headings (one logical <h1> per page, descriptive URLs, canonical links) with JSON-LD structured data unlocks rich search results like breadcrumbs, product pricing, FAQs, and article dates.'
            ],
            internals: [
              'During server rendering, React 19 emits hoisted <title>, <meta>, and <link> tags into the document <head> (or streams them early when unblocked). On client navigation, React reconciles hoisted tags inside <head> automatically, updating titles and avoiding duplicate canonical tags when routes unmount.',
              'Important caveat: React 19 does not automatically deduplicate arbitrary conflicting <meta name="description"> tags if two mounted components render different values simultaneously—render page-level metadata from a single route owner (or framework metadata API) so you never ship duplicate descriptions.',
              'For resource loading, react-dom ships preload(), preinit(), prefetchDNS(), and preconnect() functions alongside hoisted <link rel="preload"> tags. These kick off downloads for fonts, hero images, and stylesheets as soon as rendering begins rather than waiting for CSS parsing or client effects.'
            ],
            examples: [
              {
                title: 'JSON-LD Structured Data + Resource Hints',
                language: 'tsx',
                code: `import { preconnect, preload } from 'react-dom'

interface ProductSeoProps {
  name: string
  description: string
  sku: string
  price: number
  currency: string
  imageUrl: string
  url: string
}

export function ProductSeo(product: ProductSeoProps) {
  preconnect('https://cdn.example.com')
  preload(product.imageUrl, { as: 'image', fetchPriority: 'high' })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: [product.imageUrl],
    sku: product.sku,
    offers: {
      '@type': 'Offer',
      url: product.url,
      priceCurrency: product.currency,
      price: product.price,
      availability: 'https://schema.org/InStock'
    }
  }

  return (
    <>
      <title>{\`\${product.name} — Store\`}</title>
      <meta name="description" content={product.description} />
      <link rel="canonical" href={product.url} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Escape "<" to avoid closing the script tag if product text contains "</script>"
          __html: JSON.stringify(jsonLd).replace(/</g, '\\\\u003c')
        }}
      />
    </>
  )
}`,
                explanation:
                  'Combines React 19 metadata hoisting, CDN preconnect/image preload hints, and XSS-safe JSON-LD structured data.',
                walkthrough: [
                  'Replacing < with \\u003c inside JSON.stringify stops user-supplied product descriptions containing </script> from breaking out of the JSON-LD tag.',
                  'Calling preconnect() and preload() triggers early TLS handshake and hero image fetch in parallel with streaming HTML.',
                  'Canonical links prevent duplicate-content penalties when tracking query params (?utm_source=...) hit the same product page.'
                ]
              },
              {
                title: 'SPA vs SSR Crawler Visibility Comparison',
                language: 'text',
                code: `Bot / Crawler           | Executes JS? | What It Sees in Client-Only SPA
------------------------+--------------+------------------------------------------
Googlebot               | Yes (delayed)| Empty shell first, renders later queue
Slack / Discord / X bot | No           | Generic index.html title & no OG image
LinkedIn / iMessage     | No           | Broken or duplicated link previews
AI / curl fetchers      | Usually No   | Loading spinner text instead of content`,
                explanation:
                  'Shows why critical public pages still require SSR or static prerendering even though React 19 hoists tags cleanly on the client.',
                walkthrough: [
                  'Social preview bots fetch raw HTTP HTML and stop immediately—they never run your React router or useEffect.',
                  'Googlebot can execute JS, but server-rendered HTML speeds indexing and protects crawl budget on large catalogs.',
                  'Authenticated internal SaaS dashboards can stay pure SPAs with robots noindex and enjoy simpler static hosting.'
                ]
              }
            ],
            mistakes: [
              {
                title: 'Updating Open Graph tags inside useEffect on a public SPA',
                wrong: `useEffect(() => {
  document.title = post.title
}, [post.title])`,
                right: `// Render <title> and <meta> directly in SSR/SSG output via React 19 hoisting
<title>{post.title}</title>
<meta property="og:title" content={post.title} />`,
                why:
                  'Social scrapers and non-JS crawlers never execute useEffect, so every shared link displays the generic app shell title.'
              },
              {
                title: 'Unescaped JSON-LD injection with dangerouslySetInnerHTML',
                wrong: `__html: JSON.stringify(productData)`,
                right: `__html: JSON.stringify(productData).replace(/</g, '\\\\u003c')`,
                why:
                  'If any field contains "</script><script>...", raw JSON.stringify breaks out of the script element and creates a stored XSS vulnerability.'
              },
              {
                title: 'Rendering duplicate <title> or canonical links from nested components',
                wrong: `// Both Layout and ChildPage render <meta name="description" content="..." />`,
                right: `// Keep page-level metadata owned at the route level (or use framework metadata merging)`,
                why:
                  'React 19 hoists both tags into <head>, leaving crawlers guessing which description or canonical URL wins.'
              }
            ],
            bestPractices: [
              'Use React 19 native <title>, <meta>, and <link> hoisting directly inside route-level components rather than adding react-helmet for new React 19 apps.',
              'Use SSR, SSG, or prerendering for any page that depends on organic search traffic or social share cards.',
              'Emit clean canonical URLs to consolidate duplicate query-parameter variants (?ref=, ?sort=).',
              'Escape < as \\u003c inside JSON-LD script blocks to prevent script breakout XSS.',
              'Use <title> text strings directly (avoid interpolating expressions into multiple child nodes like <title>Hello {name}</title> which can trigger React text-node warnings).'
            ],
            realWorld: [
              'Marketing and docs teams combine Vite SSG or frameworks like React Router / Next.js with React 19 metadata hoisting so every article ships instant OG cards and rich Google snippets.',
              'E-commerce catalogs inject escaped JSON-LD Product/Offer schemas to display price and stock status directly inside search results.',
              'Teams migrating off react-helmet-async delete thousands of lines of provider boilerplate and eliminate React 19 peer-dependency conflicts.'
            ],
            performance:
              'React 19’s hoisted <link rel="preload"> and react-dom resource hints reduce LCP waterfalls without extra runtime libraries; keep <meta> tags lean and avoid duplicating large inline JSON-LD blobs across every card.',
            whenToUse: {
              use: [
                'Use React 19 native metadata tags for titles, meta descriptions, canonical links, and stylesheets.',
                'Use SSR/SSG whenever crawlers or social preview scrapers must read page content.',
                'Use JSON-LD for structured entities (Article, Product, BreadcrumbList, Organization).'
              ],
              avoid: [
                'Avoid expecting client-only React 19 hoisting alone to fix social link previews for non-JS bots.',
                'Avoid using dynamic JS redirects for permanent URL moves—return real HTTP 301/308 redirects.',
                'Avoid duplicating route metadata tags in both parent layouts and child pages simultaneously.'
              ]
            },
            interviewQuestions: [
              {
                q: 'How does React 19 handle <title>, <meta>, and <link> tags differently from React 18?',
                a: 'React 19 natively recognizes document metadata elements rendered anywhere in the component tree and hoists them into <head> during both SSR and client rendering—eliminating the need for react-helmet in most apps.'
              },
              {
                q: 'If React 19 hoists <meta property="og:image"> automatically, why do you still need SSR or prerendering for SEO?',
                a: 'Social preview bots (Slack, Discord, X, LinkedIn) and many crawlers read only the raw initial HTTP HTML without executing JavaScript. SSR or static prerendering ensures the hoisted tags and main content exist in the very first HTML response.'
              },
              {
                q: 'Why must you escape "<" when rendering JSON-LD via dangerouslySetInnerHTML?',
                a: 'JSON.stringify does not escape the sequence "</script>". If dynamic data contains that string, the browser HTML parser closes the JSON-LD script block early, enabling script injection (XSS). Replacing < with \\u003c keeps JSON valid and prevents tag breakout.'
              }
            ],
            insights: [
              'Always pass a single string expression to <title>{`${pageTitle} — Brand`}</title> because React expects <title> children to resolve to one string.',
              'For authenticated dashboards behind login walls, skip SEO overhead and add <meta name="robots" content="noindex, nofollow" /> cleanly.',
              'Test your deployed URLs directly with curl (without JS) to see the exact HTML and metadata that social preview bots receive.'
            ]
          },
          docs: [
            {
              label: 'React 19 Docs: <title> Component',
              url: 'https://react.dev/reference/react-dom/components/title'
            },
            {
              label: 'React 19 Docs: <meta> Component',
              url: 'https://react.dev/reference/react-dom/components/meta'
            },
            {
              label: 'web.dev: Structured Data & SEO',
              url: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data'
            }
          ]
        }
      ]
    },
    {
      id: 'delivery-architecture-career',
      title: 'Delivery, Scale & Career Mastery',
      summary:
        'Automate CI/CD pipelines, monitor production health, evaluate micro-frontends, publish React packages, and excel in senior interviews and code reviews.',
      lessons: [
        {
          id: 'cicd-deployment',
          title: 'CI/CD & Production Deployment',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Build reliable delivery pipelines with type-checking, tests, atomic immutable asset deploys, SPA fallback routing, and isolated preview environments.',
          prerequisites: ['env-config-boundaries', 'vitest-rtl', 'bundle-optimization'],
          related: ['monitoring-observability', 'playwright-e2e', 'security-production-debugging'],
          quick: {
            explanation:
              'A production React CI/CD pipeline automatically verifies types, lint rules, tests, and the production bundle on every pull request—then ships immutable content-hashed assets with atomic cutovers.',
            whatItMeans:
              'Continuous Integration (CI) catches broken code before merge; Continuous Deployment (CD) publishes verified builds reproducibly with instant rollback.',
            whyItExists:
              'Manual laptop builds drift across machines, leak wrong environment variables, and create broken "half-deployed" states when users load stale chunks.',
            whereUsed:
              'Every production SaaS team deploying to Vercel, Netlify, Cloudflare Pages, AWS S3+CloudFront, or Docker/Kubernetes.',
            example: {
              title: 'Minimal GitHub Actions verification & build job',
              language: 'text',
              code: `name: CI
on: [pull_request, push]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec tsc --noEmit
      - run: pnpm test -- --run
      - run: pnpm build`,
              explanation:
                '`--frozen-lockfile` ensures CI installs the exact dependency tree tested locally, while `tsc --noEmit` catches type errors that Vite’s fast bundler skips.',
            },
          },
          deep: {
            overview: [
              'Vite uses esbuild/oxc/Rollup to strip TypeScript types quickly without running full type checking. That is great for local DX, but it means `pnpm build` can succeed with serious type bugs unless CI explicitly runs `tsc --noEmit` (or `tsc -b`).',
              'Static SPA deployments require two caching rules to avoid broken reloads. **Content-hashed assets** (`/assets/index-9f2a1c.js`) should carry `Cache-Control: public, max-age=31536000, immutable` so browsers never revalidate unchanged code. **`index.html`** must carry `Cache-Control: no-cache` (or very short `s-maxage`) so returning users immediately pick up the new deploy’s hashed bundle pointers.',
              'Finally, client-side routers need **SPA fallback rewriting**: a direct browser refresh on `/settings/billing` must return `index.html` with HTTP `200` (not `404`), while still letting real static assets (`/assets/*.js`, `/favicon.ico`) return their actual files or `404`.',
            ],
            internals: [
              'During an atomic deploy, new hashed files are uploaded *alongside* old hashed files before switching the CDN pointer or `index.html`. A user whose tab loaded Release A five minutes ago might click a lazy route chunk belonging to Release A—if the server wiped old chunks immediately, they hit a `ChunkLoadError`.',
              'Adding a lightweight `vite:preloadError` listener or Error Boundary retry handler detects stale-chunk failures after a deployment and offers a graceful one-time `window.location.reload()` (guarded with `sessionStorage` to prevent infinite loops).',
              'Because Vite bakes `VITE_*` variables into JavaScript at **build time**, either run one build per environment (staging/prod) or inject runtime config via a tiny non-cached `/config.json` or SSR payload if your compliance model enforces "build once, promote everywhere."',
            ],
            examples: [
              {
                title: 'SPA routing & cache headers (Cloudflare / Netlify _headers + _redirects)',
                language: 'text',
                code: `# _headers
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/index.html
  Cache-Control: no-cache

# _redirects (SPA fallback)
/*  /index.html  200`,
                explanation:
                  'Long-lived immutable caching on hashed bundles maximizes repeat-load speed, while `no-cache` on `index.html` ensures deployments propagate instantly.',
                walkthrough: [
                  'Wait until all `/assets/*` files are uploaded before publishing the updated `index.html`.',
                  'Ensure API paths (`/api/*`) are routed before the SPA catch-all rewrite.',
                  'Verify a hard refresh on a deep nested route (`/lesson/fiber-architecture`) returns HTTP 200.',
                ],
              },
              {
                title: 'Graceful recovery from stale lazy chunks after deploy',
                language: 'ts',
                code: `const RELOAD_KEY = 'dojo:chunk-reload';

window.addEventListener('vite:preloadError', event => {
  event.preventDefault();
  if (!sessionStorage.getItem(RELOAD_KEY)) {
    sessionStorage.setItem(RELOAD_KEY, '1');
    window.location.reload();
  }
});

// Clear flag once app boots cleanly
window.addEventListener('load', () => {
  sessionStorage.removeItem(RELOAD_KEY);
});`,
                explanation:
                  'Automatically recovers users stranded on an old `index.html` after a new deployment removes superseded lazy chunks.',
                walkthrough: [
                  'Calling `event.preventDefault()` prevents an uncaught crash flash while reloading.',
                  'The `sessionStorage` guard guarantees a genuine network outage never triggers an infinite reload loop.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Setting long max-age cache headers on index.html',
                wrong: `/*\n  Cache-Control: public, max-age=31536000`,
                right: `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/index.html\n  Cache-Control: no-cache`,
                why: 'Users stay trapped on an outdated app release for up to a year—and hit 404s if old chunk filenames are pruned.',
              },
              {
                title: 'Relying on vite build alone to catch TypeScript errors',
                why: 'Vite strips types without type-checking. Always run `tsc --noEmit` in CI as a required status check.',
              },
              {
                title: 'Committing .env.production with private API keys',
                why: 'Anything prefixed with `VITE_` is embedded verbatim into public browser JS. Store backend secrets in server/CI secret managers.',
              },
            ],
            bestPractices: [
              'Run `tsc --noEmit`, lint, unit/integration tests, and `vite build` as parallel CI jobs for fast PR feedback.',
              'Provision ephemeral **preview deployments** for every pull request so reviewers test real UI behavior.',
              'Retain previous hashed asset versions on your CDN for at least 24–72 hours to eliminate `ChunkLoadError` during rolling releases.',
              'Enforce branch protection and bundle-size budgets on `main`.',
              'Tag releases with Git SHA and inject it via `VITE_APP_VERSION` for instant correlation in error trackers.',
            ],
            realWorld: [
              'Zero-downtime SaaS deployments rolling out 20+ times per day with automatic PR previews and instant CDN rollbacks.',
              'Eliminating post-deploy spike alerts for `Failed to fetch dynamically imported module` via asset retention + `vite:preloadError` recovery.',
            ],
            performance:
              'Cache pnpm store, Playwright browsers, and TypeScript build info in CI to keep PR verification under 2–3 minutes—slow CI causes teams to skip tests or batch risky releases.',
            whenToUse: {
              use: [
                'On every React repository intended for real users—even solo projects benefit from automated PR builds.',
              ],
              avoid: [
                'Never promote manual local `dist/` uploads for production systems.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What Cache-Control headers should a Vite/React SPA serve for index.html vs hashed JS bundles?',
                a: 'Serve content-hashed assets under `/assets/*` with `public, max-age=31536000, immutable` so they load from disk cache forever. Serve `index.html` with `no-cache` (revalidate via ETag) so clients always discover the latest hashed bundle URLs immediately after deploy.',
              },
              {
                q: 'Why do users occasionally see ChunkLoadError right after a new deployment?',
                a: 'A user with an open tab still holds references to old lazy-loaded chunk hashes from the previous release. If the deploy wiped old assets before the user navigated, fetching that chunk returns 404. Fix by retaining old hashed chunks temporarily and handling `vite:preloadError` with a guarded reload.',
              },
            ],
            insights: [
              'The fastest way to cut production incident recovery time is a single-command atomic rollback to the previous immutable build artifact.',
              'Remember that `VITE_*` variables are baked at build time: changing a runtime feature flag should happen via API/config fetch, not a rebuild.',
              'Smoke-test the deployed preview URL with a tiny Playwright check against real routing and headers before shifting 100% traffic.',
            ],
          },
          docs: [
            {
              label: 'Vite Docs: Building for Production',
              url: 'https://vite.dev/guide/build',
            },
            {
              label: 'Vite Docs: Static Deploy Guide',
              url: 'https://vite.dev/guide/static-deploy',
            },
          ],
        },
        {
          id: 'monitoring-observability',
          title: 'Monitoring & Observability',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Instrument React Error Boundaries, source-mapped crash reporting, Real User Monitoring (RUM) Web Vitals, and release regression alerts.',
          prerequisites: ['error-boundaries', 'core-web-vitals', 'cicd-deployment'],
          related: ['security-production-debugging', 'profiling-flamegraphs', 'playwright-e2e'],
          quick: {
            explanation:
              'Shipping is half the job. Observability connects Error Boundaries, uncaught promise rejections, Real User Monitoring (LCP/INP/CLS), and release tags so you spot regressions before customers report them.',
            whatItMeans:
              'Monitoring tells you *when* something breaks; observability gives you the context (release SHA, route, component stack, request ID, browser) to understand *why*.',
            whyItExists:
              'Local dev hides real-world mobile latency, browser extensions, flaky networks, and edge-case user state that only happen at scale.',
            whereUsed:
              'Production apps instrumented with Sentry, Datadog RUM, LogRocket, Grafana Faro, or OpenTelemetry.',
            example: {
              title: 'Report Web Vitals with navigation context',
              language: 'ts',
              code: `import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';

function sendMetric(metric: Metric) {
  const body = JSON.stringify({
    name: metric.name,
    value: metric.value,
    rating: metric.rating, // 'good' | 'needs-improvement' | 'poor'
    route: window.location.pathname,
    release: import.meta.env.VITE_APP_VERSION ?? 'dev',
  });

  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/vitals', body);
  }
}

onLCP(sendMetric);
onINP(sendMetric);
onCLS(sendMetric);`,
              explanation:
                '`navigator.sendBeacon` dispatches telemetry reliably even as the user closes or navigates away from the tab without blocking UI responsiveness.',
            },
          },
          deep: {
            overview: [
              'Production errors behave differently than dev errors: stack traces are minified (`t.map is not a function at chunk-9fa.js:1:4821`), React strips verbose warnings, and a third of frontend noise often comes from browser extensions or flaky corporate proxies. Good observability separates **actionable product regressions** from noise.',
              'Wire three complementary telemetry pillars: **1. Crash & Error Capture** (React 19 `createRoot` error hooks: `onUncaughtError`, `onCaughtError`, `onRecoverableError`, plus Error Boundaries capturing `componentStack`). **2. Real User Performance (RUM)** tracking p75 LCP, INP, and CLS segmented by route and device class. **3. Release & Funnel Telemetry** verifying critical user journeys (checkout, sign-in, save) succeed at expected rates right after deploy.',
              'In **React 19**, `createRoot(el, { onUncaughtError, onCaughtError, onRecoverableError })` gives first-class hooks for every failure category—including hydration recovery errors that previously only printed warnings to the console.',
            ],
            internals: [
              'Source maps map minified line/column coordinates back to original TypeScript file paths and line numbers. Upload them privately to your tracker during CI with matching `release` identifiers, and serve `sourcemap: "hidden"` so `.map` files never appear publicly on your CDN.',
              'Beware high-cardinality spam: logging full dynamic URLs (`/users/918273/invoices/481`) explodes dashboard buckets. Normalize route templates (`/users/:id/invoices/:invoiceId`) and sample verbose session replays (e.g., 100% of error sessions, 5% of healthy sessions) to control cost and overhead.',
              'Always scrub PII (emails, tokens, credit card inputs, passwords) via `beforeSend` hooks and CSS masking rules before any error payload or replay leaves the browser.',
            ],
            examples: [
              {
                title: 'React 19 root-level error observability hooks',
                language: 'tsx',
                code: `import { createRoot } from 'react-dom/client';
import App from './App';

function reportError(kind: string, error: unknown, info?: { componentStack?: string }) {
  // Replace with Sentry.captureException / Datadog RUM logger
  console.error(\`[\${kind}]\`, error, info?.componentStack);
}

createRoot(document.getElementById('root')!, {
  onUncaughtError(error, errorInfo) {
    reportError('uncaught', error, errorInfo);
  },
  onCaughtError(error, errorInfo) {
    reportError('boundary-caught', error, errorInfo);
  },
  onRecoverableError(error, errorInfo) {
    reportError('recoverable', error, errorInfo);
  },
}).render(<App />);`,
                explanation:
                  'React 19 surfaces uncaught crashes, Error Boundary catches, and recovered hydration errors cleanly at the root—giving complete signal coverage without monkey-patching `console.error`.',
                walkthrough: [
                  '`onUncaughtError` fires when an error escapes all Error Boundaries.',
                  '`onCaughtError` fires when an Error Boundary renders a fallback—still alert if its rate spikes!',
                  '`onRecoverableError` catches hydration mismatches and automatic recovery attempts that quietly degrade performance.',
                ],
              },
              {
                title: 'Correlating browser errors with backend logs via request ID',
                language: 'ts',
                code: `export async function apiFetch(input: string, init: RequestInit = {}) {
  const requestId = crypto.randomUUID();
  const res = await fetch(input, {
    ...init,
    headers: {
      ...init.headers,
      'x-request-id': requestId,
    },
  });

  if (!res.ok) {
    const err = new Error(\`HTTP \${res.status} on \${input}\`);
    (err as Error & { requestId?: string }).requestId = requestId;
    throw err;
  }
  return res;
}`,
                explanation:
                  'Passing a client-generated `x-request-id` (or W3C `traceparent` header) lets an engineer jump directly from a frontend error report to the exact backend log line.',
                walkthrough: [
                  'Generate a unique correlation ID per request.',
                  'Include it in the thrown Error metadata and attach it to your error tracker’s event tags.',
                  'Configure CORS `Access-Control-Allow-Headers` on your backend if calling a separate API origin.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Swallowing errors inside empty catch blocks or generic boundaries',
                wrong: `try { await save(); } catch { setError('Something went wrong'); }`,
                right: `try { await save(); } catch (err) { reportError('save-failed', err); setError('Could not save changes.'); }`,
                why: 'Users see vague messages and engineers stay completely blind to a rising outage.',
              },
              {
                title: 'Alerting on raw error counts instead of normalized error rates / new issues',
                why: 'Traffic surges trigger noisy false alarms while a deadly crash hitting 20% of checkout users on a low-traffic page slips under the radar.',
              },
              {
                title: 'Leaking sensitive form inputs into error breadcrumbs or replays',
                why: 'Mask all inputs and strip auth headers, cookies, and tokens before transmitting telemetry to third-party vendors.',
              },
            ],
            bestPractices: [
              'Wire React 19’s `onUncaughtError`, `onCaughtError`, and `onRecoverableError` root hooks on day one.',
              'Track p75 (not average) Core Web Vitals segmented by route template and connection/device class.',
              'Ignore well-known non-actionable noise (cancelled fetch aborts, browser extension injected scripts) deliberately in `beforeSend`.',
              'Correlate alerts with release SHAs so spikes immediately point to the exact commit to roll back.',
              'Define SLOs for critical flows (e.g., 99.9% error-free checkout sessions) rather than chasing zero total events.',
            ],
            realWorld: [
              'Spotting a Safari-only `structuredClone` crash within 4 minutes of deploy thanks to release-tagged Error Boundary telemetry.',
              'Identifying that p75 INP jumped from 140ms to 420ms solely on `/orders` after adding a synchronous table sort.',
            ],
            performance:
              'Load heavy telemetry SDKs asynchronously or with lean browser bundles, keep `sendBeacon` payloads tiny, and avoid synchronous JSON serialization of massive state objects on every click.',
            whenToUse: {
              use: [
                'In every staging and production React deployment.',
              ],
              avoid: [
                'Do not pollute production dashboards with local `localhost` development noise—gate reporting by environment.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What are the three error callbacks React 19 introduced on createRoot / hydrateRoot?',
                a: '`onUncaughtError` (errors not caught by any Error Boundary), `onCaughtError` (errors handled by an Error Boundary), and `onRecoverableError` (errors React recovered from automatically, such as hydration mismatches).',
              },
              {
                q: 'Why do engineering teams measure p75/p95 Web Vitals instead of mean (average)?',
                a: 'Means mask painful long-tail experiences: a fast 1s median can hide 20% of mobile users waiting 6+ seconds. Percentiles (Google evaluates CWV at p75) reflect the experience of real slower devices.',
              },
            ],
            insights: [
              'Always measure **before** alerting: tune thresholds for two weeks so engineers trust every page that fires.',
              'Recording the user’s React route template + last 5 user actions reproduces 80% of production bugs without needing invasive full-video replay.',
            ],
          },
          docs: [
            {
              label: 'React 19 Docs: createRoot Options',
              url: 'https://react.dev/reference/react-dom/client/createRoot',
            },
            {
              label: 'web.dev: Web Vitals Library',
              url: 'https://web.dev/articles/vitals',
            },
          ],
        },
        {
          id: 'micro-frontends',
          title: 'Micro-Frontends & Multi-Team Scale',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Understand Module Federation, vertical slices, shared dependency hazards, and why a well-structured monorepo usually beats micro-frontends.',
          prerequisites: ['folder-structures', 'bundle-optimization', 'design-systems-headless'],
          related: ['component-libraries-npm', 'cicd-deployment', 'interviews-reviews-oss'],
          quick: {
            explanation:
              'Micro-frontends split a large web application into independently deployed frontend slices owned by separate autonomous teams—trading runtime complexity and bundle overhead for organizational decoupling.',
            whatItMeans:
              'Instead of one app built and deployed together, a shell composes remote feature bundles (via Module Federation, route-based zones, or iframes) at runtime.',
            whyItExists:
              'At 50–300+ frontend engineers with strict release autonomy requirements, a single release train can become an organizational bottleneck.',
            whereUsed:
              'Large multi-product suites (e.g., banking portals, cloud consoles, massive e-commerce marketplaces) with independent team release cadences.',
            example: {
              title: 'Module Federation conceptually sharing React as a singleton',
              language: 'ts',
              code: `// Host / Remote bundler config sketch (Module Federation)
export const federationConfig = {
  name: 'billing_remote',
  filename: 'remoteEntry.js',
  exposes: {
    './BillingApp': './src/BillingApp.tsx',
  },
  shared: {
    react: { singleton: true, requiredVersion: '^19.0.0' },
    'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  },
};`,
              explanation:
                'React *must* be loaded as a singleton across host and remotes—loading two React instances breaks hooks with "Invalid hook call" errors.',
            },
          },
          deep: {
            overview: [
              'Micro-frontends (MFEs) are an **organizational solution, not a technical performance optimization**. A single monolith React app built in a monorepo (Turborepo / pnpm workspaces / Nx) with feature packages, fast CI caching, and clear CODEOWNERS almost always ships faster, lighter, and more reliably than runtime micro-frontends.',
              'If your org *does* need independent deployment boundaries, prefer **build/edge-level vertical slices** (Multi-Zones: `/marketing` served by App A, `/checkout` by App B via reverse proxy) before reaching for **in-page runtime composition** (Module Federation). Full-page route splits isolate CSS, React versions, error blast radius, and memory cleanly—with zero runtime orchestration fragility.',
              'Runtime Module Federation shines only when a single shared navigation shell must host independently deployed interactive apps on the same screen without full page reloads—and even then, teams must strictly govern shared singletons, CSS isolation, routing contracts, auth sessions, and version skew testing.',
            ],
            internals: [
              'Two React copies on the same page maintain separate internal dispatcher objects (`ReactSharedInternals`). When a remote component calls `useState()`, it reads the wrong dispatcher—causing instant `Invalid hook call` crashes. Marking `react` and `react-dom` as `singleton: true` forces negotiation of one instance at runtime.',
              'Similarly, **CSS collision** (`button { ... }` or mismatched Tailwind utility layers), **router conflicts** (host and remote both fighting `window.history`), and **shared state coupling** quickly recreate a "distributed monolith" if cross-team contracts are loose.',
              'Fault isolation is mandatory: wrap every mounted remote in both a `<Suspense>` boundary and a dedicated `<ErrorBoundary>` so a broken checkout remote never takes down the global navigation shell.',
            ],
            examples: [
              {
                title: 'Resilient host boundary around a federated remote',
                language: 'tsx',
                code: `import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

const BillingRemote = lazy(() => import('billing_remote/BillingApp'));

export function BillingSection() {
  return (
    <ErrorBoundary
      fallback={
        <section role="alert">
          <h2>Billing is temporarily unavailable</h2>
          <p>Other workspace tools remain available. Please refresh shortly.</p>
        </section>
      }
    >
      <Suspense fallback={<p>Loading billing module…</p>}>
        <BillingRemote />
      </Suspense>
    </ErrorBoundary>
  );
}`,
                explanation:
                  'Treating a remote app like an untrusted network dependency prevents a single team’s bad deploy from blank-screening the entire product.',
                walkthrough: [
                  'Wrap every remote boundary in an ErrorBoundary to contain runtime crashes.',
                  'Provide a non-blocking Suspense fallback matching the module’s expected layout height to avoid CLS.',
                  'Pass minimal, versioned primitive props or custom DOM events—never pass internal store instances across team boundaries.',
                ],
              },
              {
                title: 'Clean monorepo workspace alternative (often superior)',
                language: 'text',
                code: `apps/
  web/                # Single deployable shell with fast Vite build
packages/
  feature-billing/    # Owned by @team-billing (CODEOWNERS)
  feature-analytics/  # Owned by @team-analytics
  ui/                 # Shared accessible design system
  config-ts/          # Shared strict TypeScript rules`,
                explanation:
                  'Workspace packages + CODEOWNERS + remote build caching give strong team autonomy without duplicate bundles, version skew, or runtime integration bugs.',
                walkthrough: [
                  'Each team owns its package boundary, tests, and PR reviews via `CODEOWNERS`.',
                  'Shared React version and single Vite build yield optimal tree-shaking and zero singleton hazards.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Adopting micro-frontends with a small team (3–15 engineers)',
                why: 'You pay massive DevOps, version-skew, CSS-scoping, and runtime debugging tax for an organizational problem you do not have.',
              },
              {
                title: 'Sharing a global Redux/Zustand store across remotes',
                why: 'Cross-remote store coupling turns independent deploys into coordinated lockstep releases—destroying the sole reason to use micro-frontends.',
              },
              {
                title: 'Testing remotes only in isolation',
                why: 'Most real MFE outages happen at integration boundaries (version skew, missing peer deps, CSS leaks, auth refresh races). Run contract + E2E tests against the integrated shell.',
              },
            ],
            bestPractices: [
              'Start with a modular monorepo; graduate to edge-routed Multi-Zones before in-page Module Federation.',
              'Share *as little as possible* across MFE boundaries (React singleton, auth token getter, minimal shell events).',
              'Isolate styles using CSS Modules, scoped layers (`@layer`), or prefixed design tokens.',
              'Wrap every remote in `<ErrorBoundary>` + `<Suspense>` and monitor remote load latency independently.',
            ],
            realWorld: [
              'Large cloud dashboards deploying Billing, IAM, and Compute consoles on independent team cadences under a unified reverse proxy.',
              'Incremental migration of a legacy Angular/Vue app to React one vertical route slice at a time.',
            ],
            performance:
              'Unchecked micro-frontends commonly double or triple JS payloads due to duplicated utility libraries, extra network waterfalls for `remoteEntry.js`, and lost cross-module tree-shaking.',
            whenToUse: {
              use: [
                'Large multi-team organizations genuinely blocked by shared release cadence or incremental framework migrations.',
              ],
              avoid: [
                'Startups and medium teams where a monorepo delivers cleaner UX, smaller bundles, and faster velocity.',
              ],
            },
            interviewQuestions: [
              {
                q: 'What is the biggest technical risk when integrating multiple React micro-frontends on one page?',
                a: 'Version skew and duplicate React instances breaking hooks ("Invalid hook call"), CSS leakage, duplicated bundle dependencies hurting performance, and tight shared-state coupling turning the architecture into a distributed monolith.',
              },
              {
                q: 'When would you recommend a monorepo over micro-frontends?',
                a: 'Almost always as the default—especially under ~30–50 engineers or when consistent UX, single-release atomicity, and optimal bundle size matter more than independent team runtime deployments.',
              },
            ],
            insights: [
              'Conway’s Law cuts both ways: never split your runtime architecture along org chart lines unless you have automated contract tests guarding every seam.',
              'Route-level Multi-Zones behind a CDN/proxy capture ~80% of micro-frontend autonomy benefits with ~20% of the runtime risk.',
            ],
          },
          docs: [
            {
              label: 'Module Federation Docs',
              url: 'https://module-federation.io/',
            },
            {
              label: 'micro-frontends.org',
              url: 'https://micro-frontends.org/',
            },
          ],
        },
        {
          id: 'component-libraries-npm',
          title: 'Publishing React Component Libraries',
          level: 'Professional',
          readTime: '12 min',
          summary:
            'Package reusable React libraries with proper peerDependencies, ESM/CJS exports, tree-shakeable CSS, TypeScript declarations, and automated Changesets releases.',
          prerequisites: ['design-systems-headless', 'ts-generics-unions-polymorphic', 'bundle-optimization'],
          related: ['micro-frontends', 'cicd-deployment', 'interviews-reviews-oss'],
          quick: {
            explanation:
              'Shipping a React npm package differs sharply from shipping an app: you externalize `react` as a `peerDependency`, emit clean ESM + `.d.ts` files via `exports`, avoid side effects for tree-shaking, and version changes semantically.',
            whatItMeans:
              'Consumers bundle your package into *their* app—so accidentally bundling React inside your `dist/` breaks their hooks and bloats their build.',
            whyItExists:
              'Clean packaging lets downstream apps tree-shake unused components, keep strict TypeScript autocomplete, and upgrade cleanly across semver releases.',
            whereUsed:
              'Internal company UI kits, open-source hook/component libraries, and design-system monorepos.',
            example: {
              title: 'Modern package.json exports for a React library',
              language: 'json',
              code: `{
  "name": "@acme/ui",
  "version": "1.2.0",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./styles.css": "./dist/styles.css"
  },
  "files": ["dist"],
  "peerDependencies": {
    "react": "^18.0.0 || ^19.0.0",
    "react-dom": "^18.0.0 || ^19.0.0"
  }
}`,
              explanation:
                'Declaring `react` in `peerDependencies` prevents duplicate React copies; `"sideEffects": false` unlocks aggressive bundler tree-shaking.',
            },
          },
          deep: {
            overview: [
              'Many internal libraries start as a shared folder and break the moment they are published to npm. The three classic failures are: **bundling React inside `dist/`**, **missing `"use client"` directives** (breaking Next.js App Router consumers when interactive hooks get imported into Server Components), and **broken TypeScript resolution** across `NodeNext`, `Bundler`, and legacy consumers.',
              'Use modern library bundlers like `tsup`, `unbuild`, or Vite library mode (with `vite-plugin-dts`). Keep `sideEffects: false` (or `["*.css"]` if shipping CSS imports) so a consumer importing `{ Button }` does not ship the entire DatePicker and Chart suite.',
              'Pair library development with **Storybook** (or Ladle) for isolated visual/accessibility states, **Playwright / Vitest** interaction tests, and **Changesets** for automated semver bumps, changelogs, and provenance-signed npm publishing.',
            ],
            internals: [
              'In `package.json`, the `"exports"` field is the canonical entry-point map in Node and modern bundlers—`"types"` must appear *first* inside each condition block so TypeScript picks up declaration files reliably.',
              'For **React Server Components** compatibility, preserve `"use client"` banners strictly on interactive entry chunks rather than bundling the whole library into one client-marked blob—otherwise pure layout components lose Server Component compatibility.',
              'TypeScript’s `react-jsx` transform references `react/jsx-runtime` in compiled JS output. Confirm your bundler externalizes `react`, `react-dom`, and `react/jsx-runtime` (regex `/^react($|\/)/`).',
            ],
            examples: [
              {
                title: 'Vite library mode externalizing React & jsx-runtime',
                language: 'ts',
                code: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es', 'cjs'],
      fileName: format => (format === 'es' ? 'index.js' : 'index.cjs'),
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});`,
                explanation:
                  'Externalizing `react/jsx-runtime` ensures the consumer’s React version supplies the JSX factory—crucial when targeting both React 18 and 19.',
                walkthrough: [
                  'Emit both ES modules (`index.js`) for modern bundlers and CJS (`index.cjs`) if supporting older Node/Jest setups.',
                  'Include `files: ["dist"]` in `package.json` so source, tests, and local configs stay out of the published tarball.',
                  'Test the real tarball locally using `npm pack` inside a fresh app before releasing.',
                ],
              },
              {
                title: 'Checking React package compatibility with publint & attw',
                language: 'bash',
                code: `# Validate package.json exports and module resolution before publishing
pnpm exec publint
pnpm exec attw --pack .`,
                explanation:
                  '`publint` and `@arethetypeswrong/cli` (`attw`) catch subtle ESM/CJS/TypeScript export mismatches immediately in CI.',
                walkthrough: [
                  'Run both tools after `pnpm build` inside your release pipeline.',
                  'Fix every warning about missing `.d.cts` types or subpath exports before tagging a release.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Putting react inside dependencies instead of peerDependencies',
                wrong: `"dependencies": { "react": "^19.0.0" }`,
                right: `"peerDependencies": { "react": "^18.0.0 || ^19.0.0" }`,
                why: 'Consumers can end up installing two copies of React in `node_modules`, causing fatal "Invalid hook call" errors.',
              },
              {
                title: 'Shipping uncompiled TypeScript or omitting exports["."].types',
                why: 'Downstream projects using strict `NodeNext` or `bundler` resolution fail to find types or break on incompatible JSX configs.',
              },
              {
                title: 'Making breaking prop renames in a minor/patch version',
                why: 'Treat exported props, CSS custom properties, and ARIA attributes as public API contracts—bump major versions and supply migration notes.',
              },
            ],
            bestPractices: [
              'Externalize `react`, `react-dom`, and `react/jsx-runtime` as peer dependencies.',
              'Validate packed tarballs with `publint` and `@arethetypeswrong/cli` in CI.',
              'Automate semver releases and changelogs with Changesets.',
              'Use `preserveModules` (or per-component subpath exports) so RSC boundaries and tree-shaking stay granular.',
              'Ship zero-runtime CSS or a separate `./styles.css` export so apps control styling order cleanly.',
            ],
            realWorld: [
              'Publishing a multi-brand `@company/design-system` consumed by 12 internal web apps across Vite and Next.js.',
              'Maintaining an open-source React hook package tested against React 18 and 19 in CI matrix jobs.',
            ],
            performance:
              'Add a `size-limit` check in CI against individual component imports (`import { Button } from "@acme/ui"`) so a single accidental dependency import never bloats every downstream app.',
            whenToUse: {
              use: [
                'When sharing UI primitives or hooks across multiple independent repositories.',
              ],
              avoid: [
                'Inside a single repository where a local `src/ui/` folder or workspace package has zero publishing overhead.',
              ],
            },
            interviewQuestions: [
              {
                q: 'Why must react and react/jsx-runtime be listed as peerDependencies in a published React library?',
                a: 'So the library reuses the host application’s single React instance instead of installing or bundling a second copy, which would double bundle size and break hooks and context.',
              },
              {
                q: 'What does "sideEffects": false enable for consumers?',
                a: 'It promises bundlers like Rollup/Vite/Webpack that importing a module has no global side effects if its exports are unused—allowing dead components and helpers to be tree-shaken cleanly out of production bundles.',
              },
            ],
            insights: [
              'Always test your published tarball (`npm pack`) in a clean temporary project before v1.0—local workspace symlinks hide missing `exports` bugs.',
              'Keep peer ranges as wide as you actively test in CI (e.g., `^18.0.0 || ^19.0.0`).',
            ],
          },
          docs: [
            {
              label: 'Vite Docs: Library Mode',
              url: 'https://vite.dev/guide/build#library-mode',
            },
            {
              label: 'Node.js Docs: Package Exports',
              url: 'https://nodejs.org/api/packages.html#exports',
            },
            {
              label: 'Changesets Docs',
              url: 'https://github.com/changesets/changesets',
            },
          ],
        },
        {
          id: 'interviews-reviews-oss',
          title: 'Interviews, Code Reviews & Open Source',
          level: 'Professional',
          readTime: '14 min',
          summary:
            'Ace senior React coding and frontend system design interviews, run high-signal code reviews, and make meaningful contributions to React ecosystem open source.',
          prerequisites: ['state-architecture-decisions', 'performance-fundamentals', 'wcag-aria-focus'],
          related: ['profiling-flamegraphs', 'security-production-debugging', 'design-systems-headless'],
          quick: {
            explanation:
              'Top-1% React engineers stand out not by memorizing obscure hook flags, but by articulating clear state models, accessibility, failure modes, performance trade-offs, and pragmatic simplicity—in interviews, PR reviews, and open-source threads.',
            whatItMeans:
              'Senior craft shifts from "Does my component work?" to "How will it behave under slow networks, keyboard navigation, scale, and the next engineer who edits it?"',
            whyItExists:
              'Technical mastery multiplies when communicated cleanly through crisp architecture docs, constructive code reviews, and well-scoped PRs.',
            whereUsed:
              'Senior/Staff frontend interviews, daily team pull requests, RFC design docs, and open-source maintenance.',
            example: {
              title: 'The RADIO framework for frontend system design interviews',
              language: 'text',
              code: `R — Requirements: Clarify users, functional scope, offline/a11y/scale constraints.
A — Architecture: Diagram shell, routing, data flow, RSC vs CSR, caching layer.
D — Data Model:   Define normalized client state, server entities, URL params, API shape.
I — Interface:    Specify component hierarchy, keyboard/ARIA states, error/empty UI.
O — Optimizations: Cover pagination/virtualization, INP/LCP, race conditions, security.`,
              explanation:
                'Structuring a 45-minute frontend system design answer around RADIO ensures you cover data modeling, UX edge cases, and trade-offs instead of jumping blindly into JSX.',
            },
          },
          deep: {
            overview: [
              'Senior React interviews evaluate three dimensions: **Hands-on coding** (clean state modeling, immutable updates, race-safe fetching, derived state instead of effect sync, basic keyboard accessibility), **Architecture & System Design** (component boundaries, cache invalidation, optimistic UI, virtualization, Core Web Vitals, security), and **Deep Mental Models** (reconciliation, keys, closures/stale state, Fiber render vs commit, concurrent rendering, RSC boundaries).',
              'In **code reviews**, focus energy where automation cannot help. Let formatters and linters handle semicolons and spacing. Review for **state ownership & derived values** (can this `useEffect` + `useState` be deleted?), **failure modes** (loading/empty/error/abort), **accessibility** (semantic button/label/focus), **security** (authz/XSS/URL safety), and **API minimalism**. Clearly separate blocking bugs (`[blocker]`) from optional polish (`[nit]`).',
              'Contributing to **open source** works best incrementally: start by reproducing a filed bug with a minimal StackBlitz/test case, fixing inaccurate docs or edge-case types, and opening small focused PRs with clear before/after tests. Maintainers value low-friction reproducibility far more than giant speculative refactors.',
            ],
            internals: [
              'In coding interviews, interviewers watch for **React smells** within the first 5 minutes: mirroring props into state unnecessarily, chaining `useEffect` calls to derive computed totals, mutating arrays in place, forgetting `key` stability, or ignoring double-click / race conditions.',
              'In system design rounds, explicitly discuss **trade-offs** rather than pitching one buzzword stack. Explain *why* cursor pagination beats offset pagination for a live feed, *why* TanStack Query beats manually putting fetched lists in Redux, and *when* local state beats context.',
              'For code reviews, adopt a collaborative voice: ask "What happens if the request aborts while the modal closes?" instead of commanding "Rewrite this." Explaining the *mechanism* behind a suggestion levels up the entire team.',
            ],
            examples: [
              {
                title: 'High-signal vs low-signal PR review comments',
                language: 'text',
                code: `Low-signal (noise):
  "Rename tmp to filteredList."
  "Use an arrow function here."

High-signal (engineering impact):
  "[blocker] Race condition: if query changes before fetch #1 resolves,
   slow response #1 overwrites #2. Pass AbortController.signal (or an
   ignore flag) in cleanup."

  "[suggestion] We can drop the extra useState + useEffect here and
   compute visibleItems directly during render—saves an extra render
   pass and avoids stale-sync bugs."

  "[a11y] This clickable <div> isn't keyboard-focusable or announced as
   a button. Switching to <button type='button'> fixes Enter/Space/focus."`,
                explanation:
                  'Categorizing review comments by severity lets authors merge safely without drowning in subjective style debates.',
                walkthrough: [
                  'Delegate formatting and import sorting to automated tools (`oxfmt`, Prettier, ESLint).',
                  'Catch state-sync bugs, race conditions, security boundaries, and missing accessibility semantics first.',
                  'Always praise genuinely clean abstractions or thoughtful edge-case handling.',
                ],
              },
              {
                title: 'A minimal, high-acceptance open-source PR structure',
                language: 'text',
                code: `PR Title: fix(tabs): restore focus to active trigger on Escape

## Problem
Pressing Escape inside a nested popover stole focus back to <body>
instead of the originating tab trigger. Fixes #4128.

## Root Cause
handleKeyDown did not stop propagation when closing the inner layer.

## Fix & Verification
- Added failing regression test reproducing #4128.
- Scoped Escape listener cleanup to the topmost open layer.
- Verified keyboard flow in Vitest + Playwright (Chromium/Firefox).`,
                explanation:
                  'Clear root-cause framing plus a focused regression test makes maintainers delighted to review and merge your PR quickly.',
                walkthrough: [
                  'Link the issue and state the exact user-visible reproduction in 2 sentences.',
                  'Prove the fix with a minimal failing-then-passing test.',
                  'Keep the diff tightly scoped—never bundle unrelated reformatting into a bug fix PR.',
                ],
              },
            ],
            mistakes: [
              {
                title: 'Coding silently without clarifying constraints in interviews',
                why: 'Spending 20 minutes building infinite scroll when the interviewer expected accessible client filtering wastes your clock. Clarify scale, states, and scope first.',
              },
              {
                title: 'Nitpicking personal style preferences in code reviews',
                why: 'Blocking PRs over subjective naming or ternary preferences erodes team trust and slows delivery without improving quality.',
              },
              {
                title: 'Submitting huge un-discussed OSS PRs',
                why: 'Open an issue or brief design note first to align on API shape and whether the maintainers even want the feature.',
              },
            ],
            bestPractices: [
              'Model state cleanly first in every coding task: ask "What is the minimal source of truth, and what can be derived?"',
              'Call out accessibility, loading/empty/error states, and race conditions proactively in interviews.',
              'Label PR review feedback (`[blocker]`, `[suggestion]`, `[question]`, `[nit]`) to communicate urgency clearly.',
              'Write PR descriptions explaining *why* a change exists, how it was verified, and screenshots/videos for UI updates.',
              'Read the source code and test suites of respected React libraries (TanStack Query, Radix, Zustand, React itself) to absorb idiomatic engineering patterns.',
            ],
            realWorld: [
              'Designing a real-time collaborative inbox or Notion-like editor in a Staff frontend system design interview.',
              'Cutting PR turnaround time from 3 days to 4 hours by automating lint/format rules and structuring small, focused pull requests.',
              'Building public engineering credibility through clear bug reproductions and targeted fixes in open-source React tooling.',
            ],
            performance:
              'During live coding rounds, prefer clear working correctness + clean state modeling over premature memoization; then briefly explain *where* and *how* you would profile if the list grew to 50,000 items.',
            whenToUse: {
              use: [
                'Preparing for mid, senior, or staff React interviews.',
                'Raising code review quality and engineering velocity across your team.',
              ],
              avoid: [
                'Do not memorize trivia while neglecting fundamentals—building and debugging real apps beats flashcard drills every time.',
              ],
            },
            interviewQuestions: [
              {
                q: 'How would you optimize a slow React search page showing 10,000 live results?',
                a: 'First profile a production build with CPU throttling to verify the bottleneck. Then address the root cause: debounce or wrap filtering in `useTransition`/`useDeferredValue`, push volatile input state down, server-paginate or virtualize off-screen rows, and memoize expensive leaf renderers only if profiling proves benefit.',
              },
              {
                q: 'When reviewing a PR, what single React anti-pattern catches the most real bugs?',
                a: 'Unnecessary `useEffect` chains synchronizing derived state or fetching without race-condition cleanup (`AbortController`/ignore flag). Replacing them with pure render derivation or a query cache removes entire classes of stale-UI bugs.',
              },
              {
                q: 'How do you decide whether to introduce a new abstraction in a codebase?',
                a: 'Wait until the pattern repeats meaningfully across at least two or three concrete sites (Rule of Three) with a clear shared contract. A wrong early abstraction costs far more than slight duplication.',
              },
            ],
            insights: [
              'The strongest interview signal is intellectual honesty: cleanly state trade-offs, call out edge cases you would tackle next, and know when *not* to use an advanced tool.',
              'Studying one real production PR in an open-source React repo teaches more architectural taste than ten tutorial blog posts.',
              'Mastery of React ultimately comes full circle back to fundamentals: pure functions, minimal state, unidirectional data flow, semantic HTML, and relentless curiosity about how the browser actually works.',
            ],
          },
          docs: [
            {
              label: 'React Official Docs (react.dev)',
              url: 'https://react.dev/learn',
            },
            {
              label: 'React GitHub Repository',
              url: 'https://github.com/facebook/react',
            },
            {
              label: 'GreatFrontEnd: RADIO Framework',
              url: 'https://www.greatfrontend.com/front-end-system-design-playbook/framework',
            },
          ],
        },
      ],
    },
  ],
}
