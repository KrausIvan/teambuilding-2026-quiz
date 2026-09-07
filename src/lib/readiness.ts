import { AUDIO_PATHS } from "@/content/config";
import { CATEGORY_BY_ID, QUESTIONS } from "@/content/game";
import { MINIGAMES } from "@/content/minigames";
import type { Minigame, ModeratorLink, Owner, Question } from "@/lib/types";

/* ============================================================
   Připravenost obsahu — host-only přehled před akcí.
   Status se odvozuje čistě z content dat (mock, owner,
   pending odkazy). Existenci LOKÁLNÍCH assetů ověřuje až
   readiness panel jedním HEAD requestem při otevření —
   externí (YouTube) odkazy se nikdy neproklikávají.
   ============================================================ */

export type ReadinessStatus =
  | "ready"
  | "pending-ivan"
  | "pending-lea"
  | "mock"
  /** Obsah je hotový, čeká jen fyzická výroba (samolepky, badge). */
  | "physical"
  | "missing-asset";

export interface ReadinessItem {
  id: string;
  /** Např. „TRAPÁRNY 200“ nebo „Minihra 3 — TIPNI SI — GOOGLE MAPY“. */
  label: string;
  owner?: Owner;
  status: Exclude<ReadinessStatus, "missing-asset">;
  /** Co konkrétně chybí (krátce). */
  detail?: string;
  /** Lokální soubory, na kterých položka závisí. */
  localAssets: string[];
}

export interface ActivityLink {
  activity: string;
  link: ModeratorLink;
}

function questionAssets(q: Question): string[] {
  return [q.imageSrc, q.answerImageSrc, q.audioSrc].filter((x): x is string => !!x);
}

function minigameAssets(m: Minigame): string[] {
  return [
    ...(m.images ?? []).map((i) => i.src),
    ...(m.locations ?? []).map((l) => l.imageSrc),
  ];
}

function statusOf(item: {
  mock?: boolean;
  owner?: Owner;
  links?: ModeratorLink[];
}): Pick<ReadinessItem, "status" | "detail"> {
  if (item.mock) {
    if (item.owner === "LEA")
      return { status: "pending-lea", detail: "čeká na finální obsah od Ley" };
    if (item.owner === "IVAN")
      return { status: "pending-ivan", detail: "čeká na finální obsah" };
    return { status: "mock", detail: "placeholder — čeká na finální obsah" };
  }
  const pending = (item.links ?? []).filter((l) => l.status === "pending");
  if (pending.length > 0) {
    return {
      status: item.owner === "LEA" ? "pending-lea" : "pending-ivan",
      detail: `chybí: ${pending.map((l) => l.label).join(", ")}`,
    };
  }
  return { status: "ready" };
}

export function questionLabelFor(q: Question): string {
  return `${CATEGORY_BY_ID[q.categoryId]?.label ?? q.categoryId} ${q.points}`;
}

export function minigameLabelFor(m: Minigame): string {
  return `Minihra ${m.round} — ${m.title}`;
}

/** Kompletní přehled: 20 polí + 5 miniher + globální event. */
export function buildReadiness(): ReadinessItem[] {
  const items: ReadinessItem[] = [];

  for (const q of QUESTIONS) {
    items.push({
      id: q.id,
      label: questionLabelFor(q),
      owner: q.owner,
      ...statusOf({ mock: q.mock, owner: q.owner, links: q.moderator?.links }),
      localAssets: questionAssets(q),
    });
  }

  for (const m of MINIGAMES) {
    items.push({
      id: m.id,
      label: minigameLabelFor(m),
      owner: m.owner,
      ...statusOf({ mock: m.mock, owner: m.owner, links: m.moderator?.links }),
      localAssets: minigameAssets(m),
    });
  }

  items.push({
    id: "pregame-najdi-tym",
    label: "Pre-game — Najdi si svůj tým",
    owner: "IVAN",
    status: "ready",
    detail: "Instrukce i názvy týmů hotové. Samolepky jsou fyzický asset — viz checklist.",
    localAssets: [],
  });

  items.push({
    id: "final-rewards",
    label: "Odměny pro vítěze — badge / kolíčky",
    owner: "IVAN",
    status: "physical",
    detail: "Vyrobit nápisy „Vyhrál/a jsem RISKUJ, nemusím nic uklízet!“ + kolíčky.",
    localAssets: [],
  });

  items.push({
    id: "event-lava-audio",
    label: "Zem je láva — vlastní znělka",
    owner: "IVAN",
    status: "ready",
    detail: undefined,
    localAssets: [AUDIO_PATHS.lava],
  });

  return items;
}

/** Všechny moderátorské odkazy napříč finálním obsahem (pro checklist). */
export function allModeratorLinks(): ActivityLink[] {
  const out: ActivityLink[] = [];
  for (const q of QUESTIONS) {
    for (const link of q.moderator?.links ?? []) {
      out.push({ activity: questionLabelFor(q), link });
    }
  }
  for (const m of MINIGAMES) {
    for (const link of m.moderator?.links ?? []) {
      out.push({ activity: minigameLabelFor(m), link });
    }
  }
  return out;
}

export interface ActivityPreparation {
  activity: string;
  owner?: Owner;
  items: string[];
}

/** Fyzická příprava po aktivitách (jen finální obsah s preparation). */
export function allPreparation(): ActivityPreparation[] {
  const out: ActivityPreparation[] = [];
  for (const q of QUESTIONS) {
    if (!q.mock && q.moderator?.preparation?.length) {
      out.push({
        activity: questionLabelFor(q),
        owner: q.owner,
        items: q.moderator.preparation,
      });
    }
  }
  for (const m of MINIGAMES) {
    if (!m.mock && m.moderator?.preparation?.length) {
      out.push({
        activity: minigameLabelFor(m),
        owner: m.owner,
        items: m.moderator.preparation,
      });
    }
  }
  return out;
}

/** Unikátní lokální assety k ověření existence. */
export function allLocalAssets(): string[] {
  const set = new Set<string>();
  for (const item of buildReadiness()) {
    for (const asset of item.localAssets) set.add(asset);
  }
  return [...set];
}

export const READINESS_STATUS_META: Record<
  ReadinessStatus,
  { label: string; tone: "success" | "warning" | "danger" | "dim" }
> = {
  ready: { label: "READY", tone: "success" },
  "pending-ivan": { label: "PENDING IVAN", tone: "warning" },
  "pending-lea": { label: "ČEKÁ NA LEU", tone: "warning" },
  mock: { label: "MOCK", tone: "dim" },
  physical: { label: "FYZICKÁ PŘÍPRAVA", tone: "dim" },
  "missing-asset": { label: "CHYBÍ SOUBOR", tone: "danger" },
};
