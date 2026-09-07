"use client";

import { ChevronRight, Mic, Swords, Trophy, UserX } from "lucide-react";
import { Button } from "@/components/common/Button";
import { TimerControls } from "@/components/host/TimerControls";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import type { Question, RapBattlePhase, RapBattleState, Team } from "@/lib/types";
import { cn } from "@/lib/util";

/* ============================================================
   RAP BATTLE — speciální challenge (duel dvou týmů).
   Scoring řeší výhradně reducer (RESOLVE_RAP_BATTLE).
   ============================================================ */

const PHASE_STEPS: { phase: RapBattlePhase; label: string }[] = [
  { phase: "select-opponent", label: "SOUPEŘ" },
  { phase: "prep", label: "PŘÍPRAVA" },
  { phase: "challenger-turn", label: "CHALLENGER" },
  { phase: "opponent-turn", label: "OPPONENT" },
  { phase: "judge", label: "POROTA" },
];

export function HostRapBattle({
  question,
  battle,
}: {
  question: Question;
  battle: RapBattleState;
}) {
  const { state, dispatch } = useHost();
  const challenger = state.teams.find((t) => t.id === battle.challengerTeamId);
  const opponent = state.teams.find((t) => t.id === battle.opponentTeamId);
  if (!challenger) return null;

  const full = question.points;
  const half = Math.round(question.points * state.settings.wrongPenaltyFactor);
  const stepIndex = PHASE_STEPS.findIndex((s) => s.phase === battle.phase);

  const goTo = (phase: RapBattlePhase) => {
    sound.unlock();
    dispatch({ type: "RAP_BATTLE_PHASE", phase });
  };

  const nextPhase: Record<RapBattlePhase, RapBattlePhase | null> = {
    "select-opponent": null,
    prep: "challenger-turn",
    "challenger-turn": "opponent-turn",
    "opponent-turn": "judge",
    judge: null,
  };

  return (
    <>
      {/* fáze duelu */}
      <div className="rounded-2xl border border-line bg-surface p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.25em] text-ink-dim">
          <Swords size={12} />
          FÁZE DUELU
        </div>
        <ol className="flex flex-wrap gap-1">
          {PHASE_STEPS.map((step, i) => (
            <li
              key={step.phase}
              className={cn(
                "rounded-md px-1.5 py-1 text-[10px] font-bold tracking-wider",
                i === stepIndex
                  ? "bg-accent text-on-accent"
                  : i < stepIndex
                    ? "text-success"
                    : "text-ink-dim",
              )}
            >
              {step.label}
            </li>
          ))}
        </ol>
      </div>

      <BattlePairing challenger={challenger} opponent={opponent} phase={battle.phase} />

      {battle.phase === "select-opponent" ? (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
            VYBERTE SOUPEŘE
          </div>
          <p className="mt-1 text-xs text-ink-dim">
            {challenger.name} vyzývá — vyberte protivníka.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {state.teams
              .filter((t) => t.id !== challenger.id)
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    sound.unlock();
                    dispatch({ type: "RAP_BATTLE_SELECT_OPPONENT", teamId: t.id });
                  }}
                  className="flex items-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2.5 text-left text-sm font-bold transition hover:border-accent/70 hover:bg-white/5"
                >
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: t.color }}
                  />
                  <span className="truncate">{t.name}</span>
                  <ChevronRight size={15} className="ml-auto shrink-0 text-ink-dim" />
                </button>
              ))}
          </div>
        </div>
      ) : (
        <>
          <TimerControls
            label={
              battle.phase === "prep"
                ? "PŘÍPRAVA"
                : battle.phase === "challenger-turn"
                  ? `RAPUJE ${challenger.name.toUpperCase()}`
                  : battle.phase === "opponent-turn"
                    ? `RAPUJE ${opponent?.name.toUpperCase() ?? ""}`
                    : undefined
            }
          />

          {nextPhase[battle.phase] && (
            <Button
              variant="primary"
              size="lg"
              className="font-display tracking-wide"
              onClick={() => goTo(nextPhase[battle.phase]!)}
            >
              <Mic size={18} />
              {battle.phase === "prep"
                ? "SPUSTIT CHALLENGERA"
                : battle.phase === "challenger-turn"
                  ? "SPUSTIT SOUPEŘE"
                  : "PŘEDAT POROTĚ"}
            </Button>
          )}

          {battle.phase === "judge" && opponent && (
            <JudgePanel
              challenger={challenger}
              opponent={opponent}
              full={full}
              half={half}
            />
          )}
        </>
      )}

      <div className="mt-auto pt-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={() => dispatch({ type: "CANCEL_QUESTION" })}
          title="Vrátí pole na board, tým vybírá znovu"
        >
          Zrušit battle (vrátit pole)
        </Button>
      </div>
    </>
  );
}

function BattlePairing({
  challenger,
  opponent,
  phase,
}: {
  challenger: Team;
  opponent?: Team;
  phase: RapBattlePhase;
}) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-3">
      <TeamChip team={challenger} active={phase === "challenger-turn"} role="CHALLENGER" />
      <span className="text-xs font-semibold text-ink-dim">VS</span>
      {opponent ? (
        <TeamChip team={opponent} active={phase === "opponent-turn"} role="OPPONENT" />
      ) : (
        <div className="flex-1 rounded-lg border border-dashed border-line px-2 py-1.5 text-center text-xs text-ink-dim">
          ?
        </div>
      )}
    </div>
  );
}

function TeamChip({
  team,
  active,
  role,
}: {
  team: Team;
  active: boolean;
  role: string;
}) {
  return (
    <div
      className="min-w-0 flex-1 rounded-lg border px-2 py-1.5"
      style={{
        borderColor: active ? team.color : "var(--line)",
        boxShadow: active ? `0 0 18px ${team.color}55` : undefined,
      }}
    >
      <div className="text-[9px] font-bold tracking-[0.2em] text-ink-dim">{role}</div>
      <div className="flex items-center gap-1.5">
        <span className="size-2 shrink-0 rounded-full" style={{ background: team.color }} />
        <span className="truncate text-xs font-bold">{team.name}</span>
      </div>
    </div>
  );
}

function JudgePanel({
  challenger,
  opponent,
  full,
  half,
}: {
  challenger: Team;
  opponent: Team;
  full: number;
  half: number;
}) {
  const { dispatch } = useHost();
  const resolve = (
    outcome:
      | "challenger-win"
      | "opponent-win"
      | "challenger-forfeit"
      | "opponent-forfeit",
  ) => {
    sound.correct();
    dispatch({ type: "RESOLVE_RAP_BATTLE", outcome });
  };

  return (
    <div className="rounded-2xl border border-accent/40 bg-accent/5 p-4">
      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.25em] text-accent">
        <Trophy size={12} />
        KDO VYHRÁL?
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <Button
          variant="success"
          size="lg"
          className="justify-between"
          onClick={() => resolve("challenger-win")}
        >
          <span className="truncate">{challenger.name}</span>
          <span className="shrink-0 tabular">+{full}</span>
        </Button>
        <Button
          variant="success"
          size="lg"
          className="justify-between"
          onClick={() => resolve("opponent-win")}
        >
          <span className="truncate">{opponent.name}</span>
          <span className="shrink-0 tabular">+{half}</span>
        </Button>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <div className="mb-2 text-[10px] font-bold tracking-[0.2em] text-ink-dim">
          NEBO NĚKDO ODMÍTL
        </div>
        <div className="flex flex-col gap-2">
          <Button
            variant="danger"
            size="sm"
            className="justify-between"
            onClick={() => resolve("challenger-forfeit")}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <UserX size={13} className="shrink-0" />
              <span className="truncate">{challenger.name} odmítl</span>
            </span>
            <span className="shrink-0 tabular">−{half}</span>
          </Button>
          <Button
            variant="danger"
            size="sm"
            className="justify-between"
            onClick={() => resolve("opponent-forfeit")}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <UserX size={13} className="shrink-0" />
              <span className="truncate">{opponent.name} odmítl</span>
            </span>
            <span className="shrink-0 tabular">0</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
