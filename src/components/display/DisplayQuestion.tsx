"use client";

import { AudioVisual } from "@/components/common/AudioVisual";
import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import { DisplayRapBattle } from "@/components/display/DisplayRapBattle";
import {
  getCurrentTeam,
  getPublicQuestion,
  getPublicRapBattle,
  type PublicQuestionView,
} from "@/lib/selectors";
import type { GameState } from "@/lib/types";
import { useImageAvailable } from "@/lib/useImageAvailable";
import { cn } from "@/lib/util";

/* ============================================================
   Projekce otázky. Renderuje POUZE veřejný view model —
   odpověď se do DOMu dostane až po REVEAL.
   Speciální challenge (Rap Battle) má vlastní obrazovku.
   ============================================================ */

export function DisplayQuestion({ state }: { state: GameState }) {
  const battle = getPublicRapBattle(state);
  const q = getPublicQuestion(state);
  const team = getCurrentTeam(state);
  if (battle) return <DisplayRapBattle battle={battle} />;
  if (!q) return null;

  return (
    <div className="flex h-full flex-col p-8">
      <header className="flex items-start gap-6">
        <div className="animate-slide-up">
          <div
            className="font-display text-[clamp(1.4rem,3.6vh,2.6rem)] tracking-wide"
            style={{ color: q.categoryColor }}
          >
            {q.categoryLabel}
          </div>
          <div
            className="font-display text-[clamp(2.2rem,6vh,4.2rem)] leading-none text-accent"
            style={{ textShadow: "0 0 30px rgba(245,181,63,0.4)" }}
          >
            {q.points}
          </div>
        </div>

        {team && (
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2">
            <span className="size-2.5 rounded-full" style={{ background: team.color }} />
            <span className="max-w-[26vw] truncate text-[clamp(0.9rem,2vh,1.3rem)] font-bold">
              {team.name}
            </span>
          </div>
        )}

        <div className="ml-auto">
          <TimerView timer={q.timer} size="xl" />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 text-center">
        {q.revealed ? (
          <AnswerReveal question={q} />
        ) : (
          <>
            <p
              className="max-w-6xl text-balance font-semibold leading-snug animate-slide-up"
              style={{ fontSize: "clamp(1.6rem, 4.6vh, 3.4rem)" }}
            >
              {q.prompt}
            </p>

            {q.imageSrc && (
              <SmartImage
                src={q.imageSrc}
                alt="Obrázek otázky"
                className="max-h-[44vh] max-w-[70vw] rounded-2xl border border-line object-contain animate-pop-in"
              />
            )}

            {q.type === "audio" && q.audio && <AudioVisual audio={q.audio} size="lg" />}

            {q.instructions && q.instructions.length > 0 && (
              <ol className="mx-auto grid max-w-5xl gap-x-10 gap-y-2 text-left sm:grid-cols-2">
                {q.instructions.map((line, i) => (
                  <li
                    key={i}
                    className="flex gap-3 text-[clamp(1rem,2.6vh,1.7rem)] text-ink-dim"
                  >
                    <span className="font-display text-accent">{i + 1}.</span>
                    {line}
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/* ============================================================
   Reveal odpovědi. S obrázkem dvousloupcový layout (16:9),
   bez obrázku vycentrovaný text — nikdy „rozbitá“ ikona.
   ============================================================ */

function AnswerReveal({ question }: { question: PublicQuestionView }) {
  const hasImage = useImageAvailable(question.answerImageSrc);

  const answerBlock = (
    <div className={cn(hasImage ? "min-w-0 flex-1 text-left" : "max-w-5xl text-center")}>
      <div className="text-[clamp(1rem,2.4vh,1.6rem)] font-bold tracking-[0.35em] text-ink-dim">
        SPRÁVNÁ ODPOVĚĎ
      </div>
      <div
        className={cn(
          "mt-4 font-display leading-tight text-accent",
          hasImage
            ? "text-[clamp(2.2rem,7.5vh,5rem)]"
            : "text-[clamp(2.6rem,9vh,6.5rem)]",
        )}
        style={{ textShadow: "0 0 50px rgba(245,181,63,0.45)" }}
      >
        {question.answer ?? "—"}
      </div>

      {question.explanation && (
        <div className={cn("mt-6", hasImage ? "" : "mx-auto max-w-4xl")}>
          <div className="text-[clamp(0.85rem,2vh,1.25rem)] font-bold tracking-[0.3em] text-ink-dim">
            VĚDĚLI JSTE?
          </div>
          <p className="mt-2 text-[clamp(1.05rem,2.6vh,1.8rem)] leading-snug text-ink">
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  );

  if (!hasImage || !question.answerImageSrc) {
    return <div className="animate-pop-in">{answerBlock}</div>;
  }

  return (
    <div className="flex w-full max-w-[92vw] items-center justify-center gap-10 animate-pop-in">
      {answerBlock}
      <SmartImage
        src={question.answerImageSrc}
        alt={question.answerImageAlt ?? "Ilustrace k odpovědi"}
        className="max-h-[62vh] w-[38%] shrink-0 rounded-2xl border border-line object-contain"
      />
    </div>
  );
}
