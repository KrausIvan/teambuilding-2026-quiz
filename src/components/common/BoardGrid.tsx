"use client";

import type { BoardColumn } from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   Herní board 5 × 4 — sdílený pro host (klikací) a display.
   ============================================================ */

interface BoardGridProps {
  board: BoardColumn[];
  onPick?: (questionId: string) => void;
  variant: "host" | "display";
  /** Zvýraznit MOCK pole nenápadnou tečkou (jen host). */
  showMock?: boolean;
}

export function BoardGrid({ board, onPick, variant, showMock }: BoardGridProps) {
  const isDisplay = variant === "display";
  return (
    <div
      className="grid h-full w-full gap-3"
      style={{ gridTemplateColumns: `repeat(${board.length}, minmax(0, 1fr))` }}
    >
      {board.map((col, colIdx) => (
        <div key={col.id} className="flex h-full min-h-0 flex-col gap-3">
          <div
            className="flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface px-2 py-2 text-center"
            style={{ borderTop: `3px solid ${col.color}` }}
          >
            <div>
              <div
                className={cn(
                  "font-display leading-tight tracking-wide",
                  isDisplay
                    ? "text-[clamp(0.9rem,2.4vh,1.6rem)]"
                    : "text-[clamp(0.7rem,1.1vw,1rem)]",
                )}
                style={{ color: col.color }}
              >
                {col.label}
              </div>
              {!isDisplay && col.tagline && (
                <div className="mt-0.5 hidden text-[10px] text-ink-dim xl:block">
                  {col.tagline}
                </div>
              )}
            </div>
          </div>

          {col.tiles.map((tile, rowIdx) => {
            const delay = (colIdx + rowIdx * board.length) * 30;
            if (tile.used) {
              return (
                <div
                  key={tile.questionId}
                  className="flex flex-1 items-center justify-center rounded-xl border border-line/40 bg-surface/30"
                  aria-label="Použitá otázka"
                >
                  <span className="text-xl text-ink-dim/25">✦</span>
                </div>
              );
            }
            const inner = (
              <span
                className={cn(
                  "font-display tabular",
                  isDisplay
                    ? "text-[clamp(2rem,6.5vh,4.2rem)]"
                    : "text-[clamp(1.4rem,2.6vw,2.6rem)]",
                )}
                style={{
                  color: "var(--accent)",
                  textShadow: "0 0 24px rgba(245,181,63,0.35)",
                }}
              >
                {tile.points}
              </span>
            );
            if (onPick) {
              return (
                <button
                  key={tile.questionId}
                  onClick={() => onPick(tile.questionId)}
                  className="relative flex flex-1 items-center justify-center rounded-xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-accent/70 hover:bg-elevated animate-tile-in"
                  style={{ animationDelay: `${delay}ms` }}
                  aria-label={`${col.label} za ${tile.points}`}
                >
                  {inner}
                  {showMock && tile.mock && (
                    <span
                      className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-warning/70"
                      title="MOCK obsah"
                    />
                  )}
                </button>
              );
            }
            return (
              <div
                key={tile.questionId}
                className="flex flex-1 items-center justify-center rounded-xl border border-line bg-surface animate-tile-in"
                style={{ animationDelay: `${delay}ms` }}
              >
                {inner}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
