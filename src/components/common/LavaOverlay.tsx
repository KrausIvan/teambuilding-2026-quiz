"use client";

import type { ReactNode } from "react";
import type { LavaState } from "@/lib/types";
import { useNow } from "@/lib/useNow";

/* ============================================================
   ZEM JE LÁVA — fullscreen overlay (host i display).
   intro → countdown (5…1) → resolve (kdo prohrál?).
   Host do overlay vkládá children (výběr poraženého).
   ============================================================ */

export function LavaOverlay({
  lava,
  children,
}: {
  lava: LavaState;
  children?: ReactNode;
}) {
  const now = useNow(lava.stage === "countdown", 80);
  const remaining = lava.countdownEndsAt ? Math.max(0, lava.countdownEndsAt - now) : 0;
  const second = Math.ceil(remaining / 1000);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden">
      {/* pozadí */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(1200px 800px at 50% 120%, rgba(255,90,31,0.5), transparent 60%), radial-gradient(900px 500px at 20% -10%, rgba(255,60,0,0.25), transparent 55%), #170502",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 animate-flicker"
        style={{
          background:
            "radial-gradient(70% 120% at 50% 130%, rgba(255,120,40,0.55), transparent 70%)",
        }}
      />

      <div className="relative flex flex-col items-center gap-6 px-6 text-center">
        <div
          className="font-display text-[clamp(2.6rem,9vw,7.5rem)] leading-none tracking-tight text-[#ffb08a] animate-zoom-big"
          style={{ textShadow: "0 0 60px rgba(255,90,31,0.8)" }}
        >
          🌋 ZEM JE LÁVA!
        </div>

        {lava.stage === "intro" && (
          <p className="text-[clamp(1.1rem,2.6vw,2rem)] font-semibold text-[#ffd9c4] animate-fade-in">
            Rychle! Nikdo nesmí zůstat na zemi!
          </p>
        )}

        {lava.stage === "countdown" && (
          <div
            key={second}
            className="font-display tabular text-[clamp(6rem,26vh,15rem)] leading-none text-white animate-pop-in"
            style={{ textShadow: "0 0 80px rgba(255,90,31,0.9)" }}
          >
            {second}
          </div>
        )}

        {lava.stage === "resolve" && (
          <div className="animate-slide-up">
            <div
              className="font-display text-[clamp(2rem,6vw,4.5rem)] text-white"
              style={{ textShadow: "0 0 50px rgba(255,90,31,0.8)" }}
            >
              KDO PROHRÁL?
            </div>
            <p className="mt-3 text-[clamp(1rem,2.2vw,1.6rem)] text-[#ffd9c4]">
              Kdo zůstal na zemi jako poslední, jde na střídačku.
            </p>
          </div>
        )}

        {children && <div className="relative mt-2 w-full">{children}</div>}
      </div>
    </div>
  );
}
