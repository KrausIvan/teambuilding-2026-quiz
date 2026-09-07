"use client";

import { Music } from "lucide-react";
import type { AudioPlaybackState } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/util";

/* ============================================================
   Vizualizace audio otázky (equalizer + progress).
   Nikdy nezobrazuje název souboru ani odpověď — jen stav.
   Samotný zvuk přehrává host okno (SoundManager).
   ============================================================ */

export function AudioVisual({
  audio,
  size = "lg",
}: {
  audio: AudioPlaybackState;
  size?: "lg" | "md";
}) {
  const now = useNow(audio.status === "playing", 100);
  const playing = audio.status === "playing";
  const progress =
    playing && audio.startedAt && audio.durationMs
      ? Math.min(1, (now - audio.startedAt) / audio.durationMs)
      : audio.status === "ended"
        ? 1
        : 0;

  const label =
    audio.status === "playing"
      ? "POSLOUCHEJTE…"
      : audio.status === "ended" || audio.playsUsed > 0
        ? "PŘEHRÁNO"
        : "PŘIPRAVTE SE NA POSLECH";

  const big = size === "lg";

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full border border-line bg-surface",
          big ? "size-40" : "size-28",
        )}
        style={
          playing
            ? { boxShadow: "0 0 60px rgba(255,212,165,0.35), inset 0 0 30px rgba(255,212,165,0.12)" }
            : undefined
        }
      >
        {playing ? (
          <div className="flex h-1/3 items-end gap-1.5" aria-label="Přehrává se">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="w-2 origin-bottom rounded-full bg-[#ffd4a5] animate-eq"
                style={{ height: "100%", animationDelay: `${i * 0.13}s` }}
              />
            ))}
          </div>
        ) : (
          <Music size={big ? 56 : 40} className="text-ink-dim" />
        )}
      </div>

      <div className={cn("w-full max-w-md", big ? "" : "max-w-xs")}>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#ffd4a5] transition-[width] duration-150"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      <div
        className={cn(
          "font-display tracking-[0.25em] text-ink-dim",
          big ? "text-xl" : "text-sm",
        )}
      >
        {label}
      </div>
    </div>
  );
}
