"use client";

import { Check, Minus, Plus, X } from "lucide-react";
import { BoardGrid } from "@/components/common/BoardGrid";
import { Scoreboard } from "@/components/common/Scoreboard";
import type { SetHostUi } from "@/components/host/HostApp";
import { ROUNDS_TOTAL } from "@/content/config";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import {
  activeBenches,
  getBoard,
  getCurrentTeam,
  getRoundProgress,
  getUpcomingMinigame,
} from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   Board — hlavní moderátorská obrazovka během kola.
   ============================================================ */

export function HostBoard({ setUi }: { setUi: SetHostUi }) {
  const { state, dispatch } = useHost();
  const board = getBoard(state);
  const team = getCurrentTeam(state);
  const progress = getRoundProgress(state);
  const minigame = getUpcomingMinigame(state);
  const benches = activeBenches(state);

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="min-h-0 flex-1">
          <BoardGrid
            board={board}
            variant="host"
            showMock
            onPick={(questionId) => {
              sound.unlock();
              dispatch({ type: "SELECT_QUESTION", questionId });
            }}
          />
        </div>

        <aside className="flex w-72 shrink-0 flex-col gap-3 overflow-y-auto thin-scroll">
          {team && (
            <div
              className="rounded-2xl border-2 p-4"
              style={{
                borderColor: team.color,
                background: `linear-gradient(160deg, ${team.color}1f, transparent 55%)`,
              }}
            >
              <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
                NA TAHU
              </div>
              <div className="mt-0.5 flex items-center gap-2 font-display text-xl">
                <span aria-hidden>{team.icon}</span>
                <span className="truncate">{team.name}</span>
              </div>
              <div className="mt-1 text-xs text-ink-dim">
                vybírá {progress.played + 1}. otázku kola
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
                KOLO {state.currentRound} / {ROUNDS_TOTAL}
              </span>
              <span className="text-xs font-bold text-ink">
                {progress.played} / {progress.total} otázek
              </span>
            </div>
            <div className="mt-2 flex gap-1.5">
              {Array.from({ length: progress.total }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    i < progress.played ? "bg-accent" : "bg-white/10",
                  )}
                />
              ))}
            </div>
            <ul className="mt-3 space-y-1">
              {state.turnOrder.map((id, i) => {
                const t = state.teams.find((x) => x.id === id);
                if (!t) return null;
                const played = i < progress.played;
                const current = i === state.currentTurnIndex;
                return (
                  <li
                    key={id}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1 text-xs",
                      current && "bg-white/5 font-bold",
                    )}
                  >
                    <span className="w-4 text-ink-dim">{i + 1}.</span>
                    <span className="size-2 rounded-full" style={{ background: t.color }} />
                    <span className="truncate">{t.name}</span>
                    {played && <Check size={13} className="ml-auto text-success" />}
                  </li>
                );
              })}
            </ul>
          </div>

          {minigame && (
            <div className="rounded-2xl border border-line bg-surface p-4">
              <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
                PO TOMTO KOLE
              </div>
              <div className="mt-1 text-sm font-semibold">{minigame.title}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-dim">
                {minigame.owner && <span>vede: {minigame.owner}</span>}
                {minigame.mock && (
                  <span className="rounded border border-warning/50 bg-warning/10 px-1 text-[10px] font-bold text-warning">
                    MOCK
                  </span>
                )}
              </div>
            </div>
          )}

          {benches.length > 0 && (
            <div className="rounded-2xl border border-warning/40 bg-warning/5 p-4">
              <div className="text-[10px] font-bold tracking-[0.25em] text-warning">
                STŘÍDAČKA (LÁVA)
              </div>
              <ul className="mt-2 space-y-2">
                {benches.map((b) => {
                  const t = state.teams.find((x) => x.id === b.teamId);
                  return (
                    <li key={b.id} className="text-xs">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="size-2 rounded-full"
                          style={{ background: t?.color }}
                        />
                        <span className="truncate font-semibold">
                          {t?.name} — {b.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-ink-dim">
                        do konce kola {b.untilRound}
                        <button
                          onClick={() =>
                            dispatch({ type: "BENCH_ADJUST", benchId: b.id, deltaRounds: -1 })
                          }
                          className="ml-auto rounded border border-line p-0.5 hover:bg-white/10"
                          aria-label="Zkrátit penalizaci"
                          title="Zkrátit o kolo"
                        >
                          <Minus size={11} />
                        </button>
                        <button
                          onClick={() =>
                            dispatch({ type: "BENCH_ADJUST", benchId: b.id, deltaRounds: 1 })
                          }
                          className="rounded border border-line p-0.5 hover:bg-white/10"
                          aria-label="Prodloužit penalizaci"
                          title="Prodloužit o kolo"
                        >
                          <Plus size={11} />
                        </button>
                        <button
                          onClick={() => dispatch({ type: "BENCH_REMOVE", benchId: b.id })}
                          className="rounded border border-danger/40 p-0.5 text-danger hover:bg-danger/15"
                          aria-label="Zrušit penalizaci"
                          title="Zrušit penalizaci"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <Scoreboard
        teams={state.teams}
        currentTeamId={team?.id}
        benches={benches}
        variant="host"
        animations={state.settings.animations}
        onScoreClick={(teamId) => setUi((u) => ({ ...u, scoreEditorTeamId: teamId }))}
      />
    </div>
  );
}
