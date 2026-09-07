"use client";

import { ChevronDown, ChevronUp, GripVertical, Shuffle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/common/Button";
import { useHost } from "@/lib/host-context";
import { cn } from "@/lib/util";

/* ============================================================
   Editor pořadí týmů — šipky + drag & drop.
   Používá se v setupu i v nastavení během hry.
   ============================================================ */

export function TurnOrderList({ compact }: { compact?: boolean }) {
  const { state, dispatch } = useHost();
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const order = state.turnOrder;
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    dispatch({ type: "SET_TURN_ORDER", order: next });
  };

  return (
    <div>
      <ul className="flex flex-col gap-1.5">
        {order.map((teamId, i) => {
          const team = state.teams.find((t) => t.id === teamId);
          if (!team) return null;
          return (
            <li
              key={teamId}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) move(dragIndex, i);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={cn(
                "flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5",
                dragIndex === i && "opacity-40",
              )}
            >
              <GripVertical size={14} className="cursor-grab text-ink-dim" />
              <span className="w-5 text-center text-sm font-semibold text-ink-dim">
                {i + 1}.
              </span>
              <span className="size-2.5 rounded-full" style={{ background: team.color }} />
              <span className={cn("flex-1 truncate font-semibold", compact ? "text-xs" : "text-sm")}>
                {team.name}
              </span>
              <button
                onClick={() => move(i, i - 1)}
                disabled={i === 0}
                aria-label="Posunout výš"
                className="rounded p-1 text-ink-dim hover:bg-white/10 hover:text-ink disabled:opacity-25"
              >
                <ChevronUp size={14} />
              </button>
              <button
                onClick={() => move(i, i + 1)}
                disabled={i === order.length - 1}
                aria-label="Posunout níž"
                className="rounded p-1 text-ink-dim hover:bg-white/10 hover:text-ink disabled:opacity-25"
              >
                <ChevronDown size={14} />
              </button>
            </li>
          );
        })}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        className="mt-2"
        onClick={() => dispatch({ type: "SHUFFLE_ORDER" })}
      >
        <Shuffle size={13} />
        Zamíchat pořadí
      </Button>
    </div>
  );
}
