import type { HandData, Point2D, SuitMode } from './types';

export function detectHandGesture(landmarks: Point2D[], canvasWidth: number): SuitMode {
  if (landmarks.length < 21) return 'STANDBY';

  const scale = canvasWidth / 960;
  const tips = [4, 8, 12, 16, 20] as const;

  // Handedness-safe thumb extension check (distance from thumb tip to pinky MCP vs thumb IP to pinky MCP)
  const pinkyMcp = landmarks[17];
  const thumbTipDist = Math.hypot(
    landmarks[4].x - pinkyMcp.x,
    landmarks[4].y - pinkyMcp.y
  );
  const thumbIpDist = Math.hypot(
    landmarks[3].x - pinkyMcp.x,
    landmarks[3].y - pinkyMcp.y
  );
  const thumbOpen = thumbTipDist > thumbIpDist * 1.08 ? 1 : 0;

  const fingers = [thumbOpen];
  for (let i = 1; i < 5; i++) {
    const tip = landmarks[tips[i]];
    const pip = landmarks[tips[i] - 2];
    fingers.push(tip.y < pip.y ? 1 : 0);
  }

  const pinchDist = Math.hypot(
    landmarks[8].x - landmarks[4].x,
    landmarks[8].y - landmarks[4].y
  );
  const totalOpen = fingers.reduce((sum, v) => sum + v, 0);

  if (pinchDist < 38 * scale && fingers[2] === 1) {
    return 'ENERGY_BEAM';
  }
  if (totalOpen === 0 || (totalOpen === 1 && fingers[0] === 1)) {
    return 'POWER';
  }
  if (fingers[1] === 1 && fingers[2] === 1 && fingers[3] === 0 && fingers[4] === 0) {
    return 'TARGET';
  }
  if (totalOpen >= 4) {
    return 'SHIELD';
  }
  return 'STANDBY';
}

export function resolveSuitMode(
  hands: HandData[],
  stealthOn: boolean,
  canvasWidth: number
): SuitMode {
  const scale = canvasWidth / 960;
  let mode: SuitMode = 'STANDBY';

  if (hands.length > 0) {
    mode = hands[hands.length - 1].mode;
  }

  if (hands.length >= 2) {
    const p0 = hands[0].palmCenter;
    const p1 = hands[1].palmCenter;
    const palmDist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
    if (palmDist < 175 * scale) {
      mode = 'UNIBEAM';
    }
  }

  if (stealthOn && mode === 'STANDBY') {
    mode = 'STEALTH';
  }

  return mode;
}
