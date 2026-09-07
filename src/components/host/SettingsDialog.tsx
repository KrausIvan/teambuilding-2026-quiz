"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { TurnOrderList } from "@/components/host/TurnOrderList";
import { useHost } from "@/lib/host-context";
import { clearSave, exportGameJson, importGameJson } from "@/lib/persistence";
import type { Team, TurnOrderMode } from "@/lib/types";
import { cn } from "@/lib/util";

/* ============================================================
   Nastavení hry — týmy, pořadí, časy, body, zvuk, data.
   ============================================================ */

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useHost();
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;
  const s = state.settings;

  const numberPatch = (value: string, min: number, max: number): number | null => {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.min(max, Math.max(min, Math.round(n)));
  };

  const doExport = () => {
    const blob = new Blob([exportGameJson(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smworks-riskuj-zaloha-${new Date()
      .toISOString()
      .slice(0, 16)
      .replace(/[:T]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    setImportError(null);
    const text = await file.text();
    const imported = importGameJson(text);
    if (!imported) {
      setImportError("Soubor se nepodařilo načíst — není to platná záloha hry.");
      return;
    }
    dispatch({ type: "LOAD_STATE", state: imported });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="NASTAVENÍ" wide>
      <div className="flex flex-col gap-6">
        <Section title="TÝMY">
          <div className="grid gap-2 sm:grid-cols-2">
            {state.teams.map((t) => (
              <TeamNameInput key={t.id} team={t} />
            ))}
          </div>
        </Section>

        <Section title="POŘADÍ TÝMŮ">
          <div className="mb-2 flex flex-wrap gap-2">
            {(
              [
                ["fixed", "Pevné"],
                ["lowest-first", "Nejnižší skóre první"],
                ["manual", "Ručně"],
              ] as [TurnOrderMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => dispatch({ type: "SET_ORDER_MODE", mode })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-semibold transition",
                  s.turnOrderMode === mode
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-line text-ink-dim hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <TurnOrderList compact />
        </Section>

        <Section title="ČASY A PRAVIDLA">
          <div className="grid gap-3 sm:grid-cols-3">
            <NumberField
              label="Výchozí čas otázky (s)"
              value={s.defaultQuestionTimeSeconds}
              onCommit={(v) => {
                const n = numberPatch(v, 5, 600);
                if (n !== null)
                  dispatch({
                    type: "UPDATE_SETTINGS",
                    patch: { defaultQuestionTimeSeconds: n },
                  });
              }}
            />
            <NumberField
              label="Odpočet lávy (s)"
              value={s.lavaCountdownSeconds}
              onCommit={(v) => {
                const n = numberPatch(v, 3, 30);
                if (n !== null)
                  dispatch({ type: "UPDATE_SETTINGS", patch: { lavaCountdownSeconds: n } });
              }}
            />
            <NumberField
              label="Replay znělky (počet)"
              value={s.audioMaxReplays}
              onCommit={(v) => {
                const n = numberPatch(v, 0, 9);
                if (n !== null)
                  dispatch({ type: "UPDATE_SETTINGS", patch: { audioMaxReplays: n } });
              }}
            />
          </div>
          <div className="mt-3">
            <div className="mb-1.5 text-xs text-ink-dim">Body za minihru (1.–4. místo)</div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((place) => (
                <NumberField
                  key={place}
                  label={`${place}. místo`}
                  value={s.minigamePlacementPoints[place] ?? 0}
                  onCommit={(v) => {
                    const n = numberPatch(v, 0, 9999);
                    if (n !== null)
                      dispatch({
                        type: "UPDATE_SETTINGS",
                        patch: {
                          minigamePlacementPoints: {
                            ...s.minigamePlacementPoints,
                            [place]: n,
                          },
                        },
                      });
                  }}
                />
              ))}
            </div>
          </div>
        </Section>

        <Section title="ZVUK A VZHLED">
          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-3 text-sm">
              Hlasitost
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(s.masterVolume * 100)}
                onChange={(e) =>
                  dispatch({
                    type: "UPDATE_SETTINGS",
                    patch: { masterVolume: Number(e.target.value) / 100 },
                  })
                }
                className="w-40 accent-(--accent)"
              />
              <span className="w-9 text-right text-xs tabular text-ink-dim">
                {Math.round(s.masterVolume * 100)} %
              </span>
            </label>
            <Toggle
              label="Ztlumit vše"
              checked={s.muted}
              onChange={(v) => dispatch({ type: "UPDATE_SETTINGS", patch: { muted: v } })}
            />
            <Toggle
              label="Animace"
              checked={s.animations}
              onChange={(v) =>
                dispatch({ type: "UPDATE_SETTINGS", patch: { animations: v } })
              }
            />
          </div>
        </Section>

        <Section title="DATA">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={doExport}>
              <Download size={15} />
              EXPORT GAME STATE
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} />
              IMPORT GAME STATE
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void doImport(f);
                e.target.value = "";
              }}
            />
          </div>
          {importError && <p className="mt-2 text-sm text-danger">{importError}</p>}

          <div className="mt-4 rounded-xl border border-danger/40 bg-danger/5 p-3">
            {confirmReset ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-danger">
                  Opravdu smazat celou hru včetně skóre? Nejde to vrátit.
                </span>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    clearSave();
                    dispatch({ type: "NEW_GAME" });
                    setConfirmReset(false);
                    onClose();
                  }}
                >
                  ANO, RESETOVAT
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                  Zpět
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm text-ink-dim">
                  Reset smaže skóre, průběh i historii.
                </span>
                <Button
                  variant="danger"
                  size="sm"
                  className="ml-auto"
                  onClick={() => setConfirmReset(true)}
                >
                  RESET GAME
                </Button>
              </div>
            )}
          </div>
        </Section>
      </div>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-bold tracking-[0.25em] text-ink-dim">{title}</h3>
      {children}
    </section>
  );
}

function TeamNameInput({ team }: { team: Team }) {
  const { dispatch } = useHost();
  const [name, setName] = useState(team.name);
  const [players, setPlayers] = useState(team.players.map((p) => p.name).join(", "));
  return (
    <div className="rounded-xl border border-line bg-surface p-2.5">
      <div className="flex items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: team.color }} />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() =>
            name.trim()
              ? dispatch({ type: "SETUP_UPDATE_TEAM", teamId: team.id, name })
              : setName(team.name)
          }
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          aria-label={`Název týmu ${team.name}`}
          className="w-full rounded-xl border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-bold outline-none focus:border-line focus:bg-elevated"
        />
      </div>
      <input
        value={players}
        onChange={(e) => setPlayers(e.target.value)}
        onBlur={() =>
          dispatch({
            type: "SETUP_UPDATE_TEAM",
            teamId: team.id,
            playerNames: players.split(/[,;\n]+/),
          })
        }
        placeholder="hráči (volitelné)"
        aria-label={`Hráči týmu ${team.name}`}
        className="mt-1.5 w-full rounded-xl border border-line bg-elevated px-2 py-1 text-xs outline-none focus:border-accent/60"
      />
    </div>
  );
}

function NumberField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-ink-dim">{label}</span>
      <input
        type="number"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onCommit(draft)}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="w-full rounded-xl border border-line bg-elevated px-2.5 py-1.5 text-sm tabular outline-none focus:border-accent/60"
      />
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 text-sm"
    >
      <span
        className={cn(
          "relative h-5 w-9 rounded-full transition",
          checked ? "bg-accent" : "bg-white/15",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white transition-all",
            checked ? "left-4.5" : "left-0.5",
          )}
        />
      </span>
      {label}
    </button>
  );
}
