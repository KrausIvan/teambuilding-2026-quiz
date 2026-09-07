"use client";

import { ChevronRight, Download, RotateCcw, Trophy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/common/Button";
import { FINAL_CONSEQUENCES } from "@/content/config";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import { clearSave, exportGameJson } from "@/lib/persistence";
import {
  getFinalConsequences,
  getPodiumReveal,
  getStandings,
} from "@/lib/selectors";
import { cn, formatScore } from "@/lib/util";

/* ============================================================
   Finále — host řídí postupné odhalování pódia na projektoru.
   ============================================================ */

export function HostFinished() {
  const { state, dispatch } = useHost();
  const standings = getStandings(state);
  const podium = getPodiumReveal(state);
  const consequences = getFinalConsequences(state);
  const [confirmNew, setConfirmNew] = useState(false);

  // fanfára ve chvíli odhalení vítěze
  const winnerWasRevealed = useRef(false);
  useEffect(() => {
    if (podium.winnerRevealed && !winnerWasRevealed.current) {
      winnerWasRevealed.current = true;
      sound.celebration();
    }
    if (!podium.winnerRevealed) winnerWasRevealed.current = false;
  }, [podium.winnerRevealed]);

  const doExport = () => {
    const blob = new Blob([exportGameJson(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smworks-riskuj-vysledky-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto grid h-full max-w-4xl gap-6 p-6 lg:grid-cols-[1fr_300px]">
      <section className="rounded-2xl border border-line bg-surface p-5">
        <h1 className="font-display text-2xl tracking-wide">FINÁLNÍ VÝSLEDKY</h1>
        <ul className="mt-4 space-y-2">
          {standings.map(({ team, rank }) => {
            const revealedOnDisplay =
              (rank === 1 && podium.winnerRevealed) ||
              podium.revealedLosers.some((l) => l.team.id === team.id);
            return (
              <li
                key={team.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3",
                  rank === 1
                    ? "border-accent/60 bg-accent/10"
                    : "border-line bg-elevated",
                )}
              >
                <span className="w-8 font-display text-2xl text-accent">{rank}.</span>
                <span className="size-3 rounded-full" style={{ background: team.color }} />
                <span className="flex-1 truncate text-lg font-bold">{team.name}</span>
                {rank === 1 && <Trophy size={18} className="text-accent" />}
                <span
                  className={cn(
                    "font-display text-xl tabular",
                    team.score < 0 ? "text-danger" : "",
                  )}
                >
                  {formatScore(team.score)}
                </span>
                <span
                  className={cn(
                    "w-24 text-right text-[10px] font-bold tracking-wider",
                    revealedOnDisplay ? "text-success" : "text-ink-dim",
                  )}
                >
                  {revealedOnDisplay ? "ODHALENO" : "SKRYTO"}
                </span>
              </li>
            );
          })}
        </ul>
        {podium.isTie && (
          <p className="mt-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
            Na prvním místě je REMÍZA. Případný tie-break vyřešte ručně úpravou
            skóre (kliknutím na skóre na boardu) a vraťte se sem přes Undo.
          </p>
        )}

        {/* Fyzické odměny a tresty — body nijak nemění. */}
        <div className="mt-5 rounded-xl border border-line bg-elevated p-4">
          <h2 className="text-[10px] font-bold tracking-[0.25em] text-accent">
            {FINAL_CONSEQUENCES.title}
          </h2>
          {consequences.available && consequences.winner && consequences.last ? (
            <>
              <div className="mt-2 space-y-1.5 text-sm">
                <p>
                  <b className="text-accent">
                    {FINAL_CONSEQUENCES.winner.label} · {consequences.winner.name}
                  </b>{" "}
                  — {FINAL_CONSEQUENCES.winner.text}
                </p>
                <p className="text-xs text-ink-dim">{FINAL_CONSEQUENCES.winner.note}</p>
                <p>
                  <b className="text-danger">
                    {consequences.lastRank}. místo · {consequences.last.name}
                  </b>{" "}
                  — {FINAL_CONSEQUENCES.last.text}
                </p>
                <p className="text-xs text-ink-dim">{FINAL_CONSEQUENCES.last.note}</p>
                <p className="text-xs text-ink-dim">{FINAL_CONSEQUENCES.neutral}</p>
              </div>
              <ul className="mt-3 space-y-1 border-t border-line pt-2">
                {FINAL_CONSEQUENCES.hostReminders.map((r) => (
                  <li key={r} className="flex gap-2 text-xs text-ink-dim">
                    <span className="shrink-0 text-warning">!</span>
                    {r}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm text-warning">
              {consequences.blockedReason ??
                "Pořadí zatím není jednoznačné — následky se nevyhlašují."}
            </p>
          )}
        </div>
      </section>

      <aside className="flex flex-col gap-3">
        <div className="rounded-2xl border border-line bg-surface p-4 text-sm text-ink-dim">
          Projektor odhaluje pódium postupně — od posledního místa k vítězi.
        </div>
        {!podium.done && (
          <Button
            variant="primary"
            size="xl"
            className="font-display tracking-wide"
            onClick={() => dispatch({ type: "FINISHED_REVEAL_NEXT" })}
          >
            <ChevronRight size={20} />
            {podium.remainingLosers > 0
              ? `ODHALIT ${podium.remainingLosers + 1}. MÍSTO`
              : podium.winnerRevealed
                ? "ZOBRAZIT TABULKU"
                : podium.isTie
                  ? "ODHALIT REMÍZU"
                  : "ODHALIT VÍTĚZE"}
          </Button>
        )}
        {!podium.done && (
          <Button variant="ghost" onClick={() => dispatch({ type: "FINISHED_REVEAL_ALL" })}>
            Odhalit vše najednou
          </Button>
        )}

        <div className="mt-auto flex flex-col gap-2">
          <Button variant="secondary" onClick={doExport}>
            <Download size={16} />
            EXPORTOVAT VÝSLEDKY (JSON)
          </Button>
          {confirmNew ? (
            <div className="rounded-xl border border-danger/50 bg-danger/10 p-3">
              <p className="text-sm text-danger">Smazat hru a začít novou?</p>
              <div className="mt-2 flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    clearSave();
                    dispatch({ type: "NEW_GAME" });
                  }}
                >
                  ANO, NOVÁ HRA
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmNew(false)}>
                  Zpět
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmNew(true)}>
              <RotateCcw size={16} />
              Nová hra
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
