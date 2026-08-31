"use client";

import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  Flag,
  MapPin,
  Play,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { SmartImage } from "@/components/common/SmartImage";
import { ModeratorNotes } from "@/components/host/ModeratorNotes";
import { TimerControls } from "@/components/host/TimerControls";
import { MINIGAME_BY_ID } from "@/content/minigames";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import {
  getActiveGoogleMaps,
  googleMapsHasTie,
  googleMapsStandings,
  googleMapsTotals,
  placementPointsFor,
} from "@/lib/selectors";
import type { LocationScore } from "@/lib/types";
import { cn } from "@/lib/util";

/* ============================================================
   TIPNI SI — GOOGLE MAPY (host)
   Průběh: intro → hádání → bodování 0/1/3 → reveal → další lokace
   → výsledky (+ ruční rozhodnutí remízy) → přepočet na hlavní body.
   Body za umístění bere reducer z gameConfig, tady se nepočítají.
   ============================================================ */

const SCORE_OPTIONS: { value: LocationScore; label: string; hint: string }[] = [
  { value: 0, label: "0", hint: "špatná země i město" },
  { value: 1, label: "1", hint: "správná země" },
  { value: 3, label: "3", hint: "země i město" },
];

export function HostGoogleMaps() {
  const { state, dispatch } = useHost();
  const active = getActiveGoogleMaps(state);
  if (!active) return null;

  const { minigame, gm, locations } = active;
  const location = locations[gm.locationIndex];
  const isLast = gm.locationIndex >= locations.length - 1;
  const scoredThisLocation = gm.scores[gm.locationIndex] ?? {};
  const allScored = state.teams.every((t) => scoredThisLocation[t.id] !== undefined);

  return (
    <div className="flex h-full gap-4 p-4">
      {/* ===== Obsah ===== */}
      <section className="min-w-0 flex-1 overflow-y-auto thin-scroll rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold tracking-widest text-black">
            MINIHRA {state.currentRound}
          </span>
          <span className="font-display text-2xl">{minigame.title}</span>
          {minigame.owner && (
            <span className="rounded-lg border border-line px-2 py-0.5 text-xs font-bold text-ink-dim">
              vede: {minigame.owner}
            </span>
          )}
          <span className="ml-auto text-sm text-ink-dim">
            {gm.phase === "results"
              ? "výsledky"
              : `lokace ${gm.locationIndex + 1} / ${locations.length}`}
          </span>
        </div>

        {gm.phase === "intro" ? (
          <>
            <p className="mt-3 text-lg">{minigame.description}</p>
            <ol className="mt-4 space-y-1.5">
              {minigame.instructions.map((line, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="font-display text-ink-dim">{i + 1}.</span>
                  {line}
                </li>
              ))}
            </ol>
          </>
        ) : gm.phase === "results" ? (
          <ResultsTable />
        ) : (
          location && (
            <div className="mt-4">
              {/* Správná odpověď — moderátor ji potřebuje k bodování. */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2">
                <MapPin size={15} className="text-accent" />
                <span className="font-bold">{location.city}</span>
                <span className="text-ink-dim">·</span>
                <Flag size={14} className="text-ink-dim" />
                <span className="font-bold">{location.country}</span>
                {gm.phase === "reveal" && (
                  <span className="ml-auto rounded border border-success/50 bg-success/10 px-1.5 py-0.5 text-[10px] font-bold text-success">
                    NA PROJEKTORU
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-xs text-ink-dim">
                Uznat město: {location.acceptedCity.join(" / ")} · zemi:{" "}
                {location.acceptedCountry.join(" / ")}
              </div>

              <SmartImage
                src={location.imageSrc}
                alt={`Lokace ${gm.locationIndex + 1}`}
                hostHint
                className="mt-4 max-h-72 w-full rounded-xl border border-line object-contain"
              />
            </div>
          )
        )}

        <ModeratorNotes meta={minigame.moderator} legacyNotes={minigame.hostNotes} />
      </section>

      {/* ===== Ovládání ===== */}
      <aside className="flex w-80 shrink-0 flex-col gap-3 overflow-y-auto thin-scroll">
        {gm.phase === "intro" && (
          <>
            <div className="rounded-2xl border border-line bg-surface p-4 text-sm text-ink-dim">
              Projektor ukazuje pravidla. Až budou mít týmy papír a fix, spusťte
              první lokaci.
            </div>
            <Button
              variant="primary"
              size="xl"
              className="font-display tracking-wide"
              onClick={() => {
                sound.unlock();
                dispatch({ type: "GMAPS_PHASE", phase: "guessing" });
              }}
            >
              <Play size={20} />
              SPUSTIT LOKACI 1
            </Button>
          </>
        )}

        {(gm.phase === "guessing" || gm.phase === "scoring" || gm.phase === "reveal") && (
          <>
            <TimerControls label={`LOKACE ${gm.locationIndex + 1} / ${locations.length}`} />

            {gm.phase === "guessing" && (
              <Button
                variant="warning"
                size="lg"
                onClick={() => dispatch({ type: "GMAPS_PHASE", phase: "scoring" })}
              >
                ČAS VYPRŠEL — UKAŽTE ODPOVĚDI
              </Button>
            )}

            {(gm.phase === "scoring" || gm.phase === "reveal") && <ScorePanel />}

            {gm.phase === "scoring" && (
              <Button
                variant={allScored ? "primary" : "secondary"}
                size="lg"
                disabled={!allScored}
                title={allScored ? undefined : "Nejdřív obodujte všechny týmy"}
                onClick={() => {
                  sound.reveal();
                  dispatch({ type: "GMAPS_PHASE", phase: "reveal" });
                }}
              >
                <Eye size={18} />
                UKÁZAT SPRÁVNOU LOKACI
              </Button>
            )}

            {gm.phase === "reveal" && (
              <Button
                variant="primary"
                size="lg"
                className="font-display tracking-wide"
                onClick={() => dispatch({ type: "GMAPS_NEXT_LOCATION" })}
              >
                {isLast ? "ZOBRAZIT VÝSLEDKY" : `DALŠÍ LOKACE (${gm.locationIndex + 2})`}
                <ChevronRight size={18} />
              </Button>
            )}
          </>
        )}

        {gm.phase === "results" && <ResultsControls />}
      </aside>
    </div>
  );
}

/* ---- bodování aktuální lokace: 0 / 1 / 3 ---- */

function ScorePanel() {
  const { state, dispatch } = useHost();
  const gm = state.googleMaps;
  if (!gm) return null;
  const row = gm.scores[gm.locationIndex] ?? {};

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
        BODY ZA LOKACI {gm.locationIndex + 1}
      </div>
      <div className="mt-3 flex flex-col gap-2.5">
        {state.teams.map((team) => (
          <div key={team.id}>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="size-2 rounded-full" style={{ background: team.color }} />
              <span className="truncate">{team.name}</span>
            </div>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {SCORE_OPTIONS.map((opt) => {
                const selected = row[team.id] === opt.value;
                return (
                  <button
                    key={opt.value}
                    title={opt.hint}
                    onClick={() =>
                      dispatch({
                        type: "GMAPS_SET_SCORE",
                        teamId: team.id,
                        score: opt.value,
                      })
                    }
                    className={cn(
                      "rounded-lg border py-2 font-display text-lg transition",
                      selected
                        ? opt.value === 0
                          ? "border-danger bg-danger/20 text-danger"
                          : "border-success bg-success/20 text-success"
                        : "border-line bg-elevated text-ink-dim hover:bg-white/10 hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-snug text-ink-dim">
        0 = špatná země i město · 1 = správná země · 3 = země i město
      </p>
    </div>
  );
}

/* ---- výsledková tabulka ---- */

function ResultsTable() {
  const { state } = useHost();
  const standings = googleMapsStandings(state);
  const gm = state.googleMaps;
  const locationCount = gm?.scores.length ?? 0;

  return (
    <div className="mt-4">
      <h3 className="font-display text-lg">VÝSLEDKY TIPNI SI</h3>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-left text-[10px] tracking-widest text-ink-dim">
            <th className="pb-2">#</th>
            <th className="pb-2">TÝM</th>
            {Array.from({ length: locationCount }, (_, i) => (
              <th key={i} className="pb-2 text-center">
                L{i + 1}
              </th>
            ))}
            <th className="pb-2 text-right">CELKEM</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s) => (
            <tr key={s.team.id} className="border-t border-line/60">
              <td className="py-2 font-display text-accent">{s.rank}.</td>
              <td className="py-2">
                <span className="flex items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: s.team.color }}
                  />
                  <span className="truncate font-semibold">{s.team.name}</span>
                  {s.tied && (
                    <span className="rounded border border-warning/50 bg-warning/10 px-1 text-[9px] font-bold text-warning">
                      REMÍZA
                    </span>
                  )}
                </span>
              </td>
              {Array.from({ length: locationCount }, (_, i) => (
                <td key={i} className="py-2 text-center tabular text-ink-dim">
                  {gm?.scores[i]?.[s.team.id] ?? "–"}
                </td>
              ))}
              <td className="py-2 text-right font-display text-lg tabular">{s.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---- potvrzení pořadí + ruční rozhodnutí remízy ---- */

function ResultsControls() {
  const { state, dispatch } = useHost();
  const gm = state.googleMaps;
  if (!gm) return null;

  const standings = googleMapsStandings(state);
  const hasTie = googleMapsHasTie(state);
  const totals = googleMapsTotals(state);
  const confirmedOrder = gm.finalOrder;
  const placementPoints = placementPointsFor(
    MINIGAME_BY_ID[gm.minigameId],
    state.settings,
  );

  const startResolving = () => {
    dispatch({ type: "GMAPS_SET_ORDER", order: standings.map((s) => s.team.id) });
  };

  const move = (from: number, to: number) => {
    if (!confirmedOrder || to < 0 || to >= confirmedOrder.length) return;
    const next = [...confirmedOrder];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    dispatch({ type: "GMAPS_SET_ORDER", order: next });
  };

  const finish = () => {
    const order = confirmedOrder ?? standings.map((s) => s.team.id);
    sound.correct();
    dispatch({
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: order.map((teamId, i) => ({ teamId, place: i + 1 })),
      internalScores: totals,
    });
  };

  // Remízu nesmí rozhodnout aplikace — dokud ji host nepotvrdí, finish je zamčený.
  const needsTieBreak = hasTie && !confirmedOrder;

  return (
    <>
      {needsTieBreak && (
        <div className="rounded-2xl border border-warning/50 bg-warning/10 p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.25em] text-warning">
            <AlertTriangle size={13} />
            REMÍZA
          </div>
          <p className="mt-1.5 text-sm text-ink">
            Aplikace pořadí nezvolí sama. Vyřešte tie-break mimo aplikaci a
            potom nastavte pořadí ručně.
          </p>
          <ul className="mt-2 space-y-0.5 text-xs text-ink-dim">
            {standings
              .filter((s) => s.tied)
              .map((s) => (
                <li key={s.team.id}>
                  {s.team.name} — {s.score}
                </li>
              ))}
          </ul>
          <Button variant="warning" size="md" className="mt-3 w-full" onClick={startResolving}>
            VYŘEŠIT REMÍZU
          </Button>
        </div>
      )}

      {confirmedOrder && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
            POŘADÍ MINIHRY
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {confirmedOrder.map((teamId, i) => {
              const team = state.teams.find((t) => t.id === teamId);
              if (!team) return null;
              return (
                <li
                  key={teamId}
                  className="flex items-center gap-2 rounded-lg border border-line bg-elevated px-2 py-1.5"
                >
                  <span className="w-5 font-display text-accent">{i + 1}.</span>
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: team.color }}
                  />
                  <span className="flex-1 truncate text-xs font-semibold">{team.name}</span>
                  <span className="text-[10px] tabular text-ink-dim">
                    {totals[team.id] ?? 0} b
                  </span>
                  <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-success">
                    +{placementPoints[i + 1] ?? 0}
                  </span>
                  <button
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    aria-label="Posunout výš"
                    className="rounded p-0.5 text-ink-dim hover:bg-white/10 disabled:opacity-25"
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    onClick={() => move(i, i + 1)}
                    disabled={i === confirmedOrder.length - 1}
                    aria-label="Posunout níž"
                    className="rounded p-0.5 text-ink-dim hover:bg-white/10 disabled:opacity-25"
                  >
                    <ChevronDown size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!needsTieBreak && !confirmedOrder && (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="text-[10px] font-bold tracking-[0.25em] text-ink-dim">
            POŘADÍ MINIHRY
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {standings.map((s) => (
              <li key={s.team.id} className="flex items-center gap-2">
                <span className="w-5 font-display text-accent">{s.rank}.</span>
                <span className="flex-1 truncate font-semibold">{s.team.name}</span>
                <span className="tabular text-ink-dim">{s.score} b</span>
                <span className="rounded bg-elevated px-1.5 py-0.5 font-bold text-success">
                  +{placementPoints[s.rank] ?? 0}
                </span>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={startResolving}>
            Upravit pořadí ručně
          </Button>
        </div>
      )}

      <Button
        variant="primary"
        size="xl"
        className="font-display tracking-wide"
        disabled={needsTieBreak}
        title={needsTieBreak ? "Nejdřív vyřešte remízu" : undefined}
        onClick={finish}
      >
        <Trophy size={20} />
        POTVRDIT A PŘIČÍST BODY
      </Button>
    </>
  );
}
