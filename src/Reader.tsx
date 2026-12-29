import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, continueRender, delayRender,
  interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import type {SurahData, SurahProps} from './types';
import {theme} from './theme';

// ---------- design tokens ----------
const W = 1920, H = 1080;
const WW = 1240, WH = 820, BAR = 46;                 // browser window
const WL = (W - WW) / 2, WT = 150;                    // window position in scene
const VH = WH - BAR;                                  // scrollable viewport height
const GOLD = theme.gold, INK = theme.ink, SILVER = theme.silver;
const ZC = 1.4;                                       // close-up zoom
const SANS = '"Inter", "Helvetica Neue", Arial, "Liberation Sans", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
const BISMILLAH_EN = 'In the Name of Allah, the All-beneficent, the All-merciful.';
const ease = Easing.inOut(Easing.cubic);
const clamp01 = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type Verse = {num: number; isBis: boolean; arabic: string; english: string; start: number; end: number};
type Layout = {center: number[]; contentH: number; bisEnd: number};
type Pt = {t: number; cy: number; z: number};

const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const VerseBlock = React.forwardRef<HTMLDivElement, {v: Verse; act: number; t: number}>(({v, act, t}, ref) => {
  const sweep = interpolate(t, [v.start, v.start + 1.1], [0, 1], clamp01);
  return (
    <div ref={ref} style={{position: 'relative', padding: '40px 70px 42px', borderBottom: '1px dashed rgba(20,33,61,0.14)', opacity: 0.42 + 0.58 * act, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: `rgba(${theme.goldRGB},${0.16 * act})`}} />
      <div style={{position: 'absolute', left: 0, top: 18, bottom: 18, width: 7, borderRadius: 4, background: `linear-gradient(${GOLD}, ${theme.goldDeep})`, transform: `scaleY(${act})`, opacity: act}} />
      {sweep > 0 && sweep < 1 && (
        <div style={{position: 'absolute', top: 0, bottom: 0, width: '32%', left: `${interpolate(sweep, [0, 1], [110, -40])}%`, background: 'linear-gradient(90deg, transparent, rgba(255,240,200,0.6), transparent)', opacity: Math.sin(sweep * Math.PI)}} />
      )}
      <div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26}}>
        {!v.isBis && <div style={{width: 58, height: 58, borderRadius: 29, flex: 'none', position: 'relative', background: INK, color: '#fff', fontFamily: SANS, fontWeight: 700, fontSize: 25, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.25)'}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 29, opacity: act, background: `radial-gradient(circle at 30% 25%, ${theme.goldSoft}, ${theme.goldDeep})`, boxShadow: `0 0 ${22 * act}px rgba(${theme.goldRGB},0.9)`, transform: `scale(${1 + 0.12 * Math.sin(act * Math.PI)})`}} />
          <span style={{position: 'relative', color: act > 0.5 ? INK : '#fff'}}>{v.num}</span>
        </div>}
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: v.isBis ? 72 : 66, lineHeight: 1.85, color: v.isBis ? theme.bismillahInk : INK, textAlign: 'center', flex: '0 1 auto'}}>{v.arabic}</div>
      </div>
      <div style={{position: 'relative', marginTop: 8, textAlign: 'center', fontFamily: SANS, fontSize: v.isBis ? 26 : 30, lineHeight: 1.45, color: act > 0.5 ? '#183632' : '#4a5a57'}}>{v.english}</div>
    </div>
  );
});

export const Reader: React.FC<SurahProps> = ({dataFile, audioFile, backgroundImage}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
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

  // ---- camera plan (computed from measured layout) ----
  const {scrolls, pts} = useMemo(() => {
    if (!layout) return {scrolls: [] as number[], pts: [] as Pt[]};
    const maxScroll = Math.max(0, layout.contentH - VH);
    const sc = layout.center.map((c) => Math.min(maxScroll, Math.max(0, c - VH / 2)));
    const fy = layout.center.map((c, i) => WT + BAR + c - sc[i]);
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
  }, [layout, verses]);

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

  // camera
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

  // window entrance + float
  const inP = interpolate(t, [1.4, 3.0], [0, 1], {...clamp01, easing: Easing.out(Easing.cubic)});
  const rotY = -6 + 5 * Math.sin(t * 0.33) + (1 - inP) * -26;
  const rotX = 3 + 1.6 * Math.sin(t * 0.27 + 1);
  const floatY = 7 * Math.sin(t * 0.6);

  // intro title
  const introOp = interpolate(t, [0, 0.5, 1.6, 2.4], [0, 1, 1, 0], clamp01);
  const introScale = interpolate(t, [0, 2.4], [0.96, 1.05], clamp01);
  const headerOp = interpolate(t, [2.2, 3.2], [0, 1], clamp01) * interpolate(z, [1.12, 1.3], [1, 0], clamp01);

  const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  return (
    <AbsoluteFill style={{background: 'theme.bgGradient', overflow: 'hidden'}}>
      <style>{`@font-face{font-family:'Amiri';src:url('${staticFile('Amiri-Regular.ttf')}') format('truetype');}`}</style>
      {backgroundImage ? <><Img src={staticFile(backgroundImage)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /><AbsoluteFill style={{background: 'rgba(4,16,14,0.6)'}} /></> : null}

      {/* ambient glows */}
      <div style={{position: 'absolute', width: 1100, height: 1100, borderRadius: '50%', left: -250 + 120 * Math.sin(t * 0.12), top: -300 + 80 * Math.cos(t * 0.1), background: `radial-gradient(circle, ${theme.glowA}, transparent 62%)`}} />
      <div style={{position: 'absolute', width: 1000, height: 1000, borderRadius: '50%', right: -250 + 100 * Math.cos(t * 0.11), bottom: -350 + 90 * Math.sin(t * 0.13), background: `radial-gradient(circle, ${theme.glowB}, transparent 62%)`}} />
      <div style={{position: 'absolute', width: 700, height: 700, borderRadius: '50%', left: 700 + 160 * Math.sin(t * 0.08 + 2), top: 380 + 90 * Math.cos(t * 0.09), background: `radial-gradient(circle, ${theme.glowC}, transparent 65%)`}} />
      {Array.from({length: 40}, (_, i) => {
        const x = rand(i) * W, sp = 8 + rand(i + 50) * 22, size = 2 + rand(i + 99) * 3.5;
        const y = (((rand(i + 7) * H - t * sp) % H) + H) % H;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: GOLD, opacity: 0.12 + 0.3 * (0.5 + 0.5 * Math.sin(t * (0.6 + rand(i + 3)) + i)), filter: 'blur(0.4px)'}} />;
      })}

      <Audio src={staticFile(audioFile)} />

      {/* CAMERA */}
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${camX}px, ${camY}px) scale(${z})`}}>
        <div style={{position: 'absolute', left: WL, top: WT, width: WW, height: WH, perspective: 2400, opacity: inP, transform: `translateY(${floatY}px) scale(${0.94 + 0.06 * inP})`}}>
          <div style={{width: WW, height: WH, borderRadius: 18, overflow: 'hidden', background: theme.page, transform: `rotateY(${rotY}deg) rotateX(${rotX}deg)`, boxShadow: `0 50px 120px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.12), 0 0 90px rgba(${theme.goldRGB},0.14)`}}>
            <div style={{height: BAR, background: 'linear-gradient(#2f3441, #262a35)', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 9, position: 'relative', zIndex: 3}}>
              {['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} style={{width: 13, height: 13, borderRadius: 7, background: c}} />)}
              <div style={{margin: '0 auto', transform: 'translateX(-30px)', background: 'rgba(255,255,255,0.09)', color: '#c9cfdb', fontFamily: SANS, fontSize: 17, padding: '5px 30px', borderRadius: 14}}>
                Surah {data.surahNumber} · {data.surahName}
              </div>
            </div>
            <div style={{position: 'relative', height: VH, overflow: 'hidden'}}>
              <div ref={contentRef} style={{position: 'relative', transform: `translateY(${-scrollY}px)`}}>
                {bismillah && (
                  <div ref={bisRef} style={{padding: '46px 70px 30px', textAlign: 'center', borderBottom: '1px dashed rgba(20,33,61,0.14)'}}>
                    <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: 72, lineHeight: 1.7, color: theme.bismillahInk}}>{bismillah}</div>
                    <div style={{fontFamily: SANS, fontSize: 26, color: '#6b7280', marginTop: 4}}>{BISMILLAH_EN}</div>
                  </div>
                )}
                {verses.map((v, i) => <VerseBlock key={i} ref={(el) => { refs.current[i] = el; }} v={v} act={act[i]} t={t} />)}
                <div style={{height: 260}} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* vignette + scrims for header/footer */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 70%, rgba(0,0,0,0.22) 100%)', pointerEvents: 'none'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 190, opacity: headerOp, background: `linear-gradient(rgba(${theme.bgDark},0.96) 15%, rgba(${theme.bgDark},0))`}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 125, background: `linear-gradient(rgba(${theme.bgDark},0), rgba(${theme.bgDark},0.97) 55%)`}} />

      {/* logo watermark */}
      <Img src={staticFile('logo.png')} style={{position: 'absolute', left: 44, top: 26, width: 92, height: 92, borderRadius: 20, opacity: interpolate(t, [2.4, 3.2], [0, 1], clamp01), boxShadow: `0 6px 24px rgba(0,0,0,0.5), 0 0 0 2px rgba(${theme.goldRGB},0.35)`}} />

      {/* header */}
      <div style={{position: 'absolute', top: 26, width: '100%', textAlign: 'center', opacity: headerOp}}>
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: 58, color: GOLD, lineHeight: 1.2}}>{data.surahNameArabic}</div>
        <div style={{fontFamily: SANS, fontSize: 21, letterSpacing: 6, color: SILVER, textTransform: 'uppercase', marginTop: 2}}>Surah {data.surahName} · {nVerses} verses</div>
      </div>

      {/* progress */}
      <div style={{position: 'absolute', left: WL, width: WW, bottom: 40}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 21, letterSpacing: 3, color: SILVER, marginBottom: 12}}>
          {verses[ai]?.isBis ? <span style={{color: GOLD}}>BISMILLAH</span> : <span>VERSE <b style={{color: GOLD}}>{verses[ai]?.num}</b> / {nVerses}</span>}
          <span style={{opacity: 0.7}}>{mm(t)} / {mm(total)}</span>
        </div>
        <div style={{position: 'relative', height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.16)'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, (t / total) * 100)}%`, borderRadius: 3, background: `linear-gradient(90deg, ${theme.goldDeep}, ${GOLD})`, boxShadow: `0 0 14px ${GOLD}`}} />
          {verses.slice(1).map((v, i) => <div key={i} style={{position: 'absolute', left: `${(v.start / total) * 100}%`, top: -4, width: 2, height: 14, background: 'rgba(255,255,255,0.5)'}} />)}
        </div>
      </div>

      {/* intro title */}
      <AbsoluteFill style={{opacity: introOp, alignItems: 'center', justifyContent: 'center', background: `radial-gradient(ellipse at center, rgba(${theme.bgDark},0.86), rgba(${theme.bgDark},0.55) 75%)`, transform: `scale(${introScale})`}}>
        <Img src={staticFile('logo.png')} style={{width: 240, height: 240, borderRadius: 40, marginBottom: 44, boxShadow: `0 20px 80px rgba(0,0,0,0.6), 0 0 80px rgba(${theme.goldRGB},0.25)`}} />
        <div dir="rtl" lang="ar" style={{fontFamily: 'Amiri, serif', fontSize: 120, color: GOLD, lineHeight: 1.2, textShadow: `0 0 60px rgba(${theme.goldRGB},0.45)`}}>{data.surahNameArabic}</div>
        <div style={{fontFamily: SERIF, fontSize: 48, color: '#F8F5EB', letterSpacing: 3, marginTop: 2}}>Surah {data.surahName}</div>
        <div style={{width: 260, height: 2, margin: '20px 0', background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`}} />
        <div style={{fontFamily: SANS, fontSize: 24, letterSpacing: 8, color: SILVER}}>RECITATION · ENGLISH TRANSLATION</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
