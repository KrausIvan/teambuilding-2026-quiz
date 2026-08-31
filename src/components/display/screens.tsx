"use client";

import { Confetti } from "@/components/common/Confetti";
import { Scoreboard } from "@/components/common/Scoreboard";
import { PREGAME_CONTENT, PUBLIC_RULES, ROUNDS_TOTAL } from "@/content/config";
import { MINIGAME_BY_ID } from "@/content/minigames";
import {
  activeBenches,
  getLastMinigameResult,
  getPodiumReveal,
  getUpcomingMinigame,
} from "@/lib/selectors";
import type { GameState } from "@/lib/types";
import { cn, formatScore } from "@/lib/util";

/* ============================================================
   Menší projekční obrazovky: idle, pregame, týmy,
   konec kola, výsledky minihry, finále.
   ============================================================ */

export function DisplayIdle({ waiting }: { waiting?: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <BrandHero />
      <div className="text-[clamp(1rem,2.4vh,1.6rem)] tracking-[0.4em] text-ink-dim">
        {waiting ? "ČEKÁNÍ NA MODERÁTORA…" : "PŘIPRAVTE SE"}
      </div>
    </div>
  );
}

export function BrandHero() {
  return (
    <div className="text-center">
      <div className="text-[clamp(1rem,3vh,2rem)] font-bold tracking-[0.6em] text-ink-dim">
        SMWORKS
      </div>
      <div
        className="font-display text-[clamp(4rem,18vh,11rem)] leading-none tracking-tight text-accent animate-marquee-glow"
      >
        RISKuj
      </div>
    </div>
  );
}

export function DisplayPregame() {
  const c = PREGAME_CONTENT;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10 text-center">
      <h1
        className="font-display text-[clamp(2.6rem,9vh,6.5rem)] leading-none text-accent animate-zoom-big"
        style={{ textShadow: "0 0 50px rgba(245,181,63,0.4)" }}
      >
        {c.title}
      </h1>
      <div className="space-y-1">
        {c.intro.map((line) => (
          <p key={line} className="text-[clamp(1.3rem,3.4vh,2.4rem)] font-semibold">
            {line}
          </p>
        ))}
      </div>
      <div className="grid w-full max-w-5xl gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border-2 border-danger/50 bg-danger/10 p-6 text-left animate-slide-up">
          <div className="font-display text-[clamp(1.2rem,3vh,2rem)] tracking-widest text-danger">
            {c.forbiddenTitle}
          </div>
          <ul className="mt-3 space-y-1.5">
            {c.forbidden.map((f) => (
              <li key={f} className="text-[clamp(1rem,2.8vh,1.8rem)]">
                ✕ {f}
              </li>
            ))}
          </ul>
        </div>
        <div
          className="rounded-2xl border-2 border-success/50 bg-success/10 p-6 text-left animate-slide-up"
          style={{ animationDelay: "120ms" }}
        >
          <div className="font-display text-[clamp(1.2rem,3vh,2rem)] tracking-widest text-success">
            {c.allowedTitle}
          </div>
          <ul className="mt-3 space-y-1.5">
            {c.allowed.map((a) => (
              <li key={a} className="text-[clamp(1rem,2.8vh,1.8rem)]">
                ✓ {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-[clamp(1.1rem,3vh,2rem)] italic text-ink-dim">{c.outro}</p>
    </div>
  );
}

export function DisplayRules() {
  const rules = PUBLIC_RULES;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10 text-center">
      <h1
        className="font-display text-[clamp(2.6rem,9vh,6.5rem)] leading-none text-accent animate-zoom-big"
        style={{ textShadow: "0 0 50px rgba(245,181,63,0.4)" }}
      >
        {rules.title}
      </h1>
      <ol className="max-w-4xl space-y-3 text-left">
        {rules.lines.map((line, i) => (
          <li
            key={line}
            className="flex gap-4 text-[clamp(1.2rem,3.2vh,2.2rem)] font-semibold animate-slide-up"
            style={{ animationDelay: `${i * 110}ms` }}
          >
            <span className="font-display text-accent">{i + 1}.</span>
            {line}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DisplayTeams({ state }: { state: GameState }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10">
      <div className="text-[clamp(1rem,2.6vh,1.7rem)] font-bold tracking-[0.5em] text-ink-dim">
        VAŠE TÝMY
      </div>
      <div className="grid w-full max-w-6xl flex-none grid-cols-2 gap-6">
        {state.teams.map((t, i) => (
          <div
            key={t.id}
            className="rounded-3xl border-2 bg-surface p-8 text-center animate-pop-in"
            style={{
              borderColor: t.color,
              boxShadow: `0 0 40px ${t.color}33`,
              animationDelay: `${i * 130}ms`,
            }}
          >
            <div className="text-[clamp(2rem,6vh,4rem)]" aria-hidden>
              {t.icon}
            </div>
            <div className="mt-1 truncate font-display text-[clamp(1.6rem,4.5vh,3rem)]">
              {t.name}
            </div>
            <div className="mt-2 min-h-6 text-[clamp(0.9rem,2.2vh,1.4rem)] text-ink-dim">
              {t.players.length > 0 ? t.players.map((p) => p.name).join(" · ") : " "}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DisplayRoundComplete({ state }: { state: GameState }) {
  const minigame = getUpcomingMinigame(state);
  return (
    <div className="flex h-full flex-col p-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div
          className="font-display text-[clamp(2.6rem,9vh,6.5rem)] leading-none animate-zoom-big"
        >
          KOLO {state.currentRound} JE U KONCE
        </div>
        <div className="text-[clamp(1.3rem,3.4vh,2.4rem)] tracking-[0.35em] text-ink-dim animate-fade-in-slow">
          MINIHRA ZAČÍNÁ
        </div>
        {minigame && (
          <div
            className="mt-2 rounded-2xl border border-accent/40 bg-accent/10 px-10 py-5 animate-slide-up"
            style={{ animationDelay: "250ms" }}
          >
            <div className="font-display text-[clamp(1.8rem,5vh,3.4rem)] text-accent">
              {minigame.title}
            </div>
          </div>
        )}
      </div>
      <Scoreboard
        teams={state.teams}
        benches={activeBenches(state)}
        variant="display"
        animations={state.settings.animations}
      />
    </div>
  );
}

export function DisplayMinigameResults({ state }: { state: GameState }) {
  const result = getLastMinigameResult(state);
  const mg = result ? MINIGAME_BY_ID[result.minigameId] : null;
  const next = state.currentRound < ROUNDS_TOTAL;
  const isFinal = mg?.isFinal === true;

  return (
    <div className="flex h-full flex-col p-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-7">
        <div className="text-center">
          <div
            className={cn(
              "font-bold tracking-[0.4em]",
              isFinal
                ? "text-[clamp(1.1rem,3vh,2rem)] text-accent animate-marquee-glow"
                : "text-[clamp(0.9rem,2.2vh,1.4rem)] text-ink-dim",
            )}
          >
            {isFinal ? "FINAL CHALLENGE" : `VÝSLEDKY MINIHRY ${result?.round}`}
          </div>
          <div
            className={cn(
              "mt-1 font-display text-accent",
              isFinal
                ? "text-[clamp(2.6rem,8vh,5.5rem)]"
                : "text-[clamp(2rem,6vh,4rem)]",
            )}
            style={isFinal ? { textShadow: "0 0 50px rgba(245,181,63,0.5)" } : undefined}
          >
            {mg?.title}
          </div>
        </div>

        {result && (
          <ul className="w-full max-w-3xl space-y-3">
            {[...result.placements]
              // Finále odhalujeme dramaticky od posledního místa k vítězi.
              .sort((a, b) => (isFinal ? b.place - a.place : a.place - b.place))
              .map((p, i) => {
                const team = state.teams.find((t) => t.id === p.teamId);
                return (
                  <li
                    key={p.teamId}
                    className={cn(
                      "flex items-center gap-4 rounded-2xl border bg-surface px-6 py-3 animate-slide-up",
                      p.place === 1 ? "border-accent/60" : "border-line",
                    )}
                    style={{ animationDelay: `${i * 140}ms` }}
                  >
                    <span className="w-12 font-display text-[clamp(1.4rem,3.6vh,2.4rem)] text-accent">
                      {p.place}.
                    </span>
                    <span
                      className="size-3.5 rounded-full"
                      style={{ background: team?.color }}
                    />
                    <span className="flex-1 truncate text-[clamp(1.1rem,3vh,2rem)] font-bold">
                      {team?.name}
                    </span>
                    <span className="font-display text-[clamp(1.2rem,3.2vh,2.2rem)] text-success">
                      +{p.points}
                    </span>
                  </li>
                );
              })}
          </ul>
        )}

        <div className="text-[clamp(1rem,2.6vh,1.6rem)] tracking-[0.3em] text-ink-dim">
          {next
            ? `PŘIPRAVTE SE NA KOLO ${state.currentRound + 1}`
            : "A TEĎ CELKOVÉ VÝSLEDKY…"}
        </div>
      </div>
      <Scoreboard
        teams={state.teams}
        benches={activeBenches(state)}
        variant="display"
        animations={state.settings.animations}
      />
    </div>
  );
}

export function DisplayFinished({ state }: { state: GameState }) {
  const podium = getPodiumReveal(state);
  const teamColors = state.teams.map((t) => t.color);

  if (podium.showTable) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-8 p-10">
        <div className="font-display text-[clamp(2rem,6vh,4rem)]">KOMPLETNÍ VÝSLEDKY</div>
        <ul className="w-full max-w-4xl space-y-3">
          {[...podium.winners, ...[...podium.revealedLosers].reverse()].map((s) => (
            <li
              key={s.team.id}
              className={cn(
                "flex items-center gap-5 rounded-2xl border bg-surface px-7 py-4",
                s.rank === 1 ? "border-accent/70 bg-accent/10" : "border-line",
              )}
            >
              <span className="w-14 font-display text-[clamp(1.6rem,4.4vh,3rem)] text-accent">
                {s.rank}.
              </span>
              <span className="size-4 rounded-full" style={{ background: s.team.color }} />
              <span className="flex-1 truncate text-[clamp(1.3rem,3.6vh,2.4rem)] font-bold">
                {s.team.name}
              </span>
              <span
                className={cn(
                  "font-display text-[clamp(1.4rem,4vh,2.6rem)] tabular",
                  s.team.score < 0 && "text-danger",
                )}
              >
                {formatScore(s.team.score)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (podium.winnerRevealed) {
    return (
      <div className="relative flex h-full flex-col items-center justify-center gap-8 p-10">
        {state.settings.animations && <Confetti colors={[...teamColors, "#f5b53f", "#ffffff"]} />}
        <div
          className="font-display text-[clamp(1.6rem,5vh,3.4rem)] tracking-[0.4em] text-ink-dim animate-fade-in"
        >
          {podium.isTie ? "REMÍZA" : "VÍTĚZ"}
        </div>
        <div className="flex flex-col items-center gap-6">
          {podium.winners.map((w) => (
            <div key={w.team.id} className="text-center animate-zoom-big">
              <div
                className="max-w-[90vw] truncate font-display text-[clamp(3rem,13vh,9rem)] leading-tight"
                style={{
                  color: w.team.color,
                  textShadow: `0 0 70px ${w.team.color}aa`,
                }}
              >
                {w.team.icon} {w.team.name}
              </div>
              <div className="mt-2 font-display text-[clamp(2rem,7vh,4.6rem)] tabular text-accent">
                {formatScore(w.team.score)} bodů
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10">
      <div className="text-center">
        <div className="font-display text-[clamp(2.2rem,7vh,5rem)]">FINÁLNÍ VÝSLEDKY</div>
        <div className="mt-2 text-[clamp(1rem,2.6vh,1.6rem)] tracking-[0.3em] text-ink-dim">
          ODHALUJEME OD POSLEDNÍHO MÍSTA
        </div>
      </div>

      <ul className="w-full max-w-3xl space-y-3">
        {podium.revealedLosers.map((s, i) => (
          <li
            key={s.team.id}
            className="flex items-center gap-4 rounded-2xl border border-line bg-surface px-6 py-3 animate-slide-up"
            style={{ animationDelay: i === podium.revealedLosers.length - 1 ? "0ms" : undefined }}
          >
            <span className="w-12 font-display text-[clamp(1.4rem,3.6vh,2.4rem)] text-ink-dim">
              {s.rank}.
            </span>
            <span className="size-3.5 rounded-full" style={{ background: s.team.color }} />
            <span className="flex-1 truncate text-[clamp(1.1rem,3vh,2rem)] font-bold">
              {s.team.name}
            </span>
            <span
              className={cn(
                "font-display text-[clamp(1.2rem,3.2vh,2.2rem)] tabular",
                s.team.score < 0 && "text-danger",
              )}
            >
              {formatScore(s.team.score)}
            </span>
          </li>
        ))}
      </ul>

      <div className="font-display text-[clamp(2rem,7vh,4.5rem)] text-accent animate-pulse-danger">
        ?
      </div>
    </div>
  );
}
