"use client";

import {
  BookOpen,
  ExternalLink,
  Flame,
  History,
  Maximize,
  Settings,
  Undo2,
  Volume2,
  VolumeX,
  Keyboard,
} from "lucide-react";
import { SmworksLogo } from "@/components/common/BrandLogo";
import type { SetHostUi } from "@/components/host/HostApp";
import { ROUNDS_TOTAL } from "@/content/config";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import { getCurrentTeam } from "@/lib/selectors";
import { cn, toggleFullscreen } from "@/lib/util";

/* ============================================================
   Horní lišta hosta — vždy dostupné akce.
   ============================================================ */

export function HostTopBar({ setUi }: { setUi: SetHostUi }) {
  const { state, dispatch, displayConnected, openDisplay } = useHost();
  const team = getCurrentTeam(state);
  const inRounds = !["setup", "pregame", "finished"].includes(state.phase);
  const lastUndo = state.past[state.past.length - 1];

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/70 px-4 backdrop-blur">
      {/* Vědomá odchylka: logomanuál žádá min. 54 px výšky a ochrannou zónu
          1b, což se do operátorské lišty nevejde. Držíme 26 px — stejnou
          velikost, jakou má logo v hlavičce samotného smworks.cz — a
          dopřáváme mu aspoň vodorovný odstup. */}
      <div className="flex items-center gap-4 pr-4">
        <SmworksLogo className="h-[26px]" />
        <span className="font-display text-lg text-accent">RISKuj</span>
      </div>

      {inRounds && (
        <>
          <span className="rounded-xl border border-line bg-elevated px-2.5 py-1 text-xs font-bold tracking-wider text-ink-dim">
            KOLO {state.currentRound} / {ROUNDS_TOTAL}
          </span>
          {team && (
            <span
              className="flex items-center gap-2 rounded-xl border border-line bg-elevated px-2.5 py-1 text-xs font-bold"
              title="Tým na tahu"
            >
              <span className="size-2 rounded-full" style={{ background: team.color }} />
              <span className="max-w-36 truncate">{team.name}</span>
            </span>
          )}
        </>
      )}

      {/* 🌋 LÁVA — výrazné, oddělené od ostatních tlačítek */}
      <button
        onClick={() => {
          sound.unlock();
          dispatch({ type: "TRIGGER_LAVA" });
        }}
        disabled={!!state.lava}
        className="ml-6 flex items-center gap-2 rounded-full border border-accent/60 bg-accent/15 px-4 py-1.5 text-sm font-bold tracking-wide text-accent-strong transition hover:bg-accent/30 hover:text-white disabled:opacity-40"
        title="Zem je láva! (L)"
      >
        <Flame size={16} />
        ZEM JE LÁVA
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={() => setUi((u) => ({ ...u, guide: !u.guide }))}
          className="flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent/20"
          title="Moderátorský tahák — pravidla, checklist, připravenost"
        >
          <BookOpen size={14} />
          TAHÁK
        </button>

        <button
          onClick={() => dispatch({ type: "UNDO" })}
          disabled={!lastUndo}
          className="flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-white/10 disabled:opacity-35"
          title={lastUndo ? `Vrátit: ${lastUndo.label} (Ctrl+Z)` : "Není co vracet"}
        >
          <Undo2 size={14} />
          UNDO
        </button>

        <button
          onClick={openDisplay}
          className="flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs font-semibold transition hover:bg-white/10"
          title="Otevřít projekční okno"
        >
          <span
            className={cn(
              "size-2 rounded-full",
              displayConnected ? "bg-success" : "border border-ink-dim bg-transparent",
            )}
            title={displayConnected ? "Display připojen" : "Display nenalezen"}
          />
          DISPLAY
          <ExternalLink size={13} />
        </button>

        <IconBtn
          label="Historie bodů"
          onClick={() => setUi((u) => ({ ...u, history: !u.history }))}
        >
          <History size={16} />
        </IconBtn>

        <IconBtn
          label={state.settings.muted ? "Zapnout zvuk" : "Ztlumit zvuk"}
          onClick={() => {
            sound.unlock();
            dispatch({
              type: "UPDATE_SETTINGS",
              patch: { muted: !state.settings.muted },
            });
          }}
        >
          {state.settings.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </IconBtn>

        <IconBtn label="Fullscreen (F)" onClick={toggleFullscreen}>
          <Maximize size={16} />
        </IconBtn>

        <IconBtn
          label="Klávesové zkratky (?)"
          onClick={() => setUi((u) => ({ ...u, help: !u.help }))}
        >
          <Keyboard size={16} />
        </IconBtn>

        <IconBtn
          label="Nastavení"
          onClick={() => setUi((u) => ({ ...u, settings: !u.settings }))}
        >
          <Settings size={16} />
        </IconBtn>
      </div>
    </header>
  );
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-full p-2 text-ink-dim transition hover:bg-white/10 hover:text-ink"
    >
      {children}
    </button>
  );
}
