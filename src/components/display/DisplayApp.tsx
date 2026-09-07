"use client";

import { Maximize } from "lucide-react";
import { useEffect, useState } from "react";
import { LavaOverlay } from "@/components/common/LavaOverlay";
import { DisplayBoard } from "@/components/display/DisplayBoard";
import { DisplayMinigame } from "@/components/display/DisplayMinigame";
import { DisplayQuestion } from "@/components/display/DisplayQuestion";
import {
  DisplayFinished,
  DisplayIdle,
  DisplayMinigameResults,
  DisplayPregame,
  DisplayRoundComplete,
  DisplayRules,
  DisplayTeams,
} from "@/components/display/screens";
import type { GameState, ResolutionFlash } from "@/lib/types";
import { useDisplayGame } from "@/lib/useDisplayGame";
import { cn, formatDelta, toggleFullscreen } from "@/lib/util";

/* ============================================================
   /display — projekční okno. Čistě read-only zrcadlo stavu.
   Jediný interaktivní prvek: nenápadné tlačítko fullscreen.
   ============================================================ */

export default function DisplayApp() {
  const { state } = useDisplayGame();

  // klávesa F = fullscreen i na projekci
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={cn(
        "relative h-dvh w-full overflow-hidden",
        state && !state.settings.animations && "no-anim",
      )}
    >
      {!state ? <DisplayIdle waiting /> : <PhaseScreen state={state} />}

      {state?.lava && <LavaOverlay lava={state.lava} />}
      {state && <FlashOverlay flash={state.flash} state={state} />}

      <button
        onClick={toggleFullscreen}
        aria-label="Fullscreen"
        title="Fullscreen (F)"
        className="absolute bottom-3 right-3 z-[90] rounded-full p-2 text-ink-dim opacity-20 transition hover:bg-white/10 hover:opacity-100"
      >
        <Maximize size={18} />
      </button>
    </div>
  );
}

function PhaseScreen({ state }: { state: GameState }) {
  switch (state.phase) {
    case "setup":
      return <DisplayIdle />;
    case "pregame":
      return state.pregameStep === "teams" ? (
        <DisplayTeams state={state} />
      ) : state.pregameStep === "rules" ? (
        <DisplayRules />
      ) : (
        <DisplayPregame />
      );
    case "board":
      return <DisplayBoard state={state} />;
    case "question":
      return <DisplayQuestion state={state} />;
    case "round-complete":
      return <DisplayRoundComplete state={state} />;
    case "minigame":
      return <DisplayMinigame state={state} />;
    case "minigame-results":
      return <DisplayMinigameResults state={state} />;
    case "finished":
      return <DisplayFinished state={state} />;
  }
}

/* ---- krátký feedback overlay (SPRÁVNĚ +300 / ŠPATNĚ −150 / střídačka) ---- */

const FLASH_MS = 1600;

function FlashOverlay({
  flash,
  state,
}: {
  flash: ResolutionFlash | null;
  state: GameState;
}) {
  if (!flash) return null;
  // key = flash.at → každý nový flash se namountuje čerstvě a sám se schová
  return <FlashInner key={flash.at} flash={flash} state={state} />;
}

function FlashInner({ flash, state }: { flash: ResolutionFlash; state: GameState }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const remaining = Math.max(0, FLASH_MS - (Date.now() - flash.at));
    const id = setTimeout(() => setVisible(false), remaining);
    return () => clearTimeout(id);
  }, [flash.at]);

  if (!visible) return null;
  const team = state.teams.find((t) => t.id === flash.teamId);
  const isTask =
    flash.questionType === "challenge" || flash.questionType === "search";

  let word: string;
  let color: string;
  if (flash.word) {
    word = flash.word;
    color = flash.delta < 0 ? "var(--danger)" : "var(--success)";
  } else if (flash.outcome === "correct") {
    word = isTask ? "SPLNĚNO" : "SPRÁVNĚ";
    color = "var(--success)";
  } else if (flash.outcome === "wrong") {
    word = isTask ? "NESPLNĚNO" : "ŠPATNĚ";
    color = "var(--danger)";
  } else if (flash.outcome === "skip") {
    word = "BEZ ODPOVĚDI";
    color = "var(--text-secondary)";
  } else {
    word = "NA STŘÍDAČKU";
    color = "var(--warning)";
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-black/60 animate-fade-in">
      <div className="text-center animate-zoom-big">
        <div
          className="font-display text-[clamp(3rem,10vw,8rem)] leading-none"
          style={{ color, textShadow: `0 0 60px ${color}` }}
        >
          {word}
        </div>
        {flash.delta !== 0 && (
          <div
            className="mt-2 font-display text-[clamp(2rem,6vw,4.5rem)] tabular"
            style={{ color }}
          >
            {formatDelta(flash.delta)}
          </div>
        )}
        <div className="mt-3 text-[clamp(1.2rem,2.5vw,2rem)] font-bold text-ink">
          {flash.kind === "lava" ? flash.label : team?.name}
        </div>
      </div>
    </div>
  );
}
