import { createContext, useContext, useMemo, useReducer, useState, useTransition } from 'react'
import type { InteractiveLabId } from '../curriculum/types'

const outline =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-sm border border-rule bg-sheet px-3.5 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion disabled:cursor-not-allowed disabled:opacity-45'
const micro = 'font-mono text-xs font-medium tracking-[.14em] uppercase'

function CounterLab() {
  const [count, setCount] = useState(0)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <output
          aria-label="Counter value"
          className="min-w-12 font-serif text-4xl tabular-nums text-ink"
        >
          {count}
        </output>
        <button type="button" className={outline} onClick={() => setCount(v => v + 1)}>
          + Increment
        </button>
        <button
          type="button"
          className={outline}
          disabled={count === 0}
          onClick={() => setCount(v => Math.max(0, v - 1))}
        >
          − Decrement
        </button>
        <button type="button" className={outline} onClick={() => setCount(0)}>
          Reset
        </button>
      </div>
      <p className="text-xs text-muted">
        Each click passes an updater function <code className="font-mono text-ink">v =&gt; v + 1</code> so rapid updates stay accurate against the latest queued state.
      </p>
    </div>
  )
}

function ControlledInputLab() {
  const [text, setText] = useState('Ada Lovelace')
  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-ink">
        Greeting name
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type a name..."
          className="mt-1.5 block min-h-10 w-full max-w-sm rounded-sm border border-rule bg-sheet px-3 text-sm font-normal text-ink"
        />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3 text-sm">
        <p>
          Live preview:{' '}
          <strong className="font-serif text-lg tracking-[-.02em] text-vermilion">
            Hello, {text.trim() || 'stranger'}!
          </strong>
        </p>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted">{text.length} chars</span>
          <button type="button" className={outline} onClick={() => setText('')}>
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}

const DemoTheme = createContext<'paper' | 'slate'>('paper')

function ThemePreview() {
  const theme = useContext(DemoTheme)
  const dark = theme === 'slate'
  return (
    <div
      className={`rounded-sm border p-4 transition-colors ${
        dark
          ? 'border-[#3a423a] bg-[#272e27] text-[#f5e8cb]'
          : 'border-rule bg-sheet text-ink'
      }`}
    >
      <p className={`${micro} ${dark ? 'text-[#e8ae7d]' : 'text-vermilion'}`}>
        Nested consumer
      </p>
      <p className="mt-1 text-sm">
        Reading context value: <strong className="font-mono">{theme}</strong> — no intermediate prop drilling required.
      </p>
    </div>
  )
}

function ContextThemeLab() {
  const [theme, setTheme] = useState<'paper' | 'slate'>('paper')
  return (
    <DemoTheme value={theme}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={outline}
            onClick={() => setTheme(t => (t === 'paper' ? 'slate' : 'paper'))}
          >
            Toggle subtree theme ({theme})
          </button>
        </div>
        <ThemePreview />
      </div>
    </DemoTheme>
  )
}

const INITIAL_PEOPLE = [
  { id: 'ada', label: 'Ada' },
  { id: 'grace', label: 'Grace' },
  { id: 'linus', label: 'Linus' },
]

function KeyReorderLab() {
  const [people, setPeople] = useState(INITIAL_PEOPLE)
  const reverse = () => setPeople(list => [...list].reverse())

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        Type a note beside <strong>Ada</strong>, then reverse both lists. Notice how stable IDs keep the note attached to Ada, while array index keys leave it stranded on row 1.
      </p>
      <button type="button" className={outline} onClick={reverse}>
        Reverse order
      </button>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-sm border border-rule bg-sheet p-3">
          <p className={`${micro} mb-2 text-vermilion`}>key = item.id (Correct)</p>
          <ul className="space-y-2">
            {people.map(person => (
              <li key={person.id} className="flex items-center gap-2 text-sm">
                <span className="w-12 font-semibold">{person.label}</span>
                <input
                  type="text"
                  aria-label={`Note for ${person.label} using stable ID`}
                  placeholder={`Note for ${person.label}`}
                  className="min-h-8 min-w-0 flex-1 rounded-sm border border-rule bg-paper px-2 text-xs"
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-sm border border-rule bg-sheet p-3">
          <p className={`${micro} mb-2 text-muted`}>key = index (Buggy)</p>
          <ul className="space-y-2">
            {people.map((person, index) => (
              <li key={index} className="flex items-center gap-2 text-sm">
                <span className="w-12 font-semibold">{person.label}</span>
                <input
                  type="text"
                  aria-label={`Note for ${person.label} using array index`}
                  placeholder={`Note for ${person.label}`}
                  className="min-h-8 min-w-0 flex-1 rounded-sm border border-rule bg-paper px-2 text-xs"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

interface CartState {
  items: { id: string; name: string; qty: number }[]
  lastAction: string
}

type CartAction =
  | { type: 'add'; id: string; name: string }
  | { type: 'remove'; id: string }
  | { type: 'clear' }

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const existing = state.items.find(i => i.id === action.id)
      const items = existing
        ? state.items.map(i => (i.id === action.id ? { ...i, qty: i.qty + 1 } : i))
        : [...state.items, { id: action.id, name: action.name, qty: 1 }]
      return { items, lastAction: `add("${action.name}")` }
    }
    case 'remove': {
      return {
        items: state.items
          .map(i => (i.id === action.id ? { ...i, qty: i.qty - 1 } : i))
          .filter(i => i.qty > 0),
        lastAction: `remove("${action.id}")`,
      }
    }
    case 'clear':
      return { items: [], lastAction: 'clear()' }
  }
}

function ReducerCartLab() {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [{ id: 'book', name: 'React Field Guide', qty: 1 }],
    lastAction: 'init',
  })
  const total = state.items.reduce((sum, item) => sum + item.qty, 0)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={outline}
          onClick={() => dispatch({ type: 'add', id: 'book', name: 'React Field Guide' })}
        >
          + Field Guide
        </button>
        <button
          type="button"
          className={outline}
          onClick={() => dispatch({ type: 'add', id: 'tea', name: 'Matcha Tin' })}
        >
          + Matcha Tin
        </button>
        <button
          type="button"
          className={outline}
          disabled={state.items.length === 0}
          onClick={() => dispatch({ type: 'clear' })}
        >
          Clear cart
        </button>
      </div>
      <div className="rounded-sm border border-rule bg-sheet p-3 text-sm">
        <div className="flex items-center justify-between gap-2 border-b border-rule pb-2">
          <strong>{total} {total === 1 ? 'item' : 'items'} in cart</strong>
          <span className="font-mono text-xs text-muted">last: {state.lastAction}</span>
        </div>
        {state.items.length === 0 ? (
          <p className="pt-2 text-xs text-muted">Cart is empty. Dispatch an add action above.</p>
        ) : (
          <ul className="divide-y divide-rule pt-1">
            {state.items.map(item => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {item.name} <span className="font-mono text-xs text-muted">×{item.qty}</span>
                </span>
                <button
                  type="button"
                  className="font-mono text-xs text-vermilion hover:underline"
                  onClick={() => dispatch({ type: 'remove', id: item.id })}
                >
                  −1
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

const CATALOG = Array.from({ length: 1800 }, (_, i) => {
  const topics = ['Fiber', 'Hooks', 'Suspense', 'Context', 'Server', 'Memo', 'Router', 'Testing']
  const levels = ['Core', 'Intermediate', 'Advanced', 'Expert']
  return `${topics[i % topics.length]} Pattern #${i + 1} · ${levels[i % levels.length]}`
})

function TransitionFilterLab() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [isPending, startTransition] = useTransition()

  const matches = useMemo(() => {
    const q = filter.trim().toLowerCase()
    const filtered = q ? CATALOG.filter(item => item.toLowerCase().includes(q)) : CATALOG
    return filtered.slice(0, 6)
  }, [filter])

  const totalMatches = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return q ? CATALOG.filter(item => item.toLowerCase().includes(q)).length : CATALOG.length
  }, [filter])

  const handleChange = (value: string) => {
    setQuery(value)
    startTransition(() => {
      setFilter(value)
    })
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-ink">
        Urgent input (updates immediately) · Filtered list (transition)
        <input
          type="text"
          value={query}
          onChange={e => handleChange(e.target.value)}
          placeholder="Try typing: fiber, suspense, expert..."
          className="mt-1.5 block min-h-10 w-full max-w-md rounded-sm border border-rule bg-sheet px-3 text-sm font-normal text-ink"
        />
      </label>
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>
          {totalMatches.toLocaleString()} matches out of {CATALOG.length.toLocaleString()} records
        </span>
        <span className="font-mono uppercase tracking-[.12em] text-vermilion">
          {isPending ? 'Updating…' : 'Settled'}
        </span>
      </div>
      <ul
        className={`grid gap-1.5 transition-opacity sm:grid-cols-2 ${
          isPending ? 'opacity-60' : 'opacity-100'
        }`}
      >
        {matches.map(item => (
          <li key={item} className="rounded-sm border border-rule bg-sheet px-2.5 py-1.5 font-mono text-xs text-ink">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function InteractiveLab({ id }: { id: InteractiveLabId }) {
  const labels: Record<InteractiveLabId, string> = {
    counter: 'Interactive state sandbox',
    'controlled-input': 'Interactive controlled input',
    'context-theme': 'Interactive context provider',
    'key-reorder': 'Interactive key identity experiment',
    'reducer-cart': 'Interactive reducer dispatch log',
    'transition-filter': 'Interactive useTransition priority demo',
  }

  return (
    <div className="mt-6 border-l-2 border-vermilion bg-surface-mid p-4 sm:p-5">
      <p className={`${micro} mb-3 text-vermilion`}>Try it live · {labels[id]}</p>
      {id === 'counter' && <CounterLab />}
      {id === 'controlled-input' && <ControlledInputLab />}
      {id === 'context-theme' && <ContextThemeLab />}
      {id === 'key-reorder' && <KeyReorderLab />}
      {id === 'reducer-cart' && <ReducerCartLab />}
      {id === 'transition-filter' && <TransitionFilterLab />}
    </div>
  )
}
