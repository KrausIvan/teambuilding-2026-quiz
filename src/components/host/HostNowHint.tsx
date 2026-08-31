"use client";

import { Compass } from "lucide-react";
import { MINIGAME_BY_ROUND } from "@/content/minigames";
import { useHost } from "@/lib/host-context";
import {
  getActiveMinigame,
  getActiveQuestion,
  getCurrentTeam,
  getRoundProgress,
} from "@/lib/selectors";
import type { GameState } from "@/lib/types";

/* ============================================================
   CO TEĎ? — jednořádková kontextová nápověda pro moderátora.
   Odvozuje se z existující GamePhase, žádný nový state machine.
   ============================================================ */

function hintFor(state: GameState): string {
  switch (state.phase) {
    case "setup":
      return "Uprav týmy a spusť pre-game (nebo přeskoč rovnou na board).";
    case "pregame":
      if (state.pregameStep === "teams")
        return "Zkontroluj týmy na projektoru → ukaž JAK SE HRAJE → START HRY.";
      if (state.pregameStep === "rules")
        return "Přečti pravidla z projektoru a dej START HRY.";
      return "Vysvětli „Najdi si svůj tým“. Až se týmy najdou, zobraz je.";
    case "board": {
      const team = getCurrentTeam(state);
      const progress = getRoundProgress(state);
      return `„${team?.name ?? "?"}“ vybírá ${progress.played + 1}. pole kola ${state.currentRound}.`;
    }
    case "question": {
      if (state.rapBattle) {
        return state.rapBattle.phase === "select-opponent"
          ? "Rap Battle: nech challengera vybrat soupeřův tým."
          : "Rap Battle: řiď se fázemi duelu v pravém panelu.";
      }
      const q = getActiveQuestion(state);
      const isTask = q?.type === "challenge" || q?.type === "search";
      if (state.questionPhase === "answer") {
        return isTask
          ? "Vyhodnoť: SPLNĚNO / NESPLNĚNO."
          : "Vyhodnoť: SPRÁVNĚ (C) / ŠPATNĚ (X).";
      }
      if (isTask)
        return "Přečti zadání → spusť timer (mezerník) → vyhodnoť SPLNĚNO / NESPLNĚNO.";
      const external = q?.moderator?.links?.some((l) => l.primary && l.url);
      if (external)
        return "Pusť zvuk (OTEVŘÍT ZVUK, max 2×) → spusť timer → přijmi odpověď → REVEAL (R).";
      return "Přečti zadání → spusť timer (mezerník) → přijmi odpověď → REVEAL (R).";
    }
    case "round-complete": {
      const mg = MINIGAME_BY_ROUND[state.currentRound];
      return `Spusť minihru ${state.currentRound} — ${mg?.title ?? "?"}.`;
    }
    case "minigame": {
      if (state.googleMaps) return "Řiď se fázemi minihry v pravém panelu.";
      const mg = getActiveMinigame(state);
      return `Odmoderuj „${mg?.title ?? "minihru"}“ podle poznámek, pak VYHODNOTIT MINIHRU.`;
    }
    case "minigame-results": {
      const mg = getActiveMinigame(state);
      return mg?.isFinal
        ? "Po POKRAČOVAT následují finální výsledky celé hry."
        : `Zkontroluj výsledky a pokračuj na kolo ${state.currentRound + 1}.`;
    }
    case "finished":
      return "Odhaluj pódium od posledního místa k vítězi.";
  }
}

export function HostNowHint() {
  const { state } = useHost();
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface/40 px-4 py-1 text-xs">
      <Compass size={12} className="shrink-0 text-accent" />
      <span className="font-bold tracking-wider text-ink-dim">CO TEĎ:</span>
      <span className="truncate text-ink">{hintFor(state)}</span>
    </div>
  );
}
