"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { Scoreboard } from "@/components/common/Scoreboard";
import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import { MINIGAME_BY_ID } from "@/content/minigames";
import { ROUNDS_TOTAL } from "@/content/config";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import {
  activeBenches,
  getActiveMinigame,
  getLastMinigameResult,
  getUpcomingMinigame,
} from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   Konec kola → minihra → výsledky minihry.
   ============================================================ */

export function HostRoundComplete() {
  const { state, dispatch } = useHost();
  const minigame = getUpcomingMinigame(state);

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center gap-6 p-6 text-center">
      <div>
        <div className="font-display text-4xl tracking-wide">
          KOLO {state.currentRound} DOKONČENO
        </div>
        <div className="mt-2 text-ink-dim">
          {state.playedThisRound} / {state.teams.length} týmů odehrálo
        </div>
      </div>

      {minigame && (
        <div className="w-full rounded-2xl border border-line bg-surface p-5 text-left">
          <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
            NÁSLEDUJE MINIHRA {state.currentRound}
          </div>
          <div className="mt-1 flex items-center gap-2 font-display text-2xl text-accent">
            {minigame.title}
            {minigame.mock && (
              <span className="rounded-lg border border-warning/50 bg-warning/10 px-2 py-0.5 text-xs font-bold text-warning">
                MOCK
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-ink-dim">{minigame.description}</p>
          {minigame.owner && (
            <p className="mt-1 text-xs font-bold text-ink-dim">
              Vede: {minigame.owner}
            </p>
          )}
        </div>
      )}

      <Button
        variant="primary"
        size="xl"
        className="font-display tracking-wide"
        onClick={() => dispatch({ type: "START_MINIGAME" })}
      >
        <Play size={20} />
        SPUSTIT MINIHRU
      </Button>

      <div className="w-full">
        <Scoreboard
          teams={state.teams}
          benches={activeBenches(state)}
          variant="host"
          animations={state.settings.animations}
        />
      </div>
    </div>
  );
}

export function HostMinigame() {
  const { state, dispatch } = useHost();
  const mg = getActiveMinigame(state);
  const [rankingOpen, setRankingOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  if (!mg) return null;
  const publicImages = (mg.images ?? []).filter((i) => !i.hostOnly);
  const hostImages = (mg.images ?? []).filter((i) => i.hostOnly);
  const img = publicImages[state.minigameImageIndex];

  return (
    <div className="flex h-full gap-4 p-4">
      <section className="min-w-0 flex-1 overflow-y-auto thin-scroll rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold tracking-widest text-black">
            MINIHRA {state.currentRound}
          </span>
          <span className="font-display text-2xl">{mg.title}</span>
          {mg.owner && (
            <span className="rounded-lg border border-line px-2 py-0.5 text-xs font-bold text-ink-dim">
              vede: {mg.owner}
            </span>
          )}
          {mg.mock && (
            <span className="rounded-lg border border-warning/50 bg-warning/10 px-2 py-0.5 text-xs font-bold text-warning">
              MOCK
            </span>
          )}
        </div>

        <p className="mt-3 text-lg">{mg.description}</p>

        <ol className="mt-4 space-y-1.5">
          {mg.instructions.map((line, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <span className="font-display text-ink-dim">{i + 1}.</span>
              {line}
            </li>
          ))}
        </ol>

        {mg.hostNotes && mg.hostNotes.length > 0 && (
          <div className="mt-4 rounded-xl border border-warning/40 bg-warning/5 p-3">
            <div className="text-[10px] font-bold tracking-[0.25em] text-warning">
              POZNÁMKY PRO MODERÁTORA
            </div>
            <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-sm text-ink-dim">
              {mg.hostNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        {img && (
          <div className="mt-5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-widest text-ink-dim">
                {img.label ?? "OBRÁZEK"} — na projektoru
              </span>
              {publicImages.length > 1 && (
                <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-dim">
                  <button
                    onClick={() =>
                      dispatch({ type: "MINIGAME_IMAGE", index: state.minigameImageIndex - 1 })
                    }
                    disabled={state.minigameImageIndex === 0}
                    className="rounded-lg border border-line p-1.5 hover:bg-white/10 disabled:opacity-30"
                    aria-label="Předchozí záběr"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {state.minigameImageIndex + 1} / {publicImages.length}
                  <button
                    onClick={() =>
                      dispatch({ type: "MINIGAME_IMAGE", index: state.minigameImageIndex + 1 })
                    }
                    disabled={state.minigameImageIndex >= publicImages.length - 1}
                    className="rounded-lg border border-line p-1.5 hover:bg-white/10 disabled:opacity-30"
                    aria-label="Další záběr"
                  >
                    <ChevronRight size={14} />
                  </button>
                </span>
              )}
            </div>
            <SmartImage
              src={img.src}
              alt={img.label ?? "Obrázek minihry"}
              hostHint
              className="mt-2 max-h-72 w-full rounded-xl border border-line object-contain"
            />
          </div>
        )}

        {hostImages.length > 0 && (
          <div className="mt-5">
            <button
              onClick={() => setShowGuide((g) => !g)}
              className="flex items-center gap-2 text-xs font-bold tracking-widest text-ink-dim transition hover:text-ink"
            >
              {showGuide ? <EyeOff size={14} /> : <Eye size={14} />}
              NÁVOD — JEN PRO MODERÁTORA
            </button>
            {showGuide &&
              hostImages.map((hi) => (
                <SmartImage
                  key={hi.src}
                  src={hi.src}
                  alt={hi.label ?? "Návod"}
                  hostHint
                  className="mt-2 max-h-72 rounded-xl border border-warning/40 object-contain"
                />
              ))}
          </div>
        )}
      </section>

      <aside className="flex w-80 shrink-0 flex-col gap-3">
        {state.timer && (
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex justify-center">
              <TimerView timer={state.timer} size="lg" />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              <Button
                variant={state.timer.running ? "warning" : "primary"}
                size="sm"
                className="col-span-2"
                onClick={() => {
                  sound.unlock();
                  dispatch({
                    type: state.timer?.running ? "TIMER_PAUSE" : "TIMER_START",
                  });
                }}
                title="Mezerník"
              >
                {state.timer.running ? <Pause size={14} /> : <Play size={14} />}
                {state.timer.running ? "PAUZA" : "START"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => dispatch({ type: "TIMER_RESET" })}
                title="Reset časomíry"
              >
                <RotateCcw size={14} />
              </Button>
              <div className="flex gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 px-1"
                  onClick={() => dispatch({ type: "TIMER_ADJUST", deltaSeconds: -10 })}
                  title="−10 s"
                >
                  <Minus size={12} />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 px-1"
                  onClick={() => dispatch({ type: "TIMER_ADJUST", deltaSeconds: 10 })}
                  title="+10 s"
                >
                  <Plus size={12} />
                </Button>
              </div>
            </div>
          </div>
        )}

        <Button
          variant="primary"
          size="xl"
          className="font-display tracking-wide"
          onClick={() => setRankingOpen(true)}
        >
          <Trophy size={20} />
          VYHODNOTIT MINIHRU
        </Button>

        <div className="mt-auto">
          <Scoreboard
            teams={state.teams}
            benches={activeBenches(state)}
            variant="host"
            animations={state.settings.animations}
          />
        </div>
      </aside>

      <RankingModal open={rankingOpen} onClose={() => setRankingOpen(false)} />
    </div>
  );
}

/* ---- vyhodnocení: pořadí (drag/šipky) nebo vlastní body ---- */

function RankingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useHost();
  const [mode, setMode] = useState<"ranking" | "manual">("ranking");
  const [order, setOrder] = useState<string[]>(() => state.teams.map((t) => t.id));
  const [points, setPoints] = useState<Record<string, string>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setOrder(next);
  };

  const confirm = () => {
    if (mode === "ranking") {
      dispatch({
        type: "RESOLVE_MINIGAME",
        mode: "ranking",
        placements: order.map((teamId, i) => ({ teamId, place: i + 1 })),
      });
    } else {
      const parsed: Record<string, number> = {};
      for (const t of state.teams) parsed[t.id] = Number(points[t.id] ?? 0) || 0;
      dispatch({ type: "RESOLVE_MINIGAME", mode: "manual", points: parsed });
    }
    sound.correct();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="VYHODNOCENÍ MINIHRY" wide>
      <div className="mb-4 flex gap-2">
        <Button
          variant={mode === "ranking" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("ranking")}
        >
          Seřadit týmy
        </Button>
        <Button
          variant={mode === "manual" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("manual")}
        >
          Vlastní body
        </Button>
      </div>

      {mode === "ranking" ? (
        <ul className="flex flex-col gap-2">
          {order.map((teamId, i) => {
            const team = state.teams.find((t) => t.id === teamId);
            if (!team) return null;
            const pts = state.settings.minigamePlacementPoints[i + 1] ?? 0;
            return (
              <li
                key={teamId}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null) move(dragIndex, i);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={cn(
                  "flex cursor-grab items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5",
                  dragIndex === i && "opacity-40",
                )}
              >
                <span className="w-7 font-display text-xl text-accent">{i + 1}.</span>
                <span className="size-3 rounded-full" style={{ background: team.color }} />
                <span className="flex-1 truncate font-bold">{team.name}</span>
                <span className="rounded-lg bg-elevated px-2 py-1 text-sm font-bold text-success">
                  +{pts}
                </span>
                <button
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  className="rounded p-1.5 text-ink-dim hover:bg-white/10 disabled:opacity-25"
                  aria-label="Posunout výš"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  onClick={() => move(i, i + 1)}
                  disabled={i === order.length - 1}
                  className="rounded p-1.5 text-ink-dim hover:bg-white/10 disabled:opacity-25"
                  aria-label="Posunout níž"
                >
                  <ChevronDown size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="flex flex-col gap-2">
          {state.teams.map((team) => (
            <li
              key={team.id}
              className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5"
            >
              <span className="size-3 rounded-full" style={{ background: team.color }} />
              <span className="flex-1 truncate font-bold">{team.name}</span>
              <input
                type="number"
                step={10}
                value={points[team.id] ?? "0"}
                onChange={(e) =>
                  setPoints((p) => ({ ...p, [team.id]: e.target.value }))
                }
                aria-label={`Body pro ${team.name}`}
                className="w-24 rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-right font-bold tabular outline-none focus:border-accent/60"
              />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Zrušit
        </Button>
        <Button variant="primary" size="lg" onClick={confirm}>
          POTVRDIT A PŘIČÍST BODY
        </Button>
      </div>
    </Modal>
  );
}

export function HostMinigameResults() {
  const { state, dispatch } = useHost();
  const result = getLastMinigameResult(state);
  const mg = result ? MINIGAME_BY_ID[result.minigameId] : null;
  const last = state.currentRound >= ROUNDS_TOTAL;

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-[10px] font-bold tracking-[0.3em] text-ink-dim">
          VÝSLEDKY MINIHRY {result?.round}
        </div>
        <div className="mt-1 font-display text-3xl text-accent">{mg?.title}</div>
      </div>

      {result && (
        <ul className="w-full space-y-2">
          {[...result.placements]
            .sort((a, b) => a.place - b.place)
            .map((p) => {
              const team = state.teams.find((t) => t.id === p.teamId);
              return (
                <li
                  key={p.teamId}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5"
                >
                  <span className="w-8 font-display text-xl text-accent">{p.place}.</span>
                  <span className="size-3 rounded-full" style={{ background: team?.color }} />
                  <span className="flex-1 truncate font-bold">{team?.name}</span>
                  <span className="font-display text-success">+{p.points}</span>
                </li>
              );
            })}
        </ul>
      )}

      <Button
        variant="primary"
        size="xl"
        className="font-display tracking-wide"
        onClick={() => dispatch({ type: "CONTINUE_AFTER_MINIGAME" })}
      >
        {last ? "ZOBRAZIT FINÁLNÍ VÝSLEDKY" : `POKRAČOVAT — KOLO ${state.currentRound + 1}`}
      </Button>
    </div>
  );
}
