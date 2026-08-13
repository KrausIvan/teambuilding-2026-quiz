"use client";

import { AudioVisual } from "@/components/common/AudioVisual";
import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import { getCurrentTeam, getPublicQuestion } from "@/lib/selectors";
import type { GameState } from "@/lib/types";

/* ============================================================
   Projekce otázky. Renderuje POUZE veřejný view model —
   odpověď se do DOMu dostane až po REVEAL.
   ============================================================ */

export function DisplayQuestion({ state }: { state: GameState }) {
  const q = getPublicQuestion(state);
  const team = getCurrentTeam(state);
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
          <div className="animate-pop-in">
            <div className="text-[clamp(1rem,2.4vh,1.6rem)] font-bold tracking-[0.35em] text-ink-dim">
              SPRÁVNÁ ODPOVĚĎ
            </div>
            <div
              className="mt-4 font-display text-[clamp(2.6rem,9vh,6.5rem)] leading-tight text-accent"
              style={{ textShadow: "0 0 50px rgba(245,181,63,0.45)" }}
            >
              {q.answer ?? "—"}
            </div>
            {q.explanation && (
              <p className="mx-auto mt-5 max-w-4xl text-[clamp(1.1rem,2.8vh,1.9rem)] text-ink-dim">
                {q.explanation}
              </p>
            )}
            {q.answerImageSrc && (
              <SmartImage
                src={q.answerImageSrc}
                alt="Odpověď"
                className="mx-auto mt-5 max-h-[36vh] rounded-2xl border border-line object-contain"
              />
            )}
          </div>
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
