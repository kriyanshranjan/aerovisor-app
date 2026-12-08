import React, { useRef, useState } from 'react';
import { Camera, MonitorPlay, ShieldCheck } from 'lucide-react';
import { SUIT_THEMES } from '../suit/themes';
import type { SuitMode } from '../suit/types';
import { HeroVisorPreview } from './HeroVisorPreview';

interface LandingScreenProps {
  callsign: string;
  onCallsignChange: (value: string) => void;
  selectedMode: SuitMode;
  onSelectMode: (mode: SuitMode) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  droneMode: boolean;
  onToggleDrones: () => void;
  onLaunchWithCamera: () => void;
  onLaunchSimulator: () => void;
  onOpenGuide: () => void;
  onOpenSource: () => void;
}

const STARTER_MODES: SuitMode[] = [
  'STANDBY',
  'POWER',
  'SHIELD',
  'TARGET',
  'ENERGY_BEAM',
  'STEALTH',
];

const STEPS = [
  {
    index: '01.',
    title: 'Personalize Your Profile',
    body: 'Type your own name and pick a visor color so the HUD greets you and calibrates to your style.',
  },
  {
    index: '02.',
    title: 'Allow Camera Access',
    body: 'Private on-device vision tracks your hands, face visor, and posture right inside your browser with zero uploads.',
  },
  {
    index: '03.',
    title: 'Follow the Live Coach',
    body: 'First time using hand tracking? The built-in HUD coach guides you through your first four moves step by step.',
  },
];

export const LandingScreen: React.FC<LandingScreenProps> = ({
  callsign,
  onCallsignChange,
  selectedMode,
  onSelectMode,
  voiceEnabled,
  onToggleVoice,
  droneMode,
  onToggleDrones,
  onLaunchWithCamera,
  onLaunchSimulator,
  onOpenGuide,
  onOpenSource,
}) => {
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [nameHint, setNameHint] = useState(false);

  const ensureNameOrLaunch = (launcher: () => void) => {
    if (!callsign.trim()) {
      setNameHint(true);
      nameInputRef.current?.focus();
      return;
    }
    setNameHint(false);
    launcher();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ensureNameOrLaunch(onLaunchWithCamera);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-10 space-y-14">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Headline + Guided First-Time Setup */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-mono text-cyan-400">
              AeroVisor · Browser Spatial Gesture &amp; AR Platform
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight leading-[1.08] text-balance">
              Control a Live AR Visor With Your Hands
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Step into a real-time heads-up display powered by webcam hand, face, and posture
              tracking. Built to open instantly on any computer—no downloads or setup required.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-[#0E131D] border border-slate-800 rounded-xl p-6 space-y-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="welcome-pilot-name"
                  className="text-sm font-medium text-white"
                >
                  1. Enter your name
                </label>
                <span className="text-xs text-slate-400">
                  Shown on your live visor
                </span>
              </div>
              <input
                ref={nameInputRef}
                id="welcome-pilot-name"
                type="text"
                maxLength={20}
                autoComplete="given-name"
                value={callsign}
                onChange={(e) => {
                  onCallsignChange(e.target.value);
                  if (nameHint && e.target.value.trim()) {
                    setNameHint(false);
                  }
                }}
                placeholder="Type your name (e.g. Alex, Priya, Sam)"
                className={`w-full px-3.5 py-2.5 text-sm font-mono bg-slate-950 border focus:outline-none rounded-lg text-white placeholder:font-sans placeholder:text-slate-500 transition-colors ${
                  nameHint
                    ? 'border-amber-400 focus:border-amber-400'
                    : 'border-slate-700 focus:border-cyan-400'
                }`}
              />
              {nameHint && (
                <p className="mt-1.5 text-xs text-amber-300">
                  Enter your name first so AeroVisor can personalize your helmet HUD and voice greeting.
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-medium text-white mb-2">
                2. Choose your visor color
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STARTER_MODES.map((modeId) => {
                  const theme = SUIT_THEMES[modeId];
                  const active = selectedMode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() => onSelectMode(modeId)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-slate-800 border-slate-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: theme.primary }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{theme.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-white mb-2">
                3. Starting options
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={voiceEnabled}
                  onClick={onToggleVoice}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700 text-xs transition-colors cursor-pointer"
                >
                  <span className="text-slate-300 font-medium">Voice Assistant</span>
                  <span
                    className={`font-mono font-medium ${
                      voiceEnabled ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    {voiceEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={droneMode}
                  onClick={onToggleDrones}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700 text-xs transition-colors cursor-pointer"
                >
                  <span className="text-slate-300 font-medium">Training Drones</span>
                  <span
                    className={`font-mono font-medium ${
                      droneMode ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    {droneMode ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Next step: your browser will ask for camera permission. All tracking runs
                locally on your device—no camera feed is ever stored or sent anywhere.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Allow Camera &amp; Start
              </button>

              <button
                type="button"
                onClick={() => ensureNameOrLaunch(onLaunchSimulator)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MonitorPlay className="w-4 h-4" />
                Try With Mouse Instead
              </button>
            </div>
          </form>
        </div>

        {/* Right: Live Reactive Holographic Visor Preview */}
        <div className="lg:col-span-6 flex">
          <HeroVisorPreview callsign={callsign} selectedMode={selectedMode} />
        </div>
      </section>

      {/* 3-Step Guide */}
      <section className="pt-10 border-t border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map((step) => (
            <div key={step.index} className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-white">
                <span className="font-mono text-cyan-400 mr-2">{step.index}</span>
                {step.title}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Creator Credits & Footer */}
      <footer className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm">
        <div className="space-y-1">
          <p className="text-slate-200 font-medium">
            Created by <span className="font-display font-semibold text-white">Kriyansh Ranjan</span> &amp; Co-built with AI
          </p>
          <p className="text-xs text-slate-400">
            Started at age 13 as a Python OpenCV &amp; MediaPipe prototype and evolved into an open browser AR spatial interface.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-medium text-slate-400">
          <button
            type="button"
            onClick={onOpenGuide}
            className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Gesture Guide
          </button>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <button
            type="button"
            onClick={onOpenSource}
            className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Original Python Script
          </button>
        </div>
      </footer>
    </div>
  );
};
