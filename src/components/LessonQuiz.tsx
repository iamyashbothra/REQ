import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { InterviewQuestion } from '../curriculum/types'
import { useTranslate } from '../i18n/language'

// ─── helpers ────────────────────────────────────────────────────────────────

function seededRng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

/** Turn a full answer string into a ~12-word distractor option. */
function snippet(text: string): string {
  const words = text.replace(/`[^`]+`/g, (m) => m.replace(/`/g, '')).split(/\s+/)
  return words.slice(0, 12).join(' ').replace(/[.,;:]+$/, '').trim()
}

/** Capitalise first letter. */
function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Build 4 options for a question:
 *   - option 0: correct (from the question's own answer)
 *   - options 1-3: distractors (taken from surrounding questions' answers)
 *
 * Returns the options in shuffled order and the index of the correct one.
 */
function buildOptions(
  questions: InterviewQuestion[],
  targetIdx: number,
  rng: () => number,
): { options: string[]; correctIndex: number } {
  const correct = cap(snippet(questions[targetIdx].a))

  // Collect distractors from other questions (avoid index === targetIdx)
  const distractorPool = questions
    .filter((_, i) => i !== targetIdx)
    .map((q) => cap(snippet(q.a)))
    // Remove any that are identical to the correct option
    .filter((d) => d.toLowerCase() !== correct.toLowerCase())

  // If pool is too small, generate generic distractors
  while (distractorPool.length < 3) {
    distractorPool.push(
      [
        'It is not related to React rendering.',
        'It refers to lifecycle methods only.',
        'It is a third-party library concept.',
        'It applies only in class components.',
        'It has no effect on the component tree.',
      ][distractorPool.length % 5],
    )
  }

  // Pick 3 from pool, shuffle pool first
  for (let i = distractorPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [distractorPool[i], distractorPool[j]] = [distractorPool[j], distractorPool[i]]
  }
  const distractors = distractorPool.slice(0, 3)

  const opts = [correct, ...distractors]
  // Shuffle options
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]]
  }
  const correctIndex = opts.indexOf(correct)
  return { options: opts, correctIndex }
}

/** Pick at most `n` evenly-spread indices from an array of length `len`. */
function pickIndices(len: number, n: number, rng: () => number): number[] {
  if (len <= n) return Array.from({ length: len }, (_, i) => i)
  // Shuffle indices then take first n
  const all = Array.from({ length: len }, (_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]]
  }
  return all.slice(0, n).sort((a, b) => a - b)
}

// ─── types ───────────────────────────────────────────────────────────────────

interface QuizQuestion {
  question: string
  answer: string
  options: string[]
  correctIndex: number
}

type QuestionState = 'unanswered' | 'answered-correct' | 'answered-wrong' | 'revealed'

// ─── component ───────────────────────────────────────────────────────────────

export default function LessonQuiz({
  lessonId,
  lessonTitle,
  interviewQuestions,
  xpLabel,
  onPass,
  onDismiss,
}: {
  lessonId: string
  lessonTitle: string
  interviewQuestions: InterviewQuestion[]
  xpLabel: string
  onPass: () => void
  onDismiss: () => void
}) {
  const t = useTranslate()
  const localizedQuestions = interviewQuestions.map((q) => ({ q: t(q.q), a: t(q.a) }))
  // Derive questions deterministically from lessonId so they're stable across renders
  const seed = lessonId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const rng = seededRng(seed)

  // Pick up to 3 questions
  const COUNT = Math.min(3, interviewQuestions.length)
  const indices = pickIndices(interviewQuestions.length, COUNT, seededRng(seed + 7))

  const quizQuestions: QuizQuestion[] = indices.map((qi) => {
    const { options, correctIndex } = buildOptions(localizedQuestions, qi, seededRng(seed + qi))
    return {
      question: localizedQuestions[qi].q,
      answer: localizedQuestions[qi].a,
      options: options.map(t),
      correctIndex,
    }
  })

  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [state, setState] = useState<QuestionState>('unanswered')
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)

  // Prevent background scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onDismiss])

  const q = quizQuestions[current]
  const passed = score === quizQuestions.length

  function handleOptionClick(idx: number) {
    if (state !== 'unanswered') return
    setSelected(idx)
    if (idx === q.correctIndex) {
      setState('answered-correct')
      setScore((s) => s + 1)
    } else {
      setState('answered-wrong')
    }
  }

  function handleShowAnswer() {
    setState('revealed')
  }

  function handleNext() {
    if (current + 1 < quizQuestions.length) {
      setCurrent((c) => c + 1)
      setSelected(null)
      setState('unanswered')
    } else {
      setDone(true)
    }
  }

  function handleRetry() {
    setCurrent(0)
    setSelected(null)
    setState('unanswered')
    setScore(0)
    setDone(false)
  }

  const micro = 'font-mono text-xs font-medium tracking-[.14em] uppercase'

  // ── Results screen ───────────────────────────────────────────────────────
  if (done) {
    return createPortal(
      <div
        ref={overlayRef}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
        onClick={(e) => { if (e.target === overlayRef.current) onDismiss() }}
      >
        <div className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg animate-enter overflow-y-auto border border-rule bg-paper p-5 shadow-xl sm:p-9">
          <button
            type="button"
            aria-label="Dismiss quiz"
            onClick={onDismiss}
            className="absolute right-4 top-4 grid size-8 place-items-center text-muted hover:text-vermilion"
          >
            <XIcon />
          </button>

          <p className={`${micro} text-vermilion`}>Quiz complete</p>

          {passed ? (
            <>
              <h2 className="mt-2 font-serif text-4xl tracking-[-.06em]">
                You passed! 🎉
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                You answered <strong className="text-ink">{score}/{quizQuestions.length}</strong> correctly.
                You&apos;ve earned {xpLabel} XP and the lesson is now marked complete.
              </p>
              <button
                type="button"
                onClick={onPass}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
              >
                Mark complete &amp; continue <ArrowIcon />
              </button>
            </>
          ) : (
            <>
              <h2 className="mt-2 font-serif text-4xl tracking-[-.06em]">
                Not quite yet
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                You got <strong className="text-ink">{score}/{quizQuestions.length}</strong>.
                Review the lesson and try again — you need a perfect score to mark this complete.
              </p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
                >
                  Retry quiz
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm border border-rule bg-sheet px-4 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
                >
                  Back to lesson
                </button>
              </div>
            </>
          )}
        </div>
      </div>,
      document.body,
    )
  }

  // ── Question screen ──────────────────────────────────────────────────────
  const answered = state !== 'unanswered'
  const showAnswerBtn = state === 'answered-wrong'
  const proceedBtn = state === 'answered-correct' || state === 'revealed'

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-scrim p-3 sm:px-4 sm:py-10 backdrop-blur-sm"
      onClick={(e) => { if (e.target === overlayRef.current) onDismiss() }}
    >
      <div className="relative my-auto w-full max-w-lg animate-enter border border-rule bg-paper shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-rule bg-sheet px-5 py-4">
          <div>
            <p className={`${micro} text-vermilion`}>
              Knowledge check · {current + 1}/{quizQuestions.length}
            </p>
            <p className="mt-0.5 text-sm font-bold text-ink truncate max-w-[300px]">
              {lessonTitle}
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss quiz"
            onClick={onDismiss}
            className="grid size-8 place-items-center text-muted hover:text-vermilion"
          >
            <XIcon />
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-surface-hi">
          <div
            className="h-full bg-vermilion-solid transition-[width] duration-500"
            style={{ width: `${((current) / quizQuestions.length) * 100}%` }}
          />
        </div>

        {/* Score badge */}
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="flex gap-1.5">
            {quizQuestions.map((_, i) => (
              <span
                key={i}
                className={`inline-block size-2.5 rounded-full border ${
                  i < current
                    ? 'border-positive-soft bg-positive-soft'
                    : i === current
                      ? 'border-vermilion-solid bg-vermilion-solid'
                      : 'border-rule bg-surface-hi'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] text-muted">
            {score} correct so far
          </span>
        </div>

        {/* Question */}
        <div className="px-5 pt-5 pb-2">
          <h3 className="font-serif text-xl leading-snug tracking-[-.03em] text-ink sm:text-2xl">
            {q.question}
          </h3>
        </div>

        {/* Options */}
        <ul className="space-y-2.5 px-5 pb-5 pt-3">
          {q.options.map((option, idx) => {
            const isSelected = selected === idx
            const isCorrect = idx === q.correctIndex
            let classes =
              'flex w-full cursor-pointer items-start gap-3 border p-3.5 text-left text-sm leading-relaxed transition-colors '

            if (!answered) {
              classes += 'border-rule bg-sheet hover:border-vermilion hover:text-vermilion'
            } else if (isCorrect) {
              classes += 'border-positive-soft bg-positive-soft/12 text-positive'
            } else if (isSelected) {
              classes += 'border-vermilion bg-vermilion/12 text-vermilion'
            } else {
              classes += 'border-rule bg-sheet opacity-60'
            }

            return (
              <li key={idx}>
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => handleOptionClick(idx)}
                  className={classes}
                >
                  <span className="mt-0.5 shrink-0 font-mono text-xs font-bold">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{option}</span>
                  {answered && isCorrect && (
                    <span className="ml-auto shrink-0 font-bold text-positive">✓</span>
                  )}
                  {answered && isSelected && !isCorrect && (
                    <span className="ml-auto shrink-0 font-bold text-vermilion">✗</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>

        {/* Answer reveal (shown when wrong) */}
        {state === 'revealed' && (
          <div className="mx-5 mb-5 border-l-2 border-vermilion bg-surface-mid p-4">
            <p className={`${micro} mb-1 text-vermilion`}>Correct answer</p>
            <p className="text-sm leading-relaxed text-ink">{q.answer}</p>
          </div>
        )}

        {/* Feedback */}
        {answered && state !== 'revealed' && (
          <div
            className={`mx-5 mb-5 border-l-2 p-3.5 text-sm ${
              state === 'answered-correct'
                ? 'border-positive-soft bg-positive-soft/12 text-positive'
                : 'border-vermilion bg-vermilion/12 text-vermilion'
            }`}
          >
            {state === 'answered-correct'
              ? '✓ Correct! Well done.'
              : '✗ That\'s not right. Use "Show Answer" to see the explanation.'}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5 border-t border-rule px-5 py-4">
          {showAnswerBtn && (
            <button
              type="button"
              onClick={handleShowAnswer}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-sm border border-rule bg-sheet px-4 text-sm font-bold text-ink transition-colors hover:border-vermilion hover:text-vermilion"
            >
              Show Answer
            </button>
          )}
          {proceedBtn && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-3 rounded-sm bg-vermilion-solid px-5 text-sm font-bold text-on-accent transition-colors hover:bg-deep-red"
            >
              {current + 1 < quizQuestions.length ? 'Next Question' : 'See Results'}
              <ArrowIcon />
            </button>
          )}
          {!answered && (
            <p className="flex-1 self-center text-xs text-muted">Select an option above</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// ─── inline icons ─────────────────────────────────────────────────────────────

function ArrowIcon() {
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M3 12h17m-6-6 6 6-6 6" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg aria-hidden="true" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}
