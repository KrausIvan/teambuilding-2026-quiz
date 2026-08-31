"use client";

import { useEffect, useState } from "react";

/**
 * Zjistí, jestli obrázek skutečně existuje — bez blikání a bez
 * „rozbité“ ikony. Dokud se nenačte (nebo když chybí), vrací false,
 * takže layout může zůstat vycentrovaný jen na textu.
 */
export function useImageAvailable(src?: string): boolean {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (!cancelled) setLoadedSrc(src);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedSrc(null);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return !!src && loadedSrc === src;
}
