"use client";

import { BoardGrid } from "@/components/common/BoardGrid";
import { SmworksLogo } from "@/components/common/BrandLogo";
import { Scoreboard } from "@/components/common/Scoreboard";
import { ROUNDS_TOTAL } from "@/content/config";
import { activeBenches, getBoard, getCurrentTeam } from "@/lib/selectors";
import type { GameState } from "@/lib/types";

/* ============================================================
   Projekce boardu — hlavní pohled během kola.
   ============================================================ */

export function DisplayBoard({ state }: { state: GameState }) {
  const board = getBoard(state);
  const team = getCurrentTeam(state);

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <header className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <SmworksLogo className="h-[clamp(54px,3.4vh,64px)]" />
          <span className="font-display text-[clamp(1.1rem,2.8vh,1.9rem)] text-accent">
            RISKuj
          </span>
        </div>

        {team && (
          <div className="mx-auto flex items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-2">
            <span className="text-xs font-bold tracking-[0.3em] text-ink-dim">
              NA TAHU
            </span>
            <span
              className="size-3 rounded-full"
              style={{ background: team.color, boxShadow: `0 0 14px ${team.color}` }}
            />
            <span className="max-w-[40vw] truncate font-display text-[clamp(1.1rem,2.6vh,1.8rem)]">
              {team.name}
            </span>
          </div>
        )}

        <span className="ml-auto rounded-xl border border-line bg-surface px-4 py-2 font-display text-[clamp(0.9rem,2.2vh,1.4rem)] tracking-wider text-ink-dim">
          KOLO {state.currentRound} / {ROUNDS_TOTAL}
        </span>
      </header>

      <div className="min-h-0 flex-1">
        <BoardGrid board={board} variant="display" />
      </div>

      <Scoreboard
        teams={state.teams}
        currentTeamId={team?.id}
        benches={activeBenches(state)}
        variant="display"
        animations={state.settings.animations}
      />
    </div>
  );
}
