"use client";

import { Check, Trophy, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/common/Button";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import type { Minigame } from "@/lib/types";
import { cn } from "@/lib/util";

/* ============================================================
   Jednoduché scoring panely pro minihry, které nepoužívají
   pořadí 1.–4. Body jdou přes standardní RESOLVE_MINIGAME
   (mode "manual"), takže historie, undo i sync fungují samy.
   ============================================================ */

/** Vítěz bere vše — Kreslení, Vlaštovky. */
export function HostWinnerTakesAll({ minigame }: { minigame: Minigame }) {
  const { state, dispatch } = useHost();
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const award = minigame.awardPoints ?? 0;

  const confirm = () => {
    if (!winnerId) return;
    const points: Record<string, number> = {};
    for (const t of state.teams) points[t.id] = t.id === winnerId ? award : 0;
    sound.correct();
    dispatch({ type: "RESOLVE_MINIGAME", mode: "manual", points });
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
        VYBER VÍTĚZNÝ TÝM
      </div>
      <p className="mt-1 text-xs text-ink-dim">
        Vítěz bere +{award}, ostatní 0. Žádné pořadí ani záporné body.
      </p>

      <div className="mt-3 flex flex-col gap-2">
        {state.teams.map((team) => (
          <button
            key={team.id}
            onClick={() => setWinnerId(team.id)}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition",
              winnerId === team.id
                ? "border-success bg-success/15 text-success"
                : "border-line bg-elevated hover:border-accent/60 hover:bg-white/5",
            )}
          >
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ background: team.color }}
            />
            <span className="flex-1 truncate">{team.name}</span>
            {winnerId === team.id && (
              <span className="shrink-0 tabular">+{award}</span>
            )}
          </button>
        ))}
      </div>

      <Button
        variant="primary"
        size="lg"
        className="mt-4 w-full font-display tracking-wide"
        disabled={!winnerId}
        title={winnerId ? undefined : "Nejdřív vyber vítězný tým"}
        onClick={confirm}
      >
        <Trophy size={18} />
        POTVRDIT VÍTĚZE
      </Button>
    </div>
  );
}

/** Každý tým zvlášť: splněno / nesplněno — Pantomima. */
export function HostPerTeamSuccess({ minigame }: { minigame: Minigame }) {
  const { state, dispatch } = useHost();
  const [result, setResult] = useState<Record<string, boolean>>({});
  const award = minigame.awardPoints ?? 0;
  const allDecided = state.teams.every((t) => result[t.id] !== undefined);

  const confirm = () => {
    const points: Record<string, number> = {};
    for (const t of state.teams) points[t.id] = result[t.id] ? award : 0;
    sound.correct();
    dispatch({ type: "RESOLVE_MINIGAME", mode: "manual", points });
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
        VYHODNOŤ KAŽDÝ TÝM
      </div>
      <p className="mt-1 text-xs text-ink-dim">
        Splněno +{award}, nesplněno 0. Uspět mohou klidně všechny týmy.
      </p>

      <div className="mt-3 flex flex-col gap-2.5">
        {state.teams.map((team) => (
          <div key={team.id}>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="size-2 rounded-full" style={{ background: team.color }} />
              <span className="truncate">{team.name}</span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setResult((r) => ({ ...r, [team.id]: true }))}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border py-2 text-sm font-bold transition",
                  result[team.id] === true
                    ? "border-success bg-success/20 text-success"
                    : "border-line bg-elevated text-ink-dim hover:bg-white/10 hover:text-ink",
                )}
              >
                <Check size={14} />
                SPLNĚNO +{award}
              </button>
              <button
                onClick={() => setResult((r) => ({ ...r, [team.id]: false }))}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border py-2 text-sm font-bold transition",
                  result[team.id] === false
                    ? "border-danger bg-danger/20 text-danger"
                    : "border-line bg-elevated text-ink-dim hover:bg-white/10 hover:text-ink",
                )}
              >
                <X size={14} />
                NESPLNĚNO 0
              </button>
            </div>
          </div>
        ))}
      </div>

      <Button
        variant="primary"
        size="lg"
        className="mt-4 w-full font-display tracking-wide"
        disabled={!allDecided}
        title={allDecided ? undefined : "Nejdřív vyhodnoť všechny týmy"}
        onClick={confirm}
      >
        <Trophy size={18} />
        POTVRDIT A PŘIČÍST BODY
      </Button>
    </div>
  );
}
