export type SuitMode =
  | 'STANDBY'
  | 'POWER'
  | 'SHIELD'
  | 'TARGET'
  | 'ENERGY_BEAM'
  | 'UNIBEAM'
  | 'STEALTH';

export interface SuitTheme {
  id: SuitMode;
  label: string;
  primary: string;
  secondary: string;
  tintRgba: string;
  subtitle: string;
  voiceLine: string;
  gestureHint: string;
  shortcut: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface HandData {
  landmarks: Point2D[];
  mode: SuitMode;
  palmCenter: Point2D;
  indexTip: Point2D;
}

export interface FaceData {
  landmarks: Point2D[];
  leftIris: Point2D;
  rightIris: Point2D;
  forehead: Point2D;
  mouthOpen: boolean;
  mouthDist: number;
}

export interface PoseData {
  chestCenter: Point2D | null;
  leftShoulder: Point2D | null;
  rightShoulder: Point2D | null;
  shoulderSpan: number;
}

export interface TrackingFrame {
  hands: HandData[];
  face: FaceData | null;
  pose: PoseData | null;
}

export interface Drone {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pulseOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface SuitTelemetry {
  mode: SuitMode;
  fps: number;
  score: number;
  dronesDestroyed: number;
  handsCount: number;
  faceLocked: boolean;
  poseLocked: boolean;
  opticalBeamActive: boolean;
}

export type TrackingStatus =
  | 'simulation'
  | 'loading_models'
  | 'requesting_camera'
  | 'live'
  | 'error';
