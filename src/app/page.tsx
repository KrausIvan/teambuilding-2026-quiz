"use client";

import { MonitorPlay, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BrandHero } from "@/components/display/screens";
import { hasSave } from "@/lib/persistence";

/* ============================================================
   Landing — vstup do hry.
   ============================================================ */

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function LandingPage() {
  const saveExists = useSyncExternalStore(
    subscribeToStorage,
    () => hasSave(),
    () => false,
  );

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-10 p-6">
      <BrandHero />
      <p className="max-w-md text-center text-sm text-ink-dim">
        Teambuildingová game-show. Moderátor hraje z jednoho okna, projektor
        zrcadlí hru v druhém.
      </p>

      <div className="flex w-full max-w-sm flex-col gap-3">
        {saveExists && (
          <Link
            href="/host?continue=1"
            className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-8 py-4 font-display text-lg tracking-wide text-black transition hover:bg-accent-strong"
          >
            <RotateCcw size={20} />
            POKRAČOVAT VE HŘE
          </Link>
        )}
        <Link
          href="/host"
          className={
            saveExists
              ? "flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-8 py-4 font-display text-lg tracking-wide transition hover:bg-elevated"
              : "flex items-center justify-center gap-2 rounded-2xl bg-accent px-8 py-4 font-display text-lg tracking-wide text-black transition hover:bg-accent-strong"
          }
        >
          <Play size={20} />
          MODEROVAT HRU
        </Link>
        <Link
          href="/display"
          className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-8 py-4 font-display text-lg tracking-wide transition hover:bg-elevated"
        >
          <MonitorPlay size={20} />
          REŽIM PROJEKTORU
        </Link>
      </div>

      <p className="text-center text-xs text-ink-dim">
        Tip: otevři <b>Moderovat hru</b> na notebooku a tlačítkem DISPLAY otevři
        projekční okno pro druhou obrazovku.
      </p>
    </div>
  );
}
