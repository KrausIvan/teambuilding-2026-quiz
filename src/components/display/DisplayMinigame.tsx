"use client";

import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import { getPublicMinigame } from "@/lib/selectors";
import type { GameState } from "@/lib/types";

/* ============================================================
   Projekce minihry — zadání, instrukce, obrázky, timer.
   hostOnly obrázky a poznámky se sem nikdy nedostanou.
   ============================================================ */

export function DisplayMinigame({ state }: { state: GameState }) {
  const mg = getPublicMinigame(state);
  if (!mg) return null;
  const img = mg.images[mg.imageIndex];

  return (
    <div className="flex h-full flex-col p-8">
      <header className="flex items-start gap-6">
        <div className="animate-slide-up">
          <div className="text-[clamp(0.9rem,2.2vh,1.4rem)] font-bold tracking-[0.35em] text-ink-dim">
            MINIHRA {mg.round}
          </div>
          <div
            className="font-display text-[clamp(2rem,6vh,4.2rem)] leading-tight text-accent"
            style={{ textShadow: "0 0 34px rgba(245,181,63,0.4)" }}
          >
            {mg.title}
          </div>
        </div>
        <div className="ml-auto">
          <TimerView timer={mg.timer} size="xl" />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6">
        {img ? (
          <>
            <SmartImage
              key={img.src}
              src={img.src}
              alt={img.label ?? "Obrázek minihry"}
              className="min-h-0 max-h-[58vh] max-w-[80vw] flex-1 rounded-2xl border border-line object-contain animate-pop-in"
            />
            {img.label && (
              <div className="font-display text-[clamp(1.1rem,2.8vh,1.9rem)] tracking-widest text-ink-dim">
                {img.label}
                {mg.images.length > 1 && ` · ${mg.imageIndex + 1}/${mg.images.length}`}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="max-w-5xl text-center text-[clamp(1.4rem,3.6vh,2.6rem)] font-semibold">
              {mg.description}
            </p>
            <ol className="grid max-w-5xl gap-x-10 gap-y-3 sm:grid-cols-2">
              {mg.instructions.map((line, i) => (
                <li
                  key={i}
                  className="flex gap-3 text-[clamp(1rem,2.8vh,1.8rem)] text-ink-dim"
                >
                  <span className="font-display text-accent">{i + 1}.</span>
                  {line}
                </li>
              ))}
            </ol>
          </>
        )}
      </main>
    </div>
  );
}
