import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Img, continueRender, delayRender,
  interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import type {SurahData, SurahProps} from './types';

const fontFace = `
@font-face {
  font-family: 'Amiri';
  src: url('${staticFile('Amiri-Regular.ttf')}') format('truetype');
  font-weight: 400;
  font-style: normal;
}`;

export const Surah: React.FC<SurahProps> = ({dataFile, audioFile, backgroundImage, fadeSeconds}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [data, setData] = useState<SurahData | null>(null);
  const [handle] = useState(() => delayRender('load data + font'));

  useEffect(() => {
    Promise.all([
      fetch(staticFile(dataFile)).then((r) => r.json()),
      new FontFace('Amiri', `url(${staticFile('Amiri-Regular.ttf')})`).load().then((f) => document.fonts.add(f)),
    ]).then(([d]) => {
      setData(d);
      continueRender(handle);
    });
  }, [dataFile, handle]);

  if (!data) return null;

  const t = frame / fps;
  const slide = data.slides.find((s) => t >= s.startTime && t < s.endTime) ?? data.slides[data.slides.length - 1];
  const f = fadeSeconds;
  const opacity = interpolate(
    t,
    [slide.startTime, slide.startTime + f, slide.endTime - f, slide.endTime],
    [0, 1, 1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(160deg, #0b1020 0%, #111a2e 55%, #0a0f1c 100%)',
        color: '#F8F5EB',
      }}
    >
      <style>{fontFace}</style>
      {backgroundImage ? (
        <>
          <Img src={staticFile(backgroundImage)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <AbsoluteFill style={{background: 'rgba(5,8,18,0.6)'}} />
        </>
      ) : null}
      <Audio src={staticFile(audioFile)} />

      <div
        style={{
          position: 'absolute', top: 60, width: '100%', textAlign: 'center',
          fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 34,
          letterSpacing: 2, color: '#C9A961',
        }}
      >
        Surah {data.surahName} • {slide.label}
      </div>

      <div style={{opacity, position: 'absolute', inset: 0}}>
        <div
          dir="rtl"
          lang="ar"
          style={{
            position: 'absolute', top: 190, left: 160, right: 160, height: 380,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Amiri, serif', fontSize: 72, lineHeight: 1.9,
            textAlign: 'center', color: '#F8F5EB',
          }}
        >
          {slide.arabic}
        </div>

        <div
          style={{
            position: 'absolute', top: 590, left: '50%', width: 520, height: 2,
            transform: 'translateX(-50%)',
            background: 'linear-gradient(90deg, transparent, #C9A961, transparent)',
          }}
        />

        <div
          style={{
            position: 'absolute', top: 640, left: 260, right: 260,
            textAlign: 'center', fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 38, lineHeight: 1.5, color: '#D7DEE8',
          }}
        >
          {slide.english}
        </div>
      </div>
    </AbsoluteFill>
  );
};
