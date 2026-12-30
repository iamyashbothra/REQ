import type { ReactNode } from "react";
import { useTranslate } from "../i18n/language";

// Match longer phrases first so a concept receives one annotation.
export const TECHNICAL_TERMS = [
  "React Server Components", "useSyncExternalStore", "useImperativeHandle",
  "useInsertionEffect", "useLayoutEffect", "useDeferredValue", "useEffectEvent",
  "useActionState", "useOptimistic", "startTransition", "useTransition",
  "useCallback", "useReducer", "useContext", "useEffect", "useMemo", "useState",
  "useRef", "useId", "hydrateRoot", "createRoot", "flushSync",
  "concurrent rendering", "controlled component", "uncontrolled component",
  "dependency array", "event handler", "state snapshot", "render phase", "commit phase",
  "automatic batching", "custom hook", "Error Boundary", "Server Components",
  "React Context", "React DOM", "React Router", "virtual DOM", "external store",
  "request cancellation", "hydration mismatch", "structural sharing", "query key",
  "reconciliation", "memoization", "hydration", "Suspense", "StrictMode", "Fiber",
  "TypeScript", "JavaScript", "React", "Redux", "Zustand", "JSX", "ARIA",
];
const technicalTermPattern = new RegExp(
  `\\b(?:${[...TECHNICAL_TERMS].sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi",
);

// Choose a reproducible subset of term occurrences. Repeated terms stay readable
// without turning a dense technical paragraph into a block of accent color.
function annotateTerm(text: string, start: number) {
  let hash = 2166136261;
  const seed = `${text}:${start}`;
  for (let i = 0; i < seed.length; i++) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  }
  return (hash >>> 0) % 100 < 25;
}

/**
 * Lightweight inline formatter for lesson prose supporting:
 *   `code`   -> styled inline <code>
 *   **bold** -> <strong> (optionally styled as keyword highlight in Interview Mode)
 *   *italic* -> <em>
 * Never uses dangerouslySetInnerHTML; returns safe React nodes.
 */
export default function RichText({
  text,
  highlightKeywords = true,
  sentenceBlocks = false,
}: {
  text: string;
  highlightKeywords?: boolean;
  sentenceBlocks?: boolean;
}) {
  const t = useTranslate();
  text = t(text);
  let blocks = [text];
  if (sentenceBlocks && typeof Intl.Segmenter !== "undefined") {
    const sentences = Array.from(
      new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text),
      ({ segment }) => segment.trim(),
    ).filter(Boolean);
    blocks = [];
    let current = "";
    for (const sentence of sentences) {
      if (current && (current + " " + sentence).split(/\s+/).length > 55) {
        blocks.push(current);
        current = "";
      }
      current = current ? current + " " + sentence : sentence;
    }
    if (current) blocks.push(current);
  }

  return (
    <>
      {blocks.map((sentence, index) => (
        <span key={index} className={sentenceBlocks ? "reading-sentence" : undefined}>
          {renderInlineText(sentence, highlightKeywords)}
        </span>
      ))}
    </>
  );
}

function renderInlineText(
  text: string,
  highlightKeywords: boolean,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(...renderPlainText(text.slice(lastIndex, start), highlightKeywords, lastIndex));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className={`richtext-inline-code rounded-[2px] bg-inline-code px-1.5 py-[1px] font-mono text-[0.88em] ${highlightKeywords && TECHNICAL_TERMS.some(term => term.toLowerCase() === token.slice(1, -1).toLowerCase()) && annotateTerm(text, start) ? "belt-keyword" : "text-ink"}`}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      const inner = token.slice(2, -2).replace(/`/g, "");
      nodes.push(
        <strong key={key++} className="font-semibold text-ink">
          {renderPlainText(inner, highlightKeywords, start)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else {
      nodes.push(token);
    }
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(...renderPlainText(text.slice(lastIndex), highlightKeywords, lastIndex));
  }

  return nodes;
}

function renderPlainText(
  text: string,
  highlightKeywords: boolean,
  sourceOffset: number,
): ReactNode[] {
  if (!highlightKeywords) return [text];

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(technicalTermPattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) nodes.push(text.slice(lastIndex, start));
    nodes.push(
      annotateTerm(text, start) ? (
        <span className="belt-keyword" key={`term-${sourceOffset + start}`}>{match[0]}</span>
      ) : match[0],
    );
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}
