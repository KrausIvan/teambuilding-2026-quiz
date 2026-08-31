"use client";

import { Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/common/Button";
import { TimerView } from "@/components/common/TimerView";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";

/* ============================================================
   Ovládání časomíry — sdílené pro otázky, minihry i Rap Battle.
   Timer se nikdy nespouští sám; start je vždy na moderátorovi.
   ============================================================ */

export function TimerControls({ label }: { label?: string }) {
  const { state, dispatch } = useHost();
  const timer = state.timer;
  if (!timer) return null;

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      {label && (
        <div className="mb-2 text-center text-[10px] font-bold tracking-[0.25em] text-ink-dim">
          {label}
        </div>
      )}
      <div className="flex justify-center">
        <TimerView timer={timer} size="lg" />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        <Button
          variant={timer.running ? "warning" : "primary"}
          size="sm"
          className="col-span-2"
          onClick={() => {
            sound.unlock();
            dispatch({ type: timer.running ? "TIMER_PAUSE" : "TIMER_START" });
          }}
          title="Mezerník"
        >
          {timer.running ? <Pause size={14} /> : <Play size={14} />}
          {timer.running ? "PAUZA" : "START"}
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
  );
}
