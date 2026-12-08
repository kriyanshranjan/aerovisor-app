import { RADAR_BLIPS, SUIT_THEMES, VISOR_INDICES } from './themes';
import type { Drone, Particle, Point2D, SuitMode, TrackingFrame } from './types';

export interface AirButtonRect {
  id: 'stealth' | 'drones';
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  active: boolean;
}

export interface HudRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  mode: SuitMode;
  callsign: string;
  stealthOn: boolean;
  droneMode: boolean;
  isSimulation: boolean;
  frame: TrackingFrame;
  drones: Drone[];
  particles: Particle[];
  scanY: number;
  radarAngle: number;
  ringAngle: number;
  fps: number;
  dronesDestroyed: number;
  shake: number;
  airButtons: AirButtonRect[];
  hoveredButtonId: 'stealth' | 'drones' | null;
}

const DEG = Math.PI / 180;

function drawSegmentedArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  stepDeg: number,
  arcDeg: number,
  offsetDeg: number,
  color: string,
  lineWidth: number
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let a = 0; a < 360; a += stepDeg) {
    const start = (a + offsetDeg) * DEG;
    const end = (a + offsetDeg + arcDeg) * DEG;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start, end);
    ctx.stroke();
  }
}

function drawLightningLine(
  ctx: CanvasRenderingContext2D,
  p1: Point2D,
  p2: Point2D,
  color: string,
  segments = 7,
  jitter = 10
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const x = p1.x + (p2.x - p1.x) * t + (Math.random() - 0.5) * jitter;
    const y = p1.y + (p2.y - p1.y) * t + (Math.random() - 0.5) * jitter;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(p2.x, p2.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.shadowBlur = 4;
  ctx.stroke();
  ctx.restore();
}

export function drawSimulationBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: TrackingFrame,
  mode: SuitMode,
  stealthOn: boolean
): void {
  const theme = SUIT_THEMES[mode];

  // Deep obsidian holographic calibration bay
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    40,
    width * 0.5,
    height * 0.5,
    width * 0.68
  );
  if (stealthOn) {
    grad.addColorStop(0, '#200630');
    grad.addColorStop(0.55, '#11041B');
    grad.addColorStop(1, '#06020B');
  } else {
    grad.addColorStop(0, '#0D1726');
    grad.addColorStop(0.6, '#080D16');
    grad.addColorStop(1, '#05070C');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle floor perspective horizon lines
  ctx.save();
  ctx.strokeStyle = stealthOn ? 'rgba(220, 50, 255, 0.16)' : 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  const horizonY = height * 0.78;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(width * 0.5 + i * 38, horizonY);
    ctx.lineTo(width * 0.5 + i * 160, height);
    ctx.stroke();
  }
  for (let r = 0; r < 5; r++) {
    const y = horizonY + r * r * 7.5;
    if (y < height) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Subtle geometric suit torso wireframe for pilot presence in Simulation Mode
  if (frame.pose?.leftShoulder && frame.pose.rightShoulder && frame.pose.chestCenter) {
    const ls = frame.pose.leftShoulder;
    const rs = frame.pose.rightShoulder;
    const cc = frame.pose.chestCenter;

    ctx.save();
    ctx.strokeStyle = stealthOn ? 'rgba(255, 50, 220, 0.35)' : `${theme.secondary}44`;
    ctx.fillStyle = stealthOn ? 'rgba(140, 0, 200, 0.08)' : 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(ls.x - 24, ls.y + 18);
    ctx.lineTo(ls.x, ls.y);
    ctx.lineTo(cc.x - 42, ls.y - 16);
    ctx.lineTo(cc.x + 42, ls.y - 16);
    ctx.lineTo(rs.x, rs.y);
    ctx.lineTo(rs.x + 24, rs.y + 18);
    ctx.lineTo(rs.x - 16, height);
    ctx.lineTo(ls.x + 16, height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar armor plates
    ctx.beginPath();
    ctx.moveTo(ls.x + 18, ls.y + 6);
    ctx.lineTo(cc.x - 36, cc.y - 8);
    ctx.lineTo(cc.x + 36, cc.y - 8);
    ctx.lineTo(rs.x - 18, rs.y + 6);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderHudOverlay(rc: HudRenderContext): void {
  const {
    ctx,
    width,
    height,
    timeSec,
    mode,
    callsign,
    stealthOn,
    droneMode,
    frame,
    drones,
    particles,
    scanY,
    radarAngle,
    ringAngle,
    fps,
    dronesDestroyed,
    shake,
    airButtons,
    hoveredButtonId,
  } = rc;

  const theme = SUIT_THEMES[mode];
  const c1 = theme.primary;
  const c2 = theme.secondary;

  ctx.save();

  // Apply screen shake offset during POWER, UNIBEAM, or drone hits
  if (shake > 0) {
    const sx = (Math.random() - 0.5) * 14;
    const sy = (Math.random() - 0.5) * 14;
    ctx.translate(sx, sy);
  }

  // Color wash tint when not in Stealth Edge Vision
  if (!stealthOn) {
    ctx.fillStyle = theme.tintRgba;
    ctx.fillRect(0, 0, width, height);
  }

  // Holographic coordinate grid (every 120px)
  ctx.save();
  ctx.strokeStyle = c2;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 120) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // 1. CHEST ARC REACTOR (Pose Landmarks 11 & 12)
  if (frame.pose?.chestCenter) {
    const { x: cx, y: cy } = frame.pose.chestCenter;
    ctx.save();
    ctx.shadowColor = c1;
    ctx.shadowBlur = 16;

    // Outer reactor ring
    ctx.strokeStyle = c1;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright core
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    // Rotating 6-segment inner reactor ring
    drawSegmentedArc(ctx, cx, cy, 23, 60, 32, ringAngle * 2, c2, 2.5);

    // Chest Unibeam overload surge
    if (mode === 'UNIBEAM') {
      const surgeRadius = 46 + 15 * Math.abs(Math.sin(timeSec * 15));
      const bloom = ctx.createRadialGradient(cx, cy, 6, cx, cy, surgeRadius + 40);
      bloom.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      bloom.addColorStop(0.45, 'rgba(255, 230, 0, 0.78)');
      bloom.addColorStop(0.75, 'rgba(255, 110, 0, 0.35)');
      bloom.addColorStop(1, 'rgba(255, 110, 0, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(cx, cy, surgeRadius + 40, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 76, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. FACE VISOR & OPTICAL EYE BEAMS (FaceMesh)
  const fingerTips = frame.hands.map((h) => h.indexTip);
  if (frame.face) {
    const flm = frame.face.landmarks;
    ctx.save();

    // Helmet visor contour polygon
    ctx.strokeStyle = c2;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    VISOR_INDICES.forEach((idx, i) => {
      const p = flm[idx];
      if (!p) return;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Rotating iris HUD reticles
    for (const eye of [frame.face.leftIris, frame.face.rightIris]) {
      ctx.strokeStyle = c1;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(eye.x, eye.y, 15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        eye.x,
        eye.y,
        21,
        ringAngle * 2 * DEG,
        (ringAngle * 2 + 110) * DEG
      );
      ctx.stroke();
    }

    // Mouth-open optical beams
    const fh = frame.face.forehead;
    if (frame.face.mouthOpen) {
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FF3C00';
      ctx.textAlign = 'center';
      ctx.fillText('OPTICAL BEAM FIRING!', fh.x, Math.max(24, fh.y - 20));

      const target = fingerTips[0] ?? { x: width * 0.5, y: height };
      for (const eye of [frame.face.leftIris, frame.face.rightIris]) {
        ctx.save();
        ctx.shadowColor = '#FF3200';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#FF3200';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(eye.x, eye.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(eye.x, eye.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = c1;
      ctx.textAlign = 'center';
      ctx.fillText(
        `ID: ${callsign.toUpperCase()} // BIO-SYNC 99.8%`,
        fh.x,
        Math.max(24, fh.y - 18)
      );
    }
    ctx.restore();
  }

  // 3. HAND REPULSORS & MODE WEAPONS
  for (const hand of frame.hands) {
    const { x: cx, y: cy } = hand.palmCenter;
    const lm = hand.landmarks;

    ctx.save();
    ctx.shadowColor = c1;
    ctx.shadowBlur = 10;

    // Dual counter-rotating repulsor rings
    drawSegmentedArc(ctx, cx, cy, 58, 45, 25, ringAngle, c1, 2.2);
    drawSegmentedArc(ctx, cx, cy, 36, 90, 50, -ringAngle * 1.5, c2, 3);

    if (mode === 'POWER') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 46);
      ctx.lineTo(cx - 40, cy + 26);
      ctx.lineTo(cx + 40, cy + 26);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'SHIELD') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const rad = (i * 60 + ringAngle * 0.5) * DEG;
        const hx = cx + 76 * Math.cos(rad);
        const hy = cy + 76 * Math.sin(rad);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(120, 255, 255, 0.12)';
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      for (const tipIdx of [4, 8, 12, 16, 20]) {
        const tip = lm[tipIdx];
        if (!tip) continue;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'TARGET') {
      for (const tipIdx of [8, 12]) {
        const tip = lm[tipIdx];
        if (!tip) continue;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(tip.x - 22, tip.y);
        ctx.lineTo(tip.x + 22, tip.y);
        ctx.moveTo(tip.x, tip.y - 22);
        ctx.lineTo(tip.x, tip.y + 22);
        ctx.stroke();
      }
    } else if (mode === 'ENERGY_BEAM' && lm[4] && lm[8]) {
      drawLightningLine(ctx, lm[4], lm[8], c1, 6, 8);
      for (const pt of [lm[4], lm[8]]) {
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Dual-hand Unibeam Plasma Conduit
  if (mode === 'UNIBEAM' && frame.hands.length >= 2) {
    const p1 = frame.hands[0].palmCenter;
    const p2 = frame.hands[1].palmCenter;
    const mx = (p1.x + p2.x) * 0.5;
    const my = (p1.y + p2.y) * 0.5;

    drawLightningLine(ctx, p1, p2, c1, 9, 12);

    ctx.save();
    ctx.shadowColor = c1;
    ctx.shadowBlur = 22;
    const orbR = 30 + 14 * Math.abs(Math.sin(timeSec * 12));
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(mx, my, orbR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mx, my, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. TOUCHLESS AR AIR-BUTTONS (STEALTH & DRONES)
  ctx.save();
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const btn of airButtons) {
    const isHover = hoveredButtonId === btn.id;
    ctx.fillStyle = isHover
      ? 'rgba(255, 255, 255, 0.16)'
      : btn.active
        ? 'rgba(15, 23, 42, 0.72)'
        : 'rgba(7, 9, 14, 0.6)';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);

    ctx.strokeStyle = isHover ? '#FFFFFF' : c1;
    ctx.lineWidth = isHover ? 2.4 : 1.8;
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(btn.label, btn.x + 12, btn.y + btn.h * 0.5);
  }
  ctx.restore();

  // 5. COMBAT DRONES
  if (droneMode) {
    for (const d of drones) {
      ctx.save();
      const pulse = 1 + 0.12 * Math.sin(timeSec * 6 + d.pulseOffset);
      ctx.shadowColor = '#FF5000';
      ctx.shadowBlur = 12;

      ctx.strokeStyle = '#FF5000';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(d.x - 25, d.y);
      ctx.lineTo(d.x + 25, d.y);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 6. SPARK PARTICLES
  ctx.save();
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 7. SWEEPING LASER SCANLINE
  ctx.save();
  const scanGrad = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
  scanGrad.addColorStop(0, 'rgba(0,0,0,0)');
  scanGrad.addColorStop(0.5, `${c1}66`);
  scanGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(0, scanY - 18, width, 36);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, scanY);
  ctx.lineTo(width, scanY);
  ctx.stroke();
  ctx.restore();

  // 8. CORNER RETICLE BRACKETS
  ctx.save();
  ctx.strokeStyle = c1;
  ctx.lineWidth = 2.2;
  const corners: ReadonlyArray<[number, number, number, number]> = [
    [18, 35, 18, 35],
    [width - 18, -35, 18, 35],
    [18, 35, height - 18, -35],
    [width - 18, -35, height - 18, -35],
  ];
  for (const [x, dx, y, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy);
    ctx.stroke();
  }
  ctx.restore();

  // 9. TOP-RIGHT ANIMATED EQUALIZER BARS
  ctx.save();
  ctx.fillStyle = c1;
  for (let i = 0; i < 12; i++) {
    const bh = Math.round(10 + 20 * Math.abs(Math.sin(timeSec * 7 + i)));
    ctx.fillRect(width - 205 + i * 14, 66 - bh, 8, bh);
  }
  ctx.restore();

  // 10. TOP-LEFT TELEMETRY TEXT
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '700 18px "Chakra Petch", sans-serif';
  ctx.fillStyle = c1;
  ctx.fillText(
    `${callsign.toUpperCase()} // AEROVISOR   |   DRONES: ${dronesDestroyed}`,
    28,
    42
  );

  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillStyle = c2;
  const faceStatus = frame.face ? 'ON' : 'SCANNING';
  const beamStatus = frame.face?.mouthOpen ? 'FIRING' : 'READY';
  ctx.fillText(
    `FPS: ${fps}  |  FACE-LOCK: ${faceStatus}  |  MOUTH-BEAM: ${beamStatus}`,
    28,
    63
  );
  ctx.restore();

  // 11. BOTTOM-LEFT ACTIVE MODE PANEL
  ctx.save();
  ctx.fillStyle = 'rgba(7, 9, 14, 0.68)';
  ctx.fillRect(28, height - 76, 360, 48);
  ctx.strokeStyle = c1;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(28, height - 76, 360, 48);

  ctx.textAlign = 'left';
  ctx.font = '700 16px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`MODE: ${mode}`, 42, height - 53);

  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillStyle = c1;
  ctx.fillText(theme.subtitle, 42, height - 35);
  ctx.restore();

  // 12. BOTTOM-RIGHT TACTICAL RADAR
  const rx = width - 80;
  const ry = height - 80;
  const rr = 55;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 25, 35, 0.72)';
  ctx.beginPath();
  ctx.arc(rx, ry, rr, 0, Math.PI * 2);
  ctx.fill();

  // Radar phosphor sweep wedge
  const sweepRad = radarAngle * DEG;
  ctx.fillStyle = `${c1}26`;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.arc(rx, ry, rr, sweepRad - 0.55, sweepRad);
  ctx.closePath();
  ctx.fill();

  // Concentric rings
  ctx.strokeStyle = c1;
  ctx.lineWidth = 1.1;
  for (const rad of [rr, rr * 0.66, rr * 0.33]) {
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crosshairs
  ctx.strokeStyle = c2;
  ctx.beginPath();
  ctx.moveTo(rx - rr, ry);
  ctx.lineTo(rx + rr, ry);
  ctx.moveTo(rx, ry - rr);
  ctx.lineTo(rx, ry + rr);
  ctx.stroke();

  // Sweep arm
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx + rr * Math.cos(sweepRad), ry + rr * Math.sin(sweepRad));
  ctx.stroke();

  // Blip pings
  for (const [bx, by] of RADAR_BLIPS) {
    const blipDeg = ((Math.atan2(by, bx) * 180) / Math.PI + 360) % 360;
    const diff = Math.abs((radarAngle % 360) - blipDeg);
    if (diff < 35 || diff > 325) {
      ctx.fillStyle = '#FFFF00';
      ctx.beginPath();
      ctx.arc(rx + bx, ry + by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore();
}
