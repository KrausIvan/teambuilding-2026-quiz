"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/util";

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
  /** Bez křížku a zavírání kliknutím mimo (např. resume prompt). */
  locked?: boolean;
}

export function Modal({ open, onClose, title, children, wide, locked }: ModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={locked ? undefined : onClose}
      />
      <div
        className={cn(
          "relative max-h-[92vh] w-full overflow-y-auto thin-scroll rounded-2xl border border-line bg-elevated shadow-card animate-pop-in",
          wide ? "max-w-3xl" : "max-w-lg",
        )}
      >
        {(title || (!locked && onClose)) && (
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-elevated/95 px-5 py-3 backdrop-blur">
            <h2 className="text-sm font-semibold tracking-[0.18em] text-ink">
              {title ?? ""}
            </h2>
            {!locked && onClose && (
              <button
                onClick={onClose}
                aria-label="Zavřít"
                className="rounded-full p-1.5 text-ink-dim transition hover:bg-surface hover:text-ink"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
