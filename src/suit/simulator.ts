import { VISOR_INDICES } from './themes';
import type { FaceData, HandData, Point2D, PoseData, SuitMode, TrackingFrame } from './types';

// Builds a synthetic 21-point hand skeleton centered around a target palm point for Simulation Mode
function buildSyntheticHand(
  palmX: number,
  palmY: number,
  mode: SuitMode,
  isLeft: boolean
): HandData {
  const dir = isLeft ? -1 : 1;
  const pts: Point2D[] = Array.from({ length: 21 }, () => ({ x: palmX, y: palmY }));

  const openSpread = mode === 'SHIELD' ? 1.18 : mode === 'STANDBY' ? 0.9 : 0.7;
  const curled = mode === 'POWER';

  // Wrist (0) and palm center (9)
  pts[0] = { x: palmX, y: palmY + 56 };
  pts[9] = { x: palmX, y: palmY };

  // Thumb (1-4)
  pts[1] = { x: palmX - dir * 24, y: palmY + 38 };
  pts[2] = { x: palmX - dir * 40, y: palmY + 18 };
  pts[3] = { x: palmX - dir * 50, y: palmY + 2 };
  pts[4] =
    mode === 'ENERGY_BEAM'
      ? { x: palmX - dir * 16, y: palmY - 38 }
      : curled
        ? { x: palmX - dir * 22, y: palmY + 6 }
        : { x: palmX - dir * 60 * openSpread, y: palmY - 12 };

  // Index (5-8)
  pts[5] = { x: palmX - dir * 22, y: palmY + 4 };
  pts[6] = { x: palmX - dir * 26, y: palmY - 26 };
  pts[7] = { x: palmX - dir * 28, y: palmY - 46 };
  pts[8] =
    mode === 'ENERGY_BEAM'
      ? { x: palmX - dir * 2, y: palmY - 42 }
      : curled
        ? { x: palmX - dir * 20, y: palmY + 10 }
        : { x: palmX - dir * 32 * openSpread, y: palmY - 72 * openSpread };

  // Middle (9-12)
  pts[10] = { x: palmX, y: palmY - 32 };
  pts[11] = { x: palmX, y: palmY - 54 };
  pts[12] = curled
    ? { x: palmX, y: palmY + 12 }
    : { x: palmX, y: palmY - 82 * openSpread };

  // Ring (13-16)
  pts[13] = { x: palmX + dir * 20, y: palmY + 6 };
  pts[14] = { x: palmX + dir * 24, y: palmY - 22 };
  pts[15] = { x: palmX + dir * 26, y: palmY - 42 };
  pts[16] =
    curled || mode === 'TARGET'
      ? { x: palmX + dir * 18, y: palmY + 16 }
      : { x: palmX + dir * 30 * openSpread, y: palmY - 70 * openSpread };

  // Pinky (17-20)
  pts[17] = { x: palmX + dir * 38, y: palmY + 16 };
  pts[18] = { x: palmX + dir * 44, y: palmY - 8 };
  pts[19] = { x: palmX + dir * 48, y: palmY - 24 };
  pts[20] =
    curled || mode === 'TARGET'
      ? { x: palmX + dir * 32, y: palmY + 24 }
      : { x: palmX + dir * 52 * openSpread, y: palmY - 50 * openSpread };

  return {
    landmarks: pts,
    mode,
    palmCenter: pts[9],
    indexTip: pts[8],
  };
}

// Builds a synthetic FaceMesh oval (478 entries populated for all used visor/eye/mouth indices)
function buildSyntheticFace(
  centerX: number,
  centerY: number,
  mouthOpen: boolean
): FaceData {
  const landmarks: Point2D[] = Array.from({ length: 478 }, () => ({
    x: centerX,
    y: centerY,
  }));

  const rx = 58;
  const ry = 76;
  VISOR_INDICES.forEach((lmIdx, i) => {
    const angle = (i / VISOR_INDICES.length) * Math.PI * 2 - Math.PI / 2;
    const jawTaper = Math.sin(angle) > 0 ? 1 - Math.sin(angle) * 0.16 : 1;
    landmarks[lmIdx] = {
      x: centerX + Math.cos(angle) * rx * jawTaper,
      y: centerY + Math.sin(angle) * ry,
    };
  });

  const leftIris = { x: centerX - 24, y: centerY - 12 };
  const rightIris = { x: centerX + 24, y: centerY - 12 };
  landmarks[468] = leftIris;
  landmarks[473] = rightIris;
  landmarks[10] = { x: centerX, y: centerY - ry };
  landmarks[13] = { x: centerX, y: centerY + 34 - (mouthOpen ? 10 : 1) };
  landmarks[14] = { x: centerX, y: centerY + 34 + (mouthOpen ? 12 : 1) };

  return {
    landmarks,
    leftIris,
    rightIris,
    forehead: landmarks[10],
    mouthOpen,
    mouthDist: mouthOpen ? 24 : 2,
  };
}

export function buildSimulatedTrackingFrame(
  width: number,
  height: number,
  timeSec: number,
  pointer: Point2D | null,
  activeMode: SuitMode,
  opticalBeamActive: boolean
): TrackingFrame {
  const bobY = Math.sin(timeSec * 1.8) * 4;
  const swayX = Math.cos(timeSec * 1.1) * 5;
  const headX = width * 0.5 + swayX;
  const headY = height * 0.34 + bobY;

  const face = buildSyntheticFace(headX, headY, opticalBeamActive);

  const leftShoulder = { x: headX - 118, y: headY + 114 };
  const rightShoulder = { x: headX + 118, y: headY + 114 };
  const pose: PoseData = {
    leftShoulder,
    rightShoulder,
    shoulderSpan: 236,
    chestCenter: { x: headX, y: headY + 162 },
  };

  const handX = pointer ? pointer.x : width * 0.68 + Math.sin(timeSec * 1.4) * 28;
  const handY = pointer ? pointer.y : height * 0.58 + Math.cos(timeSec * 1.7) * 18;

  const hands: HandData[] = [];
  if (activeMode === 'UNIBEAM') {
    const cx = pointer ? pointer.x : headX;
    const cy = pointer ? pointer.y : headY + 162;
    hands.push(buildSyntheticHand(cx - 58, cy, 'UNIBEAM', true));
    hands.push(buildSyntheticHand(cx + 58, cy, 'UNIBEAM', false));
  } else {
    hands.push(buildSyntheticHand(handX, handY, activeMode, false));
  }

  return { hands, face, pose };
}
