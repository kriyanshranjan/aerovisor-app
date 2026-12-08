import React from 'react';
import { SUIT_THEMES } from '../suit/themes';
import type { SuitMode } from '../suit/types';

interface GestureGuideViewProps {
  onTestMode: (mode: SuitMode, triggerBeam?: boolean) => void;
}

interface GestureItem {
  title: string;
  trigger: string;
  landmarks: string;
  effect: string;
  accent: string;
  mode: SuitMode;
  triggerBeam?: boolean;
}

const GESTURE_ITEMS: GestureItem[] = [
  {
    title: 'Maximum Thrust Overdrive',
    trigger: 'Closed Fist',
    landmarks: 'All 4 fingertips curled below PIP joints',
    effect: 'Engages red-orange power core, inverted palm thruster triangle, and camera shake.',
    accent: SUIT_THEMES.POWER.primary,
    mode: 'POWER',
  },
  {
    title: 'Nano-Shield Matrix',
    trigger: 'Open Palm (4-5 Fingers)',
    landmarks: '4+ extended digits around palm center (landmark 9)',
    effect: 'Deploys rotating hexagonal energy barrier with neural lines locked to all 5 fingertips.',
    accent: SUIT_THEMES.SHIELD.primary,
    mode: 'SHIELD',
  },
  {
    title: 'Multi-Target Lock',
    trigger: 'Peace Sign (Index + Middle)',
    landmarks: 'Landmarks 8 & 12 raised while 16 & 20 stay folded',
    effect: 'Activates green tactical HUD with precision crosshair reticles on both raised fingertips.',
    accent: SUIT_THEMES.TARGET.primary,
    mode: 'TARGET',
  },
  {
    title: 'Arc Energy Conduit',
    trigger: 'Thumb-Index Pinch + Middle Up',
    landmarks: 'Distance(4, 8) < 38px with middle finger extended',
    effect: 'Generates crackling magenta plasma arc bridging thumb and index finger.',
    accent: SUIT_THEMES.ENERGY_BEAM.primary,
    mode: 'ENERGY_BEAM',
  },
  {
    title: 'Chest Unibeam Overload',
    trigger: 'Bring Both Palms Together',
    landmarks: 'Two hands detected with palm distance < 175px',
    effect: 'Links both palms with a pulsing solar plasma orb and overcharges the chest arc reactor.',
    accent: SUIT_THEMES.UNIBEAM.primary,
    mode: 'UNIBEAM',
  },
  {
    title: 'Optical Eye Beams',
    trigger: 'Open Mouth Wide',
    landmarks: 'FaceMesh upper/lower lip gap (landmarks 13 & 14) > 18px',
    effect: 'Fires twin crimson energy beams from both irises toward your pointing fingertip, destroying drones on impact.',
    accent: '#FF3C00',
    mode: 'STANDBY',
    triggerBeam: true,
  },
  {
    title: 'Night-Ops Stealth Vision',
    trigger: 'Touch STEALTH Air-Button',
    landmarks: 'Index fingertip (landmark 8) intersects top-right AR button',
    effect: 'Switches live video to real-time Sobel edge-detection contour vision in ultraviolet.',
    accent: SUIT_THEMES.STEALTH.primary,
    mode: 'STEALTH',
  },
  {
    title: 'Combat Drone Takedown',
    trigger: 'Smash Drones With Palm or Beam',
    landmarks: 'Palm center within 65px of active drone coordinates',
    effect: 'Detonates moving combat drones with spark bursts, screen shake, audio ping, and +100 score.',
    accent: SUIT_THEMES.STANDBY.primary,
    mode: 'STANDBY',
  },
];

export const GestureGuideView: React.FC<GestureGuideViewProps> = ({ onTestMode }) => {
  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold text-white tracking-tight text-balance">
          Mark L Gesture &amp; Sensor Controls
        </h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Every gesture from your original Python script runs live in the browser via MediaPipe
          Hand, Face, and Pose models. You can also test any mode directly in the interactive
          simulator.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GESTURE_ITEMS.map((item) => (
          <div
            key={item.title}
            className="bg-[#0E131D] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  {item.title}
                </h2>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.accent }}
                  aria-hidden="true"
                />
              </div>

              <div className="mt-2 text-xs text-slate-400 font-mono">
                <span>Trigger: {item.trigger}</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                <span>{item.landmarks}</span>
              </div>

              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                {item.effect}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-500">
                Mode: {item.triggerBeam ? 'OPTICAL_BEAM' : item.mode}
              </span>
              <button
                type="button"
                onClick={() => onTestMode(item.mode, item.triggerBeam)}
                className="px-3.5 py-1.5 text-xs font-medium text-cyan-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Test in HUD
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
