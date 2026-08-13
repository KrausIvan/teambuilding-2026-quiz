"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/util";

/**
 * Obrázek s elegantním fallbackem — chybějící asset nikdy neshodí hru.
 * `hostHint` ukáže cestu k souboru (jen v host UI).
 */
export function SmartImage({
  src,
  alt,
  className,
  hostHint,
}: {
  src: string;
  alt: string;
  className?: string;
  hostHint?: boolean;
}) {
  // failed stav je klíčovaný podle src — změna obrázku fallback resetuje sama
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border border-dashed border-line bg-surface/60 p-6",
          className,
        )}
      >
        <div className="text-center text-sm text-ink-dim">
          <ImageOff size={28} className="mx-auto mb-2 opacity-60" />
          {hostHint ? (
            <>
              Obrázek nenalezen
              <br />
              <code className="text-xs text-warning">{src}</code>
            </>
          ) : (
            "Obrázek není k dispozici"
          )}
        </div>
      </div>
    );
  }

  // Lokální aplikace bez optimalizačního serveru — <img> je tu správně.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} onError={() => setFailedSrc(src)} />
  );
}
