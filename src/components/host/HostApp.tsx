"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import { LavaOverlay } from "@/components/common/LavaOverlay";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { DebugPanel } from "@/components/host/DebugPanel";
import { HistoryPanel } from "@/components/host/HistoryPanel";
import { HostBoard } from "@/components/host/HostBoard";
import { HostEffectsBar } from "@/components/host/HostEffectsBar";
import { HostNowHint } from "@/components/host/HostNowHint";
import { RulesGuide } from "@/components/host/RulesGuide";
import { HostFinished } from "@/components/host/HostFinished";
import { LavaResolvePanel } from "@/components/host/HostLava";
import {
  HostMinigame,
  HostMinigameResults,
  HostRoundComplete,
} from "@/components/host/HostMinigame";
import { HostPregame } from "@/components/host/HostPregame";
import { HostQuestion } from "@/components/host/HostQuestion";
import { HostSetup } from "@/components/host/HostSetup";
import { HostTopBar } from "@/components/host/HostTopBar";
import { ScoreEditor } from "@/components/host/ScoreEditor";
import { SettingsDialog } from "@/components/host/SettingsDialog";
import { ShortcutHelp } from "@/components/host/ShortcutHelp";
import { sound } from "@/lib/audio";
import { HostGameProvider, useHost } from "@/lib/host-context";
import { getActiveQuestion } from "@/lib/selectors";
import { toggleFullscreen } from "@/lib/util";

/* ============================================================
   /host — moderátorská aplikace.
   ============================================================ */

export interface HostUiState {
  settings: boolean;
  history: boolean;
  help: boolean;
  guide: boolean;
  scoreEditorTeamId: string | null;
}

export type SetHostUi = Dispatch<SetStateAction<HostUiState>>;

export default function HostApp() {
  return (
    <HostGameProvider>
      <HostInner />
    </HostGameProvider>
  );
}

const noopSubscribe = () => () => {};

function HostInner() {
  const host = useHost();
  const { state, dispatch, boot } = host;
  const [ui, setUi] = useState<HostUiState>({
    settings: false,
    history: false,
    help: false,
    guide: false,
    scoreEditorTeamId: null,
  });
  const debugAllowed = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).has("debug"),
    () => false,
  );

  useHostShortcuts(ui, setUi);

  if (boot === "loading") {
    return (
      <div className="flex h-dvh items-center justify-center text-ink-dim">
        Načítání…
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <HostTopBar setUi={setUi} />
      <HostNowHint />
      <HostEffectsBar />

      <main className="min-h-0 flex-1 overflow-y-auto thin-scroll">
        <PhaseView setUi={setUi} />
      </main>

      {boot === "resume-prompt" && <ResumePrompt />}

      <ScoreEditor
        teamId={ui.scoreEditorTeamId}
        onClose={() => setUi((u) => ({ ...u, scoreEditorTeamId: null }))}
      />
      <HistoryPanel open={ui.history} onClose={() => setUi((u) => ({ ...u, history: false }))} />
      <SettingsDialog
        open={ui.settings}
        onClose={() => setUi((u) => ({ ...u, settings: false }))}
      />
      <ShortcutHelp open={ui.help} onClose={() => setUi((u) => ({ ...u, help: false }))} />
      <RulesGuide open={ui.guide} onClose={() => setUi((u) => ({ ...u, guide: false }))} />
      {debugAllowed && <DebugPanel />}

      {state.lava && (
        <LavaOverlay lava={state.lava}>
          {state.lava.stage === "resolve" ? (
            <LavaResolvePanel />
          ) : (
            <button
              onClick={() => dispatch({ type: "CANCEL_LAVA" })}
              className="mt-4 rounded-full border border-white/30 px-4 py-2 text-sm text-white/70 transition hover:bg-white/10"
            >
              Zrušit event
            </button>
          )}
        </LavaOverlay>
      )}
    </div>
  );
}

function PhaseView({ setUi }: { setUi: SetHostUi }) {
  const { state } = useHost();
  switch (state.phase) {
    case "setup":
      return <HostSetup />;
    case "pregame":
      return <HostPregame />;
    case "board":
      return <HostBoard setUi={setUi} />;
    case "question":
      return <HostQuestion />;
    case "round-complete":
      return <HostRoundComplete />;
    case "minigame":
      return <HostMinigame />;
    case "minigame-results":
      return <HostMinigameResults />;
    case "finished":
      return <HostFinished />;
  }
}

function ResumePrompt() {
  const { resumeSaved, startFresh } = useHost();
  const [confirmNew, setConfirmNew] = useState(false);
  return (
    <Modal open locked title="ROZEHRANÁ HRA NALEZENA">
      <p className="text-sm text-ink-dim">
        V tomto prohlížeči je uložená rozehraná hra. Chcete pokračovat tam, kde
        jste skončili?
      </p>
      <div className="mt-5 flex flex-col gap-3">
        <Button variant="primary" size="lg" onClick={resumeSaved} autoFocus>
          POKRAČOVAT VE HŘE
        </Button>
        {confirmNew ? (
          <div className="flex items-center gap-2 rounded-xl border border-danger/50 bg-danger/10 p-3">
            <span className="flex-1 text-sm text-danger">
              Opravdu? Rozehraná hra bude nenávratně smazána.
            </span>
            <Button variant="danger" size="sm" onClick={startFresh}>
              ANO, NOVÁ HRA
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmNew(false)}>
              Zpět
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="lg" onClick={() => setConfirmNew(true)}>
            NOVÁ HRA
          </Button>
        )}
      </div>
    </Modal>
  );
}

/* ---- klávesové zkratky (jen host) ---- */

function useHostShortcuts(ui: HostUiState, setUi: SetHostUi) {
  const host = useHost();
  const ref = useRef({ host, ui });

  useEffect(() => {
    ref.current = { host, ui };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { host, ui } = ref.current;
      const { state, dispatch } = host;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        dispatch({ type: "UNDO" });
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const anyModal =
        ui.settings || ui.history || ui.help || ui.guide || ui.scoreEditorTeamId !== null;

      switch (e.key) {
        case " ":
          if (state.timer && !anyModal && !state.lava) {
            e.preventDefault();
            sound.unlock();
            dispatch({ type: state.timer.running ? "TIMER_PAUSE" : "TIMER_START" });
          }
          break;
        case "r":
        case "R":
          // Challenge nemá co odhalovat — reveal jen u otázek s odpovědí.
          if (
            !anyModal &&
            state.phase === "question" &&
            state.questionPhase === "prompt" &&
            getActiveQuestion(state)?.answer
          ) {
            sound.reveal();
            dispatch({ type: "REVEAL_ANSWER" });
          }
          break;
        case "c":
        case "C":
          // Rap Battle má vlastní vyhodnocení, obecné zkratky jsou vypnuté.
          if (!anyModal && state.phase === "question" && !state.lava && !state.rapBattle) {
            sound.stopQuestionAudio();
            sound.correct();
            dispatch({ type: "RESOLVE_QUESTION", outcome: "correct" });
          }
          break;
        case "x":
        case "X":
          if (!anyModal && state.phase === "question" && !state.lava && !state.rapBattle) {
            sound.stopQuestionAudio();
            sound.wrong();
            dispatch({ type: "RESOLVE_QUESTION", outcome: "wrong" });
          }
          break;
        case "l":
        case "L":
          if (!state.lava) {
            sound.unlock();
            dispatch({ type: "TRIGGER_LAVA" });
          }
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "?":
          setUi((u) => ({ ...u, help: !u.help }));
          break;
        case "Escape":
          if (ui.scoreEditorTeamId) setUi((u) => ({ ...u, scoreEditorTeamId: null }));
          else if (ui.help) setUi((u) => ({ ...u, help: false }));
          else if (ui.guide) setUi((u) => ({ ...u, guide: false }));
          else if (ui.history) setUi((u) => ({ ...u, history: false }));
          else if (ui.settings) setUi((u) => ({ ...u, settings: false }));
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setUi]);
}
