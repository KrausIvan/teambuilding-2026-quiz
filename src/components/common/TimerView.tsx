"use client";

import { TIMER_WARNING_SECONDS } from "@/content/config";
import { timerRemainingMs } from "@/lib/selectors";
import type { TimerState } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, formatTimer } from "@/lib/util";

interface TimerViewProps {
  timer: TimerState | null;
  size?: "sm" | "lg" | "xl";
  className?: string;
}

const SIZES = {
  sm: { box: 76, stroke: 5, text: "text-xl" },
  lg: { box: 148, stroke: 8, text: "text-5xl" },
  xl: { box: 230, stroke: 10, text: "text-7xl" },
};

/**
 * Kruhový odpočet. Počítá se z absolutního endsAt → nedriftuje.
 * Posledních 5 s: červená + pulz. Na nule: výrazný stav ČAS!.
 */
export function TimerView({ timer, size = "lg", className }: TimerViewProps) {
  const now = useNow(timer?.running ?? false);
  if (!timer) return null;

  const remaining = timerRemainingMs(timer, now);
  const progress = timer.totalMs > 0 ? remaining / timer.totalMs : 0;
  const danger = remaining > 0 && remaining <= TIMER_WARNING_SECONDS * 1000;
  const expired = timer.expired || remaining <= 0;

  const s = SIZES[size];
  const r = (s.box - s.stroke) / 2;
  const c = 2 * Math.PI * r;

  const color = expired
    ? "var(--danger)"
    : danger
      ? "var(--danger)"
      : "var(--accent)";

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center",
        danger && timer.running && "animate-pulse-danger",
        className,
      )}
      style={{ width: s.box, height: s.box }}
      role="timer"
      aria-label={`Zbývá ${formatTimer(remaining)} sekund`}
    >
      <svg width={s.box} height={s.box} className="-rotate-90">
        <circle
          cx={s.box / 2}
          cy={s.box / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={s.stroke}
        />
        <circle
          cx={s.box / 2}
          cy={s.box / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={s.stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, progress)))}
          style={{ transition: timer.running ? "stroke-dashoffset 0.12s linear" : "none" }}
        />
      </svg>
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center font-display tabular",
          s.text,
        )}
        style={{ color }}
      >
        {expired ? (
          <span className={cn(size === "sm" ? "text-sm" : "text-3xl", "tracking-widest")}>
            ČAS!
          </span>
        ) : (
          formatTimer(remaining)
        )}
      </div>
    </div>
  );
}
