import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import Dojo from "../Dojo";
import LandingPage from "../components/LandingPage";
import DojoLoader from "../components/DojoLoader";
import { DojoLogoMark } from "../components/DojoLogo";
import {
  ApiError,
  getProgress,
  loadPreCsrf,
  loadSession,
  logout,
  safeDevLink,
  saveProgress,
  signin,
  signinWithGoogle,
  signup,
  type ProgressPayload,
  type SessionUser,
} from "./api";
import { getGoogleIdToken } from "./firebase";
import { clearLegacyProgress, readLegacyProgress } from "./legacyProgress";
import { useAccountPresence } from "./useAccountPresence";

const emptyProgress = (): ProgressPayload => ({
  completedLessonIds: [],
  bookmarkedLessonIds: [],
  depth: "quick",
  language: "en",
});

type Phase =
  | { name: "loading" }
  | { name: "landing" }
  | { name: "signedOut" }
  | { name: "ready"; user: SessionUser; progress: ProgressPayload };

export default function AuthGate() {
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [bootError, setBootError] = useState("");
  useAccountPresence(phase.name === "ready" ? phase.user.id : undefined);

  useEffect(() => {
    try {
      const savedDark = localStorage.getItem("dojo-dark") === "true";
      document.documentElement.classList.toggle("dark", savedDark);
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadSession()
      .then(async (session) => {
        if (!active) return;
        if (!session) {
          setPhase({ name: "landing" });
          return;
        }
        let progress = await getProgress();
        const legacy = readLegacyProgress();
        const serverEmpty =
          progress.completedLessonIds.length === 0 && progress.bookmarkedLessonIds.length === 0;
        if (legacy && serverEmpty) {
          progress = await saveProgress({
            ...progress,
            completedLessonIds: legacy.completedLessonIds,
            bookmarkedLessonIds: legacy.bookmarkedLessonIds,
            depth: legacy.depth,
            language: legacy.language,
          });
        }
        clearLegacyProgress();
        if (!active) return;
        setPhase({ name: "ready", user: session.user, progress });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setBootError(error instanceof ApiError ? error.message : "Could not check your session.");
        setPhase({ name: "landing" });
      });
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    await logout();
    setPhase({ name: "landing" });
  }

  if (phase.name === "loading") {
    return (
      <DojoLoader
        fullScreen
        label="Checking your session…"
      />
    );
  }

  if (phase.name === "landing") {
    return <LandingPage onEnter={() => setPhase({ name: "signedOut" })} />;
  }

  if (phase.name === "signedOut") {
    return (
      <AuthScreen
        bootError={bootError}
        onSignedIn={(user, progress) => setPhase({ name: "ready", user, progress })}
      />
    );
  }

  return (
    <Dojo
      key={phase.user.id}
      user={phase.user}
      initialProgress={phase.progress}
      onSignOut={signOut}
    />
  );
}

// ─── Custom cursor — rendered in a portal on document.body ──────────────────

function AuthCursor({ dark }: { dark: boolean }) {
  const [pos, setPos] = useState({ x: -100, y: -100 })
  const [visible, setVisible] = useState(false)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => setEnabled(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const move = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY })
      setVisible(true)
    }
    const leave = () => setVisible(false)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('mouseleave', leave)
    }
  }, [enabled])

  if (typeof document === 'undefined' || !enabled) return null

  return createPortal(
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 99999,
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 36,
          height: 36,
          top: pos.y,
          left: pos.x,
          transform: 'translate(-50%, -50%)',
          transition: 'top 80ms cubic-bezier(.18,.88,.32,1.08), left 80ms cubic-bezier(.18,.88,.32,1.08)',
          opacity: visible ? 1 : 0,
        }}
      >
        {/* Outer pulsing ring */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: `1.5px solid ${dark ? 'rgba(200,100,60,.65)' : 'rgba(160,50,36,.6)'}`,
            boxShadow: dark
              ? '0 0 0 5px rgba(200,100,60,.09)'
              : '0 0 0 5px rgba(160,50,36,.08)',
            animation: 'authCursorPulse 2.4s ease-in-out infinite',
          }}
        />
        {/* Centre dot */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 5,
            height: 5,
            borderRadius: '50%',
            background: dark ? '#c8402f' : '#a03224',
            transform: 'translate(-50%,-50%)',
          }}
        />
      </div>
    </div>,
    document.body,
  )
}

const CODE_WORDS = [
  "useState()", "useEffect()", "useMemo()", "useRef()", "useCallback()",
  "<Component />", "props", "children", "key={id}", "React.memo",
  "async/await", "Promise", "fetch()", "useContext()", "createPortal()",
  "Suspense", "lazy()", "useReducer()", "forwardRef()", "StrictMode",
  "reconcile", "fiber", "diffing", "hydrate()", "RSC",
]

interface Particle {
  id: number
  x: number
  y: number
  word: string
  opacity: number
  scale: number
  vx: number
  vy: number
}

function useParticles(containerRef: React.RefObject<HTMLElement | null>) {
  const [particles, setParticles] = useState<Particle[]>([])
  const nextId = useRef(0)
  const lastPos = useRef({ x: -999, y: -999 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handleMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      // Only spawn if moved enough
      const dx = x - lastPos.current.x
      const dy = y - lastPos.current.y
      if (Math.hypot(dx, dy) < 28) return
      lastPos.current = { x, y }

      const word = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)]
      const p: Particle = {
        id: nextId.current++,
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 40,
        word,
        opacity: 1,
        scale: 0.75 + Math.random() * 0.4,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.6 - Math.random() * 1.2,
      }

      setParticles(prev => [...prev.slice(-14), p])
    }

    el.addEventListener("pointermove", handleMove)
    return () => el.removeEventListener("pointermove", handleMove)
  }, [containerRef])

  // Animate particles
  useEffect(() => {
    if (particles.length === 0) return
    const raf = requestAnimationFrame(() => {
      setParticles(prev =>
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            opacity: p.opacity - 0.022,
          }))
          .filter(p => p.opacity > 0.02),
      )
    })
    return () => cancelAnimationFrame(raf)
  }, [particles])

  return particles
}

// ─── AuthScreen ──────────────────────────────────────────────────────────────

function AuthScreen({
  bootError,
  onSignedIn,
}: {
  bootError: string;
  onSignedIn: (user: SessionUser, progress: ProgressPayload) => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(bootError);
  const [notice, setNotice] = useState("");
  const [devLink, setDevLink] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const hash = typeof window === "undefined" ? "" : window.location.hash;

  // Inherit dark mode from localStorage (set by Dojo's toggle)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("dojo-dark") === "true" } catch { return false }
  })

  const containerRef = useRef<HTMLElement | null>(null)
  const particles = useParticles(containerRef)

  // Sync dark class & persist
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    try {
      localStorage.setItem("dojo-dark", String(dark))
    } catch {
      /* noop */
    }
  }, [dark])

  useEffect(() => {
    if (hash === "#/verified") {
      setNotice("Email verified. Your account is saved. Sign in to continue.");
    } else if (hash === "#/verify-error") {
      setError("That verification link is invalid or already used.");
    }
  }, [hash]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setDevLink(null);
    if (mode === "signup" && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      await loadPreCsrf();
      if (mode === "signup") {
        const result = await signup(email, password);
        setNotice(result.message);
        setDevLink(safeDevLink(result.devVerificationUrl));
        setPassword("");
        setConfirm("");
        return;
      }
      const session = await signin(email, password);
      const progress = await getProgress().catch(() => emptyProgress());
      onSignedIn(session.user, progress);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function onGoogleSignIn() {
    setError("");
    setNotice("");
    setDevLink(null);
    setGooglePending(true);
    try {
      const idToken = await getGoogleIdToken();
      await loadPreCsrf();
      const session = await signinWithGoogle(idToken);
      const progress = await getProgress().catch(() => emptyProgress());
      onSignedIn(session.user, progress);
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
      } else if (caught instanceof Error) {
        setError(caught.message);
      } else {
        setError("Google sign-in failed. Try again.");
      }
    } finally {
      setGooglePending(false);
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    e.currentTarget.style.setProperty("--pointer-x", `${x}px`)
    e.currentTarget.style.setProperty("--pointer-y", `${y}px`)
  }

  return (
    <main
      ref={containerRef as React.RefObject<HTMLElement>}
      className={`auth-screen relative isolate min-h-[100dvh] overflow-x-clip px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-12${dark ? " auth-dark" : ""}`}
      onPointerMove={handlePointerMove}
    >
      {/* Portal cursor — lives on document.body, never clipped */}
      <AuthCursor dark={dark} />

      {/* Floating code particles */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {particles.map(p => (
          <span
            key={p.id}
            className="absolute font-mono text-[11px] font-semibold select-none"
            style={{
              left: p.x,
              top: p.y,
              opacity: p.opacity,
              transform: `scale(${p.scale})`,
              color: dark ? "rgba(200,180,140,0.7)" : "rgba(140,60,36,0.55)",
              textShadow: dark
                ? "0 0 12px rgba(200,154,80,0.3)"
                : "0 0 10px rgba(160,50,36,0.2)",
              whiteSpace: "nowrap",
              transformOrigin: "left center",
            }}
          >
            {p.word}
          </span>
        ))}
      </div>

      {/* Dark mode toggle */}
      <button
        type="button"
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() => setDark(d => !d)}
        className="fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-30 grid size-10 place-items-center rounded-full border border-rule bg-sheet/90 text-ink shadow-sm backdrop-blur-sm transition-colors hover:border-vermilion hover:text-vermilion"
      >
        {dark ? (
          <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
          </svg>
        ) : (
          <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        )}
      </button>

      <div className="auth-layout-grid relative z-10 mx-auto grid min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl items-center gap-7 sm:gap-10 md:min-h-[calc(100dvh-6rem)] md:grid-cols-[1fr_0.85fr] md:gap-16">

        {/* Left — brand panel */}
        <section className="auth-intro auth-intro-panel relative flex flex-col justify-center overflow-hidden rounded-[1.5rem] px-5 py-6 sm:rounded-[2rem] sm:px-10 sm:py-12 md:min-h-[610px] md:px-12">
          <div className="auth-orbit" aria-hidden="true" />
          <div className="relative z-10">
            <p className="mb-6 flex items-center gap-3 font-mono text-xs font-medium tracking-[.14em] text-white/80 uppercase sm:mb-12 md:mb-20">
              <span
                style={{ ["--dojo-logo-cut" as string]: "#293d35" }}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm"
              >
                <DojoLogoMark size={20} />
              </span>
              React Dojo
            </p>
            <p className="mb-3 font-mono text-[10px] font-medium tracking-[.18em] text-[#ffd3a6] uppercase sm:mb-4 sm:text-[11px]">
              A practice space for React
            </p>
            <h2 className="max-w-lg font-serif text-3xl leading-[1.04] tracking-[-.055em] text-white sm:text-5xl md:text-[3.4rem]">
              Get better by
              <br />
              building things.
            </h2>
            <p className="mt-3 max-w-sm text-xs leading-5 text-white/75 sm:mt-5 sm:text-[15px] sm:leading-6">
              Small lessons, hands-on practice, and a little progress every day. Six belts. One path.
            </p>
            {/* Mini belt strip */}
            <div className="mt-5 flex flex-wrap items-center gap-1.5 sm:mt-8 sm:gap-2">
              {["#dfd4be","#c89a30","#3d5f53","#2d4068","#a03224","#1a1a1a"].map((c, i) => (
                <span
                  key={i}
                  title={["White","Ochre","Pine","Indigo","Crimson","Black"][i] + " Belt"}
                  style={{ background: c }}
                  className="h-2 w-6 rounded-full border border-white/20"
                />
              ))}
              <span className="ml-1 font-mono text-[10px] text-white/50 tracking-[.1em] uppercase">White → Black</span>
            </div>
          </div>
          <div className="relative z-10 mt-10 flex items-center gap-3 font-mono text-[10px] tracking-[.12em] text-white/65 uppercase md:mt-auto">
            <span className="h-px w-8 bg-[#ffd3a6]/60" />
            Your next level starts here
          </div>
        </section>

        {/* Right — form */}
        <section className="mx-auto w-full max-w-md py-2 md:py-8">
          <div className="mb-7">
            <p className="mb-2 font-mono text-[11px] font-medium tracking-[.16em] text-vermilion uppercase">
              Welcome to the dojo
            </p>
            <h1 className="font-serif text-4xl tracking-[-.06em] text-ink sm:text-5xl">
              {mode === "signin" ? "Sign in." : "Join up."}
            </h1>
            <p className="mt-2.5 max-w-sm text-[13px] leading-6 text-muted sm:text-sm">
              {mode === "signin"
                ? "Your lessons stay on your account. Nobody else can open them."
                : "We save the account only after you click the verification link."}
            </p>
          </div>

          {/* Card */}
          <div className="auth-card rounded-2xl border p-5 sm:p-7">
            {/* Tab switcher */}
            <div
              className="mb-6 grid grid-cols-2 rounded-xl p-1"
              style={{ background: "color-mix(in srgb, var(--color-paper) 80%, transparent)" }}
              role="tablist"
              aria-label="Account mode"
            >
              {(["signin", "signup"] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => { setMode(m); setError(""); setNotice("") }}
                  className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-all ${
                    mode === m
                      ? "bg-obsidian text-on-obsidian shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {m === "signin" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="grid gap-4">
              <label className="grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="auth-input min-h-12 rounded-lg border px-3.5 text-sm text-ink transition-colors placeholder:text-muted/50 focus:outline-none"
                  placeholder="you@example.com"
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={10}
                  maxLength={72}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="auth-input min-h-12 rounded-lg border px-3.5 text-sm text-ink transition-colors placeholder:text-muted/50 focus:outline-none"
                  placeholder={mode === "signup" ? "At least 10 characters" : "Your password"}
                />
              </label>
              {mode === "signup" && (
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Confirm password</span>
                  <input
                    type="password"
                    name="confirm"
                    autoComplete="new-password"
                    required
                    minLength={10}
                    maxLength={72}
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="auth-input min-h-12 rounded-lg border px-3.5 text-sm text-ink transition-colors placeholder:text-muted/50 focus:outline-none"
                    placeholder="Same password again"
                  />
                </label>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-vermilion/30 bg-vermilion/10 px-3.5 py-3">
                  <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-vermilion"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>
                  <p role="alert" className="text-sm font-medium text-vermilion">{error}</p>
                </div>
              )}
              {notice && (
                <div className="flex items-start gap-2 rounded-lg border border-positive-soft/35 bg-positive-soft/12 px-3.5 py-3">
                  <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-positive"><path d="m5 12 4 4 10-10"/></svg>
                  <p role="status" className="text-sm text-ink">{notice}</p>
                </div>
              )}
              {devLink && (
                <p className="rounded-lg border border-rule bg-paper/60 px-3.5 py-3 text-sm text-muted">
                  SMTP not configured — dev link:{" "}
                  <a className="font-semibold text-vermilion underline underline-offset-2" href={devLink}>
                    Verify email
                  </a>
                </p>
              )}

              <button
                type="submit"
                disabled={pending || googlePending}
                className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-vermilion-solid px-5 text-sm font-bold text-on-accent shadow-sm transition-all hover:bg-deep-red hover:shadow-md disabled:opacity-60"
              >
                {pending ? (
                  <>
                    <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="animate-spin"><path d="M12 2a10 10 0 0 1 10 10"/></svg>
                    Please wait…
                  </>
                ) : mode === "signin" ? "Sign in →" : "Send verification link →"}
              </button>
            </form>

            {/* Divider + Continue with Google (Firebase) */}
            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-rule" />
              <span className="font-mono text-[10px] font-medium tracking-[.14em] text-muted uppercase">
                or
              </span>
              <span className="h-px flex-1 bg-rule" />
            </div>

            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              disabled={pending || googlePending}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-rule bg-paper px-5 text-sm font-semibold text-ink shadow-sm transition-all hover:border-vermilion/60 hover:bg-surface-hover disabled:opacity-60"
            >
              {googlePending ? (
                <>
                  <svg aria-hidden="true" width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="animate-spin"><path d="M12 2a10 10 0 0 1 10 10"/></svg>
                  Connecting to Google…
                </>
              ) : (
                <>
                  <svg aria-hidden="true" width={18} height={18} viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>
          </div>

          <p className="mt-5 text-center text-xs text-muted">
            Learn at your pace · progress stays yours
          </p>
        </section>
      </div>
    </main>
  );
}
