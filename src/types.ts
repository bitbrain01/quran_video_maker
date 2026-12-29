export type Slide = {
  label: string;
  arabic: string;
  english: string;
  startTime: number;
  endTime: number;
};
export type SurahData = {
  surahNumber?: number;
  surahName: string;
  surahNameArabic?: string;
  totalDuration: number;
  slides: Slide[];
};
export type SurahProps = {
  /** JSON file in public/ */
  dataFile: string;
  /** Audio file in public/ */
  audioFile: string;
  /** Optional image in public/ (e.g. "background.jpg"). Empty = gradient only. */
  backgroundImage: string;
  /** Reader style id from src/styles.ts (default: quranic-night) */
  style?: string;
  /** Opacity fade duration (seconds) at each slide edge */
  fadeSeconds: number;
};
