import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Easing, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {getStyle, Pose} from './styles';
import {SceneId, ZikrScene} from './ZikrScenes';

export type ZikrSegment = {arabic: string; english: string; start: number; end: number; label?: string};
export type ZikrProps = {
  audioFile: string;       // pre-built looped audio (scripts/render-zikr.mjs)
  segments: ZikrSegment[]; // verses inside ONE repeat, times relative to the repeat start
  title: string;
  count: number;
  clipSeconds: number;
  gapSeconds: number;
  leadSeconds: number;
  tailSeconds: number;
  style: string;
  scene: string;
};

export const zikrDuration = (p: Pick<ZikrProps, 'count' | 'clipSeconds' | 'gapSeconds' | 'leadSeconds' | 'tailSeconds'>) =>
  p.leadSeconds + p.count * (p.clipSeconds + p.gapSeconds) + p.tailSeconds;

const SANS = '"Inter", "Helvetica Neue", Arial, "Liberation Sans", sans-serif';
const clamp01 = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const ZERO: Pose = {rotY: 0, rotX: 0, rotZ: 0, dz: 0};

export const Zikr: React.FC<ZikrProps> = (p) => {
  const S = getStyle(p.style), C = S.colors;
  const frame = useCurrentFrame();
  const {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const vertical = H > W;
  const [handle] = useState(() => delayRender('load font'));
  useEffect(() => {
    new FontFace('Amiri', `url(${staticFile('Amiri-Regular.ttf')})`).load().then((f) => { document.fonts.add(f); continueRender(handle); });
  }, [handle]);

  const t = frame / fps, total = durationInFrames / fps;
  const cycle = p.clipSeconds + p.gapSeconds;
  const since = t - p.leadSeconds;
  const k = Math.min(p.count - 1, Math.max(0, Math.floor(since / cycle)));      // 0-based repeat
  const within = since - k * cycle;
  const done = since >= p.count * cycle;
  const shown = since < 0 ? 0 : done ? p.count : k + 1;
  const reciting = since >= 0 && !done && within < p.clipSeconds;
  const progress = Math.min(1, Math.max(0, (since < 0 ? 0 : done ? p.count * cycle : k * cycle + Math.min(within, p.clipSeconds)) / (p.count * cycle - p.gapSeconds)));
  const pulse = since >= 0 && !done ? Math.exp(-Math.max(0, within) * 4) : 0;
  const fade = interpolate(t, [0, 1.2], [0, 1], clamp01) * interpolate(t, [total - 1.2, total], [1, 0], clamp01);

  // ---- camera ----
  const poses = S.camera.poses, nP = poses.length;
  const pose = (() => {
    if (!nP || since < 0) return ZERO;
    const a = k > 0 ? poses[(k - 1) % nP] : ZERO, b = poses[k % nP];
    const e = interpolate(within, [0, cycle * 0.9], [0, 1], {...clamp01, easing: Easing.inOut(Easing.sin)});
    return {rotY: lerp(a.rotY, b.rotY, e), rotX: lerp(a.rotX, b.rotX, e), rotZ: lerp(a.rotZ, b.rotZ, e), dz: lerp(a.dz, b.dz, e)};
  })();
  const dolly = 1.045 + 0.04 * Math.sin(t * 0.11);                 // slow push-in / pull-out of the whole scene
  const panX = 46 * Math.sin(t * 0.07), panY = 16 * Math.sin(t * 0.09 + 1);
  const rotY = 2.5 * Math.sin(t * 0.3) + pose.rotY * 0.45;
  const rotX = 1.8 * Math.sin(t * 0.23 + 1) + pose.rotX * 0.45;
  const rotZ = pose.rotZ * 0.4;
  const floatY = 8 * Math.sin(t * 0.6);

  // ---- verses ----
  const segs = p.segments;
  const n = segs.length;
  const totalLen = segs.reduce((a, s) => a + s.arabic.length, 0);
  const base = vertical ? 100 : 104;
  const arabicSize = Math.max(vertical ? 52 : 62, base * (n <= 1 ? 1 : n === 2 ? 0.95 : 0.9) * (totalLen / n > 46 ? 0.85 : 1));
  const showEn = segs.some((s) => s.english);
  const act = segs.map((s) => reciting ? interpolate(within, [s.start - 0.05, s.start + 0.3, s.end - 0.2, s.end + 0.15], [0, 1, 1, 0.55], clamp01) : since >= 0 && !done ? 0.0 : 0.0);
  const R = vertical ? 112 : 78, SW = 9, circ = 2 * Math.PI * R;
  const ringY = vertical ? 1480 : H - 150;
  const textTop = vertical ? 330 : 190, textBottom = vertical ? ringY - R - 60 : ringY - R - 40;

  return (
    <AbsoluteFill style={{background: C.bgGradient, overflow: 'hidden'}}>
      <style>{`@font-face{font-family:'Amiri';src:url('${staticFile('Amiri-Regular.ttf')}') format('truetype');}`}</style>
      <Audio src={staticFile(p.audioFile)} />

      {/* background scene with camera dolly / pan */}
      <AbsoluteFill style={{transform: `translate(${-panX * 0.5}px, ${panY}px) scale(${dolly})`}}>
        <ZikrScene scene={p.scene as SceneId} t={t} W={W} H={H} C={C} panX={panX} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(${C.bgDark},0.18) 30%, ${C.vignette} 100%)`}} />
      {/* soft scrim behind the text for legibility on bright scenes */}
      <div style={{position: 'absolute', left: 0, right: 0, top: textTop - 40, height: textBottom - textTop + 80, background: `radial-gradient(ellipse at center, rgba(${C.bgDark},0.42), transparent 70%)`}} />

      <div style={{position: 'absolute', inset: 0, opacity: fade}}>
        <Img src={staticFile('logo.png')} style={{position: 'absolute', left: vertical ? 40 : 56, top: vertical ? 70 : 44, width: vertical ? 100 : 96, height: vertical ? 100 : 96, borderRadius: 22, boxShadow: `0 6px 24px rgba(0,0,0,0.5), 0 0 0 2px rgba(${C.goldRGB},0.35)`}} />
        <div style={{position: 'absolute', top: vertical ? 190 : 52, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: vertical ? 32 : 30, letterSpacing: 7, color: C.headerLatin, textTransform: 'uppercase', textShadow: '0 2px 12px rgba(0,0,0,0.6)'}}>{p.title}</div>
        <div style={{position: 'absolute', top: vertical ? 244 : 98, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: vertical ? 22 : 21, letterSpacing: 6, color: C.label, textShadow: '0 2px 10px rgba(0,0,0,0.6)'}}>ZIKR · {p.count} TIMES</div>

        {/* verses, floating in a gently moving 3D plane */}
        <div style={{position: 'absolute', left: 0, right: 0, top: textTop, height: textBottom - textTop, perspective: 2200}}>
          <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: vertical ? 30 : 22, padding: vertical ? '0 50px' : '0 170px', transform: `translateY(${floatY}px) rotateY(${rotY}deg) rotateX(${rotX}deg) rotateZ(${rotZ}deg) translateZ(${pose.dz * 0.6}px)`}}>
            {segs.map((s, i) => {
              const a = act[i], idle = 0.5, op = idle + (1 - idle) * a;
              return (
                <div key={i} style={{textAlign: 'center', opacity: op, transform: `scale(${1 + 0.03 * a})`}}>
                  <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: arabicSize, lineHeight: 1.75, color: a > 0.4 ? C.headerArabic : C.ink, textShadow: `0 0 ${14 + 54 * a}px rgba(${C.goldRGB},${0.1 + 0.55 * a}), 0 2px 14px rgba(0,0,0,0.55)`}}>{s.arabic}</div>
                  {showEn && s.english && <div style={{fontFamily: SANS, fontSize: vertical ? 38 : n > 2 ? 33 : 38, color: C.englishActive, opacity: 0.9, lineHeight: 1.35, textShadow: '0 2px 10px rgba(0,0,0,0.65)'}}>{s.english}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* counter ring */}
        <div style={{position: 'absolute', left: W / 2 - R - 20, top: ringY - R - 20, width: 2 * R + 40, height: 2 * R + 40, transform: `scale(${1 + 0.07 * pulse})`}}>
          <svg width={2 * R + 40} height={2 * R + 40} viewBox={`${-R - 20} ${-R - 20} ${2 * R + 40} ${2 * R + 40}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <circle r={R} fill={`rgba(${C.bgDark},0.62)`} stroke={C.trackBg} strokeWidth={SW} />
            <circle r={R} fill="none" stroke={C.gold} strokeWidth={SW} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - progress)} transform="rotate(-90)" style={{filter: `drop-shadow(0 0 ${8 + 10 * pulse}px ${C.gold})`}} />
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: SANS}}>
            <div style={{fontSize: vertical ? 88 : 66, fontWeight: 700, color: C.headerArabic, lineHeight: 1}}>{shown}</div>
            <div style={{fontSize: vertical ? 24 : 18, letterSpacing: 4, color: C.label, marginTop: 5}}>OF {p.count}</div>
          </div>
        </div>
        {done && <div style={{position: 'absolute', top: ringY - 14, left: W / 2 + R + 60, fontFamily: SANS, fontSize: vertical ? 30 : 28, letterSpacing: 8, color: C.accent, opacity: interpolate(since - p.count * cycle, [0, 0.8], [0, 1], clamp01), whiteSpace: 'nowrap'}}>COMPLETED</div>}
      </div>
    </AbsoluteFill>
  );
};
