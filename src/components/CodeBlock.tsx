import { useMemo, useState } from "react";
import type { ReactNode } from "react";

type Language = "tsx" | "ts" | "jsx" | "js" | "bash" | "json" | "css" | "html" | "text";

const JS_KEYWORDS = new Set([
  "import",
  "export",
  "from",
  "default",
  "function",
  "return",
  "const",
  "let",
  "var",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "try",
  "catch",
  "finally",
  "throw",
  "new",
  "typeof",
  "instanceof",
  "in",
  "of",
  "as",
  "type",
  "interface",
  "extends",
  "implements",
  "async",
  "await",
  "class",
  "static",
  "readonly",
  "keyof",
  "satisfies",
  "void",
  "true",
  "false",
  "null",
  "undefined",
]);

const BASH_KEYWORDS = new Set([
  "npm",
  "npx",
  "pnpm",
  "yarn",
  "cd",
  "mkdir",
  "git",
  "node",
  "curl",
  "export",
  "echo",
  "run",
  "install",
  "add",
  "create",
  "build",
  "dev",
  "preview",
  "test",
  "init",
]);

const IMPORTANT_REACT_APIS = new Set([
  "useState",
  "useEffect",
  "useMemo",
  "useCallback",
  "useReducer",
  "useRef",
  "useContext",
  "useId",
  "useLayoutEffect",
  "useInsertionEffect",
  "useImperativeHandle",
  "useDeferredValue",
  "useTransition",
  "useSyncExternalStore",
  "useActionState",
  "useOptimistic",
  "useFormStatus",
  "useEffectEvent",
  "use",
  "createContext",
  "createPortal",
  "flushSync",
  "startTransition",
  "forwardRef",
  "Suspense",
  "StrictMode",
  "Activity",
  "memo",
  "lazy",
  "cache",
  "cacheSignal",
]);
const IMPORTANT_MODULES = new Set(["react", "react-dom", "react-router-dom", "redux"]);

const TOKEN_COLORS: Record<string, string> = {
  comment: "text-[#8ea18a] italic",
  string: "text-[#c8d69a]",
  keyword: "text-[#e8ae7d]",
  number: "text-[#e59283]",
  tag: "text-[#9ac6be]",
  attr: "text-[#e6c989]",
  fn: "text-[#f2dfb0]",
  plain: "text-[#f5e8cb]",
};

function tokenizeLine(line: string, lang: Language, pencilAnnotations = false): ReactNode[] {
  if (lang === "text") return [line];

  if (lang === "bash") {
    const trimmed = line.trimStart();
    if (trimmed.startsWith("#")) {
      return [
        <span key="c" className={TOKEN_COLORS.comment}>
          {line}
        </span>,
      ];
    }
    const parts = line.split(/(\s+)/);
    return parts.map((part, i) => {
      if (/^\s+$/.test(part)) return part;
      if (/^['"`].*['"`]$/.test(part))
        return (
          <span key={i} className={TOKEN_COLORS.string}>
            {part}
          </span>
        );
      if (part.startsWith("-"))
        return (
          <span key={i} className={TOKEN_COLORS.tag}>
            {part}
          </span>
        );
      if (BASH_KEYWORDS.has(part))
        return (
          <span key={i} className={TOKEN_COLORS.keyword}>
            {part}
          </span>
        );
      return (
        <span key={i} className={TOKEN_COLORS.plain}>
          {part}
        </span>
      );
    });
  }

  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < line.length) {
    const rest = line.slice(i);

    // Line comment
    if (rest.startsWith("//")) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.comment}>
          {rest}
        </span>,
      );
      break;
    }

    // Block comment fragment on single line
    if (rest.startsWith("/*")) {
      const end = rest.indexOf("*/");
      const chunk = end === -1 ? rest : rest.slice(0, end + 2);
      out.push(
        <span key={key++} className={TOKEN_COLORS.comment}>
          {chunk}
        </span>,
      );
      i += chunk.length;
      continue;
    }

    // String literals
    if (rest[0] === '"' || rest[0] === "'" || rest[0] === "`") {
      const quote = rest[0];
      let j = 1;
      while (j < rest.length) {
        if (rest[j] === "\\") {
          j += 2;
          continue;
        }
        if (rest[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      const literal = rest.slice(0, j);
      const moduleName = literal.slice(1, -1).toLowerCase();
      const isReactImport =
        pencilAnnotations && /^\s*import\b/.test(line) && IMPORTANT_MODULES.has(moduleName);
      out.push(
        <span
          key={key++}
          className={`${TOKEN_COLORS.string} ${isReactImport ? "pencil-underline" : ""}`}
        >
          {literal}
        </span>,
      );
      i += j;
      continue;
    }

    // JSX / HTML tag name
    if (rest[0] === "<" && (lang === "tsx" || lang === "jsx" || lang === "html")) {
      const m = rest.match(/^<\/?([A-Za-z][A-Za-z0-9._-]*)/);
      if (m) {
        const prefixLen = rest[1] === "/" ? 2 : 1;
        out.push(
          <span key={key++} className="text-[#c7bc9f]">
            {rest.slice(0, prefixLen)}
          </span>,
        );
        out.push(
          <span
            key={key++}
            className={`${TOKEN_COLORS.tag} ${pencilAnnotations && IMPORTANT_REACT_APIS.has(m[1]) ? "pencil-underline" : ""}`}
          >
            {m[1]}
          </span>,
        );
        i += m[0].length;
        continue;
      }
    }

    // Numbers
    const num = rest.match(/^\b\d+(\.\d+)?\b/);
    if (num && (i === 0 || !/[A-Za-z0-9_$]/.test(line[i - 1]))) {
      out.push(
        <span key={key++} className={TOKEN_COLORS.number}>
          {num[0]}
        </span>,
      );
      i += num[0].length;
      continue;
    }

    // Identifiers / keywords / JSON keys / function calls
    const id = rest.match(/^[A-Za-z_$][A-Za-z0-9_$]*/);
    if (id) {
      const word = id[0];
      const after = rest.slice(word.length);
      if (lang === "json" && after.trimStart().startsWith(":")) {
        out.push(
          <span key={key++} className={TOKEN_COLORS.tag}>
            {word}
          </span>,
        );
      } else if (JS_KEYWORDS.has(word)) {
        const isImportKeyword = pencilAnnotations && ["import", "from", "export"].includes(word);
        out.push(
          <span
            key={key++}
            className={`${TOKEN_COLORS.keyword} ${isImportKeyword ? "pencil-underline" : ""}`}
          >
            {word}
          </span>,
        );
      } else if (after.startsWith("(")) {
        out.push(
          <span
            key={key++}
            className={`${TOKEN_COLORS.fn} ${pencilAnnotations && IMPORTANT_REACT_APIS.has(word) ? "pencil-underline" : ""}`}
          >
            {word}
          </span>,
        );
      } else if (
        /^[A-Z]/.test(word) &&
        (lang === "tsx" || lang === "ts" || lang === "jsx" || lang === "js")
      ) {
        out.push(
          <span
            key={key++}
            className={`${TOKEN_COLORS.attr} ${pencilAnnotations && IMPORTANT_REACT_APIS.has(word) ? "pencil-underline" : ""}`}
          >
            {word}
          </span>,
        );
      } else {
        const isImportantImport =
          pencilAnnotations && /^\s*import\b/.test(line) && IMPORTANT_REACT_APIS.has(word);
        out.push(
          <span
            key={key++}
            className={`${TOKEN_COLORS.plain} ${isImportantImport ? "pencil-underline" : ""}`}
          >
            {word}
          </span>,
        );
      }
      i += word.length;
      continue;
    }

    // Single punctuation/whitespace char
    out.push(rest[0]);
    i++;
  }

  return out;
}

export default function CodeBlock({
  code,
  language = "tsx",
  title,
  ariaLabel = "Code example",
  pencilAnnotations = false,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  copyAriaLabel = "Copy code to clipboard",
  copiedAriaLabel = "Code copied",
  allowCopy = true,
}: {
  code: string;
  language?: Language;
  title?: string;
  ariaLabel?: string;
  pencilAnnotations?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  copyAriaLabel?: string;
  copiedAriaLabel?: string;
  allowCopy?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const highlighted = useMemo(() => {
    const lines = code.replace(/\n$/, "").split("\n");
    let inBlockComment = false;
    return lines.map((line, index) => {
      if (language !== "bash" && language !== "text") {
        const trimmed = line.trimStart();
        if (inBlockComment) {
          const endIdx = line.indexOf("*/");
          if (endIdx !== -1) inBlockComment = false;
          return (
            <div key={index} className="leading-relaxed">
              <span className={TOKEN_COLORS.comment}>{line || " "}</span>
            </div>
          );
        }
        if (trimmed.startsWith("/*") && !line.includes("*/")) {
          inBlockComment = true;
          return (
            <div key={index} className="leading-relaxed">
              <span className={TOKEN_COLORS.comment}>{line}</span>
            </div>
          );
        }
      }
      return (
        <div key={index} className="leading-relaxed">
          {line.length ? tokenizeLine(line, language, pencilAnnotations) : " "}
        </div>
      );
    });
  }, [code, language, pencilAnnotations]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const area = document.createElement("textarea");
      area.value = code;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      className={`mt-4 overflow-hidden rounded-sm border border-[#3a423a] bg-[#272e27] ${allowCopy ? "" : "no-copy select-none"}`}
      onCopy={allowCopy ? undefined : (e) => e.preventDefault()}
      onCut={allowCopy ? undefined : (e) => e.preventDefault()}
      onContextMenu={allowCopy ? undefined : (e) => e.preventDefault()}
      onDragStart={allowCopy ? undefined : (e) => e.preventDefault()}
    >
      <div className="flex min-h-9 items-center justify-between gap-3 border-b border-[#3a423a] bg-[#202620] px-3.5 py-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-mono text-[11px] font-medium tracking-[.14em] uppercase text-[#c7bc9f]">
            {language}
          </span>
          {title && (
            <span className="truncate font-mono text-[11px] text-[#9eb09b]">· {title}</span>
          )}
        </div>
        {allowCopy ? (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-sm border border-[#4c564c] px-2.5 font-mono text-[11px] tracking-[.08em] uppercase text-[#f5e8cb] transition-colors hover:border-[#e8ae7d] hover:text-[#e8ae7d]"
            aria-label={copied ? copiedAriaLabel : copyAriaLabel}
          >
            {copied ? (
              <>
                <svg
                  aria-hidden="true"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12 4 4 10-10" />
                </svg>
                {copiedLabel}
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="9" width="13" height="13" rx="1.5" />
                  <path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 4 2.5h9.5A1.5 1.5 0 0 1 15 4v1" />
                </svg>
                {copyLabel}
              </>
            )}
          </button>
        ) : (
          <span className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-sm border border-[#4c564c]/60 px-2 font-mono text-[10px] tracking-[.08em] uppercase text-[#9eb09b]">
            <svg
              aria-hidden="true"
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="11" width="14" height="10" rx="1.5" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Protected
          </span>
        )}
      </div>
      <pre
        aria-label={ariaLabel}
        tabIndex={0}
        className={`overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#f5e8cb] ${allowCopy ? "" : "select-none"}`}
      >
        <code>{highlighted}</code>
      </pre>
    </div>
  );
}
