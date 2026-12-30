import { useEffect, useRef } from 'react';

/** Farelos que saltam no instante da quebra. Desenha por pouco mais de um segundo e para. */
export function Migalhas({ cores, espera, quantas = 70 }: { cores: string[]; espera: number; quantas?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, x = c?.getContext('2d');
    if (!c || !x || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, devicePixelRatio), L = c.clientWidth, A = c.clientHeight, u = L / 6;
    c.width = L * dpr; c.height = A * dpr; x.scale(dpr, dpr);
    const p = Array.from({ length: quantas }, () => {
      const lado = Math.random() < 0.5 ? -1 : 1, f = Math.random();
      return { x: L / 2 + lado * Math.random() * u * 0.12, y: A / 2 + (Math.random() - 0.5) * u * 0.8, vx: lado * (0.6 + f * 4.4) * u, vy: (Math.random() - 0.72) * 5.2 * u, t: (0.008 + Math.random() ** 3 * 0.03) * u, q: [0.5 + Math.random() * 0.5, 0.4 + Math.random() * 0.6, 0.5 + Math.random() * 0.5], g: Math.random() * 6, vg: (Math.random() - 0.5) * 18, c: cores[(Math.random() * cores.length) | 0]! };
    });
    let id = 0, t0 = 0, antes = 0;
    const passo = (t: number) => {
      t0 ||= t + espera; const dt = Math.min(0.033, (t - (antes || t)) / 1000); antes = t;
      if (t >= t0) {
        const vida = (t - t0) / 1300;
        x.clearRect(0, 0, L, A);
        if (vida >= 1) return;
        for (const m of p) {
          m.vx *= 1 - 2.6 * dt; m.vy += 7.5 * u * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.g += m.vg * dt;
          x.save(); x.globalAlpha = Math.min(1, (1 - vida) * 3); x.translate(m.x, m.y); x.rotate(m.g); x.fillStyle = m.c; x.beginPath(); x.moveTo(-m.t, -m.t * m.q[0]!); x.lineTo(m.t * m.q[1]!, -m.t); x.lineTo(m.t, m.t * m.q[2]!); x.lineTo(-m.t * m.q[1]!, m.t * 0.8); x.fill(); x.restore();
        }
      }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [cores, espera, quantas]);
  return <canvas ref={ref} className="migalhas" aria-hidden />;
}
