"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { useHost } from "@/lib/host-context";
import { cn } from "@/lib/util";

/* ============================================================
   Láva — výběr poraženého (host část overlay).
   Tým je povinný; konkrétní hráč jen pokud jsou zadaná jména.
   ============================================================ */

export function LavaResolvePanel() {
  const { state, dispatch } = useHost();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);

  const team = state.teams.find((t) => t.id === teamId) ?? null;

  return (
    <div className="mx-auto mt-4 w-full max-w-2xl rounded-2xl border border-white/20 bg-black/50 p-5 backdrop-blur">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {state.teams.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTeamId(t.id);
              setPlayerId(null);
            }}
            className={cn(
              "rounded-xl border px-3 py-3 text-sm font-bold transition",
              teamId === t.id
                ? "border-white bg-white/20 text-white"
                : "border-white/25 bg-white/5 text-white/75 hover:bg-white/15",
            )}
          >
            <span
              className="mr-2 inline-block size-2.5 rounded-full"
              style={{ background: t.color }}
            />
            {t.name}
          </button>
        ))}
      </div>

      {team && team.players.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-left text-xs tracking-widest text-white/60">
            KDO KONKRÉTNĚ? (volitelné)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {team.players.map((p) => (
              <button
                key={p.id}
                onClick={() => setPlayerId(playerId === p.id ? null : p.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1.5 text-xs font-semibold transition",
                  playerId === p.id
                    ? "border-white bg-white/25 text-white"
                    : "border-white/25 bg-white/5 text-white/70 hover:bg-white/15",
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-center gap-3">
        <Button
          variant="danger"
          size="lg"
          disabled={!teamId}
          onClick={() =>
            teamId &&
            dispatch({ type: "RESOLVE_LAVA", teamId, playerId: playerId ?? undefined })
          }
        >
          POTVRDIT — NA STŘÍDAČKU
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="text-white/70 hover:bg-white/10 hover:text-white"
          onClick={() => dispatch({ type: "CANCEL_LAVA" })}
        >
          Bez penalizace
        </Button>
      </div>
      <p className="mt-3 text-center text-xs text-white/50">
        Penalizace platí do konce následujícího kola. Upravit ji můžete na boardu.
      </p>
    </div>
  );
}
