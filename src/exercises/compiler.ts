import type { ExerciseQuestion } from "./types";
import { getExerciseXp } from "./xp";

export type TranspileResult = {
  ok: true;
  js: string;
  componentName: string | null;
  exportedNames: string[];
} | {
  ok: false;
  error: string;
  line?: number;
};

export type ConsoleEntry = {
  level: "log" | "warn" | "error" | "info";
  args: string[];
};

export type EvalCheck = {
  label: string;
  passed: boolean;
  detail: string;
};

export type EvaluationResult = {
  score: number;
  passed: boolean;
  xpAwarded: number;
  summary: string;
  checks: EvalCheck[];
  errors: string[];
};

/**
 * Compute 1-indexed line number for a string index.
 */
function lineAt(src: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < src.length; i++) {
    if (src.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Check balanced strings, comments, parentheses, brackets, and braces.
 * Returns a clear diagnostic with line number if unbalanced.
 */
function checkBalancedSyntax(code: string): { ok: true } | { ok: false; error: string; line: number } {
  const stack: Array<{ ch: string; idx: number }> = [];
  let i = 0;
  const len = code.length;

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    // Line comment
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && code[i] !== "\n") i++;
      continue;
    }
    // Block comment
    if (ch === "/" && next === "*") {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === "*" && code[i + 1] === "/")) i++;
      if (i >= len) {
        return { ok: false, error: "Unclosed block comment /* ... */", line: lineAt(code, start) };
      }
      i += 2;
      continue;
    }
    // Strings
    if (ch === "'" || ch === '"') {
      const quote = ch;
      const start = i;
      i++;
      while (i < len) {
        if (code[i] === "\\") {
          i += 2;
          continue;
        }
        if (code[i] === quote) break;
        if (code[i] === "\n") {
          return {
            ok: false,
            error: `Unterminated string literal (${quote})`,
            line: lineAt(code, start),
          };
        }
        i++;
      }
      if (i >= len) {
        return {
          ok: false,
          error: `Unterminated string literal (${quote})`,
          line: lineAt(code, start),
        };
      }
      i++;
      continue;
    }
    // Template literal
    if (ch === "`") {
      const start = i;
      i++;
      while (i < len) {
        if (code[i] === "\\") {
          i += 2;
          continue;
        }
        if (code[i] === "`") break;
        if (code[i] === "$" && code[i + 1] === "{") {
          i += 2;
          let depth = 1;
          while (i < len && depth > 0) {
            if (code[i] === "{") depth++;
            else if (code[i] === "}") depth--;
            else if (code[i] === "'" || code[i] === '"') {
              const q = code[i++];
              while (i < len && code[i] !== q) {
                if (code[i] === "\\") i++;
                i++;
              }
            }
            i++;
          }
          continue;
        }
        i++;
      }
      if (i >= len) {
        return { ok: false, error: "Unterminated template literal (`)", line: lineAt(code, start) };
      }
      i++;
      continue;
    }

    if (ch === "(" || ch === "{" || ch === "[") {
      stack.push({ ch, idx: i });
    } else if (ch === ")" || ch === "}" || ch === "]") {
      const expected = ch === ")" ? "(" : ch === "}" ? "{" : "[";
      const top = stack.pop();
      if (!top) {
        return {
          ok: false,
          error: `Unexpected closing "${ch}" with no matching "${expected}"`,
          line: lineAt(code, i),
        };
      }
      if (top.ch !== expected) {
        const wanted = top.ch === "(" ? ")" : top.ch === "{" ? "}" : "]";
        return {
          ok: false,
          error: `Mismatched delimiter: expected "${wanted}" to close "${top.ch}" (line ${lineAt(code, top.idx)}), found "${ch}"`,
          line: lineAt(code, i),
        };
      }
    }
    i++;
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    const wanted = unclosed.ch === "(" ? ")" : unclosed.ch === "{" ? "}" : "]";
    return {
      ok: false,
      error: `Unclosed "${unclosed.ch}" — missing "${wanted}"`,
      line: lineAt(code, unclosed.idx),
    };
  }
  return { ok: true };
}

/**
 * Skip over a balanced `<...>` generic argument/parameter list starting at `start` (where src[start] === '<').
 * Handles `=>` arrows inside generic type args like `useState<() => string>(...)`.
 * Returns index just after matching `>`, or -1 if this doesn't look like a generic type list.
 */
function findMatchingAngle(src: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      i++;
      while (i < src.length && src[i] !== q) {
        if (src[i] === "\\") i++;
        i++;
      }
      i++;
      continue;
    }
    if (ch === "=" && src[i + 1] === ">") {
      i += 2;
      continue;
    }
    if (ch === "<") depth++;
    else if (ch === ">") {
      depth--;
      if (depth === 0) return i + 1;
    } else if (ch === ";" || ch === "\n" && depth === 0) {
      return -1;
    }
    i++;
  }
  return -1;
}

/**
 * Find matching closing delimiter for `(`, `{`, or `[` at `start`.
 */
function findMatchingDelim(src: string, start: number, open: string, close: string): number {
  let depth = 0;
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      i++;
      while (i < src.length && src[i] !== q) {
        if (src[i] === "\\") i++;
        i++;
      }
      i++;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i + 1;
    }
    i++;
  }
  return -1;
}

/**
 * Split a parameter list at top-level commas (respecting nested {}, [], (), <>).
 */
function splitTopLevelCommas(params: string): string[] {
  const out: string[] = [];
  let buf = "";
  let p = 0;
  let b = 0;
  let k = 0;
  let a = 0;
  for (let i = 0; i < params.length; i++) {
    const ch = params[i];
    if (ch === "=" && params[i + 1] === ">") {
      buf += "=>";
      i++;
      continue;
    }
    if (ch === "(") p++;
    else if (ch === ")") p = Math.max(0, p - 1);
    else if (ch === "{") b++;
    else if (ch === "}") b = Math.max(0, b - 1);
    else if (ch === "[") k++;
    else if (ch === "]") k = Math.max(0, k - 1);
    else if (ch === "<") a++;
    else if (ch === ">") a = Math.max(0, a - 1);

    if (ch === "," && p === 0 && b === 0 && k === 0 && a === 0) {
      out.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) out.push(buf);
  return out;
}

/**
 * Strip TypeScript type annotation from a single parameter declaration.
 */
function cleanParam(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Find top-level `=` (default value) and top-level `:` (type annotation)
  let p = 0;
  let b = 0;
  let k = 0;
  let a = 0;
  let colonIdx = -1;
  let eqIdx = -1;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "=" && trimmed[i + 1] === ">") {
      i++;
      continue;
    }
    if (ch === "(") p++;
    else if (ch === ")") p = Math.max(0, p - 1);
    else if (ch === "{") b++;
    else if (ch === "}") b = Math.max(0, b - 1);
    else if (ch === "[") k++;
    else if (ch === "]") k = Math.max(0, k - 1);
    else if (ch === "<") a++;
    else if (ch === ">") a = Math.max(0, a - 1);
    else if (p === 0 && b === 0 && k === 0 && a === 0) {
      if (ch === ":" && colonIdx === -1) colonIdx = i;
      if (ch === "=" && eqIdx === -1) eqIdx = i;
    }
  }

  let namePart = trimmed;
  let defaultPart = "";
  if (eqIdx !== -1 && (colonIdx === -1 || eqIdx > colonIdx)) {
    defaultPart = trimmed.slice(eqIdx);
    namePart = trimmed.slice(0, eqIdx).trim();
  }
  if (colonIdx !== -1 && (eqIdx === -1 || colonIdx < eqIdx)) {
    namePart = namePart.slice(0, colonIdx).trim();
  }
  // Remove optional marker `?` at end of simple parameter name
  if (namePart.endsWith("?") && !namePart.startsWith("{") && !namePart.startsWith("[")) {
    namePart = namePart.slice(0, -1).trim();
  }
  // Strip `public`/`private`/`protected`/`readonly` class param modifiers
  namePart = namePart.replace(/^(?:public|private|protected|readonly)\s+/, "");
  return `${namePart}${defaultPart ? " " + defaultPart : ""}`;
}

/**
 * Strip TypeScript-only constructs cleanly using balanced delimiter scanning.
 */
function stripTypeScript(input: string): string {
  // 1. Remove import statements (we inject React hooks directly in sandbox)
  let code = input
    .replace(/^\s*import\s+type\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^\s*import\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^\s*export\s+type\s*\{[^}]*\};?\s*$/gm, "")
    .replace(/^\s*declare\s+(?:const|let|var|function|type|interface|global)\b[^\n;]*;?\s*$/gm, "");

  // 2. Remove `interface ... { ... }` and `type Name = ...;` using balanced scanning
  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const lineStart = i === 0 || code[i - 1] === "\n";
      if (lineStart) {
        const rest = code.slice(i);
        const intfMatch = rest.match(/^[ \t]*(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/);
        if (intfMatch) {
          const bracePos = code.indexOf("{", i + intfMatch[0].length);
          if (bracePos !== -1) {
            const end = findMatchingDelim(code, bracePos, "{", "}");
            if (end !== -1) {
              i = end;
              if (code[i] === ";") i++;
              continue;
            }
          }
        }
        const typeMatch = rest.match(/^[ \t]*(?:export\s+)?type\s+[A-Za-z_$][\w$]*(?:<[^=\n]*>)?\s*=/);
        if (typeMatch) {
          let j = i + typeMatch[0].length;
          let p = 0, b = 0, k = 0, a = 0;
          while (j < code.length) {
            const ch = code[j];
            if (ch === "=" && code[j + 1] === ">") { j += 2; continue; }
            if (ch === "(") p++;
            else if (ch === ")") p = Math.max(0, p - 1);
            else if (ch === "{") b++;
            else if (ch === "}") b = Math.max(0, b - 1);
            else if (ch === "[") k++;
            else if (ch === "]") k = Math.max(0, k - 1);
            else if (ch === "<") a++;
            else if (ch === ">") a = Math.max(0, a - 1);
            else if (ch === ";" && p === 0 && b === 0 && k === 0 && a === 0) {
              j++;
              break;
            }
            j++;
          }
          i = j;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  // 3. Strip generics on React hooks, `new Class<T>(`, `function name<T>(`, and `extends Component<...>`
  {
    let out = "";
    let i = 0;
    const genericCalls = /\b(useState|useRef|useReducer|useMemo|useCallback|useContext|createContext|forwardRef|useActionState|useOptimistic|useImperativeHandle|useDeferredValue|useSyncExternalStore|new\s+[A-Za-z_$][\w$]*|function\s+[A-Za-z_$][\w$]*)\s*$/;
    while (i < code.length) {
      if (code[i] === "<" && genericCalls.test(out)) {
        const end = findMatchingAngle(code, i);
        if (end !== -1) {
          let k = end;
          while (k < code.length && /\s/.test(code[k])) k++;
          if (code[k] === "(") {
            i = end;
            continue;
          }
        }
      }
      if (code[i] === "<" && /\bextends\s+[A-Za-z_$][\w$.]*\s*$/.test(out)) {
        const end = findMatchingAngle(code, i);
        if (end !== -1) {
          i = end;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  // 4. Strip `as const`, `as Type`, `readonly`, `satisfies`
  code = code.replace(/\s+as\s+const\b/g, "");
  code = code.replace(/\s+as\s+(?:readonly\s+)?(?:unknown|any|never|string|number|boolean|object|[A-Za-z_$][\w$.]*)(?:<[^;\n()]*>)?(?:\[\])*/g, "");
  code = code.replace(/\breadonly\s+/g, "");

  // 5. Clean function declarations: `function Name(params): ReturnType {`
  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const rest = code.slice(i);
      const fnMatch = rest.match(/^(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+[A-Za-z_$][\w$]*\s*\(/);
      if (fnMatch && (i === 0 || !/[A-Za-z0-9_$]/.test(code[i - 1]))) {
        const parenStart = i + fnMatch[0].length - 1;
        const parenEnd = findMatchingDelim(code, parenStart, "(", ")");
        if (parenEnd !== -1) {
          const rawParams = code.slice(parenStart + 1, parenEnd - 1);
          const cleaned = splitTopLevelCommas(rawParams).map(cleanParam).join(", ");
          // Check for optional `: ReturnType` before `{`
          let after = parenEnd;
          while (after < code.length && /\s/.test(code[after])) after++;
          if (code[after] === ":") {
            let j = after + 1;
            let p = 0, b = 0, k = 0, a = 0;
            while (j < code.length) {
              const ch = code[j];
              if (ch === "=" && code[j + 1] === ">") { j += 2; continue; }
              if (ch === "(") p++;
              else if (ch === ")") p = Math.max(0, p - 1);
              else if (ch === "[") k++;
              else if (ch === "]") k = Math.max(0, k - 1);
              else if (ch === "<") a++;
              else if (ch === ">") a = Math.max(0, a - 1);
              else if (ch === "{") {
                // Distinguish return type object literal from function body `{`
                if (b === 0 && p === 0 && k === 0 && a === 0) {
                  // Peek ahead to see if it looks like `{ ... } {`
                  const closeB = findMatchingDelim(code, j, "{", "}");
                  if (closeB !== -1) {
                    let afterB = closeB;
                    while (afterB < code.length && /\s/.test(code[afterB])) afterB++;
                    if (code[afterB] === "{") {
                      j = afterB;
                      break;
                    }
                  }
                  break;
                }
                b++;
              } else if (ch === "}") {
                b = Math.max(0, b - 1);
              }
              j++;
            }
            after = j;
          }
          const prefix = fnMatch[0].replace(/^export\s+(?:default\s+)?/, "");
          out += `${prefix}${cleaned}) `;
          i = after;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  // 6. Clean arrow function params with type annotations: `(a: Foo, b: Bar): Baz =>`
  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      if (code[i] === "(") {
        const parenEnd = findMatchingDelim(code, i, "(", ")");
        if (parenEnd !== -1) {
          let after = parenEnd;
          while (after < code.length && /\s/.test(code[after])) after++;
          let hasArrow = code[after] === "=" && code[after + 1] === ">";
          let skipEnd = after;
          if (!hasArrow && code[after] === ":") {
            let j = after + 1;
            let p = 0, b = 0, k = 0, a = 0;
            while (j < code.length && j - after < 160) {
              const ch = code[j];
              if (ch === "=" && code[j + 1] === ">" && p === 0 && b === 0 && k === 0 && a === 0) {
                hasArrow = true;
                skipEnd = j;
                break;
              }
              if (ch === "(") p++;
              else if (ch === ")") p = Math.max(0, p - 1);
              else if (ch === "{") b++;
              else if (ch === "}") b = Math.max(0, b - 1);
              else if (ch === "[") k++;
              else if (ch === "]") k = Math.max(0, k - 1);
              else if (ch === "<") a++;
              else if (ch === ">") a = Math.max(0, a - 1);
              else if (ch === ";") break;
              j++;
            }
          }
          if (hasArrow) {
            const rawParams = code.slice(i + 1, parenEnd - 1);
            if (rawParams.includes(":")) {
              const cleaned = splitTopLevelCommas(rawParams).map(cleanParam).join(", ");
              out += `(${cleaned}) `;
              i = skipEnd;
              continue;
            }
          }
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  // 7. Strip simple variable type annotations: `let x: Foo | null = ...` and `const fn: (a: number) => void = ...`
  code = code.replace(
    /\b(let|const|var)\s+([A-Za-z_$][\w$]*)\s*:\s*(?:=>|[^=;\n])+(?==(?!=|>))/g,
    "$1 $2 ",
  );

  // 8. Remove remaining `export default` and `export ` keywords & non-null assertions
  code = code.replace(/\bexport\s+default\s+/g, "");
  code = code.replace(/\bexport\s+(?=(?:async\s+)?function|const|let|var|class)/g, "");
  code = code.replace(/([A-Za-z0-9_$\])])!(?=[.[\](;,)\s])/g, "$1");

  return code;
}

/**
 * Lightweight JSX -> React.createElement transpiler.
 * Supports fragments <>...</>, self-closing <Tag />, nested tags, spread {...props}, and expressions {...}.
 */
function transformJSX(source: string): string {
  const len = source.length;
  let pos = 0;

  function peek(offset = 0) {
    return source[pos + offset] ?? "";
  }

  function skipWs() {
    while (pos < len && /\s/.test(source[pos])) pos++;
  }

  function readIdent(): string {
    const start = pos;
    while (pos < len && /[A-Za-z0-9_$.:-]/.test(source[pos])) pos++;
    return source.slice(start, pos);
  }

  function readQuoted(quote: string): string {
    const start = pos++;
    while (pos < len) {
      if (source[pos] === "\\") {
        pos += 2;
        continue;
      }
      if (source[pos] === quote) {
        pos++;
        break;
      }
      pos++;
    }
    return source.slice(start, pos);
  }

  function readBracedExpr(): string {
    // Assumes source[pos] === '{'
    pos++;
    let result = "";
    let depth = 1;
    while (pos < len && depth > 0) {
      const ch = source[pos];
      if (ch === "'" || ch === '"') {
        result += readQuoted(ch);
        continue;
      }
      if (ch === "`") {
        result += readTemplate();
        continue;
      }
      if (ch === "/" && peek(1) === "/") {
        const start = pos;
        while (pos < len && source[pos] !== "\n") pos++;
        result += source.slice(start, pos);
        continue;
      }
      if (ch === "/" && peek(1) === "*") {
        const start = pos;
        pos += 2;
        while (pos < len && !(source[pos] === "*" && source[pos + 1] === "/")) pos++;
        pos += 2;
        result += source.slice(start, pos);
        continue;
      }
      if (ch === "<" && looksLikeJsxStart(result)) {
        result += parseJsxElement();
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          pos++;
          break;
        }
      }
      result += ch;
      pos++;
    }
    return result;
  }

  function readTemplate(): string {
    let out = "`";
    pos++;
    while (pos < len) {
      const ch = source[pos];
      if (ch === "\\") {
        out += source.slice(pos, pos + 2);
        pos += 2;
        continue;
      }
      if (ch === "`") {
        out += "`";
        pos++;
        break;
      }
      if (ch === "$" && peek(1) === "{") {
        out += "${";
        pos += 2;
        let depth = 1;
        while (pos < len && depth > 0) {
          const c = source[pos];
          if (c === "'" || c === '"') {
            out += readQuoted(c);
            continue;
          }
          if (c === "{") depth++;
          else if (c === "}") {
            depth--;
            if (depth === 0) {
              out += "}";
              pos++;
              break;
            }
          }
          out += c;
          pos++;
        }
        continue;
      }
      out += ch;
      pos++;
    }
    return out;
  }

  function looksLikeJsxStart(preceding: string): boolean {
    if (source[pos] !== "<") return false;
    const next = source[pos + 1] ?? "";
    // Fragment <>
    const isFrag = next === ">";
    const isTag = /[A-Za-z]/.test(next);
    if (!isFrag && !isTag) return false;

    const trimmed = preceding.trimEnd();
    if (!trimmed) return true;
    const lastChar = trimmed[trimmed.length - 1];
    // After an identifier, number, ), ], }, or string, `<` is probably a comparison operator (unless keyword like return/else/case/yield/await)
    if (/[A-Za-z0-9_$)\]"']/.test(lastChar)) {
      const wordMatch = trimmed.match(/([A-Za-z_$][\w$]*)$/);
      if (wordMatch) {
        const kw = wordMatch[1];
        if (["return", "yield", "await", "case", "throw", "default", "else", "in", "of"].includes(kw)) {
          return true;
        }
      }
      return false;
    }
    return true;
  }

  function parseJsxElement(): string {
    // Expect '<'
    pos++;
    let tagName = "";
    let isFragment = false;

    if (source[pos] === ">") {
      isFragment = true;
      pos++;
      tagName = "React.Fragment";
    } else {
      tagName = readIdent();
    }

    const propParts: string[] = [];
    const spreads: string[] = [];

    if (!isFragment) {
      while (pos < len) {
        skipWs();
        if (source[pos] === "/" && peek(1) === ">") {
          pos += 2;
          const propsArg = buildProps(propParts, spreads);
          return `React.createElement(${formatTag(tagName)}, ${propsArg})`;
        }
        if (source[pos] === ">") {
          pos++;
          break;
        }
        if (source[pos] === "{") {
          const expr = readBracedExpr().trim();
          if (expr.startsWith("...")) {
            spreads.push(expr.slice(3).trim());
          }
          continue;
        }
        const attrName = readIdent();
        if (!attrName) {
          pos++;
          continue;
        }
        skipWs();
        if (source[pos] === "=") {
          pos++;
          skipWs();
          if (source[pos] === '"' || source[pos] === "'") {
            const val = readQuoted(source[pos]);
            propParts.push(`${JSON.stringify(attrName)}: ${val}`);
          } else if (source[pos] === "{") {
            const expr = readBracedExpr().trim();
            propParts.push(`${JSON.stringify(attrName)}: (${expr})`);
          }
        } else {
          propParts.push(`${JSON.stringify(attrName)}: true`);
        }
      }
    }

    const children: string[] = [];
    let textBuf = "";

    const flushText = () => {
      if (!textBuf) return;
      const collapsed = textBuf.replace(/\r?\n\s*/g, " ");
      if (collapsed.trim()) {
        children.push(JSON.stringify(collapsed.replace(/^\s+|\s+$/g, (m) => (m.includes("\n") ? "" : " "))));
      }
      textBuf = "";
    };

    while (pos < len) {
      if (source[pos] === "<" && peek(1) === "/") {
        flushText();
        // Skip closing tag `</...>`
        pos += 2;
        while (pos < len && source[pos] !== ">") pos++;
        if (source[pos] === ">") pos++;
        break;
      }
      if (source[pos] === "<" && (source[pos + 1] === ">" || /[A-Za-z]/.test(source[pos + 1] ?? ""))) {
        flushText();
        children.push(parseJsxElement());
        continue;
      }
      if (source[pos] === "{") {
        flushText();
        const expr = readBracedExpr().trim();
        // Ignore JSX comments {/* ... */}
        if (expr && !/^\s*\/\*[\s\S]*\*\/\s*$/.test(expr)) {
          children.push(expr);
        }
        continue;
      }
      textBuf += source[pos];
      pos++;
    }

    const propsArg = buildProps(propParts, spreads);
    const args = [formatTag(tagName), propsArg, ...children];
    return `React.createElement(${args.join(", ")})`;
  }

  function formatTag(name: string): string {
    if (name === "React.Fragment") return "React.Fragment";
    if (/^[A-Z]/.test(name) || name.includes(".")) return name;
    return JSON.stringify(name);
  }

  function buildProps(parts: string[], spreads: string[]): string {
    if (parts.length === 0 && spreads.length === 0) return "null";
    if (spreads.length === 0) return `{ ${parts.join(", ")} }`;
    const segments = spreads.map((s) => s);
    if (parts.length > 0) segments.push(`{ ${parts.join(", ")} }`);
    return `Object.assign({}, ${segments.join(", ")})`;
  }

  let output = "";
  while (pos < len) {
    const ch = source[pos];
    if (ch === "'" || ch === '"') {
      output += readQuoted(ch);
      continue;
    }
    if (ch === "`") {
      output += readTemplate();
      continue;
    }
    if (ch === "/" && peek(1) === "/") {
      const start = pos;
      while (pos < len && source[pos] !== "\n") pos++;
      output += source.slice(start, pos);
      continue;
    }
    if (ch === "/" && peek(1) === "*") {
      const start = pos;
      pos += 2;
      while (pos < len && !(source[pos] === "*" && source[pos + 1] === "/")) pos++;
      pos += 2;
      output += source.slice(start, pos);
      continue;
    }
    if (ch === "<" && looksLikeJsxStart(output)) {
      output += parseJsxElement();
      continue;
    }
    output += ch;
    pos++;
  }
  return output;
}

/**
 * Transpile user TSX/JSX code into runnable ES/JS inside the sandboxed iframe.
 */
export function transpileCode(rawCode: string): TranspileResult {
  const balance = checkBalancedSyntax(rawCode);
  if (!balance.ok) {
    return { ok: false, error: balance.error, line: balance.line };
  }

  const exportedNames: string[] = [];
  let componentName: string | null = null;

  // Detect default exported function/component name
  const defaultFn = rawCode.match(/export\s+default\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/);
  if (defaultFn) componentName = defaultFn[1];

  // Collect exported names
  for (const m of rawCode.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) {
    exportedNames.push(m[1]);
  }

  // Fallback component detection: App, or first capitalized function component
  if (!componentName) {
    if (/\bfunction\s+App\s*\(/.test(rawCode) || /\bconst\s+App\s*=/.test(rawCode)) {
      componentName = "App";
    } else {
      const caps = [...rawCode.matchAll(/\bfunction\s+([A-Z][A-Za-z0-9_]*)\s*[<(]/g)].map((m) => m[1]);
      const usageLike = caps.find((n) => !n.endsWith("Error")) ?? caps[0] ?? null;
      componentName = usageLike;
    }
  }

  try {
    const stripped = stripTypeScript(rawCode);
    const js = transformJSX(stripped);

    // Quick syntax validation via Function constructor (does NOT execute!)
    try {
      // eslint-disable-next-line no-new-func
      new Function(
        "React",
        "Component",
        "useState",
        "useEffect",
        "useReducer",
        "useRef",
        "useMemo",
        "useCallback",
        "useContext",
        "useLayoutEffect",
        "useImperativeHandle",
        "useId",
        "useTransition",
        "useDeferredValue",
        "useSyncExternalStore",
        "useOptimistic",
        "useActionState",
        "useFormStatus",
        "createContext",
        "createPortal",
        "memo",
        "forwardRef",
        "Fragment",
        "Suspense",
        "StrictMode",
        "startTransition",
        "flushSync",
        "createRoot",
        js,
      );
    } catch (syntaxErr) {
      const msg = syntaxErr instanceof Error ? syntaxErr.message : String(syntaxErr);
      return { ok: false, error: `Syntax error: ${msg}` };
    }

    return { ok: true, js, componentName, exportedNames };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to compile code.",
    };
  }
}

/**
 * Build a self-contained HTML srcdoc for a sandboxed iframe (`sandbox="allow-scripts"`).
 * Runs user code with a lightweight React 19 hooks runtime, real DOM rendering,
 * event handling, console capture, and error reporting.
 */
export function buildSandboxSrcDoc(js: string, componentName: string | null, dark: boolean, runId: number): string {
  const safeJs = JSON.stringify(js);
  const safeComponent = JSON.stringify(componentName);

  const bg = dark ? "#161513" : "#fdf8ee";
  const fg = dark ? "#ede7dc" : "#232823";
  const muted = dark ? "#a6a094" : "#56554b";
  const border = dark ? "#38352e" : "#d2c5af";
  const surface = dark ? "#201f1c" : "#efe6d5";
  const accent = dark ? "#e06854" : "#a03224";

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    background: ${bg};
    color: ${fg};
    font-size: 14px;
    line-height: 1.5;
  }
  button {
    font: inherit;
    padding: 6px 12px;
    margin: 2px 6px 2px 0;
    border: 1px solid ${border};
    background: ${surface};
    color: ${fg};
    border-radius: 4px;
    cursor: pointer;
  }
  button:hover { border-color: ${accent}; color: ${accent}; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  input, select, textarea {
    font: inherit;
    padding: 6px 10px;
    margin: 2px 6px 2px 0;
    border: 1px solid ${border};
    background: ${surface};
    color: ${fg};
    border-radius: 4px;
  }
  .empty { color: ${muted}; font-size: 13px; font-style: italic; }
</style>
</head>
<body>
<div id="root"></div>
<script>
(function () {
  var RUN_ID = ${runId};
  function send(type, payload) {
    try {
      parent.postMessage(Object.assign({ source: "dojo-sandbox", runId: RUN_ID, type: type }, payload), "*");
    } catch (e) {}
  }

  function formatArg(val) {
    if (val === undefined) return "undefined";
    if (val === null) return "null";
    if (typeof val === "string") return val;
    if (typeof val === "number" || typeof val === "boolean" || typeof val === "symbol") return String(val);
    if (typeof val === "function") return "[Function " + (val.name || "anonymous") + "]";
    try { return JSON.stringify(val); } catch (e) { return String(val); }
  }

  ["log", "warn", "error", "info"].forEach(function (level) {
    var orig = console[level];
    console[level] = function () {
      var args = Array.prototype.slice.call(arguments).map(formatArg);
      send("console", { level: level, args: args });
      if (orig) try { orig.apply(console, arguments); } catch (e) {}
    };
  });

  window.addEventListener("error", function (event) {
    send("runtime-error", { message: event.message || "Uncaught runtime error" });
  });
  window.addEventListener("unhandledrejection", function (event) {
    var msg = event.reason && event.reason.message ? event.reason.message : String(event.reason);
    send("runtime-error", { message: "Unhandled promise rejection: " + msg });
  });

  // Minimal React 19 compatible runtime for sandboxed live previews
  var Fragment = Symbol("Fragment");
  var StrictMode = Symbol("StrictMode");
  var Suspense = Symbol("Suspense");

  var hooks = [];
  var hookIdx = 0;
  var pendingEffects = [];
  var cleanups = [];
  var renderFn = null;
  var rootContainer = document.getElementById("root");
  var rerenderQueued = false;
  var idCounter = 0;
  var contextStore = new Map();

  function depsChanged(prev, next) {
    if (!prev || !next) return true;
    if (prev.length !== next.length) return true;
    for (var i = 0; i < prev.length; i++) {
      if (!Object.is(prev[i], next[i])) return true;
    }
    return false;
  }

  function scheduleRender() {
    if (rerenderQueued || !renderFn) return;
    rerenderQueued = true;
    Promise.resolve().then(function () {
      rerenderQueued = false;
      doRender();
    });
  }

  function useState(initial) {
    var i = hookIdx++;
    if (!(i in hooks)) {
      hooks[i] = { value: typeof initial === "function" ? initial() : initial };
    }
    var cell = hooks[i];
    var setState = function (next) {
      var nextVal = typeof next === "function" ? next(cell.value) : next;
      if (Object.is(nextVal, cell.value)) return;
      cell.value = nextVal;
      scheduleRender();
    };
    return [cell.value, setState];
  }

  function useReducer(reducer, initialArg, init) {
    var i = hookIdx++;
    if (!(i in hooks)) {
      hooks[i] = { value: init ? init(initialArg) : initialArg };
    }
    var cell = hooks[i];
    var dispatch = function (action) {
      var nextVal = reducer(cell.value, action);
      if (Object.is(nextVal, cell.value)) return;
      cell.value = nextVal;
      scheduleRender();
    };
    return [cell.value, dispatch];
  }

  function useRef(initial) {
    var i = hookIdx++;
    if (!(i in hooks)) hooks[i] = { current: initial };
    return hooks[i];
  }

  function useMemo(factory, deps) {
    var i = hookIdx++;
    var entry = hooks[i];
    if (!entry || depsChanged(entry.deps, deps)) {
      entry = { value: factory(), deps: deps };
      hooks[i] = entry;
    }
    return entry.value;
  }

  function useCallback(fn, deps) {
    return useMemo(function () { return fn; }, deps);
  }

  function useEffect(cb, deps) {
    var i = hookIdx++;
    var entry = hooks[i];
    if (!entry || depsChanged(entry.deps, deps)) {
      hooks[i] = { deps: deps, cleanup: entry && entry.cleanup };
      pendingEffects.push({ idx: i, cb: cb });
    }
  }

  var useLayoutEffect = useEffect;

  function useId() {
    var i = hookIdx++;
    if (!(i in hooks)) hooks[i] = ":r" + (idCounter++) + ":";
    return hooks[i];
  }

  function useTransition() {
    return [false, function (fn) { if (typeof fn === "function") fn(); }];
  }

  function useDeferredValue(v) { return v; }
  function useSyncExternalStore(subscribe, getSnapshot) { return getSnapshot(); }
  function useOptimistic(state) { return [state, function () {}]; }
  function useActionState(action, initState) { return [initState, action, false]; }
  function useFormStatus() { return { pending: false, data: null, method: null, action: null }; }

  function createContext(defaultValue) {
    var id = Symbol("ctx");
    var ctx = { _id: id, _default: defaultValue, Provider: null };
    ctx.Provider = function (props) {
      contextStore.set(id, props.value);
      return props.children;
    };
    return ctx;
  }

  function useContext(ctx) {
    if (ctx && contextStore.has(ctx._id)) return contextStore.get(ctx._id);
    return ctx ? ctx._default : undefined;
  }

  function createPortal(children) { return children; }
  function memo(c) { return c; }
  function forwardRef(fn) { return function (props) { return fn(props, props && props.ref); }; }
  function startTransition(fn) { if (typeof fn === "function") fn(); }
  function flushSync(fn) { if (typeof fn === "function") fn(); doRender(); }

  function createElement(type, props) {
    var children = [];
    for (var i = 2; i < arguments.length; i++) {
      children.push(arguments[i]);
    }
    return { $$typeof: "dojo-el", type: type, props: Object.assign({}, props || {}, { children: children.length <= 1 ? children[0] : children }) };
  }

  function renderNode(node) {
    if (node === null || node === undefined || typeof node === "boolean") return null;
    if (typeof node === "string" || typeof node === "number") return document.createTextNode(String(node));
    if (Array.isArray(node)) {
      var frag = document.createDocumentFragment();
      node.forEach(function (child) {
        var dom = renderNode(child);
        if (dom) frag.appendChild(dom);
      });
      return frag;
    }
    if (node && node.$$typeof === "dojo-el") {
      var type = node.type;
      var props = node.props || {};
      if (type === Fragment || type === StrictMode || type === Suspense) {
        return renderNode(props.children);
      }
      if (typeof type === "function") {
        return renderNode(type(props));
      }
      if (typeof type === "string") {
        var el = document.createElement(type);
        Object.keys(props).forEach(function (key) {
          var val = props[key];
          if (key === "children" || key === "key") return;
          if (key === "ref") {
            if (typeof val === "function") {
              var ret = val(el);
              if (typeof ret === "function") cleanups.push(ret);
            } else if (val && typeof val === "object") {
              val.current = el;
            }
            return;
          }
          if (key === "className") {
            el.className = val || "";
            return;
          }
          if (key === "style" && val && typeof val === "object") {
            Object.assign(el.style, val);
            return;
          }
          if (key.startsWith("on") && typeof val === "function") {
            var evt = key.slice(2).toLowerCase();
            if (evt === "change" && (type === "input" || type === "textarea")) {
              el.addEventListener("input", val);
            } else {
              el.addEventListener(evt, val);
            }
            return;
          }
          if (key === "disabled" || key === "checked" || key === "readOnly" || key === "required") {
            el[key] = Boolean(val);
            return;
          }
          if (key === "value" && (type === "input" || type === "textarea" || type === "select")) {
            el.value = val == null ? "" : String(val);
            return;
          }
          if (val !== false && val != null) {
            el.setAttribute(key, String(val));
          }
        });
        var childDom = renderNode(props.children);
        if (childDom) el.appendChild(childDom);
        return el;
      }
    }
    return document.createTextNode(String(node));
  }

  function doRender() {
    if (!renderFn) return;
    hookIdx = 0;
    pendingEffects = [];
    try {
      var tree = renderFn();
      var dom = renderNode(tree);
      rootContainer.innerHTML = "";
      if (dom) rootContainer.appendChild(dom);
      pendingEffects.forEach(function (eff) {
        var entry = hooks[eff.idx];
        if (entry && typeof entry.cleanup === "function") {
          try { entry.cleanup(); } catch (e) {}
        }
        try {
          var nextCleanup = eff.cb();
          if (entry) entry.cleanup = nextCleanup;
        } catch (e) {
          send("runtime-error", { message: e && e.message ? e.message : String(e) });
        }
      });
    } catch (e) {
      send("runtime-error", { message: e && e.message ? e.message : String(e) });
    }
  }

  function createRoot(container) {
    return {
      render: function (element) {
        rootContainer = container || rootContainer;
        renderFn = function () { return element; };
        doRender();
      }
    };
  }

  function useImperativeHandle(ref, create) {
    var val = typeof create === "function" ? create() : undefined;
    if (ref && typeof ref === "object") ref.current = val;
    else if (typeof ref === "function") ref(val);
  }
  function Component(props) { this.props = props || {}; this.state = {}; }
  Component.prototype.setState = function (partial) {
    var next = typeof partial === "function" ? partial(this.state, this.props) : partial;
    this.state = Object.assign({}, this.state, next);
    scheduleRender();
  };

  var React = {
    Component: Component,
    createElement: createElement,
    Fragment: Fragment,
    StrictMode: StrictMode,
    Suspense: Suspense,
    memo: memo,
    forwardRef: forwardRef,
    createContext: createContext,
    useState: useState,
    useEffect: useEffect,
    useLayoutEffect: useLayoutEffect,
    useImperativeHandle: useImperativeHandle,
    useReducer: useReducer,
    useRef: useRef,
    useMemo: useMemo,
    useCallback: useCallback,
    useContext: useContext,
    useId: useId,
    useTransition: useTransition,
    useDeferredValue: useDeferredValue,
    useSyncExternalStore: useSyncExternalStore,
    useOptimistic: useOptimistic,
    useActionState: useActionState,
    startTransition: startTransition,
  };

  try {
    var code = ${safeJs};
    var compName = ${safeComponent};
    var wrapper = new Function(
      "React","Component","useState","useEffect","useReducer","useRef","useMemo","useCallback","useContext","useLayoutEffect","useImperativeHandle","useId","useTransition","useDeferredValue","useSyncExternalStore","useOptimistic","useActionState","useFormStatus","createContext","createPortal","memo","forwardRef","Fragment","Suspense","StrictMode","startTransition","flushSync","createRoot",
      code + "\\ntry { return typeof " + (compName || "undefined") + " === 'function' ? " + (compName || "null") + " : null; } catch (e) { return null; }"
    );
    var Comp = wrapper(
      React, Component, useState, useEffect, useReducer, useRef, useMemo, useCallback, useContext, useLayoutEffect, useImperativeHandle, useId, useTransition, useDeferredValue, useSyncExternalStore, useOptimistic, useActionState, useFormStatus, createContext, createPortal, memo, forwardRef, Fragment, Suspense, StrictMode, startTransition, flushSync, createRoot
    );

    if (typeof Comp === "function") {
      renderFn = function () { return createElement(Comp, null); };
      doRender();
    } else {
      rootContainer.innerHTML = '<p class="empty">Code executed cleanly. Check the Console tab for logs or define a component to preview UI.</p>';
    }
    send("run-complete", { rendered: typeof Comp === "function" });
  } catch (err) {
    send("runtime-error", { message: err && err.message ? err.message : String(err) });
  }
})();
</script>
</body>
</html>`;
}

// ─── Submission Evaluator & Scorer ──────────────────────────────────────────

function normalizeCode(src: string): string {
  return src
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeSignificant(src: string): Set<string> {
  const cleaned = src
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const tokens = cleaned.match(/[A-Za-z_$][\w$]*|\d+|=>|===|!==|==|!=|\+\+|--|\?\?|\?\./g) ?? [];
  const stop = new Set(["const", "let", "var", "return", "function", "import", "from", "export", "default", "type", "interface"]);
  return new Set(tokens.filter((t) => !stop.has(t)));
}

function extractLineTokens(src: string): string[] {
  return src
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 2 && !/^import\s/.test(l) && !/^type\s/.test(l) && !/^interface\s/.test(l));
}

function extractKeywords(text: string): string[] {
  const stop = new Set([
    "the", "and", "for", "with", "that", "this", "from", "then", "into", "when", "does", "what",
    "mode", "logs", "log", "output", "click", "clicking", "only", "will", "not", "are", "but",
    "instead", "after", "next", "render", "renders", "initial", "first", "second", "twice", "once",
  ]);
  const words = text
    .toLowerCase()
    .replace(/[`'".,:;!?()[\]{}]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w));
  return [...new Set(words)];
}

export function evaluateSubmission({
  topicId,
  question,
  userCode,
  predictedOutput,
  compileResult,
  runtimeErrors,
}: {
  topicId: string;
  question: ExerciseQuestion;
  userCode: string;
  predictedOutput: string;
  compileResult: TranspileResult;
  runtimeErrors: string[];
}): EvaluationResult {
  const maxXp = getExerciseXp(question.difficulty);
  const checks: EvalCheck[] = [];
  const errors: string[] = [];

  // ── Branch 1: Guess the Output ─────────────────────────────────────────
  if (topicId === "exercise-output") {
    const guess = predictedOutput.trim();
    if (!guess) {
      return {
        score: 0,
        passed: false,
        xpAwarded: 0,
        summary: "Write your predicted output before submitting.",
        checks: [
          {
            label: "Prediction provided",
            passed: false,
            detail: "Your predicted output box is empty. Trace the snippet and type what logs/renders.",
          },
        ],
        errors: ["Missing prediction: enter the expected console logs or rendered UI."],
      };
    }

    const expectedKeywords = extractKeywords(question.expectedOutput);
    const guessLower = guess.toLowerCase();
    const matched = expectedKeywords.filter((kw) => guessLower.includes(kw));
    const missing = expectedKeywords.filter((kw) => !guessLower.includes(kw));

    // Check explicit numeric/literal mentions (like 0, 1, NaN, -0, undefined, null, TypeError)
    const specialTokens = (
      question.expectedOutput.match(
        /\b(?:NaN|undefined|null|true|false|TypeError|ReferenceError|string|function|object|nothing|bail|error|-0|\+0|\d+)\b/gi,
      ) ?? []
    ).map((t) => t.toLowerCase());
    const uniqueSpecial = [...new Set(specialTokens)];
    const matchedSpecial = uniqueSpecial.filter((t) => guessLower.includes(t));

    const kwRatio = expectedKeywords.length > 0 ? matched.length / expectedKeywords.length : 1;
    const specialRatio = uniqueSpecial.length > 0 ? matchedSpecial.length / uniqueSpecial.length : 1;

    const rawScore = Math.round((kwRatio * 0.65 + specialRatio * 0.35) * 100);
    const score = Math.min(100, Math.max(0, guess.length < 4 ? Math.min(rawScore, 20) : rawScore));

    checks.push({
      label: "Key output terms matched",
      passed: kwRatio >= 0.55,
      detail: `${matched.length}/${expectedKeywords.length} key concepts found in your prediction.`,
    });

    if (uniqueSpecial.length > 0) {
      checks.push({
        label: "Exact values / behavior noted",
        passed: specialRatio >= 0.6,
        detail: `${matchedSpecial.length}/${uniqueSpecial.length} exact markers matched (${matchedSpecial.slice(0, 6).join(", ") || "none yet"}).`,
      });
    }

    const passed = score >= 65;
    if (!passed && missing.length > 0) {
      errors.push(
        `Your trace missed important output details such as: ${missing.slice(0, 5).map((m) => `"${m}"`).join(", ")}. Try hitting Run to inspect the live Console!`,
      );
    }

    return {
      score,
      passed,
      xpAwarded: passed ? maxXp : 0,
      summary: passed
        ? `Sharp trace! You scored ${score}/100 and earned +${maxXp} XP.`
        : `Not quite yet — scored ${score}/100 (need 65+ to pass). Review the hints below or run the snippet to observe its console output.`,
      checks,
      errors,
    };
  }

  // ── Branch 2: Fix a Bug & Create a Feature ─────────────────────────────
  // 1. Compile check
  if (!compileResult.ok) {
    const lineNote = compileResult.line ? ` (line ${compileResult.line})` : "";
    return {
      score: 10,
      passed: false,
      xpAwarded: 0,
      summary: "Compilation failed — fix the syntax error and try again.",
      checks: [
        {
          label: "Syntax & TSX compilation",
          passed: false,
          detail: `${compileResult.error}${lineNote}`,
        },
      ],
      errors: [`Compile error${lineNote}: ${compileResult.error}`],
    };
  }

  checks.push({
    label: "Syntax & TSX compilation",
    passed: true,
    detail: "Transpiled cleanly with balanced syntax.",
  });

  // 2. Modified from starter code
  const normUser = normalizeCode(userCode);
  const normStarter = normalizeCode(question.code);
  const changed = normUser !== normStarter;
  checks.push({
    label: "Updated from starter code",
    passed: changed,
    detail: changed
      ? "You modified the starter snippet."
      : "Code is still identical to the buggy/starter code.",
  });

  if (!changed) {
    return {
      score: 15,
      passed: false,
      xpAwarded: 0,
      summary: "No changes detected — edit the code before submitting.",
      checks,
      errors: [
        topicId === "exercise-fix"
          ? "You submitted the unmodified buggy snippet. Identify and fix the root cause first."
          : "You submitted the unmodified starter template. Implement the required feature first.",
      ],
    };
  }

  // 3. No unimplemented stub left
  const hasStub = /throw\s+new\s+Error\(\s*["']Not implemented["']\s*\)/.test(userCode);
  if (topicId === "exercise-feature") {
    checks.push({
      label: "Removed starter stub",
      passed: !hasStub,
      detail: hasStub
        ? 'Still contains `throw new Error("Not implemented")`.'
        : "Starter placeholder removed.",
    });
    if (hasStub) {
      errors.push('Remove `throw new Error("Not implemented")` and write the actual implementation.');
    }
  }

  // 4. Runtime errors check
  const noRuntimeError = runtimeErrors.length === 0;
  checks.push({
    label: "No runtime errors",
    passed: noRuntimeError,
    detail: noRuntimeError
      ? "Executed cleanly inside the sandbox."
      : runtimeErrors[0],
  });
  if (!noRuntimeError) {
    errors.push(`Runtime error: ${runtimeErrors[0]}`);
  }

  // 5. Structural alignment against reference solution
  const solution = question.solution ?? "";
  const solLines = extractLineTokens(solution);
  const starterLines = new Set(extractLineTokens(question.code));
  const userTokens = tokenizeSignificant(userCode);
  const solTokens = tokenizeSignificant(solution);
  const starterTokens = tokenizeSignificant(question.code);

  // Critical fix lines introduced by the solution that were NOT in the starter code
  const addedSolLines = solLines.filter((l) => !starterLines.has(l));
  const addedSolTokens = [...solTokens].filter((t) => !starterTokens.has(t));

  const matchedAddedTokens = addedSolTokens.filter((t) => userTokens.has(t));
  const missingAddedTokens = addedSolTokens.filter((t) => !userTokens.has(t));

  // Buggy tokens removed in the solution that are still present in user code
  const removedBugTokens = [...starterTokens].filter((t) => !solTokens.has(t));
  const leftoverBugTokens = removedBugTokens.filter((t) => userTokens.has(t));

  const allSolOverlap =
    solTokens.size > 0
      ? [...solTokens].filter((t) => userTokens.has(t)).length / solTokens.size
      : 1;

  const addedRatio =
    addedSolTokens.length > 0
      ? matchedAddedTokens.length / addedSolTokens.length
      : allSolOverlap;

  // Check if user normalized code matches solution exactly (full 100!)
  const exactMatch = normalizeCode(userCode) === normalizeCode(solution);

  // Special check for exact changed-line matches (whitespace-agnostic)
  const normUserCompact = userCode.replace(/\s+/g, "");
  const matchedAddedLines = addedSolLines.filter((l) =>
    normUserCompact.includes(l.replace(/\s+/g, "")),
  );
  const lineRatio =
    addedSolLines.length > 0 ? matchedAddedLines.length / addedSolLines.length : allSolOverlap;

  // Detect key pattern improvements for fix-a-bug (e.g. wrapping ref callback in braces `{ ... }`, wrapping useState in `() =>`)
  let patternBonus = 0;
  if (topicId === "exercise-fix") {
    if (
      question.code.includes("ref={(el) => (") &&
      /ref=\{\s*\(el\)\s*=>\s*\{[^}]*\}\s*\}/.test(userCode)
    ) {
      patternBonus += 0.45;
    }
    if (
      /useState(?:<[^>]*>)?\(\s*\([^)]*\)\s*=>/.test(question.code) &&
      /useState(?:<[^>]*>)?\(\s*\(\)\s*=>/.test(userCode)
    ) {
      patternBonus += 0.4;
    }
  }

  let semanticScore: number;
  if (exactMatch) {
    semanticScore = 1;
  } else {
    semanticScore = Math.min(
      1,
      Math.max(addedRatio * 0.55 + allSolOverlap * 0.45, lineRatio * 0.85) + patternBonus,
    );
  }

  const bugPenalty =
    leftoverBugTokens.length > 0 && !exactMatch
      ? Math.min(0.25, leftoverBugTokens.length * 0.08)
      : 0;

  let score = 0;
  if (exactMatch && noRuntimeError && !hasStub) {
    score = 100;
  } else {
    const base = 20; // compile + changed
    const runtimePts = noRuntimeError ? 15 : 0;
    const stubPts = topicId === "exercise-feature" ? (hasStub ? 0 : 10) : 10;
    const semPts = Math.round(Math.max(0, semanticScore - bugPenalty) * 55);
    score = Math.min(98, base + runtimePts + stubPts + semPts);
    if (hasStub) score = Math.min(score, 40);
    if (!noRuntimeError) score = Math.min(score, 55);
  }

  checks.push({
    label: topicId === "exercise-fix" ? "Root cause fixed" : "Required logic & hooks",
    passed: semanticScore - bugPenalty >= 0.55 && !hasStub,
    detail: exactMatch
      ? "Matches reference fix cleanly."
      : `${Math.round(Math.min(100, semanticScore * 100))}% alignment with the expected solution pattern.`,
  });

  if (leftoverBugTokens.length > 0 && !exactMatch && score < 70) {
    errors.push(
      `Check if the original buggy pattern is still present (${leftoverBugTokens.slice(0, 4).join(", ")}).`,
    );
  }
  if (missingAddedTokens.length > 0 && score < 70 && !hasStub) {
    errors.push(
      `Missing key piece(s) expected in the solution. Hint: review your use of ${missingAddedTokens.slice(0, 4).map((t) => `"${t}"`).join(", ")}.`,
    );
  }

  const passed = score >= 70 && noRuntimeError && !hasStub && changed;

  return {
    score,
    passed,
    xpAwarded: passed ? maxXp : 0,
    summary: passed
      ? `Accepted! Score ${score}/100 · +${maxXp} XP earned.`
      : `Score ${score}/100 — need 70+ with no errors to pass. Check the diagnostics below and refine your code.`,
    checks,
    errors,
  };
}
