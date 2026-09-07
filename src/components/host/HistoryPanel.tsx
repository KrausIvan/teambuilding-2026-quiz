"use client";

import { Undo2, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { useHost } from "@/lib/host-context";
import { cn, formatClock, formatDelta } from "@/lib/util";

/* ============================================================
   Historie — proč má kdo kolik bodů. Append-only audit log.
   ============================================================ */

export function HistoryPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useHost();
  if (!open) return null;

  const lastUndo = state.past[state.past.length - 1];

  return (
    <aside className="fixed bottom-0 right-0 top-14 z-40 flex w-96 max-w-full flex-col border-l border-line bg-elevated shadow-card animate-fade-in">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold tracking-[0.18em]">HISTORIE</h2>
        <Button
          variant="secondary"
          size="sm"
          className="ml-auto"
          disabled={!lastUndo}
          onClick={() => dispatch({ type: "UNDO" })}
          title={lastUndo ? `Vrátit: ${lastUndo.label}` : "Není co vracet"}
        >
          <Undo2 size={13} />
          UNDO
        </Button>
        <button
          onClick={onClose}
          aria-label="Zavřít historii"
          className="rounded-full p-1.5 text-ink-dim hover:bg-white/10 hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto thin-scroll p-3">
        {state.log.length === 0 && (
          <li className="p-3 text-sm text-ink-dim">Zatím žádné události.</li>
        )}
        {[...state.log].reverse().map((entry) => {
          const team = entry.teamId
            ? state.teams.find((t) => t.id === entry.teamId)
            : null;
          return (
            <li
              key={entry.id}
              className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5"
            >
              <span className="mt-0.5 shrink-0 text-xs tabular text-ink-dim">
                {formatClock(entry.at)}
              </span>
              {team && (
                <span
                  className="mt-1.5 size-2 shrink-0 rounded-full"
                  style={{ background: team.color }}
                />
              )}
              <span className="min-w-0 flex-1 break-words">{entry.text}</span>
              {entry.delta !== undefined && entry.delta !== 0 && (
                <span
                  className={cn(
                    "shrink-0 font-bold tabular",
                    entry.delta > 0 ? "text-success" : "text-danger",
                  )}
                >
                  {formatDelta(entry.delta)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
