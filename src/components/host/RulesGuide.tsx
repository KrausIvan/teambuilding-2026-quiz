"use client";

import { Check, ExternalLink, Loader2, X as XIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Modal } from "@/components/common/Modal";
import {
  FINAL_CONSEQUENCES,
  PRE_EVENT_ITEMS,
  PUBLIC_RULES,
} from "@/content/config";
import { MINIGAMES } from "@/content/minigames";
import { useHost } from "@/lib/host-context";
import {
  allLocalAssets,
  allModeratorLinks,
  allPreparation,
  buildReadiness,
  READINESS_STATUS_META,
  type ReadinessStatus,
} from "@/lib/readiness";
import { cn } from "@/lib/util";

/* ============================================================
   MODERÁTORSKÝ TAHÁK — vše, co host potřebuje vědět, bez
   nutnosti pamatovat si pravidla odjinud.
   Záložky: PRAVIDLA · PŘED AKCÍ · PŘIPRAVENOST.
   Čistě host-only; na projektor se nic z toho nedostane.
   ============================================================ */

type Tab = "rules" | "checklist" | "readiness";

export function RulesGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <RulesGuideInner onClose={onClose} />;
}

function RulesGuideInner({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("rules");
  // Existence lokálních assetů — jeden HEAD na soubor při otevření taháku.
  const [assetOk, setAssetOk] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const controller = new AbortController();
    for (const path of allLocalAssets()) {
      fetch(path, { method: "HEAD", signal: controller.signal })
        .then((r) => setAssetOk((m) => ({ ...m, [path]: r.ok })))
        .catch(() => {
          if (!controller.signal.aborted) setAssetOk((m) => ({ ...m, [path]: false }));
        });
    }
    return () => controller.abort();
  }, []);

  return (
    <Modal open onClose={onClose} title="MODERÁTORSKÝ TAHÁK" wide>
      <div className="mb-4 flex gap-1.5">
        {(
          [
            ["rules", "PRAVIDLA"],
            ["checklist", "PŘED AKCÍ"],
            ["readiness", "PŘIPRAVENOST"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-bold tracking-wider transition",
              tab === id
                ? "border-accent bg-accent/15 text-accent"
                : "border-line text-ink-dim hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "rules" && <RulesTab />}
      {tab === "checklist" && <ChecklistTab assetOk={assetOk} />}
      {tab === "readiness" && <ReadinessTab assetOk={assetOk} />}
    </Modal>
  );
}

/* ============================== PRAVIDLA ============================== */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-3.5">
      <h3 className="text-[10px] font-bold tracking-[0.25em] text-accent">{title}</h3>
      <div className="mt-2 space-y-1 text-sm">{children}</div>
    </section>
  );
}

function Li({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="shrink-0 text-ink-dim">•</span>
      <span>{children}</span>
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="w-4 shrink-0 font-display text-ink-dim">{n}.</span>
      <span>{children}</span>
    </div>
  );
}

const ORDER_MODE_LABELS: Record<string, string> = {
  fixed: "PEVNÉ — týmy hrají celou hru ve stejném pořadí.",
  "lowest-first":
    "NEJNIŽŠÍ SKÓRE PRVNÍ — na začátku každého kola vybírá první tým s nejmenším počtem bodů.",
  manual: "RUČNĚ — pořadí měníš sám v nastavení (šipky / přetažení).",
};

function RulesTab() {
  const { state } = useHost();
  const s = state.settings;
  const half = (points: number) => Math.round(points * s.wrongPenaltyFactor);
  const finalMg = MINIGAMES.find((m) => m.isFinal);
  const placements = [1, 2, 3, 4]
    .map((p) => `${p}. +${s.minigamePlacementPoints[p] ?? 0}`)
    .join(" · ");
  const finalPlacements = finalMg?.placementPointsOverride
    ? [1, 2, 3, 4]
        .map((p) => `${p}. +${finalMg.placementPointsOverride?.[p] ?? 0}`)
        .join(" · ")
    : null;
  const benchRounds = s.benchDurationRounds;

  return (
    <div className="flex flex-col gap-3">
      <Section title="RYCHLÝ FLOW">
        <Li>5 kol × 4 tahy (každý tým jedno nepoužité pole) → minihra → další kolo.</Li>
        <Li>Po 5. (finální) minihře následují celkové výsledky.</Li>
        <Li>Aplikace hlídá konec kola sama — po 4. tahu nabídne SPUSTIT MINIHRU.</Li>
        <Li>
          Pořadí týmů teď: <b>{ORDER_MODE_LABELS[s.turnOrderMode] ?? s.turnOrderMode}</b>
        </Li>
      </Section>

      <Section title="BODOVÁNÍ">
        <Li>
          Správně / splněno: <b className="text-success">+plná hodnota pole</b>.
        </Li>
        <Li>
          Špatně / nesplněno / odmítnutí:{" "}
          <b className="text-danger">−polovina hodnoty</b> (100→−{half(100)}, 200→−
          {half(200)}, 300→−{half(300)}, 400→−{half(400)}).
        </Li>
        <Li>Skóre může jít do mínusu — to je záměr.</Li>
        <Li>Každá minihra boduje jinak — viz sekce MINIHRY níže.</Li>
        {finalPlacements && (
          <Li>
            <b className="text-accent">{finalMg?.title} (finále)</b> podle pořadí:{" "}
            {finalPlacements}.
          </Li>
        )}
        <Li>Výjimka: Rap Battle (Trapárny 400) má vlastní duelové bodování — viz otázka.</Li>
        <Li>
          Obecné pořadí 1.–4. ({placements}) se používá jen tam, kde minihra
          nemá vlastní bodování.
        </Li>
      </Section>

      <Section title="BĚŽNÝ TAH">
        <Step n={1}>Tým na tahu vybere nepoužité pole → klikni na něj.</Step>
        <Step n={2}>Přečti zadání (blok „CO ŘÍCT HRÁČŮM“).</Step>
        <Step n={3}>Spusť timer mezerníkem, až tým začne přemýšlet.</Step>
        <Step n={4}>Přijmi JEDNU finální odpověď.</Step>
        <Step n={5}>UKÁZAT ODPOVĚĎ (R) — u trapáren/hledaček reveal není.</Step>
        <Step n={6}>SPRÁVNĚ (C) / ŠPATNĚ (X), u úkolů SPLNĚNO / NESPLNĚNO.</Step>
        <Step n={7}>Body přidělí aplikace a posune tah — nic nepočítáš.</Step>
        <Step n={8}>Omyl? Ctrl+Z vrátí celý krok.</Step>
      </Section>

      <Section title="KONEC KOLA A MINIHRA">
        <Step n={1}>Po 4. tahu klikni SPUSTIT MINIHRU.</Step>
        <Step n={2}>Odmoderuj ji podle poznámek u minihry (fyzicky, mimo aplikaci).</Step>
        <Step n={3}>VYHODNOTIT MINIHRU → zadej pořadí 1.–4. → body přičte aplikace.</Step>
        <Step n={4}>POKRAČOVAT — začne další kolo (nebo finále po 5. minihře).</Step>
      </Section>

      <Section title="ZEM JE LÁVA (kdykoli, klávesa L)">
        <Step n={1}>Stiskni L nebo tlačítko 🌋 — hraje znělka a odpočet na projektoru.</Step>
        <Step n={2}>Sleduj hráče; kdo je po odpočtu poslední na zemi, prohrál.</Step>
        <Step n={3}>Vyber tým (a případně hráče) → POTVRDIT.</Step>
        <Li>
          Penalizace: hráč na střídačce <b>zbytek tohoto kola + {benchRounds}{" "}
          {benchRounds === 1 ? "celé další kolo" : "další kola"}</b> (dle nastavení).
        </Li>
        <Li>Na boardu jde penalizace zkrátit, prodloužit nebo zrušit.</Li>
        <Li>Běžící timer se pozastaví — po lávě ho spusť znovu ručně.</Li>
        <Li>
          <b>Bezpečnost:</b> žádné lezení na nestabilní nábytek, žádné skákání na
          stoly a parapety. Bezpečnost má přednost před hrou.
        </Li>
      </Section>

      <Section title="SPECIÁLNÍ EFEKTY">
        <Li>
          <b>Výměna outfitů</b> (Trapárny 300, splněno): dvojice zůstává převlečená{" "}
          <b className="text-warning">až do konce celé hry</b>.
        </Li>
        <Li>Aktivní efekt vidíš v oranžovém pruhu pod horní lištou.</Li>
        <Li>
          Po poslední minihře pruh zezelená: „VÝMĚNA OUTFITŮ SKONČILA — hráči se mohou
          převléct zpět.“ Řekni jim to nahlas.
        </Li>
      </Section>

      <Section title="MINIHRY — KAŽDÁ BODUJE JINAK">
        {MINIGAMES.map((m) => (
          <Li key={m.id}>
            <b>
              {m.round}. {m.title}
            </b>
            {m.owner && <span className="text-ink-dim"> · vede {m.owner}</span>}
            {m.mock && <span className="text-warning"> · MOCK</span>}
            <span className="block text-xs text-ink-dim">
              {m.variant === "winner-takes-all"
                ? `vítěz +${m.awardPoints ?? 0}, ostatní 0 — vybereš jeden tým`
                : m.variant === "per-team-success"
                  ? `každý tým zvlášť: splněno +${m.awardPoints ?? 0}, nesplněno 0`
                  : m.variant === "google-maps"
                    ? "body 0 / +50 / +100 přímo u každé ze 4 lokací (max 400)"
                    : m.isFinal
                      ? `pořadí 1.–4. → ${finalPlacements}`
                      : `pořadí 1.–4. → ${placements}`}
            </span>
          </Li>
        ))}
      </Section>

      <Section title="PRE-GAME — NAJDI SI SVŮJ TÝM">
        <Li>Každý dostane jednu samolepku s obrázkem. Skupiny jsou 4 archetypy.</Li>
        <Li>
          <b className="text-danger">Hráči nesmí mluvit</b> — obrázky si ale ukazovat
          SMÍ. To je celá pointa.
        </Li>
        <Li>Neříkej názvy skupin ani slovo „archetyp“, dokud týmy nesedí pohromadě.</Li>
        <Li>
          Až vzniknou 4 správné skupiny, klikni <b>ZOBRAZIT TÝMY</b> — teprve tím se
          archetypy odhalí i na projektoru.
        </Li>
        <Li>Kapitány řeš fyzicky, aplikace je nepotřebuje.</Li>
      </Section>

      <Section title="PO HŘE — ODMĚNY & NÁSLEDKY">
        <Li>
          <b className="text-accent">1. místo</b> — {FINAL_CONSEQUENCES.winner.text}{" "}
          <span className="text-ink-dim">({FINAL_CONSEQUENCES.winner.note})</span>
        </Li>
        <Li>
          <b className="text-danger">Poslední místo</b> — {FINAL_CONSEQUENCES.last.text}{" "}
          <span className="text-ink-dim">({FINAL_CONSEQUENCES.last.note})</span>
        </Li>
        <Li>{FINAL_CONSEQUENCES.neutral}</Li>
        <Li>
          Následky <b>nejsou body</b> — do skóre se nijak nepromítají a ukážou se až
          po odhalení celého pořadí.
        </Li>
        <Li>Při remíze se nevyhlašují — nejdřív vyřeš tie-break.</Li>
      </Section>

      <Section title="JAK SE HRAJE (pro hráče)">
        <Li>
          Promítneš v pre-game krokem <b>JAK SE HRAJE</b>; klidně přečti nahlas:
        </Li>
        {PUBLIC_RULES.lines.map((line) => (
          <Li key={line}>{line}</Li>
        ))}
      </Section>
    </div>
  );
}

/* ============================== PŘED AKCÍ ============================== */

function AssetDot({ ok }: { ok: boolean | undefined }) {
  if (ok === undefined)
    return <Loader2 size={13} className="shrink-0 animate-spin text-ink-dim" />;
  return ok ? (
    <Check size={14} className="shrink-0 text-success" />
  ) : (
    <XIcon size={14} className="shrink-0 text-danger" />
  );
}

function ChecklistTab({ assetOk }: { assetOk: Record<string, boolean> }) {
  const links = allModeratorLinks();
  const assets = allLocalAssets();
  const preparation = allPreparation();

  return (
    <div className="flex flex-col gap-3">
      <Section title="ODKAZY A AUDIO (otevři a zkontroluj zvuk)">
        {links.map(({ activity, link }, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            {link.status === "pending" || !link.url ? (
              <XIcon size={14} className="mt-0.5 shrink-0 text-danger" />
            ) : (
              <Check size={14} className="mt-0.5 shrink-0 text-success" />
            )}
            <span className="min-w-0">
              <b>{activity}</b> —{" "}
              {link.url ? (
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-accent underline-offset-2 hover:underline"
                >
                  {link.label}
                  <ExternalLink size={11} />
                </a>
              ) : (
                <span>{link.label}</span>
              )}
              {link.status === "pending" && (
                <b className="ml-1.5 text-danger">CHYBÍ DODAT</b>
              )}
              {link.note && <span className="block text-xs text-ink-dim">{link.note}</span>}
            </span>
          </div>
        ))}
      </Section>

      <Section title="LOKÁLNÍ SOUBORY (kontrola existence)">
        {assets.map((path) => (
          <div key={path} className="flex items-center gap-2 text-xs">
            <AssetDot ok={assetOk[path]} />
            <code className="truncate text-ink-dim">{path}</code>
          </div>
        ))}
      </Section>

      <Section title="CO PŘIVÉZT (fyzické věci)">
        {PRE_EVENT_ITEMS.map((group) => (
          <details
            key={group.group}
            className="rounded-lg border border-line bg-elevated px-3 py-2"
          >
            <summary className="cursor-pointer select-none text-sm font-bold">
              {group.group}
            </summary>
            <div className="mt-1.5 space-y-1 text-sm">
              {group.items.map((item, i) => (
                <Li key={i}>{item}</Li>
              ))}
            </div>
          </details>
        ))}
      </Section>

      <Section title="FYZICKÁ PŘÍPRAVA (podle aktivit)">
        {preparation.map((p) => (
          <details key={p.activity} className="group rounded-lg border border-line bg-elevated px-3 py-2">
            <summary className="cursor-pointer select-none text-sm font-bold">
              {p.activity}
              <span className="ml-2 text-xs font-normal text-ink-dim">
                {p.items.length} položek
              </span>
            </summary>
            <div className="mt-1.5 space-y-1 text-sm">
              {p.items.map((item, i) => (
                <Li key={i}>{item}</Li>
              ))}
            </div>
          </details>
        ))}
      </Section>
    </div>
  );
}

/* ============================== PŘIPRAVENOST ============================== */

const TONE_CLASSES: Record<string, string> = {
  success: "border-success/50 bg-success/10 text-success",
  warning: "border-warning/50 bg-warning/10 text-warning",
  danger: "border-danger/50 bg-danger/10 text-danger",
  dim: "border-line bg-elevated text-ink-dim",
};

function ReadinessTab({ assetOk }: { assetOk: Record<string, boolean> }) {
  const items = buildReadiness();

  // Live downgrade: ready položka s chybějícím lokálním souborem.
  const effective = items.map((item) => {
    const missing = item.localAssets.filter((a) => assetOk[a] === false);
    if (item.status === "ready" && missing.length > 0) {
      return {
        ...item,
        effectiveStatus: "missing-asset" as ReadinessStatus,
        detail: `chybí soubor: ${missing.join(", ")}`,
      };
    }
    return { ...item, effectiveStatus: item.status as ReadinessStatus };
  });

  const counts = effective.reduce<Record<ReadinessStatus, number>>(
    (acc, item) => {
      acc[item.effectiveStatus] = (acc[item.effectiveStatus] ?? 0) + 1;
      return acc;
    },
    {
      ready: 0,
      "pending-ivan": 0,
      "pending-lea": 0,
      mock: 0,
      physical: 0,
      "missing-asset": 0,
    },
  );

  const problems = effective.filter((i) => i.effectiveStatus !== "ready");
  const ready = effective.filter((i) => i.effectiveStatus === "ready");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(READINESS_STATUS_META) as ReadinessStatus[]).map((status) => {
          const meta = READINESS_STATUS_META[status];
          if (counts[status] === 0) return null;
          return (
            <span
              key={status}
              className={cn(
                "rounded-lg border px-2 py-1 text-[10px] font-bold tracking-wider",
                TONE_CLASSES[meta.tone],
              )}
            >
              {meta.label}: {counts[status]}
            </span>
          );
        })}
      </div>

      {problems.length > 0 && (
        <Section title="POTŘEBUJE POZORNOST">
          {problems.map((item) => {
            const meta = READINESS_STATUS_META[item.effectiveStatus];
            return (
              <div key={item.id} className="flex items-start gap-2 text-sm">
                <span
                  className={cn(
                    "mt-0.5 shrink-0 rounded border px-1 py-px text-[9px] font-bold tracking-wider",
                    TONE_CLASSES[meta.tone],
                  )}
                >
                  {meta.label}
                </span>
                <span className="min-w-0">
                  <b>{item.label}</b>
                  {item.detail && (
                    <span className="block text-xs text-ink-dim">{item.detail}</span>
                  )}
                </span>
              </div>
            );
          })}
        </Section>
      )}

      <Section title={`READY (${ready.length})`}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3">
          {ready.map((item) => (
            <div key={item.id} className="flex items-center gap-1.5 text-xs">
              <Check size={12} className="shrink-0 text-success" />
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
