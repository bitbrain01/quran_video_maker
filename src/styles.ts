// Style registry. A style = colours + window look + 3D camera behaviour.
// "quranic-night" is LOCKED (v1, first shipped in commit 474233c): do not edit it, copy it to make a new style.

export type Pose = {rotY: number; rotX: number; rotZ: number; dz: number};

export type StyleColors = {
  bgGradient: string; bgDark: string;              // bgDark = "r,g,b" used for scrims / intro overlay
  gold: string; goldSoft: string; goldDeep: string; goldRGB: string;
  accent: string;                                   // gold used for TEXT on the page background
  headerArabic: string; headerLatin: string; introLatin: string; label: string;
  trackBg: string; tickColor: string; particle: string; vignette: string; hlAlpha: number;
  glowA: string; glowB: string; glowC: string;
  pageBg: string; ink: string; bismillahInk: string; divider: string;
  englishActive: string; englishInactive: string;
  numBase: string; numText: string; numActiveText: string;
  chromeBg: string; chromeText: string; chromePill: string;
};

export type StyleDef = {
  id: string; name: string; locked?: boolean; description: string;
  colors: StyleColors;
  window: {chrome: boolean; glass: boolean; radius: number; border: string; shadow: string; transparent?: boolean};
  camera: {
    zoomClose: number;
    baseRotY: number; baseRotX: number;             // resting tilt of the window
    swayY: number; swayX: number;                   // gentle hand-held sway (degrees)
    poses: Pose[];                                   // one 3D pose per verse (cycled): orbit / roll / dolly / crane
    rackFocus: number;                               // max blur (px) on verses that are not being recited
    parallaxZoom: number; parallaxY: number;         // background depth movement
  };
};

const GOLD = {gold: '#FFB600', goldSoft: '#FFD25A', goldDeep: '#B07A00', goldRGB: '255,182,0'};

const quranicNight: StyleDef = {
  id: 'quranic-night', name: 'Quranic Night', locked: true,
  description: 'Deep green and gold, white verse cards in a tilted browser window. The original look.',
  colors: {
    bgGradient: 'linear-gradient(160deg, #04100e 0%, #0c2e29 50%, #061a17 100%)', bgDark: '4,16,14', ...GOLD,
    accent: '#FFB600', headerArabic: '#FFB600', headerLatin: '#D9E6E2', introLatin: '#F8F5EB', label: '#D9E6E2',
    trackBg: 'rgba(255,255,255,0.16)', tickColor: 'rgba(255,255,255,0.5)', particle: '#FFB600', vignette: 'rgba(0,0,0,0.22)', hlAlpha: 0.16,
    glowA: 'rgba(24,120,96,0.24)', glowB: 'rgba(12,90,80,0.24)', glowC: 'rgba(255,182,0,0.14)',
    pageBg: '#FBF9F3', ink: '#0e2a26', bismillahInk: '#9a6b00', divider: 'rgba(20,33,61,0.14)',
    englishActive: '#183632', englishInactive: '#4a5a57',
    numBase: '#0e2a26', numText: '#ffffff', numActiveText: '#0e2a26',
    chromeBg: 'linear-gradient(#2f3441, #262a35)', chromeText: '#c9cfdb', chromePill: 'rgba(255,255,255,0.09)',
  },
  window: {chrome: true, glass: false, radius: 18, border: '0 0 0 1px rgba(255,255,255,0.12)', shadow: '0 50px 120px rgba(0,0,0,0.6), 0 0 90px rgba(255,182,0,0.14)'},
  camera: {zoomClose: 1.4, baseRotY: -6, baseRotX: 3, swayY: 5, swayX: 1.6, poses: [], rackFocus: 0, parallaxZoom: 0, parallaxY: 0},
};

const sandDawn: StyleDef = {
  id: 'sand-dawn', name: 'Sand Dawn', description: 'Warm desert-sand daylight with a deep green card. Slow orbiting camera that swings around each verse.',
  colors: {
    bgGradient: 'linear-gradient(160deg, #f8edd8 0%, #efdcb4 50%, #e4c78f 100%)', bgDark: '240,222,184', ...GOLD,
    accent: '#8a5d00', headerArabic: '#7a5200', headerLatin: '#5b4520', introLatin: '#3a2a08', label: '#5b4520',
    trackBg: 'rgba(90,60,0,0.18)', tickColor: 'rgba(90,60,0,0.45)', particle: '#c58a00', vignette: 'rgba(140,90,20,0.20)', hlAlpha: 0.16,
    glowA: 'rgba(255,200,110,0.45)', glowB: 'rgba(255,150,80,0.28)', glowC: 'rgba(255,255,255,0.45)',
    pageBg: '#0f3a33', ink: '#F8F5EB', bismillahInk: '#FFD25A', divider: 'rgba(255,255,255,0.12)',
    englishActive: '#F1F6F4', englishInactive: '#9fb9b2',
    numBase: 'rgba(255,255,255,0.2)', numText: '#ffffff', numActiveText: '#0e2a26',
    chromeBg: 'linear-gradient(#0a2c27, #082420)', chromeText: '#cfe3de', chromePill: 'rgba(255,255,255,0.10)',
  },
  window: {chrome: true, glass: false, radius: 22, border: '0 0 0 1px rgba(0,0,0,0.15)', shadow: '0 50px 110px rgba(90,60,0,0.45)'},
  camera: {zoomClose: 1.38, baseRotY: -4, baseRotX: 2, swayY: 3, swayX: 1,
    poses: [{rotY: 16, rotX: 2, rotZ: 0, dz: 0}, {rotY: -14, rotX: 4, rotZ: 0, dz: 40}, {rotY: 10, rotX: -2, rotZ: 0, dz: 90}, {rotY: -18, rotX: 3, rotZ: 0, dz: 20}],
    rackFocus: 0, parallaxZoom: 0.15, parallaxY: 0.05},
};

const emeraldGlass: StyleDef = {
  id: 'emerald-glass', name: 'Emerald Glass', description: 'Frosted-glass window over a glowing emerald and blue gradient. Orbit, roll and dolly moves with rack focus.',
  colors: {
    bgGradient: 'linear-gradient(135deg, #021a17 0%, #0b4a3f 45%, #0a2f4a 100%)', bgDark: '2,22,20', ...GOLD,
    accent: '#FFB600', headerArabic: '#FFC933', headerLatin: '#DCEBE7', introLatin: '#F8F5EB', label: '#DCEBE7',
    trackBg: 'rgba(255,255,255,0.18)', tickColor: 'rgba(255,255,255,0.55)', particle: '#FFD25A', vignette: 'rgba(0,0,0,0.3)', hlAlpha: 0.16,
    glowA: 'rgba(40,210,160,0.42)', glowB: 'rgba(70,140,255,0.34)', glowC: 'rgba(255,182,0,0.20)',
    pageBg: 'rgba(8,36,32,0.55)', ink: '#F8F5EB', bismillahInk: '#FFD25A', divider: 'rgba(255,255,255,0.16)',
    englishActive: '#EAF5F1', englishInactive: '#9dbdb5',
    numBase: 'rgba(255,255,255,0.22)', numText: '#ffffff', numActiveText: '#0e2a26',
    chromeBg: 'rgba(255,255,255,0.08)', chromeText: '#d6e8e3', chromePill: 'rgba(255,255,255,0.12)',
  },
  window: {chrome: true, glass: true, radius: 26, border: '0 0 0 1.5px rgba(255,255,255,0.28)', shadow: '0 50px 120px rgba(0,0,0,0.55), 0 0 100px rgba(40,210,160,0.18)'},
  camera: {zoomClose: 1.42, baseRotY: -5, baseRotX: 3, swayY: 4, swayX: 1.4,
    poses: [{rotY: 14, rotX: 3, rotZ: 0, dz: 80}, {rotY: -12, rotX: 6, rotZ: -2, dz: 0}, {rotY: 6, rotX: -3, rotZ: 2, dz: 140}, {rotY: -16, rotX: 4, rotZ: -1, dz: 40}],
    rackFocus: 3.5, parallaxZoom: 0.22, parallaxY: 0.08},
};

const cinemaMinimal: StyleDef = {
  id: 'cinema-minimal', name: 'Cinema Minimal', description: 'No window frame: verses float on near-black with thin gold lines. Slow dolly and strong rack focus, very calm.',
  colors: {
    bgGradient: 'radial-gradient(ellipse at 50% 40%, #16120a 0%, #060606 72%)', bgDark: '6,6,6', ...GOLD,
    accent: '#FFB600', headerArabic: '#FFB600', headerLatin: '#CFC8B8', introLatin: '#F4EFE2', label: '#CFC8B8',
    trackBg: 'rgba(255,255,255,0.14)', tickColor: 'rgba(255,255,255,0.45)', particle: '#FFB600', vignette: 'rgba(0,0,0,0.35)', hlAlpha: 0.10,
    glowA: 'rgba(255,182,0,0.10)', glowB: 'rgba(120,90,30,0.14)', glowC: 'rgba(255,182,0,0.08)',
    pageBg: 'transparent', ink: '#F4EFE2', bismillahInk: '#FFD25A', divider: 'rgba(255,190,60,0.22)',
    englishActive: '#E9E4D6', englishInactive: '#8d877a',
    numBase: 'rgba(255,255,255,0.14)', numText: '#ffffff', numActiveText: '#1a1405',
    chromeBg: 'transparent', chromeText: '#8d877a', chromePill: 'transparent',
  },
  window: {chrome: false, glass: false, radius: 0, border: '0 0 0 0 transparent', shadow: 'none', transparent: true},
  camera: {zoomClose: 1.3, baseRotY: 0, baseRotX: 0, swayY: 2, swayX: 0.8,
    poses: [{rotY: 0, rotX: 0, rotZ: 0, dz: 160}, {rotY: 0, rotX: 0, rotZ: 0, dz: 0}, {rotY: 0, rotX: 0, rotZ: 0, dz: 200}, {rotY: 0, rotX: 0, rotZ: 0, dz: 60}],
    rackFocus: 6, parallaxZoom: 0.2, parallaxY: 0.06},
};

export const styles: Record<string, StyleDef> = {
  [quranicNight.id]: quranicNight, [sandDawn.id]: sandDawn, [emeraldGlass.id]: emeraldGlass, [cinemaMinimal.id]: cinemaMinimal,
};
export const DEFAULT_STYLE = quranicNight.id;
export const getStyle = (id?: string): StyleDef => styles[id ?? DEFAULT_STYLE] ?? quranicNight;
