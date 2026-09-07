"use client";

import { useEffect, useRef, useState } from "react";
import type { BenchPenalty, Team } from "@/lib/types";
import { cn, formatDelta, formatScore } from "@/lib/util";

/* ============================================================
   Scoreboard — sdílený pro host i display.
   Skóre se přepočítává plynule, změna ukáže floating +300 / −150.
   ============================================================ */

function useAnimatedNumber(value: number, enabled: boolean): number {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    if (!enabled) {
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    if (from === value) return;
    const start = performance.now();
    const duration = 550;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, enabled]);
  return enabled ? display : value;
}

interface ScoreboardProps {
  teams: Team[];
  currentTeamId?: string | null;
  benches?: BenchPenalty[];
  variant: "host" | "display";
  animations?: boolean;
  onScoreClick?: (teamId: string) => void;
}

export function Scoreboard({
  teams,
  currentTeamId,
  benches = [],
  variant,
  animations = true,
  onScoreClick,
}: ScoreboardProps) {
  const [deltas, setDeltas] = useState<Record<string, { delta: number; key: number }>>({});
  const prevScores = useRef<Record<string, number>>({});

  useEffect(() => {
    const changes: { teamId: string; delta: number; key: number }[] = [];
    for (const t of teams) {
      const prev = prevScores.current[t.id];
      if (prev !== undefined && prev !== t.score) {
        changes.push({ teamId: t.id, delta: t.score - prev, key: t.score });
      }
      prevScores.current[t.id] = t.score;
    }
    if (changes.length === 0) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    // zobrazit deltu po commitu (žádný sync setState v efektu)
    const raf = requestAnimationFrame(() => {
      setDeltas((d) => {
        const next = { ...d };
        for (const c of changes) next[c.teamId] = { delta: c.delta, key: c.key };
        return next;
      });
      for (const c of changes) {
        timers.push(
          setTimeout(() => {
            setDeltas((d) => {
              if (d[c.teamId]?.key !== c.key) return d;
              const next = { ...d };
              delete next[c.teamId];
              return next;
            });
          }, 1250),
        );
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [teams]);

  const isDisplay = variant === "display";

  return (
    <div
      className="grid w-full gap-3"
      style={{ gridTemplateColumns: `repeat(${teams.length}, minmax(0, 1fr))` }}
    >
      {teams.map((team) => {
        const benchCount = benches.filter((b) => b.teamId === team.id).length;
        const current = team.id === currentTeamId;
        return (
          <TeamCard
            key={team.id}
            team={team}
            current={current}
            benchCount={benchCount}
            isDisplay={isDisplay}
            animations={animations}
            delta={deltas[team.id]}
            onScoreClick={onScoreClick}
          />
        );
      })}
    </div>
  );
}

function TeamCard({
  team,
  current,
  benchCount,
  isDisplay,
  animations,
  delta,
  onScoreClick,
}: {
  team: Team;
  current: boolean;
  benchCount: number;
  isDisplay: boolean;
  animations: boolean;
  delta?: { delta: number; key: number };
  onScoreClick?: (teamId: string) => void;
}) {
  const score = useAnimatedNumber(team.score, animations);
  const negative = team.score < 0;

  const scoreEl = (
    <span
      className={cn(
        "font-display tabular leading-none",
        isDisplay ? "text-[clamp(1.8rem,4.2vh,3.4rem)]" : "text-3xl",
        negative ? "text-danger" : "text-ink",
      )}
    >
      {formatScore(score)}
    </span>
  );

  return (
    <div
      className={cn(
        "relative rounded-xl border bg-surface transition-colors",
        isDisplay ? "px-4 py-3" : "px-3 py-2",
        current ? "border-transparent" : "border-line",
      )}
      style={
        current
          ? {
              boxShadow: `0 0 0 2px ${team.color}, 0 0 26px ${team.color}55`,
            }
          : undefined
      }
    >
      {current && (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.2em] text-on-accent"
          style={{ background: team.color }}
        >
          NA TAHU
        </span>
      )}

      <div className="flex items-center gap-2 overflow-hidden">
        <span
          className="inline-block size-2.5 shrink-0 rounded-full"
          style={{ background: team.color }}
          aria-hidden
        />
        <span
          className={cn(
            "truncate font-semibold",
            isDisplay ? "text-[clamp(0.9rem,2vh,1.4rem)]" : "text-sm",
          )}
          title={team.name}
        >
          {team.name}
        </span>
        {benchCount > 0 && (
          <span
            className={cn(
              "ml-auto shrink-0 rounded-md border border-warning/50 bg-warning/15 px-1.5 py-0.5 font-bold text-warning",
              isDisplay ? "text-xs" : "text-[10px]",
            )}
            title="Zem je láva — hráč na střídačce"
          >
            STŘÍDAČKA −{benchCount}
          </span>
        )}
      </div>

      <div className="relative mt-1">
        {onScoreClick ? (
          <button
            onClick={() => onScoreClick(team.id)}
            className="rounded-full px-1 -mx-1 transition hover:bg-white/5"
            title="Upravit skóre"
          >
            {scoreEl}
          </button>
        ) : (
          scoreEl
        )}

        {delta && (
          <span
            key={delta.key}
            className={cn(
              "pointer-events-none absolute -top-1 right-0 font-display animate-rise-fade",
              isDisplay ? "text-3xl" : "text-lg",
              delta.delta >= 0 ? "text-success" : "text-danger",
            )}
          >
            {formatDelta(delta.delta)}
          </span>
        )}
      </div>
    </div>
  );
}
