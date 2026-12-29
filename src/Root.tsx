import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Surah} from './Surah';
import {Mushaf} from './Mushaf';
import {Reader} from './Reader';
import type {SurahData, SurahProps} from './types';

const FPS = 30;

const defaultProps: SurahProps = {
  dataFile: 'surah_110.json',
  audioFile: 'surah_110.wav',
  // Drop an image into public/ and set its filename here (or in Studio props).
  backgroundImage: '',
  style: 'quranic-night',
  fadeSeconds: 0.4,
};

const calc = async ({props}: {props: SurahProps}) => {
  const data: SurahData = await fetch(staticFile(props.dataFile)).then((r) => r.json());
  return {durationInFrames: Math.ceil(data.totalDuration * FPS)};
};

export const Root: React.FC = () => (
  <>
  <Composition
    id="Surah"
    component={Surah}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS * 40}
    defaultProps={defaultProps}
    calculateMetadata={calc}
  />
  <Composition
    id="Mushaf"
    component={Mushaf}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS * 40}
    defaultProps={{...defaultProps, dataFile: 'surah_113.json', audioFile: 'surah_113.wav'}}
    calculateMetadata={calc}
  />
  <Composition
    id="Reader"
    component={Reader}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS * 40}
    defaultProps={{...defaultProps, dataFile: 'surah_113.json', audioFile: 'surah_113.wav'}}
    calculateMetadata={calc}
  />
  <Composition
    id="ReaderVertical"
    component={Reader}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 40}
    defaultProps={{...defaultProps, dataFile: 'surah_110.json', audioFile: 'surah_110.wav', style: 'emerald-glass'}}
    calculateMetadata={calc}
  />
  </>
);
