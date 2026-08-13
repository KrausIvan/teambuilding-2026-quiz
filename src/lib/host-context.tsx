"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import { TIMER_WARNING_SECONDS, LAVA_INTRO_MS } from "@/content/config";
import { sound } from "@/lib/audio";
import { clearSave, loadGame, saveGame } from "@/lib/persistence";
import { createInitialState, gameReducer, type GameAction } from "@/lib/reducer";
import { createSyncChannel, type SyncChannel } from "@/lib/sync";
import type { GameState } from "@/lib/types";

/* ============================================================
   Host provider — autorita herního stavu.
   Každá změna: uložit do localStorage + broadcast na display.
   Display je čistě read-only zrcadlo.
   ============================================================ */

type BootStatus = "loading" | "resume-prompt" | "ready";

interface HostContextValue {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  boot: BootStatus;
  resumeSaved: () => void;
  startFresh: () => void;
  displayConnected: boolean;
  openDisplay: () => void;
}

const HostContext = createContext<HostContextValue | null>(null);

export function HostGameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialState(),
  );
  const [boot, setBoot] = useState<BootStatus>("loading");
  const savedRef = useRef<GameState | null>(null);
  const stateRef = useRef(state);
  const channelRef = useRef<SyncChannel | null>(null);
  const lastPingRef = useRef(0);
  const [displayConnected, setDisplayConnected] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  });

  // ---- boot: nabídka pokračování rozehrané hry ----
  useEffect(() => {
    const id = setTimeout(() => {
      const saved = loadGame();
      const params = new URLSearchParams(window.location.search);
      if (saved && params.get("continue") === "1") {
        dispatch({ type: "LOAD_STATE", state: saved });
        setBoot("ready");
      } else if (saved && saved.phase !== "setup") {
        savedRef.current = saved;
        setBoot("resume-prompt");
      } else if (saved) {
        // uložený jen setup — načteme tiše (nastavené názvy týmů se neztratí)
        dispatch({ type: "LOAD_STATE", state: saved });
        setBoot("ready");
      } else {
        setBoot("ready");
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const resumeSaved = useCallback(() => {
    if (savedRef.current) dispatch({ type: "LOAD_STATE", state: savedRef.current });
    savedRef.current = null;
    setBoot("ready");
  }, []);

  const startFresh = useCallback(() => {
    savedRef.current = null;
    clearSave();
    dispatch({ type: "NEW_GAME" });
    setBoot("ready");
  }, []);

  // ---- sync kanál ----
  useEffect(() => {
    const ch = createSyncChannel((msg) => {
      if (msg.kind === "hello") {
        ch.post({ kind: "state", state: { ...stateRef.current, past: [] } });
      } else if (msg.kind === "ping") {
        lastPingRef.current = Date.now();
      }
    });
    channelRef.current = ch;
    return () => {
      channelRef.current = null;
      ch.close();
    };
  }, []);

  // ---- persistence + broadcast při každé změně stavu ----
  useEffect(() => {
    if (boot !== "ready") return;
    saveGame(state);
    // undo historii display nepotřebuje — necháváme payload malý
    channelRef.current?.post({ kind: "state", state: { ...state, past: [] } });
  }, [state, boot]);

  // ---- indikátor připojeného display ----
  useEffect(() => {
    const id = setInterval(() => {
      setDisplayConnected(Date.now() - lastPingRef.current < 6000);
    }, 2000);
    return () => clearInterval(id);
  }, []);

  // ---- zvuk podle nastavení ----
  useEffect(() => {
    sound.setVolume(state.settings.masterVolume);
    sound.setMuted(state.settings.muted);
  }, [state.settings.masterVolume, state.settings.muted]);

  // ---- timer engine: varovné pípání + vypršení ----
  const timerRunning = state.timer?.running ?? false;
  const timerEndsAt = state.timer?.endsAt ?? null;
  useEffect(() => {
    if (!timerRunning || timerEndsAt === null || boot !== "ready") return;
    let lastBeepSecond = -1;
    const id = setInterval(() => {
      const remaining = timerEndsAt - Date.now();
      if (remaining <= 0) {
        sound.buzzer();
        dispatch({ type: "TIMER_EXPIRED" });
        return;
      }
      const sec = Math.ceil(remaining / 1000);
      if (sec <= TIMER_WARNING_SECONDS && sec !== lastBeepSecond) {
        lastBeepSecond = sec;
        sound.tick();
      }
    }, 100);
    return () => clearInterval(id);
  }, [timerRunning, timerEndsAt, boot]);

  // ---- Zem je láva: sekvence intro → countdown → resolve ----
  const lavaStage = state.lava?.stage ?? null;
  const lavaStartedAt = state.lava?.startedAt ?? 0;
  const lavaEndsAt = state.lava?.countdownEndsAt ?? null;
  const lavaSoundPlayedFor = useRef(0);
  useEffect(() => {
    if (boot !== "ready" || !lavaStage) return;

    if (lavaStage === "intro") {
      if (lavaSoundPlayedFor.current !== lavaStartedAt) {
        lavaSoundPlayedFor.current = lavaStartedAt;
        sound.lava();
      }
      const id = setTimeout(
        () => dispatch({ type: "LAVA_STAGE", stage: "countdown" }),
        Math.max(0, lavaStartedAt + LAVA_INTRO_MS - Date.now()),
      );
      return () => clearTimeout(id);
    }

    if (lavaStage === "countdown" && lavaEndsAt !== null) {
      let lastSecond = -1;
      const id = setInterval(() => {
        const remaining = lavaEndsAt - Date.now();
        if (remaining <= 0) {
          sound.buzzer();
          dispatch({ type: "LAVA_STAGE", stage: "resolve" });
          return;
        }
        const sec = Math.ceil(remaining / 1000);
        if (sec !== lastSecond) {
          lastSecond = sec;
          sound.tick();
        }
      }, 90);
      return () => clearInterval(id);
    }
  }, [lavaStage, lavaStartedAt, lavaEndsAt, boot]);

  const openDisplay = useCallback(() => {
    window.open("/display", "smworks-display", "popup=yes,width=1280,height=720");
  }, []);

  return (
    <HostContext.Provider
      value={{
        state,
        dispatch,
        boot,
        resumeSaved,
        startFresh,
        displayConnected,
        openDisplay,
      }}
    >
      {children}
    </HostContext.Provider>
  );
}

export function useHost(): HostContextValue {
  const ctx = useContext(HostContext);
  if (!ctx) throw new Error("useHost musí být uvnitř HostGameProvider");
  return ctx;
}
