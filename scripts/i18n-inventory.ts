import ts from "typescript";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { flatLessons, stages, builds } from "../src/curriculum";
import { lessonExtensions } from "../src/curriculum/extensions";
import { fieldNotes } from "../src/curriculum/field-notes";
import { fieldNotesHi } from "../src/curriculum/field-notes-hi";
import { engineeringDecisions } from "../src/curriculum/engineering-decisions";
import { exerciseTopics } from "../src/exercises";
import { TOURS } from "../src/components/tour/tours";

const entities: Record<string, string> = {
  amp: "&", apos: "'", quot: '"', lt: "<", gt: ">", nbsp: " ",
  ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
};
const normalize = (s: string) => s.replace(/&([a-z]+);/g, (all, name: string) => entities[name] ?? all)
  .trim().replace(/\s+/g, " ");
const entries = new Set<string>();
const known: Record<string, string> = {};
function add(s: unknown, translation?: unknown) {
  if (typeof s !== "string" || !/[A-Za-z]{2}/.test(s)) return;
  const key = normalize(s);
  if (!key) return;
  entries.add(key);
  if (typeof translation === "string" && translation.trim() && normalize(translation) !== key)
    known[key] = normalize(translation);
}

const proseKeys = new Set([
  "title", "shortName", "name", "intro", "levelLabel", "summary", "description",
  "explanation", "whatItMeans", "whyItExists", "whereUsed", "overview", "internals",
  "walkthrough", "why", "bestPractices", "realWorld", "performance", "use", "avoid",
  "q", "a", "insights", "challenge", "prompt", "solution", "tradeoffs", "question",
  "answer", "advancedAnswer", "followUps", "real", "react", "takeaway", "scenario",
  "label", "desc", "keywords", "body", "tip", "subtitle", "actionHint",
  "beltName", "level", "difficulty", "readTime", "stage",
]);
const skipKeys = new Set(["code", "wrong", "right", "url", "id", "source",
  "expectedOutput", "tags", "skills", "prerequisites", "related", "term", "language",
  "color", "kanji", "beltColor"]);
function visit(value: unknown, key = "") {
  if (skipKeys.has(key) || key.endsWith("Hi") || key === "hinglish") return;
  if (typeof value === "string") {
    if (proseKeys.has(key)) add(value);
  } else if (Array.isArray(value)) {
    value.forEach((v) => visit(v, key));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) visit(v, k);
  }
}
stages.forEach((stage) => visit(stage));
builds.forEach((build) => visit(build));
exerciseTopics.forEach((topic) => {
  add(topic.title); add(topic.summary);
  topic.questions.forEach((q) => {
    add(q.title); add(q.prompt); add(q.explanation); add(q.expectedOutput); add(q.source);
  });
});
Object.values(TOURS).forEach((tour) => visit(tour));
Object.values(lessonExtensions).forEach((ext) => visit(ext));
for (const { lesson } of flatLessons) {
  const ext = lessonExtensions[lesson.id];
  if (!ext) continue;
  const hi = ext.hinglish;
  add(lesson.summary, hi.summary);
  add(lesson.quick.explanation, hi.quickExplanation);
  add(lesson.quick.whatItMeans, hi.whatItMeans);
  add(lesson.quick.whyItExists, hi.whyItExists);
  add(lesson.quick.whereUsed, hi.whereUsed);
  add(lesson.quick.example.explanation, hi.exampleNote);
  add(ext.realLife.title, ext.realLife.titleHi);
  add(ext.realLife.scenario, ext.realLife.scenarioHi);
  add(ext.realLife.takeaway, ext.realLife.takeawayHi);
  for (const card of ext.interview) {
    add(card.answer, card.answerHi);
    add(card.advancedAnswer, card.advancedAnswerHi);
  }
  const note = fieldNotes[lesson.id], noteHi = fieldNotesHi[lesson.id];
  if (note) note.forEach((s, i) => add(s, noteHi?.[i]));
  const decision = engineeringDecisions[lesson.id];
  if (decision) { add(decision[0], decision[2]); add(decision[1], decision[3]); }
}

const attrs = new Set([
  "title", "placeholder", "aria-label", "aria-description", "alt", "ariaLabel", "label",
  "description", "message", "subtitle", "body", "copyLabel", "copiedLabel",
  "copyAriaLabel", "copiedAriaLabel",
]);
function candidate(s: string) {
  const t = normalize(s);
  return t.length < 700 && !/^(?:import |export |function |const |type |interface |\/\/)/.test(t)
    && /[A-Za-z]{2}/.test(t) && !/^(?:https?:|[\w-]+\/)/.test(t)
    && !/(?:^|\s)(?:text|bg|border|hover|focus|font|flex|grid|px|py|mt|mb|gap|items|justify|rounded|w|h|size|transition|tracking|leading|animate|select|overflow)-/.test(t);
}
function templateText(node: ts.TemplateExpression): string {
  return node.head.text + node.templateSpans.map((span, i) => `{{${i}}}${span.literal.text}`).join("");
}
function scan(file: string) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function walk(node: ts.Node, inText = false) {
    if (ts.isJsxText(node)) { if (candidate(node.text)) add(node.text); return; }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source);
      if (attrs.has(name) && node.initializer) walk(node.initializer, true);
      return;
    }
    if (ts.isJsxExpression(node)) { if (node.expression) walk(node.expression, true); return; }
    if (ts.isStringLiteralLike(node) && inText) { if (candidate(node.text)) add(node.text); return; }
    if (ts.isTemplateExpression(node) && inText) {
      const text = templateText(node);
      if (candidate(text) && text.replace(/\{\{\d+\}\}/g, "").trim().length >= 8) add(text);
      return;
    }
    if (ts.isCallExpression(node) && /^set(?:Notice|Error|AvatarError|Message|Status)$/.test(node.expression.getText(source))) {
      const arg = node.arguments[0];
      if (arg && ts.isStringLiteralLike(arg) && candidate(arg.text)) add(arg.text);
      if (arg && ts.isTemplateExpression(arg)) {
        const text = templateText(arg);
        if (candidate(text)) add(text);
      }
    }
    if (ts.isCallExpression(node) && node.expression.getText(source) === "copy") {
      if (node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) add(node.arguments[0].text);
      if (node.arguments[0] && node.arguments[1] && ts.isStringLiteralLike(node.arguments[0]) && ts.isStringLiteralLike(node.arguments[1]))
        add(node.arguments[0].text, node.arguments[1].text);
    }
    if (ts.isPropertyAssignment(node) && ["label", "title", "description", "desc", "summary"].includes(node.name.getText(source).replace(/['"]/g, ""))) {
      if (ts.isStringLiteralLike(node.initializer) && candidate(node.initializer.text)) add(node.initializer.text);
    }
    ts.forEachChild(node, (child) => walk(child, inText));
  }
  walk(source);
}
function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : p.endsWith(".tsx") && !p.includes("/i18n/") ? [p] : [];
  });
}
const beforeUi = new Set(entries);
files("src").forEach(scan);
const ui = [...entries].filter((text) => !beforeUi.has(text)).sort();
const dryRunFile = "src/exercises/dryRun.ts";
const dryRunSource = ts.createSourceFile(dryRunFile, fs.readFileSync(dryRunFile, "utf8"), ts.ScriptTarget.Latest, true);
function scanDryRun(node: ts.Node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "buildDryRunPlan" && node.body) {
    function scanPlan(n: ts.Node) {
      if (ts.isStringLiteralLike(n) && candidate(n.text)) add(n.text);
      if (ts.isTemplateExpression(n)) {
        const text = templateText(n);
        if (candidate(text) && text.replace(/\{\{\d+\}\}/g, "").trim().length >= 8) add(text);
        return;
      }
      ts.forEachChild(n, scanPlan);
    }
    scanPlan(node.body);
    return;
  }
  ts.forEachChild(node, scanDryRun);
}
scanDryRun(dryRunSource);
for (const file of ["server/authRoutes.ts", "server/security.ts", "server/session.ts",
  "src/auth/api.ts", "src/auth/firebase.ts", "src/exercises/compiler.ts"]) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  function scanErrors(node: ts.Node) {
    if (ts.isNewExpression(node) && ["HttpError", "ApiError", "Error"].includes(node.expression.getText(source))) {
      for (const arg of node.arguments ?? []) if (ts.isStringLiteralLike(arg) && candidate(arg.text)) add(arg.text);
    }
    if (file.endsWith("compiler.ts") && ts.isPropertyAssignment(node)
      && ["summary", "label", "detail", "error"].includes(node.name.getText(source).replace(/['"]/g, ""))) {
      const value = node.initializer;
      if (ts.isStringLiteralLike(value) && candidate(value.text)) add(value.text);
      if (ts.isTemplateExpression(value)) {
        const text = templateText(value);
        if (candidate(text) && text.replace(/\{\{\d+\}\}/g, "").trim().length >= 8) add(text);
      }
    }
    if (file.endsWith("compiler.ts") && ts.isCallExpression(node) && node.expression.getText(source) === "errors.push") {
      const value = node.arguments[0];
      if (value && ts.isStringLiteralLike(value) && candidate(value.text)) add(value.text);
      if (value && ts.isTemplateExpression(value)) {
        const text = templateText(value);
        if (candidate(text) && text.replace(/\{\{\d+\}\}/g, "").trim().length >= 8) add(text);
      }
    }
    ts.forEachChild(node, scanErrors);
  }
  scanErrors(source);
}
const curated = JSON.parse(fs.readFileSync("scripts/i18n-curated.json", "utf8")) as Record<string, string>;
for (const [source, translation] of Object.entries(curated)) {
  add(source);
  known[normalize(source)] = translation;
}
const out = process.argv[2] ?? path.join(os.tmpdir(), "dojo-i18n-inventory.json");
fs.writeFileSync(out, JSON.stringify({ entries: [...entries].sort(), known, ui }, null, 2));
console.log(`${entries.size} strings, ${Object.keys(known).length} existing translations → ${out}`);
