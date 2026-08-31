"use client";

import { Check, Shirt } from "lucide-react";
import { useHost } from "@/lib/host-context";
import { effectLabel } from "@/lib/reducer";
import { activeEffects, endedEffects } from "@/lib/selectors";

/* ============================================================
   Přetrvávající efekty — nenápadný pruh jen pro moderátora.
   Na projektor se nikdy nedostane.
   ============================================================ */

export function HostEffectsBar() {
  const { state } = useHost();
  const active = activeEffects(state);
  const ended = endedEffects(state);
  if (active.length === 0 && ended.length === 0) return null;

  const teamName = (teamId: string) =>
    state.teams.find((t) => t.id === teamId)?.name ?? "?";

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface/50 px-4 py-1.5">
      {active.map((e) => (
        <span
          key={e.id}
          className="flex items-center gap-2 rounded-lg border border-warning/50 bg-warning/10 px-2.5 py-1 text-xs text-warning"
        >
          <Shirt size={13} className="shrink-0" />
          <b className="tracking-wider">
            {effectLabel(e.type).toUpperCase()} — {teamName(e.teamId)}
          </b>
          <span className="text-warning/80">
            Převléct zpět až po Minihře {e.expiresAfterMinigameRound}.
          </span>
        </span>
      ))}

      {ended.map((e) => (
        <span
          key={e.id}
          className="flex items-center gap-2 rounded-lg border border-success/50 bg-success/10 px-2.5 py-1 text-xs text-success"
        >
          <Check size={13} className="shrink-0" />
          <b className="tracking-wider">
            {effectLabel(e.type).toUpperCase()} SKONČILA — {teamName(e.teamId)}
          </b>
          <span className="text-success/80">Hráči se mohou převléct zpět.</span>
        </span>
      ))}
    </div>
  );
}
