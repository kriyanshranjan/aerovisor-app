import React, { useEffect, useRef } from 'react';
import { SUIT_THEMES } from '../suit/themes';
import type { SuitMode } from '../suit/types';

interface HeroVisorPreviewProps {
  callsign: string;
  selectedMode: SuitMode;
}

const DEG = Math.PI / 180;

export const HeroVisorPreview: React.FC<HeroVisorPreviewProps> = ({
  callsign,
  selectedMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ callsign, selectedMode });

  useEffect(() => {
    propsRef.current = { callsign, selectedMode };
  }, [callsign, selectedMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 640;
    const H = 520;
    let rafId = 0;
    let scanY = 0;
    let scanDir = 1;
    let ringAng = 0;
    let radarAng = 0;

    const render = (nowMs: number) => {
      const t = nowMs / 1000;
      const { callsign: name, selectedMode: mode } = propsRef.current;
      const theme = SUIT_THEMES[mode];
      const c1 = theme.primary;
      const c2 = theme.secondary;
      const hasName = name.trim().length > 0;
      const displayCallsign = hasName ? name.trim().toUpperCase() : 'YOUR NAME';

      // Deep space gradient backdrop
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 24, W * 0.5, H * 0.5, W * 0.65);
      bg.addColorStop(0, '#101B2D');
      bg.addColorStop(0.55, '#090E18');
      bg.addColorStop(1, '#05070C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle color wash
      ctx.fillStyle = theme.tintRgba;
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.save();
      ctx.strokeStyle = c2;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.restore();

      const cx = W * 0.5;
      const headY = H * 0.35 + Math.sin(t * 1.8) * 3;
      const chestY = H * 0.72 + Math.sin(t * 1.8) * 3;

      // Subtle armor shoulder contours
      ctx.save();
      ctx.strokeStyle = `${c2}66`;
      ctx.fillStyle = 'rgba(10, 16, 28, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 175, H);
      ctx.lineTo(cx - 140, chestY - 34);
      ctx.lineTo(cx - 56, chestY - 58);
      ctx.lineTo(cx + 56, chestY - 58);
      ctx.lineTo(cx + 140, chestY - 34);
      ctx.lineTo(cx + 175, H);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Helmet visor polygonal outline
      ctx.save();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      const rx = 68;
      const ry = 88;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
        const taper = Math.sin(a) > 0 ? 1 - Math.sin(a) * 0.2 : 1;
        const px = cx + Math.cos(a) * rx * taper;
        const py = headY + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Inner visor faceplate geometry
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `${c2}AA`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 54, headY - 22);
      ctx.lineTo(cx - 14, headY - 12);
      ctx.lineTo(cx + 14, headY - 12);
      ctx.lineTo(cx + 54, headY - 22);
      ctx.moveTo(cx - 38, headY + 46);
      ctx.lineTo(cx, headY + 56);
      ctx.lineTo(cx + 38, headY + 46);
      ctx.stroke();

      // Rotating iris targeting rings
      for (const ex of [cx - 28, cx + 28]) {
        const ey = headY - 10;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 20, ringAng * 2 * DEG, (ringAng * 2 + 110) * DEG);
        ctx.stroke();

        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live pilot ID label above visor
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = c1;
      ctx.textAlign = 'center';
      ctx.fillText(
        hasName
          ? `ID: ${displayCallsign} // BIO-SYNC 99.8%`
          : 'ENTER YOUR NAME TO CALIBRATE',
        cx,
        headY - ry - 18
      );
      ctx.restore();

      // Spinning Chest Arc Reactor
      ctx.save();
      ctx.shadowColor = c1;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, chestY, 44, 0, Math.PI * 2);
      ctx.stroke();

      for (let a = 0; a < 360; a += 60) {
        ctx.strokeStyle = c2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, chestY, 31, (a + ringAng * 2) * DEG, (a + ringAng * 2 + 32) * DEG);
        ctx.stroke();
      }

      for (let a = 0; a < 360; a += 90) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, chestY, 54, (a - ringAng * 1.4) * DEG, (a - ringAng * 1.4 + 42) * DEG);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, chestY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Floating holographic repulsor rings left & right
      const leftHand = { x: cx - 185, y: chestY - 20 + Math.cos(t * 2) * 8 };
      const rightHand = { x: cx + 185, y: chestY - 20 - Math.cos(t * 2) * 8 };
      for (const h of [leftHand, rightHand]) {
        ctx.save();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 1.8;
        for (let a = 0; a < 360; a += 45) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, 38, (a + ringAng) * DEG, (a + ringAng + 24) * DEG);
          ctx.stroke();
        }
        ctx.strokeStyle = c2;
        ctx.lineWidth = 2.4;
        for (let a = 0; a < 360; a += 90) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, 24, (a - ringAng * 1.6) * DEG, (a - ringAng * 1.6 + 48) * DEG);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sweeping horizontal scanline
      const scanGrad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
      scanGrad.addColorStop(0, 'rgba(0,0,0,0)');
      scanGrad.addColorStop(0.5, `${c1}44`);
      scanGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 14, W, 28);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(W, scanY);
      ctx.stroke();

      // Corner brackets
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2;
      const corners: ReadonlyArray<[number, number, number, number]> = [
        [18, 28, 18, 28],
        [W - 18, -28, 18, 28],
        [18, 28, H - 18, -28],
        [W - 18, -28, H - 18, -28],
      ];
      for (const [x, dx, y, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy);
        ctx.stroke();
      }

      // Top-left live tag & bottom mode card
      ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.fillStyle = c1;
      ctx.textAlign = 'left';
      ctx.fillText(`AEROVISOR // ${displayCallsign}`, 28, 38);

      ctx.fillStyle = 'rgba(7, 9, 14, 0.72)';
      ctx.fillRect(28, H - 66, 268, 42);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(28, H - 66, 268, 42);

      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`THEME: ${theme.label.toUpperCase()}`, 40, H - 46);
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = c1;
      ctx.fillText(theme.subtitle, 40, H - 31);

      // Mini corner radar
      const radarX = W - 62;
      const radarY = H - 62;
      const rr = 38;
      ctx.fillStyle = 'rgba(15, 25, 35, 0.75)';
      ctx.beginPath();
      ctx.arc(radarX, radarY, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(radarX, radarY, rr, 0, Math.PI * 2);
      ctx.arc(radarX, radarY, rr * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      const sw = radarAng * DEG;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(radarX, radarY);
      ctx.lineTo(radarX + rr * Math.cos(sw), radarY + rr * Math.sin(sw));
      ctx.stroke();

      scanY += 3.2 * scanDir;
      if (scanY >= H || scanY <= 0) scanDir *= -1;
      ringAng = (ringAng + 2.6) % 360;
      radarAng = (radarAng + 3.4) % 360;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="w-full h-full min-h-[380px] bg-[#05070C] border border-slate-800 rounded-xl overflow-hidden flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={640}
        height={520}
        className="w-full h-full object-cover block"
      />
    </div>
  );
};
