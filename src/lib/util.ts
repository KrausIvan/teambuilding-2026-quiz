let uidCounter = 0;

/** Krátké unikátní id (bez závislostí, funguje v browseru i v Node). */
export function uid(prefix = "id"): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

/** Spojení class names — malé lokální clsx. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** 1250 → „1 250“ (úzká mezera jako oddělovač tisíců). */
export function formatScore(n: number): string {
  const abs = Math.abs(n).toLocaleString("cs-CZ");
  return n < 0 ? `−${abs}` : abs;
}

/** +300 / −150 (se znaménkem vždy). */
export function formatDelta(n: number): string {
  if (n === 0) return "0";
  return n > 0 ? `+${Math.abs(n).toLocaleString("cs-CZ")}` : `−${Math.abs(n).toLocaleString("cs-CZ")}`;
}

/** ms → „20“ nebo „2:05“ (od 100 s výš mm:ss). */
export function formatTimer(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  if (totalSeconds < 100) return String(totalSeconds);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** epoch ms → „15:42“. */
export function formatClock(at: number): string {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Přepnutí fullscreen režimu (Fullscreen API, bezpečně selže). */
export function toggleFullscreen(): void {
  if (typeof document === "undefined") return;
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  } else {
    void document.documentElement.requestFullscreen().catch(() => {});
  }
}

/** Fisher–Yates shuffle (nemutuje vstup). */
export function shuffled<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
