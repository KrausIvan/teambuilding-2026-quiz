"use client";

import {
  Check,
  Eye,
  EyeOff,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import { useState } from "react";
import { AudioVisual } from "@/components/common/AudioVisual";
import { Button } from "@/components/common/Button";
import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import { CATEGORY_BY_ID } from "@/content/game";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import { getActiveQuestion, getCurrentTeam } from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   Otevřená otázka — ovládací centrum moderátora.
   Odpověď je schovaná za „náhledem“ (aby ji host nepřečetl omylem)
   a na projektor jde až tlačítkem UKÁZAT ODPOVĚĎ.
   ============================================================ */

export function HostQuestion() {
  const { state, dispatch } = useHost();
  const q = getActiveQuestion(state);
  const team = getCurrentTeam(state);
  const [peek, setPeek] = useState(false);

  if (!q) return null;
  const cat = CATEGORY_BY_ID[q.categoryId];
  const isTask = q.type === "challenge" || q.type === "search";
  const revealed = state.questionPhase === "answer";
  const wrongDelta = Math.round(q.points * state.settings.wrongPenaltyFactor);

  const maxPlays = 1 + state.settings.audioMaxReplays;
  const audio = state.audio;

  const playAudio = () => {
    sound.unlock();
    void sound.playQuestionAudio(q.audioSrc, {
      onStart: (durationMs, mockTone) =>
        dispatch({ type: "AUDIO_PLAYING", durationMs, mockTone }),
      onEnd: () => dispatch({ type: "AUDIO_ENDED" }),
    });
  };

  const stopAudio = () => {
    sound.stopQuestionAudio();
    dispatch({ type: "AUDIO_STOP" });
  };

  const resolve = (outcome: "correct" | "wrong" | "skip") => {
    sound.stopQuestionAudio();
    if (outcome === "correct") sound.correct();
    if (outcome === "wrong") sound.wrong();
    dispatch({ type: "RESOLVE_QUESTION", outcome });
  };

  return (
    <div className="flex h-full gap-4 p-4">
      {/* ===== Obsah otázky ===== */}
      <section className="min-w-0 flex-1 overflow-y-auto thin-scroll rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-lg px-2.5 py-1 text-xs font-bold tracking-widest text-black"
            style={{ background: cat?.color }}
          >
            {cat?.label}
          </span>
          <span className="font-display text-2xl text-accent">{q.points}</span>
          {q.owner && (
            <span className="rounded-lg border border-line px-2 py-0.5 text-xs font-bold text-ink-dim">
              vede: {q.owner}
            </span>
          )}
          {q.mock && (
            <span className="rounded-lg border border-warning/50 bg-warning/10 px-2 py-0.5 text-xs font-bold text-warning">
              MOCK
            </span>
          )}
          {q.title && <span className="ml-auto text-sm text-ink-dim">{q.title}</span>}
        </div>

        <p className="mt-4 text-2xl font-semibold leading-snug">{q.prompt}</p>

        {q.imageSrc && (
          <SmartImage
            src={q.imageSrc}
            alt="Obrázek otázky"
            hostHint
            className="mt-4 max-h-64 rounded-xl border border-line object-contain"
          />
        )}

        {q.type === "audio" && audio && (
          <div className="mt-5">
            <AudioVisual audio={audio} size="md" />
          </div>
        )}

        {q.instructions && q.instructions.length > 0 && (
          <ol className="mt-5 space-y-1.5">
            {q.instructions.map((line, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="font-display text-ink-dim">{i + 1}.</span>
                {line}
              </li>
            ))}
          </ol>
        )}

        {q.hostNotes && q.hostNotes.length > 0 && (
          <div className="mt-5 rounded-xl border border-warning/40 bg-warning/5 p-3">
            <div className="text-[10px] font-bold tracking-[0.25em] text-warning">
              POZNÁMKY PRO MODERÁTORA
            </div>
            <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-sm text-ink-dim">
              {q.hostNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        {(q.answer || q.explanation) && (
          <div className="mt-6 rounded-xl border border-line bg-elevated p-4">
            <button
              onClick={() => setPeek((p) => !p)}
              className="flex items-center gap-2 text-xs font-bold tracking-widest text-ink-dim transition hover:text-ink"
            >
              {peek || revealed ? <EyeOff size={14} /> : <Eye size={14} />}
              ODPOVĚĎ — JEN PRO TVOJE OČI
            </button>
            <div
              className={cn(
                "mt-2 transition",
                peek || revealed ? "" : "select-none blur-md",
              )}
              aria-hidden={!(peek || revealed)}
            >
              <div className="text-xl font-bold text-accent">{q.answer ?? "—"}</div>
              {q.explanation && (
                <div className="mt-1 text-sm text-ink-dim">{q.explanation}</div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ===== Ovládání ===== */}
      <aside className="flex w-80 shrink-0 flex-col gap-3 overflow-y-auto thin-scroll">
        {team && (
          <div
            className="flex items-center gap-2 rounded-xl border-2 px-3 py-2"
            style={{ borderColor: team.color }}
          >
            <span aria-hidden>{team.icon}</span>
            <span className="truncate font-bold">{team.name}</span>
            <span className="ml-auto text-xs text-ink-dim">odpovídá</span>
          </div>
        )}

        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex justify-center">
            <TimerView timer={state.timer} size="lg" />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            <Button
              variant={state.timer?.running ? "warning" : "primary"}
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
              {state.timer?.running ? <Pause size={14} /> : <Play size={14} />}
              {state.timer?.running ? "PAUZA" : "START"}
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
                10
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="flex-1 px-1"
                onClick={() => dispatch({ type: "TIMER_ADJUST", deltaSeconds: 10 })}
                title="+10 s"
              >
                <Plus size={12} />
                10
              </Button>
            </div>
          </div>
        </div>

        {q.type === "audio" && audio && (
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-ink-dim">
              <span className="font-bold tracking-widest">ZNĚLKA</span>
              <span>
                přehrání {audio.playsUsed} / {maxPlays}
              </span>
            </div>
            {audio.missing && (
              <div className="mt-2 rounded-lg border border-warning/50 bg-warning/10 px-2 py-1.5 text-xs text-warning">
                Audio asset pending — hraje se náhradní tón.
              </div>
            )}
            <div className="mt-3 flex gap-2">
              {audio.status === "playing" ? (
                <Button variant="danger" size="md" className="flex-1" onClick={stopAudio}>
                  <Square size={14} />
                  STOP
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  disabled={audio.playsUsed >= maxPlays}
                  onClick={playAudio}
                >
                  <Play size={14} />
                  {audio.playsUsed === 0 ? "PŘEHRÁT" : "PŘEHRÁT ZNOVU"}
                </Button>
              )}
            </div>
          </div>
        )}

        {!isTask && (
          <Button
            variant={revealed ? "secondary" : "warning"}
            size="lg"
            disabled={revealed}
            onClick={() => {
              sound.reveal();
              dispatch({ type: "REVEAL_ANSWER" });
            }}
            title="Klávesa R"
          >
            <Eye size={18} />
            {revealed ? "ODPOVĚĎ JE NA PROJEKTORU" : "UKÁZAT ODPOVĚĎ"}
          </Button>
        )}

        <div className="mt-1 flex flex-col gap-4">
          <Button
            variant="success"
            size="xl"
            className="font-display tracking-wide"
            onClick={() => resolve("correct")}
            title="Klávesa C"
          >
            <Check size={22} />
            {isTask ? "SPLNĚNO" : "SPRÁVNĚ"} +{q.points}
          </Button>
          <Button
            variant="danger"
            size="xl"
            className="font-display tracking-wide"
            onClick={() => resolve("wrong")}
            title="Klávesa X"
          >
            <X size={22} />
            {isTask ? "NESPLNĚNO" : "ŠPATNĚ"} −{wrongDelta}
          </Button>
        </div>

        <div className="mt-auto flex gap-2 pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="flex-1"
            onClick={() => resolve("skip")}
            title="Otázka propadne bez bodů a hraje další tým"
          >
            Přeskočit (bez bodů)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1"
            onClick={() => {
              sound.stopQuestionAudio();
              dispatch({ type: "CANCEL_QUESTION" });
            }}
            title="Vrátí otázku na board, tým vybírá znovu"
          >
            Zrušit (vrátit)
          </Button>
        </div>
      </aside>
    </div>
  );
}
