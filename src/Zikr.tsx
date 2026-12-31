import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {getStyle} from './styles';

export type ZikrProps = {
  audioFile: string;       // pre-built looped audio (see scripts/render-zikr.mjs)
  arabic: string;
  english: string;         // '' = Arabic only
  title: string;
  count: number;
  clipSeconds: number;
  gapSeconds: number;
  leadSeconds: number;
  tailSeconds: number;
  style: string;
};

export const zikrDuration = (p: Pick<ZikrProps, 'count' | 'clipSeconds' | 'gapSeconds' | 'leadSeconds' | 'tailSeconds'>) =>
  p.leadSeconds + p.count * (p.clipSeconds + p.gapSeconds) + p.tailSeconds;

const SANS = '"Inter", "Helvetica Neue", Arial, "Liberation Sans", sans-serif';
const clamp01 = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const Zikr: React.FC<ZikrProps> = (p) => {
  const S = getStyle(p.style), C = S.colors;
  const frame = useCurrentFrame();
  const {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const vertical = H > W;
  const [handle] = useState(() => delayRender('load font'));
  useEffect(() => {
    new FontFace('Amiri', `url(${staticFile('Amiri-Regular.ttf')})`).load().then((f) => { document.fonts.add(f); continueRender(handle); });
  }, [handle]);

  const t = frame / fps;
  const cycle = p.clipSeconds + p.gapSeconds;
  const since = t - p.leadSeconds;
  const k = Math.min(p.count - 1, Math.max(0, Math.floor(since / cycle)));      // 0-based repeat
  const within = since - k * cycle;                                               // seconds into this repeat
  const done = since >= p.count * cycle;
  const shown = since < 0 ? 0 : done ? p.count : k + 1;
  const reciting = since >= 0 && !done && within < p.clipSeconds;
  const progress = Math.min(1, Math.max(0, (since < 0 ? 0 : done ? p.count * cycle : k * cycle + Math.min(within, p.clipSeconds)) / (p.count * cycle - p.gapSeconds)));

  // text glow follows the recitation
  const glow = reciting ? interpolate(within, [0, 0.4, p.clipSeconds - 0.4, p.clipSeconds], [0.25, 1, 1, 0.25], clamp01) : 0.2;
  const pulse = since >= 0 && !done ? Math.exp(-Math.max(0, within) * 4) : 0;       // counter pulse on each new repeat
  const fade = interpolate(t, [0, 1.2], [0, 1], clamp01) * interpolate(t, [durationInFrames / fps - 1.2, durationInFrames / fps], [1, 0], clamp01);

  const arabicSize = (vertical ? 0.78 : 1) * (p.arabic.length > 60 ? 76 : p.arabic.length > 38 ? 92 : 112);
  const R = vertical ? 120 : 98, SW = 10, circ = 2 * Math.PI * R;
  const ringY = vertical ? 1340 : 860;

  return (
    <AbsoluteFill style={{background: C.bgGradient, overflow: 'hidden'}}>
      <style>{`@font-face{font-family:'Amiri';src:url('${staticFile('Amiri-Regular.ttf')}') format('truetype');}`}</style>
      <Audio src={staticFile(p.audioFile)} />

      {/* night-sky background: soft glows, three star layers, a few shooting stars */}
      <AbsoluteFill>
        <div style={{position: 'absolute', width: 1300, height: 1300, borderRadius: '50%', left: -350 + 110 * Math.sin(t * 0.07), top: -450 + 70 * Math.cos(t * 0.06), background: `radial-gradient(circle, ${C.glowA}, transparent 62%)`}} />
        <div style={{position: 'absolute', width: 1200, height: 1200, borderRadius: '50%', right: -350 + 90 * Math.cos(t * 0.06), bottom: -450 + 80 * Math.sin(t * 0.08), background: `radial-gradient(circle, ${C.glowB}, transparent 62%)`}} />
        {[0, 1, 2].map((layer) =>
          Array.from({length: 46}, (_, i) => {
            const id = layer * 100 + i, size = 1.4 + layer * 1.1 + rand(id + 9) * 1.6, sp = 1.5 + layer * 2.2;
            const x = (((rand(id) * W + t * sp * (layer + 1) * 0.6) % W) + W) % W;
            const y = rand(id + 5) * H;
            const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (0.5 + rand(id + 3) * 1.6) + id));
            return <div key={id} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: layer === 2 ? C.particle : '#fff', opacity: tw * (0.35 + layer * 0.2), boxShadow: layer === 2 ? `0 0 ${6 + size * 2}px ${C.particle}` : undefined}} />;
          }))}
        {[0, 1, 2].map((s) => {
          const period = 17 + s * 7, ph = ((t + s * 6) % period) / 2.2;
          if (ph > 1) return null;
          const x0 = rand(s + Math.floor((t + s * 6) / period) * 7) * W * 0.6 + W * 0.1, y0 = rand(s + 4) * H * 0.4;
          return <div key={s} style={{position: 'absolute', left: x0 + ph * 520, top: y0 + ph * 260, width: 170, height: 2, transform: 'rotate(27deg)', transformOrigin: '0 0', background: `linear-gradient(90deg, transparent, ${C.gold})`, opacity: Math.sin(ph * Math.PI) * 0.8}} />;
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 62%, ${C.vignette} 100%)`}} />

      <div style={{position: 'absolute', inset: 0, opacity: fade}}>
        {/* logo + title */}
        <Img src={staticFile('logo.png')} style={{position: 'absolute', left: vertical ? 40 : 56, top: vertical ? 70 : 44, width: vertical ? 100 : 96, height: vertical ? 100 : 96, borderRadius: 22, boxShadow: `0 6px 24px rgba(0,0,0,0.5), 0 0 0 2px rgba(${C.goldRGB},0.35)`}} />
        <div style={{position: 'absolute', top: vertical ? 190 : 56, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: vertical ? 30 : 28, letterSpacing: 7, color: C.headerLatin, textTransform: 'uppercase'}}>{p.title}</div>
        <div style={{position: 'absolute', top: vertical ? 240 : 100, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: vertical ? 22 : 21, letterSpacing: 6, color: C.label}}>ZIKR · {p.count} TIMES</div>

        {/* Arabic */}
        <div style={{position: 'absolute', left: vertical ? 60 : 160, right: vertical ? 60 : 160, top: vertical ? 560 : 290, textAlign: 'center'}}>
          <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: arabicSize, lineHeight: 1.9, color: C.headerArabic, textShadow: `0 0 ${20 + 60 * glow}px rgba(${C.goldRGB},${0.12 + 0.5 * glow})`, transform: `scale(${1 + 0.012 * glow})`}}>{p.arabic}</div>
          {p.english && <div style={{marginTop: 26, fontFamily: SANS, fontSize: vertical ? 36 : 38, color: C.englishActive, opacity: 0.88, lineHeight: 1.45}}>{p.english}</div>}
        </div>

        {/* counter ring */}
        <div style={{position: 'absolute', left: W / 2 - R - 20, top: ringY - R - 20, width: 2 * R + 40, height: 2 * R + 40, transform: `scale(${1 + 0.07 * pulse})`}}>
          <svg width={2 * R + 40} height={2 * R + 40} viewBox={`${-R - 20} ${-R - 20} ${2 * R + 40} ${2 * R + 40}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <circle r={R} fill={`rgba(${C.bgDark},0.55)`} stroke={C.trackBg} strokeWidth={SW} />
            <circle r={R} fill="none" stroke={C.gold} strokeWidth={SW} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - progress)} transform="rotate(-90)" style={{filter: `drop-shadow(0 0 ${8 + 10 * pulse}px ${C.gold})`}} />
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: SANS}}>
            <div style={{fontSize: vertical ? 92 : 80, fontWeight: 700, color: C.headerArabic, lineHeight: 1}}>{shown}</div>
            <div style={{fontSize: vertical ? 26 : 22, letterSpacing: 4, color: C.label, marginTop: 6}}>OF {p.count}</div>
          </div>
        </div>
        {done && <div style={{position: 'absolute', top: ringY + R + 50, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: 28, letterSpacing: 8, color: C.accent, opacity: interpolate(since - p.count * cycle, [0, 0.8], [0, 1], clamp01)}}>COMPLETED</div>}
      </div>
    </AbsoluteFill>
  );
};
