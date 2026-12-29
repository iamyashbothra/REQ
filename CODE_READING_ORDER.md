# React Dojo — Code Reading Order

A chronological, list-wise guide to reading every file in this repository so each file builds on the ones before it (zero forward references inside `server/` and `src/`).

---

## 1. Project Setup & Config

1. `package.json` — scripts (`dev`, `server`, `build`, `validate-content`), runtime and dev dependencies
2. `.mise.toml` — pinned Node.js and pnpm versions
3. `.env.example` — required environment variables (MongoDB, Redis, session secret, URLs, mail)
4. `.env` — local secrets corresponding to `.env.example` *(skip committing)*
5. `tsconfig.json` — TypeScript config for frontend, server, and Vite config
6. `tsconfig.server.json` — stricter `Node16` TypeScript config for `server/`
7. `vite.config.ts` — Vite + React + Tailwind v4 plugins, `@` alias, and `/api` dev proxy (`:8443` → `:4000`)
8. `index.html` — HTML shell loading `/src/main.tsx`
9. `AGENTS.md` — project conventions and structure guide
10. `CLAUDE.md` — points to `AGENTS.md`

---

## 2. Backend (`server/`) — Read Bottom-Up

Every file below depends only on files listed above it.

11. `server/env.ts` — loads and validates `.env` values and allowed origins
12. `server/httpError.ts` — `HttpError` class with HTTP status and optional `retryAfter`
13. `server/tokens.ts` — random token generation, HMAC hashing, and timing-safe comparison
14. `server/cookies.ts` — cookie TTL constants and cookie set/clear helpers
15. `server/models.ts` — Mongoose `User` and `Progress` schemas + `ProgressShape`
16. `server/redis.ts` — `ioredis` client and session/token/rate-limit store helpers
17. `server/mail.ts` — `nodemailer` sender for verification and existing-account emails
18. `server/security.ts` — origin check, unsafe-input rejection, Zod validation, rate limiting, CSRF checks
19. `server/session.ts` — create, read, rotate refresh, and destroy sessions
20. `server/authRoutes.ts` — `/api/auth/*` endpoints plus `initAuth`, `requireAuth`, and `accountGuard`
21. `server/progressRoutes.ts` — `/api/me/progress` GET/PUT routes backed by MongoDB & Redis
22. `server/presenceRoutes.ts` — `/api/presence` live/daily visitor counters backed by Redis
23. `server/index.ts` — Express app assembly, middleware pipeline, `/api/health`, `/api/me`, DB/Redis connect, and server startup

---

## 3. Frontend (`src/`) — Read Bottom-Up

### Core Styling & API Client

24. `src/vite-env.d.ts` — Vite client type declarations
25. `src/index.css` — Tailwind CSS v4 import, fonts, theme tokens, and base styles
26. `src/auth/api.ts` — typed API client (`/api/auth/*`, `/api/me/progress`), CSRF handling, and silent refresh

### Curriculum Data Layer

27. `src/curriculum/types.ts` — types for stages, topics, lessons, examples, mistakes, labs, and builds
28. `src/curriculum/builds.ts` — capstone build projects data
29. `src/curriculum/stage1-foundations.ts` — Stage 1 lessons
30. `src/curriculum/stage2-core.ts` — Stage 2 lessons
31. `src/curriculum/stage3-intermediate.ts` — Stage 3 lessons
32. `src/curriculum/stage4-advanced.ts` — Stage 4 lessons
33. `src/curriculum/stage5-expert.ts` — Stage 5 lessons
34. `src/curriculum/stage6-professional.ts` — Stage 6 lessons
35. `src/curriculum/index.ts` — combines stages, builds, `flatLessons`, `lessonById`, `belts`, and totals
36. `src/curriculum/unlock.ts` — stage unlock rules and progress calculation

### Curriculum Extensions Layer

37. `src/curriculum/extensions/types.ts` — `LessonExtension` types
38. `src/curriculum/extensions/stage1.ts` — Stage 1 extended content
39. `src/curriculum/extensions/stage2.ts` — Stage 2 extended content
40. `src/curriculum/extensions/stage3.ts` — Stage 3 extended content
41. `src/curriculum/extensions/stage4.ts` — Stage 4 extended content
42. `src/curriculum/extensions/stage5.ts` — Stage 5 extended content
43. `src/curriculum/extensions/stage6.ts` — Stage 6 extended content
44. `src/curriculum/extensions/index.ts` — `lessonExtensions` map and `getLessonExtension()`

### Coding Exercises Data Layer

45. `src/exercises/types.ts` — `Difficulty`, `ExerciseQuestion`, and `ExerciseTopic` types
46. `src/exercises/data/fix-a-bug.ts` — "Fix a Bug" exercise set
47. `src/exercises/data/create-a-feature.ts` — "Create a Feature" exercise set
48. `src/exercises/data/guess-the-output.ts` — "Guess the Output" exercise set
49. `src/exercises/index.ts` — exports combined `exerciseTopics` and types

### Legacy Progress Helper

50. `src/auth/legacyProgress.ts` — reads/clears old `localStorage` progress for migration into server storage

### Reusable UI Components

51. `src/components/FujiPrint.tsx` — decorative Mt. Fuji illustration component
52. `src/components/CodeBlock.tsx` — syntax-highlighted code block with copy button
53. `src/components/RichText.tsx` — inline rich-text formatter
54. `src/components/InteractiveLabs.tsx` — embedded interactive React labs (`counter`, `controlled-input`, `context-theme`, `key-reorder`, `reducer-cart`, `transition-filter`)
55. `src/components/LessonQuiz.tsx` — interview/quiz modal/component for lessons

### Feature Views & App Shell

56. `src/components/LessonView.tsx` — full lesson reader (quick/deep/interview modes, extensions, labs, quiz, unlock checks)
57. `src/components/CodingExercises.tsx` — coding exercises workspace
58. `src/components/LandingPage.tsx` — public landing page with live presence ping (`/api/presence`)
59. `src/Dojo.tsx` — authenticated app shell (hash routing, dashboard, curriculum view, bookmarks, search, progress persistence)
60. `src/auth/AuthGate.tsx` — session bootstrap, legacy progress migration, sign-in/sign-up screen, switches between `LandingPage`, `AuthScreen`, and `Dojo`
61. `src/main.tsx` — React entrypoint that mounts `AuthGate` into `#root`

### Unused / Legacy Frontend File

62. `src/lesson-data.ts` — older standalone lesson/builds data *(not imported anywhere)*

---

## 4. Scripts & Content Validation (`scripts/`)

63. `scripts/README.md` — usage and validation rules documentation
64. `scripts/validate-content.ts` — CLI script validating `src/curriculum/` depth, walkthroughs, TS/JS snippets, and cross-references

---

## 5. Specs & Authoring Guidelines (`.kiro/`)

65. `.kiro/content-authoring-guidelines.md` — rules for writing curriculum lessons
66. `.kiro/specs/content-depth-enhancement/.config.kiro` — spec metadata
67. `.kiro/specs/content-depth-enhancement/requirements.md` — content depth requirements
68. `.kiro/specs/content-depth-enhancement/design.md` — validation design and properties
69. `.kiro/specs/content-depth-enhancement/tasks.md` — enhancement task checklist
70. `.kiro/specs/content-depth-enhancement/tasks.meta.json` — task tracking metadata

---

## 6. Assets, Figma Make Tooling & Repo Meta *(optional / skim)*

71. `public/favicon.png` — site favicon
72. `public/.gitattributes` — git attributes for `public/`
73. `.figma/README.md` — Figma Make scaffold notes
74. `.figma/make/site.json` — HTML metadata consumed by `vite.config.ts`
75. `.figma/make/dev.json` — dev runner config
76. `.figma/make/deploy.json` — deploy config
77. `.figma/make/install` — install hook script
78. `.figma/make/dev` — dev hook script
79. `.figma/make/format` — format hook script
80. `.figma/make/analyze-routes` — route analysis script
81. `.figma/make/langserver` — language server script
82. `.figma/make/deploy` — deploy script
83. `.figma/make/deploy-preview` — preview deploy script
84. `.gitignore` — ignored files
85. `.gitattributes` — line-ending/file attributes
86. `pnpm-workspace.yaml` — pnpm workspace settings
87. `pnpm-lock.yaml` — dependency lockfile *(auto-generated, no need to read)*
