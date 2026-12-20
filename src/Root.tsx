import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Surah} from './Surah';
import type {SurahData, SurahProps} from './types';

const FPS = 30;

const defaultProps: SurahProps = {
  dataFile: 'surah_110.json',
  audioFile: 'surah_110.wav',
  // Drop an image into public/ and set its filename here (or in Studio props).
  backgroundImage: '',
  fadeSeconds: 0.4,
};

export const Root: React.FC = () => (
  <Composition
    id="Surah"
    component={Surah}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS * 40}
    defaultProps={defaultProps}
    calculateMetadata={async ({props}) => {
      const data: SurahData = await fetch(staticFile(props.dataFile)).then((r) => r.json());
      return {durationInFrames: Math.ceil(data.totalDuration * FPS)};
    }}
  />
);
