"use client";

import { useEffect, useRef } from "react";

/* ============================================================
   Lehké canvas konfety bez závislostí (~1 kB logiky).
   ============================================================ */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  shape: 0 | 1;
}

export function Confetti({
  colors,
  durationMs = 6500,
}: {
  colors: string[];
  durationMs?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const palette = colors.length ? colors : ["#f5b53f", "#ffffff"];
    const particles: Particle[] = [];
    const spawn = (n: number) => {
      for (let i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: -20 * dpr - Math.random() * 120 * dpr,
          vx: (Math.random() - 0.5) * 2.2 * dpr,
          vy: (1.6 + Math.random() * 2.4) * dpr,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.22,
          w: (6 + Math.random() * 7) * dpr,
          h: (8 + Math.random() * 10) * dpr,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape: Math.random() < 0.75 ? 0 : 1,
        });
      }
    };
    spawn(170);

    const start = performance.now();
    let raf = 0;
    let lastSpawn = start;

    const frame = (t: number) => {
      const elapsed = t - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // průběžné doplňování prvních ~2,5 s
      if (elapsed < 2500 && t - lastSpawn > 180) {
        lastSpawn = t;
        spawn(28);
      }

      for (const p of particles) {
        p.vy += 0.045 * dpr;
        p.x += p.vx + Math.sin((t / 480) + p.rot) * 0.6 * dpr;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = elapsed > durationMs - 900 ? Math.max(0, (durationMs - elapsed) / 900) : 1;
        if (p.shape === 0) ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < durationMs) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [colors, durationMs]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
      aria-hidden
    />
  );
}
