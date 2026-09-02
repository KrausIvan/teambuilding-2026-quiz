"use client";

import { AlertTriangle, ExternalLink } from "lucide-react";
import type { ModeratorLink, ModeratorMeta } from "@/lib/types";

/* ============================================================
   POZNÁMKY PRO MODERÁTORA — společné pro otázky i minihry.
   Renderuje se VÝHRADNĚ v host UI; na projektor se tato data
   nedostanou (veřejné view modely je nepřenášejí).
   Prázdné sekce se nerenderují vůbec.
   ============================================================ */

interface ModeratorNotesProps {
  meta?: ModeratorMeta;
  /** Starší jednoduché poznámky — zobrazí se jako doplněk. */
  legacyNotes?: string[];
}

export function ModeratorNotes({ meta, legacyNotes }: ModeratorNotesProps) {
  const hasMeta =
    !!meta &&
    [
      meta.preparation,
      meta.links,
      meta.flow,
      meta.evaluation,
      meta.reminders,
      meta.safety,
    ].some((part) => part && part.length > 0);
  const hasLegacy = !!legacyNotes && legacyNotes.length > 0;
  if (!hasMeta && !hasLegacy) return null;

  const pending = (meta?.links ?? []).filter((l) => l.status === "pending");

  return (
    <section className="mt-6 rounded-xl border border-warning/40 bg-warning/5 p-4">
      <h3 className="text-[10px] font-bold tracking-[0.25em] text-warning">
        POZNÁMKY PRO MODERÁTORA
      </h3>

      {pending.length > 0 && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-danger/50 bg-danger/10 px-2.5 py-2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-danger" />
          <div className="text-xs text-danger">
            <span className="font-bold tracking-wider">CHYBÍ DODAT: </span>
            {pending.map((l) => l.label).join(" · ")}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-3">
        <NoteList title="PŘÍPRAVA" items={meta?.preparation} />
        <LinkList links={meta?.links} />
        <NoteList title="PRŮBĚH" items={meta?.flow} ordered />
        <NoteList title="VYHODNOCENÍ" items={meta?.evaluation} />
        <NoteList title="PŘIPOMÍNKY" items={meta?.reminders} />
        {meta?.safety && meta.safety.length > 0 && (
          <div className="rounded-lg border border-danger/50 bg-danger/10 p-2.5">
            <div className="mb-1 text-[10px] font-bold tracking-[0.2em] text-danger">
              BEZPEČNOST
            </div>
            <ul className="space-y-1">
              {meta.safety.map((item, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink">
                  <span className="shrink-0 text-danger">!</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <NoteList title="DALŠÍ POZNÁMKY" items={legacyNotes} />
      </div>
    </section>
  );
}

function NoteList({
  title,
  items,
  ordered,
}: {
  title: string;
  items?: string[];
  ordered?: boolean;
}) {
  if (!items || items.length === 0) return null;
  const Tag = ordered ? "ol" : "ul";
  return (
    <div>
      <div className="mb-1 text-[10px] font-bold tracking-[0.2em] text-ink-dim">
        {title}
      </div>
      <Tag className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-ink">
            <span className="shrink-0 text-ink-dim">{ordered ? `${i + 1}.` : "•"}</span>
            <span>{item}</span>
          </li>
        ))}
      </Tag>
    </div>
  );
}

function LinkList({ links }: { links?: ModeratorLink[] }) {
  if (!links || links.length === 0) return null;
  return (
    <div>
      <div className="mb-1 text-[10px] font-bold tracking-[0.2em] text-ink-dim">
        ODKAZY / ASSETY
      </div>
      <ul className="space-y-1.5">
        {links.map((link, i) => (
          <li key={i}>
            <ModeratorLinkRow link={link} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModeratorLinkRow({ link }: { link: ModeratorLink }) {
  // Chybějící = výhradně status `pending`. Položka bez URL je běžný
  // odkaz na lokální asset, ne chybějící podklad.
  const missing = link.status === "pending";
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {link.url ? (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-2 hover:underline"
          >
            {link.label}
            <ExternalLink size={13} />
          </a>
        ) : (
          <span className="text-sm font-semibold text-ink">{link.label}</span>
        )}
        {missing && (
          <span className="rounded border border-danger/50 bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-danger">
            CHYBÍ DODAT
          </span>
        )}
      </div>
      {link.note && <p className="mt-1 text-xs text-ink-dim">{link.note}</p>}
    </div>
  );
}
