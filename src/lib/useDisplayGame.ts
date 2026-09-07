"use client";

import { useEffect, useRef, useState } from "react";
import { STORAGE_KEY } from "@/content/config";
import { loadGame } from "@/lib/persistence";
import { createSyncChannel } from "@/lib/sync";
import type { GameState } from "@/lib/types";

/**
 * Display (projektor) — read-only odběr stavu.
 * 1. čeká na živý stav od hosta (žádný stale save z localStorage)
 * 2. poslouchá BroadcastChannel od hosta
 * 3. fallback: storage event při zápisu hosta do localStorage
 * 4. posílá heartbeat ping (host ukazuje „Display connected“)
 */
export function useDisplayGame(): { state: GameState | null } {
  const [state, setState] = useState<GameState | null>(null);
  const hasLiveState = useRef(false);

  useEffect(() => {
    // Záměrně NEnačítáme stav z localStorage při startu: starý save z
    // testování by na projektoru odhalil názvy týmů (a rozehranou hru)
    // dřív, než moderátor cokoli spustí. Do příchodu živého stavu od
    // hosta zůstává projekce na neutrální obrazovce.
    const ch = createSyncChannel((msg) => {
      if (msg.kind === "state") {
        hasLiveState.current = true;
        // starý flash z plného re-syncu nechceme přehrávat znovu
        const incoming = msg.state;
        const flashFresh =
          incoming.flash && Date.now() - incoming.flash.at < 3000;
        setState(flashFresh ? incoming : { ...incoming, flash: null });
      }
    });
    ch.post({ kind: "hello" });

    const ping = setInterval(() => {
      ch.post({ kind: "ping", at: Date.now() });
      // dokud nemáme živý stav od hosta, opakujeme hello
      if (!hasLiveState.current) ch.post({ kind: "hello" });
    }, 2000);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && !hasLiveState.current) setState(loadGame());
    };
    window.addEventListener("storage", onStorage);

    return () => {
      clearInterval(ping);
      window.removeEventListener("storage", onStorage);
      ch.close();
    };
  }, []);

  return { state };
}
