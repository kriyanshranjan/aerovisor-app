import type { SuitMode, SuitTheme } from './types';

export const SUIT_THEMES: Record<SuitMode, SuitTheme> = {
  STANDBY: {
    id: 'STANDBY',
    label: 'Standby',
    primary: '#00DCFF',
    secondary: '#0082FF',
    tintRgba: 'rgba(0, 80, 160, 0.24)',
    subtitle: 'AEROVISOR // ONLINE',
    voiceLine: '',
    gestureHint: 'Relaxed hand or idle stance',
    shortcut: '1',
  },
  POWER: {
    id: 'POWER',
    label: 'Power Overdrive',
    primary: '#FF3200',
    secondary: '#FFAA00',
    tintRgba: 'rgba(130, 20, 0, 0.26)',
    subtitle: 'MAXIMUM THRUST OVERDRIVE',
    voiceLine: 'Maximum power engaged',
    gestureHint: 'Closed fist',
    shortcut: '2',
  },
  SHIELD: {
    id: 'SHIELD',
    label: 'Nano-Shield',
    primary: '#78FFFF',
    secondary: '#00BEFF',
    tintRgba: 'rgba(0, 100, 150, 0.24)',
    subtitle: 'NANO-SHIELD MATRIX',
    voiceLine: 'Nano shield deployed',
    gestureHint: 'Open palm with 4-5 fingers spread',
    shortcut: '3',
  },
  TARGET: {
    id: 'TARGET',
    label: 'Multi-Target',
    primary: '#50FF50',
    secondary: '#00B400',
    tintRgba: 'rgba(20, 90, 20, 0.24)',
    subtitle: 'MULTI-TARGET LOCK',
    voiceLine: 'Targets acquired',
    gestureHint: 'Peace sign (index and middle fingers up)',
    shortcut: '4',
  },
  ENERGY_BEAM: {
    id: 'ENERGY_BEAM',
    label: 'Arc Conduit',
    primary: '#DC00FF',
    secondary: '#FF96FF',
    tintRgba: 'rgba(100, 0, 110, 0.26)',
    subtitle: 'ARC ENERGY CONDUIT',
    voiceLine: 'Arc conduit online',
    gestureHint: 'Pinch thumb and index with middle finger up',
    shortcut: '5',
  },
  UNIBEAM: {
    id: 'UNIBEAM',
    label: 'Chest Unibeam',
    primary: '#FFE600',
    secondary: '#FF6E00',
    tintRgba: 'rgba(140, 70, 0, 0.28)',
    subtitle: 'CHEST UNIBEAM OVERLOAD',
    voiceLine: 'Warning. Chest unibeam firing',
    gestureHint: 'Bring both palms close together',
    shortcut: '6',
  },
  STEALTH: {
    id: 'STEALTH',
    label: 'Stealth Cloak',
    primary: '#FF32DC',
    secondary: '#C8008C',
    tintRgba: 'rgba(110, 0, 80, 0.26)',
    subtitle: 'NIGHT-OPS STEALTH CLOAK',
    voiceLine: 'Stealth protocol active',
    gestureHint: 'Toggle Stealth edge-vision overlay',
    shortcut: '7',
  },
};

export const SUIT_MODE_LIST: SuitTheme[] = [
  SUIT_THEMES.STANDBY,
  SUIT_THEMES.POWER,
  SUIT_THEMES.SHIELD,
  SUIT_THEMES.TARGET,
  SUIT_THEMES.ENERGY_BEAM,
  SUIT_THEMES.UNIBEAM,
  SUIT_THEMES.STEALTH,
];

// Exact 36-point FaceMesh visor perimeter from the original Mark L Python script
export const VISOR_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109,
] as const;

export const RADAR_BLIPS: ReadonlyArray<[number, number]> = [
  [18, -22],
  [-28, 14],
  [10, 30],
  [-14, -24],
];
