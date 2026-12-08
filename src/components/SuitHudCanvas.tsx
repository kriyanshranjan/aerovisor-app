import React, { useEffect, useRef, useState } from 'react';
import { suitAudio } from '../suit/audio';
import { resolveSuitMode } from '../suit/gestures';
import {
  drawSimulationBackdrop,
  renderHudOverlay,
  type AirButtonRect,
} from '../suit/hudRenderer';
import { buildSimulatedTrackingFrame } from '../suit/simulator';
import { StealthEdgeRenderer } from '../suit/stealthFilter';
import { SUIT_THEMES } from '../suit/themes';
import type {
  Drone,
  Particle,
  Point2D,
  SuitMode,
  SuitTelemetry,
  TrackingStatus,
} from '../suit/types';
import { MarkLVisionTracker } from '../suit/visionTracker';

const CANVAS_W = 960;
const CANVAS_H = 540;

interface SuitHudCanvasProps {
  cameraActive: boolean;
  trackingStatus: TrackingStatus;
  onTrackingStatusChange: (status: TrackingStatus, errorMessage?: string | null) => void;
  simulatedMode: SuitMode;
  simulatedBeam: boolean;
  stealthOn: boolean;
  onToggleStealth: () => void;
  droneMode: boolean;
  onToggleDrones: () => void;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  mirrorVideo: boolean;
  callsign: string;
  resetSignal: number;
  onTelemetry: (telemetry: SuitTelemetry) => void;
  onFallbackToSimulator?: () => void;
}

function createInitialDrones(): Drone[] {
  return [
    { id: 1, x: 180, y: 140, vx: 3.1, vy: 2.1, radius: 18, pulseOffset: 0 },
    { id: 2, x: 750, y: 180, vx: -3.2, vy: 2.2, radius: 18, pulseOffset: 2.1 },
    { id: 3, x: 480, y: 110, vx: 3.8, vy: -2.0, radius: 18, pulseOffset: 4.2 },
  ];
}

export const SuitHudCanvas: React.FC<SuitHudCanvasProps> = ({
  cameraActive,
  trackingStatus,
  onTrackingStatusChange,
  simulatedMode,
  simulatedBeam,
  stealthOn,
  onToggleStealth,
  droneMode,
  onToggleDrones,
  voiceEnabled,
  sfxEnabled,
  mirrorVideo,
  callsign,
  resetSignal,
  onTelemetry,
  onFallbackToSimulator,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackerRef = useRef<MarkLVisionTracker | null>(null);
  const stealthFilterRef = useRef<StealthEdgeRenderer | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [hoveredBtn, setHoveredBtn] = useState<'stealth' | 'drones' | null>(null);

  // Mutable animation loop state kept in refs to maintain steady 60fps without React re-renders
  const propsRef = useRef({
    cameraActive,
    simulatedMode,
    simulatedBeam,
    stealthOn,
    droneMode,
    voiceEnabled,
    sfxEnabled,
    mirrorVideo,
    callsign,
    onToggleStealth,
    onToggleDrones,
    onTelemetry,
  });

  useEffect(() => {
    propsRef.current = {
      cameraActive,
      simulatedMode,
      simulatedBeam,
      stealthOn,
      droneMode,
      voiceEnabled,
      sfxEnabled,
      mirrorVideo,
      callsign,
      onToggleStealth,
      onToggleDrones,
      onTelemetry,
    };
  }, [
    cameraActive,
    simulatedMode,
    simulatedBeam,
    stealthOn,
    droneMode,
    voiceEnabled,
    sfxEnabled,
    mirrorVideo,
    callsign,
    onToggleStealth,
    onToggleDrones,
    onTelemetry,
  ]);

  const simStateRef = useRef({
    pointer: null as Point2D | null,
    pointerDown: false,
    hoveredButtonId: null as 'stealth' | 'drones' | null,
    drones: createInitialDrones(),
    particles: [] as Particle[],
    scanY: 0,
    scanDir: 1,
    radarAngle: 0,
    ringAngle: 0,
    lastMode: 'STANDBY' as SuitMode,
    shake: 0,
    score: 0,
    lastBtnTriggerMs: 0,
    prevFrameMs: performance.now(),
    smoothFps: 60,
    lastTelemetryEmitMs: 0,
  });

  // Reset score and drones when resetSignal increments
  useEffect(() => {
    if (resetSignal === 0) return;
    simStateRef.current.score = 0;
    simStateRef.current.drones = createInitialDrones();
    simStateRef.current.particles = [];
    simStateRef.current.shake = 0;
  }, [resetSignal]);

  // Manage live webcam stream + MediaPipe initialization lifecycle
  useEffect(() => {
    let cancelled = false;

    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    if (!cameraActive) {
      stopStream();
      onTrackingStatusChange('simulation', null);
      return;
    }

    const startCameraAndVision = async () => {
      try {
        onTrackingStatusChange('requesting_camera', null);
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera access is not supported in this browser.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: CANVAS_W },
            height: { ideal: CANVAS_H },
            facingMode: 'user',
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        onTrackingStatusChange('loading_models', null);
        if (!trackerRef.current) {
          trackerRef.current = new MarkLVisionTracker();
        }
        await trackerRef.current.initialize();

        if (!cancelled) {
          onTrackingStatusChange('live', null);
          suitAudio.speak(
            `AeroVisor online. Welcome, ${propsRef.current.callsign}. All systems integrated.`,
            propsRef.current.voiceEnabled
          );
        }
      } catch (err) {
        stopStream();
        if (!cancelled) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Unable to initialize camera or MediaPipe models.';
          onTrackingStatusChange('error', msg);
        }
      }
    };

    startCameraAndVision();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraActive, onTrackingStatusChange]);

  // Clean up MediaPipe WASM workers on unmount
  useEffect(() => {
    return () => {
      trackerRef.current?.dispose();
    };
  }, []);

  // Main 60fps HUD animation and tracking loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!stealthFilterRef.current) {
      stealthFilterRef.current = new StealthEdgeRenderer();
    }

    let rafId = 0;

    const addSparks = (x: number, y: number, color: string, count = 14) => {
      const list = simStateRef.current.particles;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 8;
        list.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 16 + Math.random() * 6,
          maxLife: 22,
          color,
          size: 2 + Math.random() * 2,
        });
      }
      if (list.length > 260) {
        list.splice(0, list.length - 260);
      }
    };

    const tick = (nowMs: number) => {
      const state = simStateRef.current;
      const p = propsRef.current;
      const dt = Math.max(0.001, (nowMs - state.prevFrameMs) / 1000);
      state.prevFrameMs = nowMs;
      state.smoothFps = state.smoothFps * 0.9 + (1 / dt) * 0.1;
      const timeSec = nowMs / 1000;

      const video = videoRef.current;
      const isLiveVideo =
        p.cameraActive &&
        video !== null &&
        video.readyState >= 2 &&
        video.videoWidth > 0;

      // Resolve tracking frame (live MediaPipe or interactive simulator)
      const activeSimMode: SuitMode =
        p.stealthOn && p.simulatedMode === 'STANDBY'
          ? 'STEALTH'
          : p.simulatedMode;

      const frame = isLiveVideo && trackerRef.current
        ? trackerRef.current.detect(video, CANVAS_W, CANVAS_H, p.mirrorVideo)
        : buildSimulatedTrackingFrame(
            CANVAS_W,
            CANVAS_H,
            timeSec,
            state.pointer,
            activeSimMode,
            p.simulatedBeam || state.pointerDown
          );

      const mode: SuitMode = isLiveVideo
        ? resolveSuitMode(frame.hands, p.stealthOn, CANVAS_W)
        : activeSimMode;

      const theme = SUIT_THEMES[mode];

      // Mode change announcements & screen shake
      if (mode !== state.lastMode) {
        if (theme.voiceLine) {
          suitAudio.speak(theme.voiceLine, p.voiceEnabled);
        }
        suitAudio.playModeShift(mode, p.sfxEnabled);
        if (mode === 'POWER' || mode === 'UNIBEAM') {
          state.shake = 8;
        }
        state.lastMode = mode;
      }

      // Draw video feed or simulation backdrop
      if (isLiveVideo && video) {
        if (p.stealthOn && stealthFilterRef.current) {
          stealthFilterRef.current.renderVideoToStealth(
            video,
            ctx,
            CANVAS_W,
            CANVAS_H,
            p.mirrorVideo
          );
        } else {
          ctx.save();
          if (p.mirrorVideo) {
            ctx.translate(CANVAS_W, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(video, 0, 0, CANVAS_W, CANVAS_H);
          ctx.restore();
        }
      } else {
        drawSimulationBackdrop(ctx, CANVAS_W, CANVAS_H, frame, mode, p.stealthOn);
      }

      // Optical eye beam sparks & audio
      const fingerTips = frame.hands.map((h) => h.indexTip);
      const beamTarget = fingerTips[0] ?? { x: CANVAS_W * 0.5, y: CANVAS_H };
      if (frame.face?.mouthOpen) {
        addSparks(beamTarget.x, beamTarget.y, '#FF7800', 3);
        suitAudio.playOpticalBeamPulse(p.sfxEnabled);
      }

      // Air-button definitions & fingertip hit detection
      const airButtons: AirButtonRect[] = [
        {
          id: 'stealth',
          x: CANVAS_W - 176,
          y: 82,
          w: 150,
          h: 34,
          label: `STEALTH: ${p.stealthOn ? 'ON' : 'OFF'}`,
          active: p.stealthOn,
        },
        {
          id: 'drones',
          x: CANVAS_W - 176,
          y: 124,
          w: 150,
          h: 34,
          label: `DRONES: ${p.droneMode ? 'ON' : 'OFF'}`,
          active: p.droneMode,
        },
      ];

      // In live camera mode, check index fingertip hover over air-buttons
      if (isLiveVideo) {
        let hitBtn: 'stealth' | 'drones' | null = null;
        for (const btn of airButtons) {
          for (const tip of fingerTips) {
            if (
              tip.x > btn.x &&
              tip.x < btn.x + btn.w &&
              tip.y > btn.y &&
              tip.y < btn.y + btn.h
            ) {
              hitBtn = btn.id;
              if (nowMs - state.lastBtnTriggerMs > 850) {
                state.lastBtnTriggerMs = nowMs;
                addSparks(tip.x, tip.y, theme.primary, 16);
                suitAudio.playAirButton(p.sfxEnabled);
                if (btn.id === 'stealth') {
                  p.onToggleStealth();
                  suitAudio.speak('Stealth vision toggled', p.voiceEnabled);
                } else {
                  p.onToggleDrones();
                  suitAudio.speak('Combat drones toggled', p.voiceEnabled);
                }
              }
            }
          }
        }
        state.hoveredButtonId = hitBtn;
      }

      // Update combat drones & collisions
      if (p.droneMode) {
        const dtScale = Math.min(2, dt * 60);
        for (const d of state.drones) {
          d.x += d.vx * dtScale;
          d.y += d.vy * dtScale;
          if (d.x < 60 || d.x > CANVAS_W - 60) d.vx *= -1;
          if (d.y < 85 || d.y > CANVAS_H - 120) d.vy *= -1;
          d.x = Math.max(60, Math.min(CANVAS_W - 60, d.x));
          d.y = Math.max(85, Math.min(CANVAS_H - 120, d.y));

          let destroyed = false;
          for (const hand of frame.hands) {
            const dist = Math.hypot(hand.palmCenter.x - d.x, hand.palmCenter.y - d.y);
            if (dist < 65) {
              destroyed = true;
              break;
            }
          }

          if (!destroyed && frame.face?.mouthOpen) {
            const beamDist = Math.hypot(beamTarget.x - d.x, beamTarget.y - d.y);
            if (beamDist < 42) {
              destroyed = true;
            }
          }

          if (destroyed) {
            addSparks(d.x, d.y, '#00DCFF', 24);
            addSparks(d.x, d.y, '#FFAA00', 10);
            suitAudio.playDroneDestroy(p.sfxEnabled);
            state.score += 100;
            state.shake = 6;
            d.x = 100 + Math.random() * (CANVAS_W - 200);
            d.y = 95 + Math.random() * 60;
            d.vx = (Math.random() > 0.5 ? 1 : -1) * (2.8 + Math.random() * 1.6);
            d.vy = 1.8 + Math.random() * 1.4;
          }
        }
      }

      // Update spark particles
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.life -= 1;
        if (pt.life <= 0) {
          state.particles.splice(i, 1);
        }
      }

      // Render complete Mark L HUD
      renderHudOverlay({
        ctx,
        width: CANVAS_W,
        height: CANVAS_H,
        timeSec,
        mode,
        callsign: p.callsign,
        stealthOn: p.stealthOn,
        droneMode: p.droneMode,
        isSimulation: !isLiveVideo,
        frame,
        drones: state.drones,
        particles: state.particles,
        scanY: state.scanY,
        radarAngle: state.radarAngle,
        ringAngle: state.ringAngle,
        fps: Math.round(state.smoothFps),
        dronesDestroyed: Math.floor(state.score / 100),
        shake: state.shake,
        airButtons,
        hoveredButtonId: state.hoveredButtonId,
      });

      // Advance sweep & ring angles
      state.scanY += 5.5 * state.scanDir;
      if (state.scanY >= CANVAS_H || state.scanY <= 0) {
        state.scanDir *= -1;
        state.scanY = Math.max(0, Math.min(CANVAS_H, state.scanY));
      }
      state.radarAngle = (state.radarAngle + 4.5) % 360;
      state.ringAngle = (state.ringAngle + 3.8) % 360;
      if (state.shake > 0) state.shake -= 1;

      // Throttle telemetry callbacks to ~10Hz so React UI stays silky smooth
      if (nowMs - state.lastTelemetryEmitMs > 100) {
        state.lastTelemetryEmitMs = nowMs;
        p.onTelemetry({
          mode,
          fps: Math.round(state.smoothFps),
          score: state.score,
          dronesDestroyed: Math.floor(state.score / 100),
          handsCount: frame.hands.length,
          faceLocked: frame.face !== null,
          poseLocked: frame.pose !== null,
          opticalBeamActive: Boolean(frame.face?.mouthOpen),
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toCanvasCoords = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const hitTestAirButton = (pt: Point2D): 'stealth' | 'drones' | null => {
    if (pt.x >= CANVAS_W - 176 && pt.x <= CANVAS_W - 26) {
      if (pt.y >= 82 && pt.y <= 116) return 'stealth';
      if (pt.y >= 124 && pt.y <= 158) return 'drones';
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    simStateRef.current.pointer = pt;
    const hit = hitTestAirButton(pt);
    simStateRef.current.hoveredButtonId = hit;
    if (hit !== hoveredBtn) {
      setHoveredBtn(hit);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e);
    simStateRef.current.pointer = pt;
    const hit = hitTestAirButton(pt);

    if (hit) {
      const p = propsRef.current;
      suitAudio.playAirButton(p.sfxEnabled);
      const theme = SUIT_THEMES[simStateRef.current.lastMode];
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 7;
        simStateRef.current.particles.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 16,
          maxLife: 16,
          color: theme.primary,
          size: 2.5,
        });
      }
      if (hit === 'stealth') {
        p.onToggleStealth();
        suitAudio.speak('Stealth vision toggled', p.voiceEnabled);
      } else {
        p.onToggleDrones();
        suitAudio.speak('Combat drones toggled', p.voiceEnabled);
      }
      return;
    }

    simStateRef.current.pointerDown = true;
  };

  const handlePointerUpOrLeave = () => {
    simStateRef.current.pointerDown = false;
  };

  return (
    <div className="relative w-full aspect-video bg-[#05070C] border border-slate-800 rounded-xl overflow-hidden select-none">
      {/* Hidden source video element fed into MediaPipe & canvas */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="hidden"
        width={CANVAS_W}
        height={CANVAS_H}
      />

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUpOrLeave}
        onPointerLeave={handlePointerUpOrLeave}
        className={`w-full h-full block touch-none ${
          hoveredBtn ? 'cursor-pointer' : 'cursor-crosshair'
        }`}
      />

      {/* Loading overlay while initializing camera or MediaPipe WASM models */}
      {(trackingStatus === 'requesting_camera' ||
        trackingStatus === 'loading_models') && (
        <div className="absolute inset-0 bg-[#07090E]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-center px-6">
          <div className="w-10 h-10 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
          <p className="font-display text-lg font-semibold text-white">
            {trackingStatus === 'requesting_camera'
              ? 'Requesting Camera Access'
              : 'Loading MediaPipe Vision Models'}
          </p>
          <p className="text-sm text-slate-400 max-w-md">
            {trackingStatus === 'requesting_camera'
              ? 'Click Allow in your browser permission prompt to activate live hand, face, and pose tracking.'
              : 'Initializing Hand, Face, and Pose tracking models locally in your browser.'}
          </p>
          {onFallbackToSimulator && (
            <button
              type="button"
              onClick={onFallbackToSimulator}
              className="mt-2 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              Use Simulator Instead
            </button>
          )}
        </div>
      )}
    </div>
  );
};
