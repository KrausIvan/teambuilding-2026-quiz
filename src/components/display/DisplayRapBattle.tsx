"use client";

import { TimerView } from "@/components/common/TimerView";
import type { PublicBattleTeam, PublicRapBattleView } from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   RAP BATTLE na projektoru — jen to, co mají vidět hráči:
   dvojice, aktuální fáze, kdo rapuje a časomíra.
   ============================================================ */

export function DisplayRapBattle({ battle }: { battle: PublicRapBattleView }) {
  const { phase, challenger, opponent } = battle;
  const showTimer = phase === "prep" || phase === "challenger-turn" || phase === "opponent-turn";

  const phaseLabel =
    phase === "prep"
      ? "PŘÍPRAVA"
      : phase === "challenger-turn"
        ? challenger.name
        : phase === "opponent-turn"
          ? (opponent?.name ?? "")
          : phase === "judge"
            ? "POROTA ROZHODUJE"
            : "";

  return (
    <div className="flex h-full flex-col p-8">
      <header className="flex items-start gap-6">
        <div className="animate-slide-up">
          <div className="font-display text-[clamp(1.4rem,3.6vh,2.6rem)] tracking-wide text-[#f4728c]">
            TRAPÁRNY
          </div>
          <div
            className="font-display text-[clamp(2.2rem,6vh,4.2rem)] leading-none text-accent"
            style={{ textShadow: "0 0 30px rgba(245,181,63,0.4)" }}
          >
            {battle.points}
          </div>
        </div>
        <div className="ml-auto">{showTimer && <TimerView timer={battle.timer} size="xl" />}</div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-7 text-center">
        <div
          className="font-display text-[clamp(2.4rem,8vh,5.5rem)] leading-none animate-zoom-big"
          style={{ textShadow: "0 0 55px rgba(244,114,140,0.45)" }}
        >
          RAP BATTLE
        </div>

        {opponent ? (
          <div className="flex w-full max-w-5xl items-center justify-center gap-6">
            <BattleTeam team={challenger} active={phase === "challenger-turn"} />
            <span className="font-display text-[clamp(1.4rem,4vh,2.6rem)] text-ink-dim">
              VS
            </span>
            <BattleTeam team={opponent} active={phase === "opponent-turn"} />
          </div>
        ) : (
          <p className="max-w-4xl text-balance text-[clamp(1.4rem,3.8vh,2.6rem)] font-semibold leading-snug animate-slide-up">
            {battle.prompt}
          </p>
        )}

        {phaseLabel && (
          <div className="animate-fade-in">
            <div
              className={cn(
                "font-display tracking-[0.2em]",
                phase === "judge"
                  ? "text-[clamp(1.6rem,5vh,3.2rem)] text-accent animate-marquee-glow"
                  : "text-[clamp(1.2rem,3.4vh,2.2rem)] text-ink-dim",
              )}
            >
              {phaseLabel}
            </div>
            {(phase === "challenger-turn" || phase === "opponent-turn") && (
              <div className="mt-1 text-[clamp(1rem,2.6vh,1.6rem)] tracking-[0.3em] text-ink-dim">
                30 SEKUND
              </div>
            )}
          </div>
        )}

        {phase === "select-opponent" && battle.rules.length > 0 && (
          <ol className="mx-auto grid max-w-5xl gap-x-10 gap-y-2 text-left sm:grid-cols-2">
            {battle.rules.map((rule, i) => (
              <li
                key={i}
                className="flex gap-3 text-[clamp(0.95rem,2.3vh,1.5rem)] text-ink-dim"
              >
                <span className="font-display text-accent">{i + 1}.</span>
                {rule}
              </li>
            ))}
          </ol>
        )}
      </main>
    </div>
  );
}

function BattleTeam({ team, active }: { team: PublicBattleTeam; active: boolean }) {
  return (
    <div
      className="min-w-0 flex-1 rounded-3xl border-2 bg-surface px-6 py-5 transition"
      style={{
        borderColor: team.color,
        boxShadow: active ? `0 0 60px ${team.color}88` : `0 0 24px ${team.color}22`,
        opacity: active ? 1 : 0.72,
      }}
    >
      <div className="text-[clamp(1.6rem,4.5vh,3rem)]" aria-hidden>
        {team.icon}
      </div>
      <div className="mt-1 truncate font-display text-[clamp(1.4rem,4vh,2.8rem)]">
        {team.name}
      </div>
    </div>
  );
}
