import { CHANNEL_NAME } from "@/content/config";
import type { GameState } from "@/lib/types";

/* ============================================================
   Host ↔ Display synchronizace.
   Primárně BroadcastChannel; fallback je storage event
   (display poslouchá změny localStorage v useDisplayGame).
   ============================================================ */

export type SyncMessage =
  | { kind: "state"; state: GameState }
  | { kind: "hello" }
  | { kind: "ping"; at: number };

export interface SyncChannel {
  post: (msg: SyncMessage) => void;
  close: () => void;
  readonly supported: boolean;
}

export function createSyncChannel(onMessage: (msg: SyncMessage) => void): SyncChannel {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return { post: () => {}, close: () => {}, supported: false };
  }
  const bc = new BroadcastChannel(CHANNEL_NAME);
  bc.onmessage = (e: MessageEvent<SyncMessage>) => {
    if (e.data && typeof e.data === "object" && "kind" in e.data) onMessage(e.data);
  };
  return {
    post: (msg) => {
      try {
        bc.postMessage(msg);
      } catch {
        // zavřený kanál apod. — ignorujeme
      }
    },
    close: () => bc.close(),
    supported: true,
  };
}
