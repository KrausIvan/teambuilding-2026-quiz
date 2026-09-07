"use client";

import { ArrowRight, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/common/Button";
import { TurnOrderList } from "@/components/host/TurnOrderList";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import type { Team, TurnOrderMode } from "@/lib/types";
import { cn } from "@/lib/util";

/* ============================================================
   Setup — názvy týmů, hráči (volitelně), pořadí.
   ============================================================ */

const ORDER_MODES: { id: TurnOrderMode; label: string; desc: string }[] = [
  {
    id: "fixed",
    label: "PEVNÉ POŘADÍ",
    desc: "Týmy hrají celou hru ve stejném pořadí.",
  },
  {
    id: "lowest-first",
    label: "NEJNIŽŠÍ SKÓRE PRVNÍ",
    desc: "Na začátku každého kola se pořadí přepočítá — poslední tým vybírá první.",
  },
  {
    id: "manual",
    label: "RUČNĚ",
    desc: "Pořadí měníte kdykoli sami (šipky / přetažení).",
  },
];

export function HostSetup() {
  const { state, dispatch } = useHost();

  return (
    <div className="mx-auto max-w-6xl p-6">
      <header className="mb-6">
        <h1 className="font-display text-3xl tracking-wide">NASTAVENÍ HRY</h1>
        <p className="mt-1 text-sm text-ink-dim">
          Upravte názvy týmů, volitelně doplňte jména hráčů a zvolte pořadí. Vše
          jde změnit i později v nastavení.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="grid gap-4 sm:grid-cols-2">
          {state.teams.map((team) => (
            <TeamEditorCard key={team.id} team={team} />
          ))}
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold tracking-[0.18em] text-ink-dim">
              POŘADÍ TÝMŮ
            </h2>
            <div className="mb-3 flex flex-col gap-2">
              {ORDER_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => dispatch({ type: "SET_ORDER_MODE", mode: m.id })}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    state.settings.turnOrderMode === m.id
                      ? "border-accent bg-accent/10"
                      : "border-line bg-elevated hover:border-ink-dim/40",
                  )}
                >
                  <div className="text-sm font-bold">{m.label}</div>
                  <div className="mt-0.5 text-xs text-ink-dim">{m.desc}</div>
                </button>
              ))}
            </div>
            <TurnOrderList compact />
          </div>
        </aside>
      </div>

      <footer className="mt-8 flex flex-wrap items-center gap-4">
        <Button
          variant="primary"
          size="xl"
          onClick={() => {
            sound.unlock();
            dispatch({ type: "START_PREGAME" });
          }}
        >
          SPUSTIT PRE-GAME
          <ArrowRight size={20} />
        </Button>
        <Button
          variant="ghost"
          size="lg"
          onClick={() => {
            sound.unlock();
            dispatch({ type: "START_GAME" });
          }}
          title="Přeskočí aktivitu Najdi si svůj tým"
        >
          Přeskočit rovnou na board
        </Button>
        <p className="basis-full text-xs text-ink-dim">
          Pre-game = úvodní aktivita „Najdi si svůj tým“ na projektoru. Otevřete
          si projekční okno tlačítkem DISPLAY nahoře.
        </p>
      </footer>
    </div>
  );
}

function TeamEditorCard({ team }: { team: Team }) {
  const { dispatch } = useHost();
  const [name, setName] = useState(team.name);
  const [players, setPlayers] = useState(team.players.map((p) => p.name).join(", "));

  const commitName = () => {
    if (name.trim() && name.trim() !== team.name)
      dispatch({ type: "SETUP_UPDATE_TEAM", teamId: team.id, name });
    else setName(team.name);
  };

  const commitPlayers = () => {
    dispatch({
      type: "SETUP_UPDATE_TEAM",
      teamId: team.id,
      playerNames: players.split(/[,;\n]+/),
    });
  };

  return (
    <div
      className="rounded-2xl border border-line bg-surface p-4"
      style={{ borderTop: `3px solid ${team.color}` }}
    >
      <div className="flex items-center gap-2">
        <span className="text-xl" aria-hidden>
          {team.icon}
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          aria-label={`Název týmu ${team.name}`}
          className="w-full rounded-xl border border-transparent bg-transparent px-2 py-1 text-lg font-bold outline-none transition focus:border-line focus:bg-elevated"
        />
      </div>
      <label className="mt-3 block">
        <span className="mb-1 flex items-center gap-1.5 text-xs text-ink-dim">
          <Users size={12} />
          Hráči (volitelné) — oddělené čárkou
          {team.players.length > 0 && (
            <span className="ml-auto rounded bg-elevated px-1.5 py-0.5 font-semibold">
              {team.players.length}
            </span>
          )}
        </span>
        <textarea
          value={players}
          onChange={(e) => setPlayers(e.target.value)}
          onBlur={commitPlayers}
          rows={2}
          placeholder="např. Petra, Honza, Míša…"
          className="w-full resize-none rounded-xl border border-line bg-elevated px-2.5 py-2 text-sm outline-none transition focus:border-accent/60"
        />
      </label>
    </div>
  );
}
