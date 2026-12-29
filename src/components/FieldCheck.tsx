import { fieldNotes } from "../curriculum/field-notes";
import { fieldNotesHi } from "../curriculum/field-notes-hi";
import RichText from "./RichText";
import { engineeringDecisions } from "../curriculum/engineering-decisions";

export default function FieldCheck({
  lessonId,
  hinglish,
  showDecision = false,
}: { lessonId: string; hinglish: boolean; showDecision?: boolean }) {
  const note = (hinglish ? fieldNotesHi : fieldNotes)[lessonId];
  const decision = showDecision ? engineeringDecisions[lessonId] : undefined;
  if (!note) return null;

  return (
    <aside className="field-check rounded-xl border border-rule bg-sheet p-4 sm:p-5">
      <p className="font-mono text-xs font-medium tracking-[.12em] text-muted uppercase">
        {hinglish ? "Soch ko parakho" : "Test the mental model"}
      </p>
      <p className="mt-2 max-w-3xl text-base leading-relaxed text-ink">
        <RichText text={note[0]} />
      </p>
      {decision && (
        <div className="mt-4 space-y-3 border-t border-rule pt-3 text-sm leading-relaxed text-muted">
          <div>
            <p className="mb-1 font-semibold text-ink">
              {hinglish ? "Engineering decision" : "Engineering decision"}
            </p>
            <RichText text={decision[hinglish ? 2 : 0]} />
          </div>
          <div>
            <p className="mb-1 font-semibold text-ink">
              {hinglish ? "Kis failure par dhyan dein" : "Failure to watch"}
            </p>
            <RichText text={decision[hinglish ? 3 : 1]} />
          </div>
        </div>
      )}
      <details className="mt-4 border-t border-rule pt-3">
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          {hinglish ? "Chhota experiment" : "Try a small experiment"}
        </summary>
        <p className="mt-3 text-sm leading-relaxed text-muted"><RichText text={note[1]} /></p>
        <p className="mt-3 text-sm leading-relaxed text-ink">
          <span className="font-semibold">{hinglish ? "Kya dekhna hai" : "What to observe"} · </span>
          <RichText text={note[2]} />
        </p>
      </details>
    </aside>
  );
}
