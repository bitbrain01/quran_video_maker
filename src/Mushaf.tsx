import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, continueRender, delayRender,
  interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import type {SurahData, SurahProps} from './types';
import {MushafPage, MushafPageData, PAGE_H, PAGE_W, verseExtent} from './MushafPage';

const FONT_CSS = `@font-face{font-family:'Amiri';src:url('${staticFile('Amiri-Regular.ttf')}') format('truetype');}`;
const PIP = {left: 920, top: 190, w: 900, h: 470};
const WIDE = {left: 140, top: 150, scale: 0.84, bar: 34};
const GOLD = '#C9A961';
const ease = Easing.inOut(Easing.cubic);

type Loaded = {data: SurahData; pages: Record<number, MushafPageData>; pageOf: number[]};

/** Camera for the close-up: scale + translate that centres the verse's lines in the PiP. */
const pipCamera = (ext: {top: number; height: number}) => {
  const s = PIP.w / PAGE_W; // full page width always visible; the camera pans down the page
  const cy = ext.top + ext.height / 2;
  const ty = Math.min(0, Math.max(PIP.h - PAGE_H * s, PIP.h / 2 - cy * s));
  return {s, ty};
};

export const Mushaf: React.FC<SurahProps> = ({dataFile, audioFile, backgroundImage, fadeSeconds}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [handle] = useState(() => delayRender('load surah + mushaf pages'));

  useEffect(() => {
    (async () => {
      await new FontFace('Amiri', `url(${staticFile('Amiri-Regular.ttf')})`).load().then((f) => document.fonts.add(f));
      const data: SurahData = await fetch(staticFile(dataFile)).then((r) => r.json());
      const index: Record<string, number> = await fetch(staticFile('mushaf/index.json')).then((r) => r.json());
      const surah = (data as any).surahNumber as number;
      const pageOf = data.slides.map((s: any) => index[`${surah}:${s.verseNumber ?? (parseInt(String(s.label).replace(/\D/g, ''), 10) || 1)}`]);
      const pages: Record<number, MushafPageData> = {};
      await Promise.all(
        [...new Set(pageOf)].map(async (p) => {
          pages[p] = await fetch(staticFile(`mushaf/page-${String(p).padStart(3, '0')}.json`)).then((r) => r.json());
        }),
      );
      setLoaded({data, pages, pageOf});
      continueRender(handle);
    })();
  }, [dataFile, handle]);

  if (!loaded) return null;
  const {data, pages, pageOf} = loaded;
  const surah = (data as any).surahNumber as number;
  const t = frame / fps;
  const f = fadeSeconds;
  const slides = data.slides as any[];

  let i = slides.findIndex((s) => t >= s.startTime && t < s.endTime);
  if (i < 0) i = slides.length - 1;
  const slide = slides[i];
  const verse: number = slide.verseNumber ?? (parseInt(String(slide.label).replace(/\D/g, ''), 10) || 1);
  const page = pageOf[i];

  // Segment of consecutive slides on the same page (for page-turn timing).
  let a = i, b = i;
  while (a > 0 && pageOf[a - 1] === page) a--;
  while (b < slides.length - 1 && pageOf[b + 1] === page) b++;
  const segStart = slides[a].startTime, segEnd = slides[b].endTime;
  const turn = 0.6;
  const pageIn = interpolate(t, [segStart, segStart + turn], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const pageOut = interpolate(t, [segEnd - f, segEnd], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pageOpacity = Math.min(pageIn, pageOut);
  const turnAngle = (1 - pageIn) * 28;

  // Camera: glide from the previous verse's framing when staying on the same page.
  const ext = verseExtent(pages[page], surah, verse);
  const prevExt = i > 0 && pageOf[i - 1] === page ? verseExtent(pages[page], surah, (slides[i - 1].verseNumber ?? (parseInt(String(slides[i - 1].label).replace(/\D/g, ''), 10) || 1))) : ext;
  const p = interpolate(t, [slide.startTime, slide.startTime + 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const cam0 = pipCamera(prevExt), cam1 = pipCamera(ext);
  const cam = {s: cam0.s + (cam1.s - cam0.s) * p, ty: cam0.ty + (cam1.ty - cam0.ty) * p};
  const boxTop = prevExt.top + (ext.top - prevExt.top) * p;
  const boxH = prevExt.height + (ext.height - prevExt.height) * p;

  const textOpacity = interpolate(
    t, [slide.startTime, slide.startTime + f, slide.endTime - f, slide.endTime], [0, 1, 1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const drift = Math.sin(t * 0.5);
  const pageEl = <MushafPage data={pages[page]} surah={surah} activeVerse={verse} />;

  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg, #0b1020 0%, #111a2e 55%, #0a0f1c 100%)'}}>
      <style>{FONT_CSS}</style>
      {backgroundImage ? (
        <>
          <Img src={staticFile(backgroundImage)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <AbsoluteFill style={{background: 'rgba(5,8,18,0.6)'}} />
        </>
      ) : null}
      <Audio src={staticFile(audioFile)} />

      <div style={{position: 'absolute', top: 56, width: '100%', textAlign: 'center', fontFamily: 'Georgia, serif', fontSize: 34, letterSpacing: 2, color: GOLD}}>
        Surah {data.surahName} • {slide.label}
      </div>

      {/* WIDE CAMERA: the whole page in a clean "web page" window, gently tilted */}
      <div style={{position: 'absolute', left: WIDE.left, top: WIDE.top, perspective: 1800, opacity: pageOpacity}}>
        <div
          style={{
            width: PAGE_W * WIDE.scale, borderRadius: 16, overflow: 'hidden',
            boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.08)',
            transform: `rotateY(${8 + drift * 1.5 + turnAngle}deg) rotateX(${1.5 - drift * 0.5}deg)`,
            transformOrigin: 'left center', background: '#FBF8EF',
          }}
        >
          <div style={{height: WIDE.bar, background: '#E7E2D3', display: 'flex', alignItems: 'center', padding: '0 14px', gap: 8}}>
            {['#e5675d', '#e8b64a', '#6cc070'].map((c) => <span key={c} style={{width: 11, height: 11, borderRadius: 6, background: c}} />)}
            <span style={{marginLeft: 12, fontFamily: 'Georgia, serif', fontSize: 15, color: '#6b6f78'}}>Page {page}</span>
          </div>
          <div style={{width: PAGE_W * WIDE.scale, height: PAGE_H * WIDE.scale, position: 'relative'}}>
            <div style={{transform: `scale(${WIDE.scale})`, transformOrigin: 'top left'}}>{pageEl}</div>
            <div
              style={{
                position: 'absolute', left: 8, right: 8, top: (boxTop - 4) * WIDE.scale, height: (boxH + 8) * WIDE.scale,
                border: `3px solid ${GOLD}`, borderRadius: 10, boxShadow: `0 0 24px ${GOLD}88`,
              }}
            />
          </div>
        </div>
      </div>

      {/* DETAIL CAMERA: picture-in-picture close-up of the verse being recited */}
      <div
        style={{
          position: 'absolute', ...PIP, width: PIP.w, height: PIP.h, borderRadius: 16, overflow: 'hidden',
          border: `3px solid ${GOLD}`, boxShadow: '0 30px 70px rgba(0,0,0,0.55)', background: '#0e1526', opacity: pageOpacity,
        }}
      >
        <div style={{position: 'absolute', left: (PIP.w - PAGE_W * cam.s) / 2, top: cam.ty, width: PAGE_W, transform: `scale(${cam.s})`, transformOrigin: 'top left'}}>
          {pageEl}
        </div>
        <div style={{position: 'absolute', left: 14, top: 10, fontFamily: 'Georgia, serif', fontSize: 16, color: GOLD, letterSpacing: 2, background: 'rgba(10,15,28,0.75)', padding: '3px 10px', borderRadius: 6}}>
          ● CLOSE-UP
        </div>
      </div>

      {/* translation */}
      <div style={{opacity: textOpacity}}>
        <div style={{position: 'absolute', top: 710, left: PIP.left + PIP.w / 2 - 260, width: 520, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`}} />
        <div style={{position: 'absolute', top: 750, left: PIP.left, width: PIP.w, textAlign: 'center', fontFamily: 'Georgia, serif', fontSize: 38, lineHeight: 1.5, color: '#D7DEE8'}}>
          {slide.english}
        </div>
      </div>
    </AbsoluteFill>
  );
};
