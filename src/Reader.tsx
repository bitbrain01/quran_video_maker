import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, continueRender, delayRender,
  interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import type {SurahData, SurahProps} from './types';
import {getStyle, Pose, StyleColors} from './styles';

// ---------- layout constants ----------
const BAR = 46;                                       // title-bar height
const SANS = '"Inter", "Helvetica Neue", Arial, "Liberation Sans", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
const BISMILLAH_EN = 'In the Name of Allah, the All-beneficent, the All-merciful.';
const ease = Easing.inOut(Easing.cubic);
const clamp01 = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const POSE0: Pose = {rotY: 0, rotX: 0, rotZ: 0, dz: 0};

type Verse = {num: number; isBis: boolean; arabic: string; english: string; start: number; end: number};
type Layout = {center: number[]; contentH: number; bisEnd: number};
type Pt = {t: number; cy: number; z: number};

const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const VerseBlock = React.forwardRef<HTMLDivElement, {v: Verse; act: number; t: number; C: StyleColors; blur: number; vertical: boolean}>(({v, act, t, C, blur, vertical}, ref) => {
  const sweep = interpolate(t, [v.start, v.start + 1.1], [0, 1], clamp01);
  return (
    <div ref={ref} style={{position: 'relative', padding: vertical ? '44px 40px 46px' : '40px 70px 42px', borderBottom: `1px dashed ${C.divider}`, opacity: 0.42 + 0.58 * act, overflow: 'hidden', filter: blur > 0.05 ? `blur(${blur}px)` : undefined}}>
      <div style={{position: 'absolute', inset: 0, background: `rgba(${C.goldRGB},${C.hlAlpha * act})`}} />
      <div style={{position: 'absolute', left: 0, top: 18, bottom: 18, width: 7, borderRadius: 4, background: `linear-gradient(${C.gold}, ${C.goldDeep})`, transform: `scaleY(${act})`, opacity: act}} />
      {sweep > 0 && sweep < 1 && (
        <div style={{position: 'absolute', top: 0, bottom: 0, width: '32%', left: `${interpolate(sweep, [0, 1], [110, -40])}%`, background: 'linear-gradient(90deg, transparent, rgba(255,240,200,0.6), transparent)', opacity: Math.sin(sweep * Math.PI)}} />
      )}
      <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26}}>
        {!v.isBis && <div style={{width: 58, height: 58, borderRadius: 29, flex: 'none', position: 'relative', background: C.numBase, color: '#fff', fontFamily: SANS, fontWeight: 700, fontSize: 25, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.25)'}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 29, opacity: act, background: `radial-gradient(circle at 30% 25%, ${C.goldSoft}, ${C.goldDeep})`, boxShadow: `0 0 ${22 * act}px rgba(${C.goldRGB},0.9)`, transform: `scale(${1 + 0.12 * Math.sin(act * Math.PI)})`}} />
          <span style={{position: 'relative', color: act > 0.5 ? C.numActiveText : C.numText}}>{v.num}</span>
        </div>}
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: v.isBis ? (vertical ? 64 : 72) : (vertical ? 62 : 66), lineHeight: 1.85, color: v.isBis ? C.bismillahInk : C.ink, textAlign: 'center', flex: '0 1 auto'}}>{v.arabic}</div>
      </div>
      <div style={{position: 'relative', marginTop: 8, textAlign: 'center', fontFamily: SANS, fontSize: v.isBis ? (vertical ? 28 : 26) : (vertical ? 34 : 30), lineHeight: 1.45, color: act > 0.5 ? C.englishActive : C.englishInactive}}>{v.english}</div>
    </div>
  );
});

export const Reader: React.FC<SurahProps> = ({dataFile, audioFile, backgroundImage, style}) => {
  const S = getStyle(style);
  const C = S.colors, CAM = S.camera;
  const {fps, durationInFrames, width: W, height: H} = useVideoConfig();
  const vertical = H > W;                              // 1080x1920 Shorts/Reels layout
  const WW = vertical ? 980 : 1240, WH = vertical ? 1100 : 820;   // window size
  const WL = (W - WW) / 2, WT = vertical ? 270 : 150;              // window position in scene
  const BARH = S.window.chrome ? BAR : 0;
  const VH = WH - BARH;                               // scrollable viewport height

  const frame = useCurrentFrame();
  const [data, setData] = useState<SurahData | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [handle] = useState(() => delayRender('load + measure reader'));
  const contentRef = useRef<HTMLDivElement>(null);
  const bisRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    Promise.all([
      fetch(staticFile(dataFile)).then((r) => r.json()),
      new FontFace('Amiri', `url(${staticFile('Amiri-Regular.ttf')})`).load().then((f) => document.fonts.add(f)),
    ]).then(([d]) => setData(d));
  }, [dataFile]);

  const {verses, bismillah} = useMemo(() => {
    if (!data) return {verses: [] as Verse[], bismillah: ''};
    let bis = '';
    const hasBisSlide = data.slides.some((s: any) => /bismillah/i.test(s.label ?? ''));
    const vs = data.slides.map((s: any, i: number) => {
      let arabic: string = s.arabic;
      const isBis = /bismillah/i.test(s.label ?? '');
      const num = isBis ? 0 : (s.verseNumber ?? parseInt(String(s.label).replace(/\D/g, ''), 10));
      const words = arabic.split(' ');
      // legacy JSON: Bismillah merged into verse 1 -> show it as a static header
      if (!hasBisSlide && i === 0 && num === 1 && words.length > 4 && words[0].startsWith('بِسْمِ') && data.surahNumber !== 1) {
        bis = words.slice(0, 4).join(' ');
        arabic = words.slice(4).join(' ');
      }
      return {num, isBis, arabic, english: s.english, start: s.startTime, end: s.endTime} as Verse;
    });
    return {verses: vs, bismillah: bis};
  }, [data]);

  useLayoutEffect(() => {
    if (!data || layout || !contentRef.current) return;
    const center = verses.map((_, i) => {
      const el = refs.current[i]!;
      return el.offsetTop + el.offsetHeight / 2;
    });
    setLayout({center, contentH: contentRef.current.scrollHeight, bisEnd: bisRef.current ? bisRef.current.offsetHeight : 0});
    continueRender(handle);
  }, [data, layout, verses, handle]);

  const nVerses = verses.filter((v) => !v.isBis).length;
  const t = frame / fps;
  const total = durationInFrames / fps;
  const ZC = vertical ? 1.05 : CAM.zoomClose;

  // ---- camera plan (computed from measured layout) ----
  const {scrolls, pts} = useMemo(() => {
    if (!layout) return {scrolls: [] as number[], pts: [] as Pt[]};
    const maxScroll = Math.max(0, layout.contentH - VH);
    const sc = layout.center.map((c) => Math.min(maxScroll, Math.max(0, c - VH / 2)));
    const fy = layout.center.map((c, i) => WT + BARH + c - sc[i]);
    const wc = WT + WH / 2;
    const p: Pt[] = [{t: 0, cy: wc, z: 0.92}];
    verses.forEach((v, i) => {
      const d = v.end - v.start;
      const close = {cy: fy[i], z: ZC};
      if (i === 0) p.push({t: Math.min(3.8, v.start + d * 0.3), ...close});
      else if (d >= 6) {
        p.push({t: v.start + 0.9, cy: (fy[i - 1] + fy[i]) / 2, z: 1.08});
        p.push({t: v.start + 2.3, ...close});
      } else p.push({t: v.start + 1.1, ...close});
      p.push({t: v.end - 0.05, ...close});
    });
    return {scrolls: sc, pts: p.sort((a, b) => a.t - b.t)};
  }, [layout, verses, VH, BARH, ZC, WT, WH]);

  if (!data) return null;

  // active verse + per-verse activation
  const act = verses.map((v) => interpolate(t, [v.start, v.start + 0.45], [0, 1], clamp01) * (1 - interpolate(t, [v.end, v.end + 0.45], [0, 1], clamp01)));
  let ai = verses.findIndex((v) => t >= v.start && t < v.end);
  if (ai < 0) ai = verses.length - 1;

  // scroll (eased between verses)
  let scrollY = 0;
  if (layout) {
    const v = verses[ai];
    const prev = ai > 0 ? scrolls[ai - 1] : scrolls[0];
    scrollY = prev + (scrolls[ai] - prev) * interpolate(t, [v.start, v.start + 1.1], [0, 1], {...clamp01, easing: ease});
  }

  // 2D camera (zoom + pan)
  let cam = {cy: WT + WH / 2, z: 0.92};
  if (pts.length) {
    let k = 0;
    while (k < pts.length - 1 && t >= pts[k + 1].t) k++;
    const a = pts[k], b = pts[Math.min(k + 1, pts.length - 1)];
    const p = b.t === a.t ? 1 : interpolate(t, [a.t, b.t], [0, 1], {...clamp01, easing: ease});
    cam = {cy: a.cy + (b.cy - a.cy) * p, z: a.z + (b.z - a.z) * p};
  }
  const z = cam.z * (1 + 0.012 * Math.sin(t * 0.8));
  const lo = WT + (H / 2) / z - 30, hi = WT + WH - (H / 2) / z + 30;
  const cy = lo > hi ? WT + WH / 2 : Math.min(hi, Math.max(lo, cam.cy));
  const camX = W / 2 - (W / 2) * z, camY = H / 2 - cy * z;

  // 3D camera pose: each verse has a target pose (orbit / roll / dolly); the pose glides from the previous verse's.
  const pose = (() => {
    if (!CAM.poses.length) return POSE0;
    const v = verses[ai];
    const end = CAM.poses[ai % CAM.poses.length];
    const start = ai > 0 ? CAM.poses[(ai - 1) % CAM.poses.length] : POSE0;
    const p = interpolate(t, [v.start, v.end], [0, 1], {...clamp01, easing: Easing.inOut(Easing.sin)});
    const k = vertical ? 0.55 : 1;                    // gentler 3D moves in the narrow frame
    return {rotY: k * lerp(start.rotY, end.rotY, p), rotX: lerp(start.rotX, end.rotX, p), rotZ: k * lerp(start.rotZ, end.rotZ, p), dz: k * lerp(start.dz, end.dz, p)};
  })();

  // window entrance + float
  const inP = interpolate(t, [1.4, 3.0], [0, 1], {...clamp01, easing: Easing.out(Easing.cubic)});
  const rotY = CAM.baseRotY + CAM.swayY * Math.sin(t * 0.33) + (1 - inP) * -26;
  const rotX = CAM.baseRotX + CAM.swayX * Math.sin(t * 0.27 + 1);
  const floatY = 7 * Math.sin(t * 0.6);

  // background depth (parallax)
  const bgScale = 1 + (z - 1) * CAM.parallaxZoom, bgShift = -(cy - (WT + WH / 2)) * CAM.parallaxY;

  // intro title
  const introOp = interpolate(t, [0, 0.5, 1.6, 2.4], [0, 1, 1, 0], clamp01);
  const introScale = interpolate(t, [0, 2.4], [0.96, 1.05], clamp01);
  const headerOp = interpolate(t, [2.2, 3.2], [0, 1], clamp01) * (vertical ? 1 : interpolate(z, [1.0, 1.1], [1, 0], clamp01));

  const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const shadows = [S.window.shadow, S.window.border].filter((x) => x !== 'none').join(', ') || 'none';

  return (
    <AbsoluteFill style={{background: C.bgGradient, overflow: 'hidden'}}>
      <style>{`@font-face{font-family:'Amiri';src:url('${staticFile('Amiri-Regular.ttf')}') format('truetype');}`}</style>
      {backgroundImage ? <><Img src={staticFile(backgroundImage)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /><AbsoluteFill style={{background: `rgba(${C.bgDark},0.6)`}} /></> : null}

      {/* background layers (ambient glows + dust) with parallax depth */}
      <AbsoluteFill style={{transform: `translateY(${bgShift}px) scale(${bgScale})`}}>
        <div style={{position: 'absolute', width: 1100, height: 1100, borderRadius: '50%', left: -250 + 120 * Math.sin(t * 0.12), top: -300 + 80 * Math.cos(t * 0.1), background: `radial-gradient(circle, ${C.glowA}, transparent 62%)`}} />
        <div style={{position: 'absolute', width: 1000, height: 1000, borderRadius: '50%', right: -250 + 100 * Math.cos(t * 0.11), bottom: -350 + 90 * Math.sin(t * 0.13), background: `radial-gradient(circle, ${C.glowB}, transparent 62%)`}} />
        <div style={{position: 'absolute', width: 700, height: 700, borderRadius: '50%', left: (vertical ? 190 : 700) + 160 * Math.sin(t * 0.08 + 2), top: (vertical ? 800 : 380) + 90 * Math.cos(t * 0.09), background: `radial-gradient(circle, ${C.glowC}, transparent 65%)`}} />
        {Array.from({length: 40}, (_, i) => {
          const x = rand(i) * W, sp = 8 + rand(i + 50) * 22, size = 2 + rand(i + 99) * 3.5;
          const y = (((rand(i + 7) * H - t * sp) % H) + H) % H;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: C.particle, opacity: 0.12 + 0.3 * (0.5 + 0.5 * Math.sin(t * (0.6 + rand(i + 3)) + i)), filter: 'blur(0.4px)'}} />;
        })}
      </AbsoluteFill>

      <Audio src={staticFile(audioFile)} />

      {/* CAMERA */}
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${camX}px, ${camY}px) scale(${z})`}}>
        <div style={{position: 'absolute', left: WL, top: WT, width: WW, height: WH, perspective: 2400, opacity: inP, transform: `translateY(${floatY}px) scale(${0.94 + 0.06 * inP})`}}>
          <div style={{width: WW, height: WH, borderRadius: S.window.radius, overflow: 'hidden', background: C.pageBg, backdropFilter: S.window.glass ? 'blur(22px)' : undefined, transform: `rotateY(${rotY + pose.rotY}deg) rotateX(${rotX + pose.rotX}deg) rotateZ(${pose.rotZ}deg) translateZ(${pose.dz}px)`, boxShadow: shadows}}>
            {S.window.chrome && (
              <div style={{height: BAR, background: C.chromeBg, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 9, position: 'relative', zIndex: 3}}>
                {['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} style={{width: 13, height: 13, borderRadius: 7, background: c}} />)}
                <div style={{margin: '0 auto', transform: 'translateX(-30px)', background: C.chromePill, color: C.chromeText, fontFamily: SANS, fontSize: 17, padding: '5px 30px', borderRadius: 14}}>
                  Surah {data.surahNumber} · {data.surahName}
                </div>
              </div>
            )}
            <div style={{position: 'relative', height: VH, overflow: 'hidden'}}>
              <div ref={contentRef} style={{position: 'relative', transform: `translateY(${-scrollY}px)`}}>
                {bismillah && (
                  <div ref={bisRef} style={{padding: '46px 70px 30px', textAlign: 'center', borderBottom: `1px dashed ${C.divider}`}}>
                    <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: 72, lineHeight: 1.7, color: C.bismillahInk}}>{bismillah}</div>
                    <div style={{fontFamily: SANS, fontSize: 26, color: C.englishInactive, marginTop: 4}}>{BISMILLAH_EN}</div>
                  </div>
                )}
                {verses.map((v, i) => (
                  <VerseBlock key={i} ref={(el) => { refs.current[i] = el; }} v={v} act={act[i]} t={t} C={C}
                    blur={CAM.rackFocus > 0 && Math.abs(i - ai) <= 3 ? CAM.rackFocus * (1 - act[i]) : 0} vertical={vertical} />
                ))}
                <div style={{height: 260}} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* vignette + scrims for header/footer */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 70%, ${C.vignette} 100%)`, pointerEvents: 'none'}} />
      {!vertical && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 190, opacity: headerOp, background: `linear-gradient(rgba(${C.bgDark},0.96) 15%, rgba(${C.bgDark},0))`}} />}
      {!vertical && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 125, background: `linear-gradient(rgba(${C.bgDark},0), rgba(${C.bgDark},0.97) 55%)`}} />}

      {/* logo watermark */}
      <Img src={staticFile('logo.png')} style={{position: 'absolute', left: vertical ? 40 : 44, top: vertical ? 70 : 26, width: vertical ? 100 : 92, height: vertical ? 100 : 92, borderRadius: 20, opacity: interpolate(t, [2.4, 3.2], [0, 1], clamp01), boxShadow: `0 6px 24px rgba(0,0,0,0.5), 0 0 0 2px rgba(${C.goldRGB},0.35)`}} />

      {/* header */}
      <div style={{position: 'absolute', top: vertical ? 62 : 26, width: '100%', textAlign: 'center', opacity: headerOp}}>
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: vertical ? 68 : 58, color: C.headerArabic, lineHeight: 1.2}}>{data.surahNameArabic}</div>
        <div style={{fontFamily: SANS, fontSize: vertical ? 24 : 21, letterSpacing: vertical ? 5 : 6, color: C.headerLatin, textTransform: 'uppercase', marginTop: 2}}>Surah {data.surahName} · {nVerses} verses</div>
      </div>

      {/* progress */}
      <div style={{position: 'absolute', left: WL, width: WW, bottom: vertical ? 320 : 40}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 21, letterSpacing: 3, color: C.label, marginBottom: 12}}>
          {verses[ai]?.isBis ? <span style={{color: C.accent}}>BISMILLAH</span> : <span>VERSE <b style={{color: C.accent}}>{verses[ai]?.num}</b> / {nVerses}</span>}
          <span style={{opacity: 0.7}}>{mm(t)} / {mm(total)}</span>
        </div>
        <div style={{position: 'relative', height: 6, borderRadius: 3, background: C.trackBg}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, (t / total) * 100)}%`, borderRadius: 3, background: `linear-gradient(90deg, ${C.goldDeep}, ${C.gold})`, boxShadow: `0 0 14px ${C.gold}`}} />
          {verses.slice(1).map((v, i) => <div key={i} style={{position: 'absolute', left: `${(v.start / total) * 100}%`, top: -4, width: 2, height: 14, background: C.tickColor}} />)}
        </div>
      </div>

      {/* intro title */}
      <AbsoluteFill style={{opacity: introOp, alignItems: 'center', justifyContent: 'center', background: `radial-gradient(ellipse at center, rgba(${C.bgDark},0.86), rgba(${C.bgDark},0.55) 75%)`, transform: `scale(${introScale})`}}>
        <Img src={staticFile('logo.png')} style={{width: 240, height: 240, borderRadius: 40, marginBottom: 44, boxShadow: `0 20px 80px rgba(0,0,0,0.6), 0 0 80px rgba(${C.goldRGB},0.25)`}} />
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: 120, color: C.headerArabic, lineHeight: 1.2, textShadow: `0 0 60px rgba(${C.goldRGB},0.45)`}}>{data.surahNameArabic}</div>
        <div style={{fontFamily: SERIF, fontSize: 48, color: C.introLatin, letterSpacing: 3, marginTop: 2}}>Surah {data.surahName}</div>
        <div style={{width: 260, height: 2, margin: '20px 0', background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`}} />
        <div style={{fontFamily: SANS, fontSize: 24, letterSpacing: 8, color: C.headerLatin}}>RECITATION · ENGLISH TRANSLATION</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
