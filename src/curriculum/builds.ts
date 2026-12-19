import type { BuildProject } from './types'

export const builds: BuildProject[] = [
  {
    id: 'counter-lab',
    title: 'Accessible Counter',
    stage: 'Foundations',
    difficulty: 'Beginner',
    description:
      'Build increment, decrement, step selector, and reset controls. Disable decrement at zero and announce updates cleanly.',
    skills: ['useState', 'Events', 'Updater functions', 'Accessibility'],
  },
  {
    id: 'task-tracker',
    title: 'Task Ledger with Filters',
    stage: 'Core React',
    difficulty: 'Core',
    description:
      'Create a labeled form with validation, stable IDs, completion toggles, URL-synced filters, and localStorage persistence.',
    skills: ['Controlled forms', 'Keys', 'Immutability', 'localStorage'],
  },
  {
    id: 'weather-dashboard',
    title: 'Resilient Weather Console',
    stage: 'Intermediate React',
    difficulty: 'Intermediate',
    description:
      'Integrate a live weather API with AbortController cancellation, distinct loading/empty/error/success states, and city search.',
    skills: ['useEffect', 'AbortController', 'Discriminated unions', 'Error handling'],
  },
  {
    id: 'product-catalog',
    title: 'Routed Product Catalog',
    stage: 'Intermediate React',
    difficulty: 'Intermediate',
    description:
      'Build nested routes with React Router, search-param filters, sortable views, and a lazy-loaded product detail screen.',
    skills: ['React Router', 'Search params', 'Code splitting', 'Composition'],
  },
  {
    id: 'virtual-table',
    title: '50,000-Row Virtual Data Grid',
    stage: 'Advanced React',
    difficulty: 'Advanced',
    description:
      'Combine useTransition filtering, row virtualization, memoized cells, and React DevTools flamegraph profiling under CPU throttling.',
    skills: ['useTransition', 'Virtualization', 'Profiler', 'Memoization'],
  },
  {
    id: 'design-system',
    title: 'Headless Design System Package',
    stage: 'Expert Engineering',
    difficulty: 'Expert',
    description:
      'Author accessible Modal, Tabs, and Combobox primitives with portals, focus traps, roving tabindex, and TypeScript generics.',
    skills: ['Portals', 'WCAG 2.2', 'TypeScript generics', 'Design tokens'],
  },
  {
    id: 'rsc-workspace',
    title: 'Full-Stack Project Workspace',
    stage: 'Expert Engineering',
    difficulty: 'Expert',
    description:
      'Model teams, boards, and tasks using Server Components, validated Server Actions, optimistic updates, and role-based authorization.',
    skills: ['RSC', 'Server Actions', 'useOptimistic', 'Authz'],
  },
  {
    id: 'production-release',
    title: 'Production CI/CD & Observability Suite',
    stage: 'Professional Development',
    difficulty: 'Professional',
    description:
      'Ship a tested application with Vitest, React Testing Library, MSW v2, Playwright E2E, Core Web Vitals budgets, and error tracking.',
    skills: ['Vitest & RTL', 'MSW v2', 'Playwright', 'Core Web Vitals'],
  },
]
