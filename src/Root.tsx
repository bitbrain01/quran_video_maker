import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Surah} from './Surah';
import {Mushaf} from './Mushaf';
import {Reader} from './Reader';
import {Zikr, ZikrProps, zikrDuration} from './Zikr';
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
  <Composition
    id="Zikr"
    component={Zikr}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS * 30}
    defaultProps={{audioFile: 'zikr/_build/nasr_x10.wav', segments: [{arabic: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ', english: 'When Allah’s help comes with victory,', start: 0, end: 7.7}], title: 'Surah An-Nasr', count: 10, clipSeconds: 7.7, gapSeconds: 1.4, leadSeconds: 1.2, tailSeconds: 2.5, style: 'emerald-glass', scene: 'mountain-lake'} as ZikrProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(zikrDuration(props as ZikrProps) * FPS)})}
  />
  <Composition
    id="ZikrVertical"
    component={Zikr}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={FPS * 30}
    defaultProps={{audioFile: 'zikr/_build/nasr_x10.wav', segments: [{arabic: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ', english: 'When Allah’s help comes with victory,', start: 0, end: 7.7}], title: 'Surah An-Nasr', count: 10, clipSeconds: 7.7, gapSeconds: 1.4, leadSeconds: 1.2, tailSeconds: 2.5, style: 'emerald-glass', scene: 'mountain-lake'} as ZikrProps}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.ceil(zikrDuration(props as ZikrProps) * FPS)})}
  />
  </>
);
