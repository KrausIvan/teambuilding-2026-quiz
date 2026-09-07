"use client";

import { Bug, ChevronUp } from "lucide-react";
import { useState } from "react";
import { QUESTIONS } from "@/content/game";
import { ROUNDS_TOTAL } from "@/content/config";
import { useHost } from "@/lib/host-context";
import { clearSave } from "@/lib/persistence";

/* ============================================================
   Dev/debug panel — jen s ?debug=1 v URL.
   ============================================================ */

export function DebugPanel() {
  const { state, dispatch } = useHost();
  const [open, setOpen] = useState(false);

  const burnRound = () => {
    // označí zbývající otázky kola jako odehrané (rychlý posun hry)
    let played = state.playedThisRound;
    for (const q of QUESTIONS) {
      if (played >= state.teams.length) break;
      if (!state.usedQuestionIds.includes(q.id)) {
        dispatch({ type: "SELECT_QUESTION", questionId: q.id });
        dispatch({ type: "RESOLVE_QUESTION", outcome: "correct" });
        played++;
      }
    }
  };

  return (
    <div className="fixed bottom-3 left-3 z-40 text-xs">
      {open ? (
        <div className="w-64 rounded-xl border border-line bg-elevated p-3 shadow-card">
          <div className="mb-2 flex items-center gap-1.5 font-bold text-warning">
            <Bug size={13} />
            DEBUG
            <button
              onClick={() => setOpen(false)}
              className="ml-auto rounded p-1 hover:bg-white/10"
              aria-label="Sbalit debug panel"
            >
              <ChevronUp size={13} className="rotate-180" />
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: ROUNDS_TOTAL }, (_, i) => (
              <button
                key={i}
                onClick={() => dispatch({ type: "DEBUG_SET_ROUND", round: i + 1 })}
                className="rounded border border-line px-1 py-1 hover:bg-white/10"
              >
                K{i + 1}
              </button>
            ))}
          </div>
          <div className="mt-1.5 grid gap-1">
            <DebugBtn onClick={burnRound}>Dohrát kolo (auto správně)</DebugBtn>
            <DebugBtn onClick={() => dispatch({ type: "DEBUG_FINISH_GAME" })}>
              Skočit na finále
            </DebugBtn>
            <DebugBtn onClick={() => dispatch({ type: "TRIGGER_LAVA" })}>
              Trigger láva
            </DebugBtn>
            <DebugBtn
              onClick={() =>
                dispatch({
                  type: "MANUAL_SCORE",
                  teamId: state.teams[0].id,
                  delta: 100,
                })
              }
            >
              +100 prvnímu týmu
            </DebugBtn>
            <DebugBtn
              onClick={() => {
                clearSave();
                window.location.reload();
              }}
            >
              Smazat uložení + reload
            </DebugBtn>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 rounded-full border border-line bg-elevated/80 px-2 py-1 text-ink-dim opacity-50 transition hover:opacity-100"
        >
          <Bug size={12} />
          debug
        </button>
      )}
    </div>
  );
}

function DebugBtn({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded border border-line px-2 py-1 text-left hover:bg-white/10"
    >
      {children}
    </button>
  );
}
