"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { useHost } from "@/lib/host-context";
import { cn, formatScore } from "@/lib/util";

/* ============================================================
   Ruční úprava skóre — rychlé delty + přesná hodnota.
   Každá změna jde vrátit přes Undo.
   ============================================================ */

const QUICK_DELTAS = [-500, -100, -50, 50, 100, 500];

export function ScoreEditor({
  teamId,
  onClose,
}: {
  teamId: string | null;
  onClose: () => void;
}) {
  const { state, dispatch } = useHost();
  const [custom, setCustom] = useState("");
  const [exact, setExact] = useState("");

  const team = state.teams.find((t) => t.id === teamId);
  if (!teamId || !team) return null;

  const applyDelta = (delta: number) => {
    if (!delta) return;
    dispatch({ type: "MANUAL_SCORE", teamId, delta });
  };

  return (
    <Modal open onClose={onClose} title="UPRAVIT SKÓRE">
      <div className="flex items-center gap-2">
        <span className="size-3 rounded-full" style={{ background: team.color }} />
        <span className="text-lg font-bold">{team.name}</span>
        <span
          className={cn(
            "ml-auto font-display text-3xl tabular",
            team.score < 0 && "text-danger",
          )}
        >
          {formatScore(team.score)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {QUICK_DELTAS.map((d) => (
          <Button
            key={d}
            variant={d < 0 ? "danger" : "success"}
            size="md"
            className="tabular"
            onClick={() => applyDelta(d)}
          >
            {d > 0 ? `+${d}` : d}
          </Button>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="number"
          step={10}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="vlastní hodnota (např. −75)"
          aria-label="Vlastní změna skóre"
          className="flex-1 rounded-xl border border-line bg-elevated px-3 py-2 tabular outline-none focus:border-accent/60"
        />
        <Button
          variant="secondary"
          onClick={() => {
            applyDelta(Number(custom) || 0);
            setCustom("");
          }}
        >
          Přičíst
        </Button>
      </div>

      <div className="mt-3 flex gap-2">
        <input
          type="number"
          step={10}
          value={exact}
          onChange={(e) => setExact(e.target.value)}
          placeholder="nastavit přesné skóre"
          aria-label="Přesné skóre"
          className="flex-1 rounded-xl border border-line bg-elevated px-3 py-2 tabular outline-none focus:border-accent/60"
        />
        <Button
          variant="secondary"
          onClick={() => {
            if (exact.trim() !== "" && Number.isFinite(Number(exact))) {
              dispatch({ type: "MANUAL_SCORE", teamId, setTo: Number(exact) });
              setExact("");
            }
          }}
        >
          SET
        </Button>
      </div>

      <p className="mt-4 text-xs text-ink-dim">
        Každá úprava se zapíše do historie a jde vrátit přes Ctrl+Z.
      </p>
    </Modal>
  );
}
