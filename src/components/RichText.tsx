import type { ReactNode } from "react";

const TECHNICAL_TERMS = [
  "React Server Components",
  "concurrent rendering",
  "controlled component",
  "dependency array",
  "event handler",
  "uncontrolled component",
  "Server Components",
  "React Context",
  "React DOM",
  "React Router",
  "useCallback",
  "useEffect",
  "useMemo",
  "useReducer",
  "useState",
  "automatic batching",
  "custom hook",
  "Error Boundary",
  "state snapshot",
  "render phase",
  "commit phase",
  "virtual DOM",
  "TypeScript",
  "JavaScript",
  "reconciliation",
  "memoization",
  "hydration",
  "Suspense",
  "Scheduler",
  "StrictMode",
  "Fiber",
  "React",
  "Redux",
  "Zustand",
  "JSX",
];
const technicalTermPattern = new RegExp(
  `\\b(?:${TECHNICAL_TERMS.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "gi",
);

/**
 * Lightweight inline formatter for lesson prose supporting:
 *   `code`   -> styled inline <code>
 *   **bold** -> <strong> (optionally styled as keyword highlight in Interview Mode)
 *   *italic* -> <em>
 * Never uses dangerouslySetInnerHTML; returns safe React nodes.
 */
export default function RichText({
  text,
  highlightKeywords = false,
  sentenceBlocks = false,
}: {
  text: string;
  highlightKeywords?: boolean;
  sentenceBlocks?: boolean;
}) {
  const sentences =
    sentenceBlocks && typeof Intl.Segmenter !== "undefined"
      ? Array.from(new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text))
          .map(({ segment }) => segment.trim())
          .filter(Boolean)
      : [text];

  return (
    <>
      {sentences.map((sentence, index) => (
        <span key={index} className={sentenceBlocks ? "reading-sentence" : undefined}>
          {renderInlineText(sentence, highlightKeywords, sentenceBlocks)}
        </span>
      ))}
    </>
  );
}

function renderInlineText(
  text: string,
  highlightKeywords: boolean,
  pencilAnnotations: boolean,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(...renderPlainText(text.slice(lastIndex, start), pencilAnnotations, lastIndex));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="richtext-inline-code pencil-underline rounded-[2px] border border-rule/70 bg-inline-code px-1.5 py-[1px] font-mono text-[0.88em] text-ink"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      const inner = token.slice(2, -2).replace(/`/g, "");
      nodes.push(
        highlightKeywords ? (
          <mark
            key={key++}
            className="richtext-keyword pencil-underline rounded-[2px] border-b border-vermilion/60 bg-vermilion/15 px-1 py-[1px] font-bold text-keyword"
          >
            {inner}
          </mark>
        ) : (
          <strong key={key++} className="richtext-keyword pencil-underline font-bold text-ink">
            {inner}
          </strong>
        ),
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
    nodes.push(...renderPlainText(text.slice(lastIndex), pencilAnnotations, lastIndex));
  }

  return nodes;
}

function renderPlainText(
  text: string,
  pencilAnnotations: boolean,
  sourceOffset: number,
): ReactNode[] {
  if (!pencilAnnotations) return [text];

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(technicalTermPattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) nodes.push(text.slice(lastIndex, start));
    nodes.push(
      <span className="pencil-underline" key={`pencil-${sourceOffset + start}`}>
        {match[0]}
      </span>,
    );
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}
