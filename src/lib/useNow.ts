"use client";

import { useEffect, useState } from "react";

/**
 * Vrací aktuální čas (epoch ms), který se obnovuje jen když `active`.
 * Timer se počítá z absolutního `endsAt`, takže drobný jitter intervalu
 * nezpůsobuje drift ani při throttlingu na pozadí.
 */
export function useNow(active: boolean, intervalMs = 120): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const raf = requestAnimationFrame(tick);
    const id = setInterval(tick, intervalMs);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, [active, intervalMs]);
  return now;
}
