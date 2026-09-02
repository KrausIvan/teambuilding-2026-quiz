"use client";

import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/common/Button";
import { PREGAME_CONTENT, PUBLIC_RULES } from "@/content/config";
import { sound } from "@/lib/audio";
import { useHost } from "@/lib/host-context";
import { cn } from "@/lib/util";

/* ============================================================
   Pre-game „Najdi si svůj tým“ — host ovládá, co je na projektoru.
   ============================================================ */

export function HostPregame() {
  const { state, dispatch } = useHost();
  const step = state.pregameStep;

  return (
    <div className="mx-auto max-w-4xl p-6">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl tracking-wide">
            PRE-GAME — NAJDI SI SVŮJ TÝM
          </h1>
          <p className="mt-1 text-sm text-ink-dim">
            Projektor teď ukazuje{" "}
            <b className="text-ink">
              {step === "instructions"
                ? "instrukce aktivity"
                : step === "teams"
                  ? "přehled týmů"
                  : "pravidla hry (JAK SE HRAJE)"}
            </b>
            . Aktivita se neboduje.
          </p>
        </div>
        <div className="flex gap-1.5">
          <StepDot active={step === "instructions"} label="1 · Instrukce" />
          <StepDot active={step === "teams"} label="2 · Týmy" />
          <StepDot active={step === "rules"} label="3 · Jak se hraje" />
        </div>
      </header>

      {step === "instructions" ? (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <div className="font-display text-lg text-accent">{PREGAME_CONTENT.title}</div>
          <ul className="mt-3 space-y-1 text-sm text-ink-dim">
            {PREGAME_CONTENT.intro.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
              <div className="text-xs font-bold tracking-widest text-danger">
                {PREGAME_CONTENT.forbiddenTitle}
              </div>
              <ul className="mt-1.5 list-inside list-disc text-sm">
                {PREGAME_CONTENT.forbidden.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-success/40 bg-success/10 p-3">
              <div className="text-xs font-bold tracking-widest text-success">
                {PREGAME_CONTENT.allowedTitle}
              </div>
              <ul className="mt-1.5 list-inside list-disc text-sm">
                {PREGAME_CONTENT.allowed.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-4 text-sm italic text-ink-dim">{PREGAME_CONTENT.outro}</p>

          <div className="mt-5 rounded-xl border border-danger/50 bg-danger/10 p-3">
            <div className="text-[10px] font-bold tracking-[0.25em] text-danger">
              JEN PRO MODERÁTORA — NEŘÍKAT NAHLAS
            </div>
            <ul className="mt-1.5 space-y-1 text-sm">
              {PREGAME_CONTENT.hostSecret.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="shrink-0 text-danger">!</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : step === "teams" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {state.teams.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-line bg-surface p-4"
              style={{ borderTop: `3px solid ${t.color}` }}
            >
              <div className="flex items-center gap-2 text-lg font-bold">
                <span aria-hidden>{t.icon}</span>
                {t.name}
              </div>
              <div className="mt-1 text-sm text-ink-dim">
                {t.players.length > 0
                  ? t.players.map((p) => p.name).join(", ")
                  : "Hráči bez jmen"}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <div className="font-display text-lg text-accent">{PUBLIC_RULES.title}</div>
          <ol className="mt-3 space-y-1.5">
            {PUBLIC_RULES.lines.map((line, i) => (
              <li key={line} className="flex gap-2 text-sm">
                <span className="font-display text-ink-dim">{i + 1}.</span>
                {line}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-ink-dim">
            Přečti nahlas — detaily trapáren a překvapení záměrně neprozrazujeme.
          </p>
        </div>
      )}

      <footer className="mt-6 flex flex-wrap items-center gap-3">
        {step === "instructions" ? (
          <>
            <Button variant="ghost" onClick={() => dispatch({ type: "BACK_TO_SETUP" })}>
              <ArrowLeft size={16} />
              Zpět na setup
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => dispatch({ type: "PREGAME_SHOW_TEAMS" })}
            >
              ZOBRAZIT TÝMY NA PROJEKTORU
              <ArrowRight size={18} />
            </Button>
          </>
        ) : step === "teams" ? (
          <>
            <Button
              variant="ghost"
              onClick={() => dispatch({ type: "PREGAME_SHOW_INSTRUCTIONS" })}
            >
              <ArrowLeft size={16} />
              Zpět na instrukce
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => dispatch({ type: "PREGAME_SHOW_RULES" })}
            >
              ZOBRAZIT JAK SE HRAJE
              <ArrowRight size={18} />
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => dispatch({ type: "PREGAME_SHOW_TEAMS" })}>
            <ArrowLeft size={16} />
            Zpět na týmy
          </Button>
        )}
        <Button
          variant="primary"
          size="xl"
          className="ml-auto"
          onClick={() => {
            sound.unlock();
            dispatch({ type: "START_GAME" });
          }}
        >
          <Play size={20} />
          START HRY
        </Button>
      </footer>
    </div>
  );
}

function StepDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span
      className={cn(
        "rounded-lg border px-2.5 py-1 text-xs font-semibold",
        active
          ? "border-accent bg-accent/15 text-accent"
          : "border-line text-ink-dim",
      )}
    >
      {label}
    </span>
  );
}
