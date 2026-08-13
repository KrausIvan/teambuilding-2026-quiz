"use client";

import { Modal } from "@/components/common/Modal";

const SHORTCUTS: [string, string][] = [
  ["Mezerník", "Start / pauza časomíry"],
  ["R", "Ukázat odpověď na projektoru"],
  ["C", "Správně / splněno (+body)"],
  ["X", "Špatně / nesplněno (−polovina)"],
  ["L", "🌋 Zem je láva"],
  ["F", "Fullscreen"],
  ["Ctrl/Cmd + Z", "Undo poslední akce"],
  ["Esc", "Zavřít dialog"],
  ["?", "Tato nápověda"],
];

export function ShortcutHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="KLÁVESOVÉ ZKRATKY">
      <table className="w-full text-sm">
        <tbody>
          {SHORTCUTS.map(([key, desc]) => (
            <tr key={key} className="border-b border-line/50 last:border-0">
              <td className="py-2 pr-4">
                <kbd className="rounded-lg border border-line bg-elevated px-2 py-1 font-mono text-xs">
                  {key}
                </kbd>
              </td>
              <td className="py-2 text-ink-dim">{desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-ink-dim">
        Zkratky fungují jen v moderátorském okně a ne při psaní do formulářů.
      </p>
    </Modal>
  );
}
