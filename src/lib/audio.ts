import { AUDIO_PATHS } from "@/content/config";

/* ============================================================
   Centralizovaný sound manager.
   - master volume + mute
   - syntetické WebAudio efekty (fallbacky bez copyright zvuků)
   - přehrávání vlastních souborů z /public/audio
   Zvuk hraje VÝHRADNĚ host okno (obě okna běží na stejném
   počítači, display zůstává tichý — žádné dvojité přehrávání).
   ============================================================ */

interface QuestionAudioCallbacks {
  onStart: (durationMs: number | null, mockTone: boolean) => void;
  onEnd: () => void;
}

const MOCK_JINGLE_MS = 5000;

class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = 0.8;
  private muted = false;

  private fileEl: HTMLAudioElement | null = null;
  private lavaEl: HTMLAudioElement | null = null;
  private mockNodes: OscillatorNode[] = [];
  private mockEndTimer: ReturnType<typeof setTimeout> | null = null;

  /** Musí se zavolat z uživatelské akce (autoplay policy). */
  unlock(): void {
    if (typeof window === "undefined") return;
    try {
      if (!this.ctx) {
        const Ctx =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      // prostředí bez zvuku — hra funguje dál
    }
  }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    this.applyVolume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.applyVolume();
  }

  private applyVolume(): void {
    const eff = this.muted ? 0 : this.volume;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(eff, this.ctx.currentTime, 0.01);
    }
    if (this.fileEl) this.fileEl.volume = eff;
    if (this.lavaEl) this.lavaEl.volume = eff;
  }

  private effectiveVolume(): number {
    return this.muted ? 0 : this.volume;
  }

  private note(
    freq: number,
    opts: {
      at?: number;
      dur?: number;
      type?: OscillatorType;
      gain?: number;
      glideTo?: number;
    } = {},
  ): OscillatorNode | null {
    this.unlock();
    if (!this.ctx || !this.master) return null;
    const t0 = this.ctx.currentTime + (opts.at ?? 0);
    const dur = opts.dur ?? 0.3;
    const osc = this.ctx.createOscillator();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.glideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.glideTo), t0 + dur);
    }
    const g = this.ctx.createGain();
    const peak = opts.gain ?? 0.22;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    return osc;
  }

  /** Krátké tiknutí — poslední sekundy timeru / lava odpočet. */
  tick(): void {
    this.note(1180, { dur: 0.07, type: "square", gain: 0.12 });
  }

  /** Správná odpověď — stoupající trojzvuk. */
  correct(): void {
    this.note(523.25, { dur: 0.4, gain: 0.2 });
    this.note(659.25, { at: 0.07, dur: 0.4, gain: 0.2 });
    this.note(783.99, { at: 0.14, dur: 0.55, gain: 0.22 });
  }

  /** Špatná odpověď — klesající bzučák. */
  wrong(): void {
    this.note(220, { dur: 0.5, type: "sawtooth", gain: 0.2, glideTo: 98 });
    this.note(110, { dur: 0.5, type: "square", gain: 0.1, glideTo: 55 });
  }

  /** Konec času — výrazný buzzer. */
  buzzer(): void {
    this.note(130, { dur: 0.85, type: "sawtooth", gain: 0.28 });
    this.note(97, { dur: 0.85, type: "sawtooth", gain: 0.24 });
    this.note(65, { dur: 0.85, type: "square", gain: 0.14 });
  }

  /** Odhalení odpovědi — krátký sweep. */
  reveal(): void {
    this.note(390, { dur: 0.3, gain: 0.14, glideTo: 940 });
  }

  /** Vítězná fanfára. */
  celebration(): void {
    const seq = [523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, i) => this.note(f, { at: i * 0.12, dur: 0.35, gain: 0.2 }));
    // závěrečný akord
    [523.25, 659.25, 783.99, 1318.5].forEach((f) =>
      this.note(f, { at: 0.55, dur: 1.3, gain: 0.14 }),
    );
  }

  /** Zem je láva — zkusí vlastní soubor, jinak syntetická siréna. */
  lava(): void {
    this.unlock();
    this.stopLava();
    if (typeof window === "undefined") return;
    const el = new Audio(AUDIO_PATHS.lava);
    el.volume = this.effectiveVolume();
    el.play()
      .then(() => {
        this.lavaEl = el;
      })
      .catch(() => this.lavaSiren());
  }

  stopLava(): void {
    if (this.lavaEl) {
      this.lavaEl.pause();
      this.lavaEl = null;
    }
  }

  private lavaSiren(): void {
    // dvě vlny sirény + hluboký rachot
    for (let i = 0; i < 2; i++) {
      const at = i * 1.15;
      this.note(420, { at, dur: 0.6, type: "sawtooth", gain: 0.2, glideTo: 760 });
      this.note(760, { at: at + 0.6, dur: 0.55, type: "sawtooth", gain: 0.2, glideTo: 420 });
    }
    this.note(55, { dur: 2.4, type: "sawtooth", gain: 0.14, glideTo: 40 });
  }

  /**
   * Přehrání audio otázky. Zkusí soubor; když chybí nebo selže,
   * přehraje rozpoznatelný syntetický mock jingle (5 s).
   */
  async playQuestionAudio(
    src: string | undefined,
    cb: QuestionAudioCallbacks,
  ): Promise<void> {
    this.stopQuestionAudio();
    this.unlock();

    if (src && typeof window !== "undefined") {
      const el = new Audio(src);
      el.volume = this.effectiveVolume();
      const loadable = await new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => resolve(false), 4000);
        el.addEventListener(
          "canplaythrough",
          () => {
            clearTimeout(timeout);
            resolve(true);
          },
          { once: true },
        );
        el.addEventListener(
          "error",
          () => {
            clearTimeout(timeout);
            resolve(false);
          },
          { once: true },
        );
        el.load();
      });
      if (loadable) {
        try {
          await el.play();
          this.fileEl = el;
          el.onended = () => {
            this.fileEl = null;
            cb.onEnd();
          };
          const durationMs = Number.isFinite(el.duration)
            ? Math.round(el.duration * 1000)
            : null;
          cb.onStart(durationMs, false);
          return;
        } catch {
          // spadneme do mock tónu
        }
      }
    }

    const durationMs = this.playMockJingle(src ?? "mock");
    cb.onStart(durationMs, true);
    this.mockEndTimer = setTimeout(() => {
      this.mockEndTimer = null;
      this.mockNodes = [];
      cb.onEnd();
    }, durationMs);
  }

  stopQuestionAudio(): void {
    if (this.fileEl) {
      this.fileEl.onended = null;
      this.fileEl.pause();
      this.fileEl = null;
    }
    if (this.mockEndTimer) {
      clearTimeout(this.mockEndTimer);
      this.mockEndTimer = null;
    }
    for (const osc of this.mockNodes) {
      try {
        osc.stop();
      } catch {
        // už zastavený
      }
    }
    this.mockNodes = [];
  }

  /** Jednoduchá melodie místo chybějící znělky; výška dle názvu souboru. */
  private playMockJingle(seedSrc: string): number {
    let hash = 0;
    for (const ch of seedSrc) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
    const base = 220 * Math.pow(2, (hash % 8) / 12);
    const pattern = [0, 4, 7, 12, 7, 4, 0, 7, 12];
    const stepDur = 0.5;
    pattern.forEach((semi, i) => {
      const f = base * Math.pow(2, semi / 12);
      const osc = this.note(f, {
        at: i * stepDur,
        dur: stepDur * 0.92,
        type: "triangle",
        gain: 0.2,
      });
      if (osc) this.mockNodes.push(osc);
      const osc2 = this.note(f * 2, {
        at: i * stepDur,
        dur: stepDur * 0.9,
        type: "sine",
        gain: 0.06,
      });
      if (osc2) this.mockNodes.push(osc2);
    });
    return MOCK_JINGLE_MS;
  }

  /** Zastaví všechno (reset / konec otázky). */
  stopAll(): void {
    this.stopQuestionAudio();
    this.stopLava();
  }
}

export const sound = new SoundManager();
