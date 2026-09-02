"use client";

import { SmartImage } from "@/components/common/SmartImage";
import { TimerView } from "@/components/common/TimerView";
import type { PublicGoogleMapsView } from "@/lib/selectors";
import { cn } from "@/lib/util";

/* ============================================================
   TIPNI SI — GOOGLE MAPY na projektoru.
   Obrázek je hlavní prvek; správná lokace se objeví až při revealu.
   ============================================================ */

export function DisplayGoogleMaps({ view }: { view: PublicGoogleMapsView }) {
  if (view.phase === "intro") return <Intro view={view} />;
  if (view.phase === "results") return <Results view={view} />;
  return <LocationScreen view={view} />;
}

function Intro({ view }: { view: PublicGoogleMapsView }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10 text-center">
      <div>
        <div className="text-[clamp(0.9rem,2.2vh,1.4rem)] font-bold tracking-[0.35em] text-ink-dim">
          MINIHRA
        </div>
        <h1
          className="mt-1 font-display text-[clamp(2.2rem,7vh,4.8rem)] leading-none text-accent animate-zoom-big"
          style={{ textShadow: "0 0 40px rgba(245,181,63,0.4)" }}
        >
          {view.title}
        </h1>
      </div>

      <p className="max-w-4xl text-[clamp(1.3rem,3.4vh,2.3rem)] font-semibold">
        {view.description}
      </p>

      <ol className="grid max-w-5xl gap-x-10 gap-y-2.5 text-left sm:grid-cols-2">
        {view.rules.map((rule, i) => (
          <li
            key={i}
            className="flex gap-3 text-[clamp(1rem,2.6vh,1.7rem)] text-ink-dim animate-slide-up"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <span className="font-display text-accent">{i + 1}.</span>
            {rule}
          </li>
        ))}
      </ol>
    </div>
  );
}

function LocationScreen({ view }: { view: PublicGoogleMapsView }) {
  const revealed = view.phase === "reveal";

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <header className="flex shrink-0 items-center gap-6">
        <div className="font-display text-[clamp(1.2rem,3.4vh,2.4rem)] tracking-wide">
          LOKACE{" "}
          <span className="text-accent">
            {view.locationIndex + 1} / {view.locationCount}
          </span>
        </div>
        <div className="ml-auto">
          {!revealed && <TimerView timer={view.timer} size="lg" />}
        </div>
      </header>

      {/* obrázek je hlavní prvek — dostane veškerý zbylý prostor */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {view.imageSrc && (
          <SmartImage
            key={view.imageSrc}
            src={view.imageSrc}
            alt={`Lokace ${view.locationIndex + 1}`}
            className="max-h-full max-w-full rounded-2xl border border-line object-contain animate-pop-in"
          />
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-center text-center">
        {revealed ? (
          <div className="animate-pop-in">
            <div className="text-[clamp(0.8rem,1.9vh,1.15rem)] font-bold tracking-[0.35em] text-ink-dim">
              SPRÁVNÁ ODPOVĚĎ
            </div>
            <div className="mt-1 flex flex-wrap items-baseline justify-center gap-x-5">
              <span
                className="font-display text-[clamp(1.8rem,5.5vh,3.6rem)] leading-tight text-accent"
                style={{ textShadow: "0 0 40px rgba(245,181,63,0.45)" }}
              >
                {view.answerCity}
              </span>
              <span className="font-display text-[clamp(1.3rem,3.8vh,2.4rem)] text-ink">
                {view.answerCountry}
              </span>
            </div>
            {view.answerFact && (
              <p className="mt-1.5 text-[clamp(0.95rem,2.1vh,1.4rem)] text-ink-dim">
                {view.answerFact}
              </p>
            )}
            {view.locationPoints && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {view.locationPoints.map((p) => (
                  <span
                    key={p.teamName}
                    className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ background: p.teamColor }}
                    />
                    <span className="text-[clamp(0.8rem,1.8vh,1.1rem)]">{p.teamName}</span>
                    <span
                      className={cn(
                        "font-display tabular text-[clamp(0.9rem,2vh,1.3rem)]",
                        p.points > 0 ? "text-success" : "text-ink-dim",
                      )}
                    >
                      +{p.points}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="font-display text-[clamp(1.2rem,3.2vh,2.2rem)] tracking-[0.2em]">
              {view.phase === "scoring" ? "UKAŽTE ODPOVĚDI" : "NAPIŠTE: MĚSTO + ZEMĚ"}
            </div>
          </div>
        )}
      </footer>
    </div>
  );
}

function Results({ view }: { view: PublicGoogleMapsView }) {
  const results = view.results ?? [];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-10">
      <div className="text-center">
        <div className="text-[clamp(0.9rem,2.2vh,1.4rem)] font-bold tracking-[0.35em] text-ink-dim">
          VÝSLEDKY
        </div>
        <h1 className="mt-1 font-display text-[clamp(2rem,6vh,4rem)] text-accent">
          {view.title}
        </h1>
      </div>

      <ul className="w-full max-w-3xl space-y-3">
        {results.map((r, i) => (
          <li
            key={r.teamName}
            className={cn(
              "flex items-center gap-4 rounded-2xl border bg-surface px-6 py-3 animate-slide-up",
              i === 0 ? "border-accent/60" : "border-line",
            )}
            style={{ animationDelay: `${i * 130}ms` }}
          >
            <span className="size-3.5 rounded-full" style={{ background: r.teamColor }} />
            <span className="flex-1 truncate text-[clamp(1.1rem,3vh,2rem)] font-bold">
              {r.teamName}
            </span>
            <span className="font-display text-[clamp(1.2rem,3.2vh,2.2rem)] tabular text-success">
              +{r.score}
            </span>
          </li>
        ))}
      </ul>

      <div className="text-[clamp(0.9rem,2.2vh,1.4rem)] tracking-[0.3em] text-ink-dim">
        MAXIMUM JE 400 BODŮ
      </div>
    </div>
  );
}
