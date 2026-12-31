import React from 'react';
import type {StyleColors} from './styles';

export type SceneId = 'night-sky' | 'mountain-lake' | 'dawn-clouds';
export const SCENES: SceneId[] = ['night-sky', 'mountain-lake', 'dawn-clouds'];

type P = {t: number; W: number; H: number; C: StyleColors; panX: number};
const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const Stars: React.FC<P & {limitY?: number; count?: number}> = ({t, W, H, C, panX, limitY = 1, count = 46}) => (
  <>
    {[0, 1, 2].map((layer) =>
      Array.from({length: count}, (_, i) => {
        const id = layer * 100 + i, size = 1.4 + layer * 1.1 + rand(id + 9) * 1.6;
        const x = (((rand(id) * W + t * (1.5 + layer * 2.2) * (layer + 1) * 0.6 - panX * (0.3 + layer * 0.25)) % W) + W) % W;
        const y = rand(id + 5) * H * limitY;
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (0.5 + rand(id + 3) * 1.6) + id));
        return <div key={id} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: layer === 2 ? C.particle : '#fff', opacity: tw * (0.35 + layer * 0.2), boxShadow: layer === 2 ? `0 0 ${6 + size * 2}px ${C.particle}` : undefined}} />;
      }))}
    {[0, 1, 2].map((s) => {
      const period = 17 + s * 7, ph = ((t + s * 6) % period) / 2.2;
      if (ph > 1) return null;
      const x0 = rand(s + Math.floor((t + s * 6) / period) * 7) * W * 0.6 + W * 0.1, y0 = rand(s + 4) * H * 0.3;
      return <div key={s} style={{position: 'absolute', left: x0 + ph * 520, top: y0 + ph * 260, width: 170, height: 2, transform: 'rotate(27deg)', transformOrigin: '0 0', background: `linear-gradient(90deg, transparent, ${C.gold})`, opacity: Math.sin(ph * Math.PI) * 0.8}} />;
    })}
  </>
);

// ---- procedural mountain ridge (closed polygon, wider than the frame) ----
const ridge = (seed: number, W: number, baseY: number, amp: number, rough: number) => {
  const pts: string[] = [`${-200},${baseY + amp * 3}`];
  const n = 34;
  for (let i = 0; i <= n; i++) {
    const x = -200 + ((W + 400) * i) / n;
    const y = baseY - amp * (0.55 * Math.sin(i * 0.37 + seed) + 0.3 * Math.sin(i * 0.91 + seed * 2.3) + rough * (rand(i + seed * 13) - 0.5) + 0.5);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  pts.push(`${W + 200},${baseY + amp * 3}`);
  return pts.join(' ');
};

const MountainLake: React.FC<P> = (p) => {
  const {t, W, H, C, panX} = p;
  const hz = H * 0.64;                                    // horizon / waterline
  const mx = W * 0.7, my = H * 0.24;                      // moon
  const layers = [
    {seed: 1, y: hz - 40, amp: 150, rough: 0.7, col: '#0e3a3c', depth: 0.25, op: 0.9},
    {seed: 4, y: hz - 10, amp: 120, rough: 0.9, col: '#0a2c2f', depth: 0.5, op: 1},
    {seed: 9, y: hz + 6, amp: 80, rough: 1.1, col: '#06201f', depth: 0.9, op: 1},
  ];
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(#04141b 0%, #0a3440 45%, #1d6a68 ${hz / H * 100}%, #0b2b33 ${hz / H * 100}%, #05161a 100%)`}} />
      <Stars {...p} limitY={0.55} count={40} />
      <div style={{position: 'absolute', left: mx - 420, top: my - 420, width: 840, height: 840, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,200,0.30), rgba(255,220,150,0.08) 45%, transparent 68%)'}} />
      <div style={{position: 'absolute', left: mx - 62, top: my - 62, width: 124, height: 124, borderRadius: '50%', background: 'radial-gradient(circle at 38% 34%, #fffbe8, #f6dc9b 70%, #e0b865)', boxShadow: '0 0 60px rgba(255,230,160,0.7)'}} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {layers.map((l, i) => (
          <g key={i} transform={`translate(${-panX * l.depth + 20 * Math.sin(t * 0.03 + i)},0)`}>
            <polygon points={ridge(l.seed, W, l.y, l.amp, l.rough)} fill={l.col} opacity={l.op} />
          </g>
        ))}
      </svg>
      {/* mist */}
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{position: 'absolute', left: ((rand(i + 30) * W * 1.4 + t * (6 + i * 3)) % (W * 1.4)) - W * 0.3, top: hz - 70 + i * 22, width: 800, height: 130, borderRadius: '50%', background: 'rgba(190,230,225,0.14)', filter: 'blur(36px)'}} />
      ))}
      {/* lake: moon reflection shimmer + ripples */}
      <div style={{position: 'absolute', left: 0, right: 0, top: hz, bottom: 0, overflow: 'hidden'}}>
        {Array.from({length: 26}, (_, i) => {
          const y = 8 + i * ((H - hz) / 26) * 1.0, w = 130 * (1 - i / 34) + 30 * Math.sin(t * 1.2 + i), off = 14 * Math.sin(t * 0.9 + i * 0.8);
          return <div key={i} style={{position: 'absolute', top: y, left: mx - w / 2 + off - panX * 0.3, width: w, height: 3, borderRadius: 2, background: 'rgba(255,236,180,0.55)', opacity: 0.8 - i / 34}} />;
        })}
        {[0, 1, 2, 3].map((i) => {
          const ph = ((t * 0.18 + i * 0.25) % 1), cx = W * (0.25 + i * 0.17), cy = (H - hz) * (0.3 + 0.18 * i);
          return <div key={i} style={{position: 'absolute', left: cx - 150 * ph, top: cy - 24 * ph, width: 300 * ph, height: 48 * ph, borderRadius: '50%', border: '1.5px solid rgba(220,245,240,0.35)', opacity: (1 - ph) * 0.8}} />;
        })}
      </div>
    </>
  );
};

const DawnClouds: React.FC<P> = (p) => {
  const {t, W, H, C, panX} = p;
  const hz = H * 0.72;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(#050f1c 0%, #0b2c45 35%, #1b5a62 60%, #b9783a ${hz / H * 100}%, #2a2a2a ${hz / H * 100 + 0.1}%, #0a1a1c 100%)`}} />
      <Stars {...p} limitY={0.4} count={24} />
      {/* sun glow + slowly turning rays */}
      <div style={{position: 'absolute', left: W * 0.5 - 900, top: hz - 900, width: 1800, height: 1800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,90,0.55), rgba(255,160,60,0.12) 38%, transparent 62%)'}} />
      <div style={{position: 'absolute', left: W * 0.5 - 1100, top: hz - 1100, width: 2200, height: 2200, opacity: 0.18, transform: `rotate(${t * 1.2}deg)`, background: 'repeating-conic-gradient(from 0deg, rgba(255,214,140,0.9) 0deg 4deg, transparent 4deg 18deg)', WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 55%)', maskImage: 'radial-gradient(circle, black 0%, transparent 55%)'}} />
      {/* three cloud layers drifting at different depths */}
      {[0, 1, 2].map((layer) =>
        Array.from({length: 7}, (_, i) => {
          const id = layer * 10 + i, depth = 0.3 + layer * 0.5, w = 520 + rand(id) * 520 - layer * 60, h = 90 + rand(id + 2) * 90;
          const span = W + 900, x = ((rand(id + 4) * span + t * (5 + layer * 5) - panX * depth) % span + span) % span - 450;
          const y = hz * (0.18 + layer * 0.22) + rand(id + 6) * 120;
          const warm = layer === 0 ? 'rgba(255,205,150,0.30)' : layer === 1 ? 'rgba(235,225,225,0.22)' : 'rgba(20,40,55,0.55)';
          return <div key={id} style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: '50%', background: warm, filter: `blur(${26 + layer * 8}px)`}} />;
        }))}
      <div style={{position: 'absolute', left: 0, right: 0, top: hz, bottom: 0, background: 'linear-gradient(rgba(190,120,50,0.35), rgba(5,20,22,0.95))'}} />
      {Array.from({length: 36}, (_, i) => {
        const x = rand(i + 70) * W, y = (((rand(i + 80) * H - t * (10 + rand(i) * 14)) % H) + H) % H, s = 2 + rand(i + 90) * 3;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: '50%', background: C.particle, opacity: 0.15 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.8 + i))}} />;
      })}
    </>
  );
};

export const ZikrScene: React.FC<P & {scene: SceneId}> = ({scene, ...p}) => {
  if (scene === 'mountain-lake') return <MountainLake {...p} />;
  if (scene === 'dawn-clouds') return <DawnClouds {...p} />;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: p.C.bgGradient}} />
      <div style={{position: 'absolute', width: 1300, height: 1300, borderRadius: '50%', left: -350 + 110 * Math.sin(p.t * 0.07), top: -450 + 70 * Math.cos(p.t * 0.06), background: `radial-gradient(circle, ${p.C.glowA}, transparent 62%)`}} />
      <div style={{position: 'absolute', width: 1200, height: 1200, borderRadius: '50%', right: -350 + 90 * Math.cos(p.t * 0.06), bottom: -450 + 80 * Math.sin(p.t * 0.08), background: `radial-gradient(circle, ${p.C.glowB}, transparent 62%)`}} />
      <Stars {...p} />
    </>
  );
};
