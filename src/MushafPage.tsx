import React, {useLayoutEffect, useRef} from 'react';

export type MushafLine = {
  line: number;
  type: 'surah-header' | 'basmala' | 'text';
  text?: string;
  surah?: string;
  words?: {location: string; word: string}[];
};
export type MushafPageData = {page: number; lines: MushafLine[]};

export const PAGE_W = 720;
export const PAGE_H = 960;
export const PAD_X = 38;
export const PAD_Y = 30;
export const LINE_H = (PAGE_H - PAD_Y * 2) / 15;

const INK = '#2a2f3a';
const DIM = '#9aa1ad';
const GOLD = '#B8903A';

/** One justified line; shrinks horizontally if the words are wider than the line. */
const FitRow: React.FC<{children: React.ReactNode}> = ({children}) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    i.style.transform = '';
    const s = Math.min(1, o.clientWidth / i.scrollWidth);
    if (s < 1) i.style.transform = `scaleX(${s})`;
    i.style.transformOrigin = 'center';
  });
  return (
    <div ref={outer} style={{width: '100%', overflow: 'hidden'}}>
      <div ref={inner} dir="rtl" style={{display: 'flex', justifyContent: 'space-between', whiteSpace: 'nowrap', width: '100%'}}>
        {children}
      </div>
    </div>
  );
};

/** Clean "web page" style mushaf page (15 lines). Words of the active verse are highlighted. */
export const MushafPage: React.FC<{
  data: MushafPageData;
  surah: number;
  activeVerse: number;
}> = ({data, surah, activeVerse}) => {
  let currentSurah = 0;
  return (
    <div
      style={{
        width: PAGE_W, height: PAGE_H, boxSizing: 'border-box',
        padding: `${PAD_Y}px ${PAD_X}px`, background: '#FBF8EF', borderRadius: 18,
        fontFamily: 'Amiri, serif', color: INK, position: 'relative', overflow: 'hidden',
      }}
    >
      {data.lines.map((l) => {
        const base: React.CSSProperties = {
          position: 'absolute', left: PAD_X, right: PAD_X, top: PAD_Y + (l.line - 1) * LINE_H,
          height: LINE_H, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40,
        };
        if (l.type === 'surah-header') {
          currentSurah = +(l.surah ?? 0);
          return (
            <div key={l.line} style={{...base, fontSize: 34, color: GOLD}}>
              <div style={{border: `2px solid ${GOLD}`, borderRadius: 10, width: '100%', textAlign: 'center', height: LINE_H - 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(184,144,58,0.08)'}}>
                {l.text}
              </div>
            </div>
          );
        }
        if (l.type === 'basmala') {
          const on = currentSurah === surah && activeVerse === 1;
          return (
            <div key={l.line} dir="rtl" style={{...base, color: on ? INK : DIM, background: on ? 'rgba(184,144,58,0.22)' : 'transparent', borderRadius: 8}}>
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </div>
          );
        }
        return (
          <div key={l.line} style={base}>
            <FitRow>
              {l.words!.map((w) => {
                const [s, v] = w.location.split(':').map(Number);
                const on = s === surah && v === activeVerse;
                return (
                  <span key={w.location} style={{color: on ? INK : DIM, background: on ? 'rgba(184,144,58,0.22)' : 'transparent', borderRadius: 6, padding: '0 2px'}}>
                    {w.word}
                  </span>
                );
              })}
            </FitRow>
          </div>
        );
      })}
      <div style={{position: 'absolute', bottom: 3, width: '100%', left: 0, textAlign: 'center', fontSize: 16, color: DIM}}>{data.page}</div>
    </div>
  );
};

/** Vertical extent (px, page coordinates) of the lines containing a verse. */
export const verseExtent = (data: MushafPageData, surah: number, verse: number) => {
  let cs = 0, first = -1, last = -1;
  for (const l of data.lines) {
    if (l.type === 'surah-header') cs = +(l.surah ?? 0);
    const hit =
      (l.type === 'basmala' && cs === surah && verse === 1) ||
      (l.type === 'text' && l.words!.some((w) => {
        const [s, v] = w.location.split(':').map(Number);
        return s === surah && v === verse;
      }));
    if (hit) { if (first < 0) first = l.line; last = l.line; }
  }
  if (first < 0) return {top: PAD_Y, height: LINE_H};
  return {top: PAD_Y + (first - 1) * LINE_H, height: (last - first + 1) * LINE_H};
};
