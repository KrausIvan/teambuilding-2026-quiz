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

const LINK_BASE =
  "flex items-center justify-center gap-2 rounded-full px-8 py-4 text-lg font-semibold transition";
const LINK_PRIMARY =
  "bg-accent text-on-accent glow-orange hover:bg-accent-strong";
const LINK_SECONDARY =
  "border border-line bg-surface hover:border-accent/50 hover:bg-elevated";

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
          <Link href="/host?continue=1" className={`${LINK_BASE} ${LINK_PRIMARY}`}>
            <RotateCcw size={20} />
            POKRAČOVAT VE HŘE
          </Link>
        )}
        <Link
          href="/host"
          className={`${LINK_BASE} ${saveExists ? LINK_SECONDARY : LINK_PRIMARY}`}
        >
          <Play size={20} />
          MODEROVAT HRU
        </Link>
        <Link href="/display" className={`${LINK_BASE} ${LINK_SECONDARY}`}>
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
