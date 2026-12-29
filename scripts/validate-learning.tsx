import React from "react";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { flatLessons, stages } from "../src/curriculum";
import { fieldNotes } from "../src/curriculum/field-notes";
import { fieldNotesHi } from "../src/curriculum/field-notes-hi";
import { engineeringDecisions } from "../src/curriculum/engineering-decisions";
import FieldCheck from "../src/components/FieldCheck";
import LessonView from "../src/components/LessonView";
import RichText, { TECHNICAL_TERMS } from "../src/components/RichText";

const ids = new Set(flatLessons.map(({ lesson }) => lesson.id));
assert.equal(ids.size, flatLessons.length, "Lesson IDs must be unique");
for (const notes of [fieldNotes, fieldNotesHi]) {
  assert.deepEqual(new Set(Object.keys(notes)), ids, "Every lesson needs a translated check");
  for (const [id, note] of Object.entries(notes)) {
    assert.equal(note.length, 3, id);
    assert(note.every((part) => part.trim().length >= 15), `Incomplete check: ${id}`);
  }
}
const advancedIds = new Set(flatLessons.filter((entry) => entry.stageIndex >= 2).map(({ lesson }) => lesson.id));
assert.deepEqual(new Set(Object.keys(engineeringDecisions)), advancedIds, "Later belts need decisions");
for (const [id, decision] of Object.entries(engineeringDecisions)) {
  assert(decision.every((part) => part.trim().length >= 20), `Incomplete decision: ${id}`);
}

for (const { lesson } of flatLessons) {
  for (const hinglish of [false, true]) {
    const html = renderToStaticMarkup(<FieldCheck lessonId={lesson.id} hinglish={hinglish} showDecision />);
    assert(html.includes("<details"), `Missing experiment disclosure: ${lesson.id}`);
    assert.equal(html.includes("Failure to watch") || html.includes("Kis failure par dhyan dein"),
      advancedIds.has(lesson.id), `Decision rendering: ${lesson.id}`);
  }
}
// Render the real lesson view in every depth and language mode.
const noop = () => {};
for (const entry of flatLessons) {
  for (const depth of ["quick", "deep", "interview"] as const) {
    for (const language of ["en", "hi"] as const) {
      const html = renderToStaticMarkup(
        <LessonView entry={entry} completed={new Set()} bookmarked={new Set()}
          depth={depth} language={language} onDepthChange={noop} onLanguageChange={noop}
          onToggleComplete={noop} onToggleBookmark={noop} onOpenLesson={noop}
          onBackToCurriculum={noop} />,
      );
      assert(html.includes(language === "hi" ? "Chhota experiment" : "Try a small experiment"),
        `Missing ${depth} check in ${language}: ${entry.lesson.id}`);
      if (depth === "deep") {
        assert(html.includes('id="reading-examples"'), `Missing examples: ${entry.lesson.id}`);
        assert(html.includes('id="reading-mistakes"'), `Missing mistakes: ${entry.lesson.id}`);
      }
    }
  }
}
const safe = renderToStaticMarkup(<RichText text={'<script>alert(1)</script> `useState`'} />);
assert(!safe.includes("<script>"), "Prose must escape HTML");
assert(safe.includes("<code"), "Inline code must render");

const css = readFileSync("src/index.css", "utf8");
function luminance(hex: string) {
  const rgb = hex.match(/[\da-f]{2}/gi)!.map((v) => parseInt(v, 16) / 255);
  const [r, g, b] = rgb.map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
function accentColors(dark: boolean) {
  const defaults = dark ? /html\.dark \{ --reading-keyword: #([\da-f]{6})/i :
    /:root \{ --reading-keyword: #([\da-f]{6})/i;
  const base = css.match(defaults)?.[1];
  assert(base, "Missing default reading accent");
  return Array.from({ length: 6 }, (_, rank) => {
    if (rank === 0) return base;
    const selector = `${dark ? "html.dark" : "html"}[data-belt="${rank}"]`;
    const line = css.split("\n").find((value) => value.startsWith(selector + " { --reading-keyword:"));
    const value = line?.match(/#([\da-f]{6})/i)?.[1];
    if (dark && !value && rank === 5 && line?.includes("var(--color-ink)")) {
      const ink = css.match(/html\.dark \{[\s\S]*?--color-ink:\s*#([\da-f]{6})/i)?.[1];
      assert(ink, "Missing dark ink");
      return ink;
    }
    assert(value, `Missing accent for ${selector}`);
    return value;
  });
}
for (const [dark, surfaces] of [[false, ["f6f0e4", "fdf8ee"]], [true, ["161513", "201f1c"]]] as const) {
  const colors = accentColors(dark);
  for (const [rank, belt] of stages.entries()) {
    for (const surface of surfaces) {
      assert(contrast(colors[rank], surface) >= 4.5, `${belt.beltName} contrast on #${surface}`);
    }
  }
}

// Count annotated terminology in the same prose that learners read.
const terms = new RegExp("\\b(?:" + [...TECHNICAL_TERMS].sort((a, b) => b.length - a.length).join("|") + ")\\b", "gi");
let occurrences = 0;
let annotations = 0;
for (const { lesson } of flatLessons) {
  const d = lesson.deep;
  const prose = [
    lesson.summary, lesson.quick.explanation, lesson.quick.whatItMeans,
    lesson.quick.whyItExists, lesson.quick.whereUsed, lesson.quick.example.explanation,
    ...d.overview, ...d.internals, ...d.examples.flatMap((e) => [e.explanation, ...(e.walkthrough ?? [])]),
    ...d.mistakes.map((m) => m.why), ...d.bestPractices, ...d.realWorld, d.performance,
    ...d.whenToUse.use, ...d.whenToUse.avoid, ...d.interviewQuestions.flatMap((q) => [q.q, q.a]),
    ...d.insights,
  ];
  for (const text of prose) {
    occurrences += Array.from(text.matchAll(terms)).length;
    const html = renderToStaticMarkup(<RichText text={text} />);
    annotations += (html.match(/class="belt-keyword/g) ?? []).length;
  }
}
const density = annotations / occurrences;
assert(density >= 0.19 && density <= 0.30, `Keyword coverage outside target: ${density}`);
console.log(`Learning checks passed for ${ids.size} lessons, ${advancedIds.size} engineering decisions, and both languages. Keyword coverage ${Math.round(density * 100)}%.`);
