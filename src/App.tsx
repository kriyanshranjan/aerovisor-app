import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CameraOff,
  Crosshair,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GestureCoachBar, type CoachProgress } from './components/GestureCoachBar';
import { GestureGuideView } from './components/GestureGuideView';
import { LandingScreen } from './components/LandingScreen';
import { SourceScriptView } from './components/SourceScriptView';
import { SuitHudCanvas } from './components/SuitHudCanvas';
import { suitAudio } from './suit/audio';
import { SUIT_MODE_LIST, SUIT_THEMES } from './suit/themes';
import type { SuitMode, SuitTelemetry, TrackingStatus } from './suit/types';

type ActiveTab = 'welcome' | 'hud' | 'guide' | 'source';

const CALLSIGN_STORAGE_KEY = 'aerovisor_pilot_name';

function loadSavedCallsign(): string {
  try {
    return window.localStorage.getItem(CALLSIGN_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('welcome');
  const [cameraActive, setCameraActive] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>('simulation');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [simulatedMode, setSimulatedMode] = useState<SuitMode>('STANDBY');
  const [simulatedBeam, setSimulatedBeam] = useState(false);
  const [stealthOn, setStealthOn] = useState(false);
  const [droneMode, setDroneMode] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [mirrorVideo, setMirrorVideo] = useState(true);
  const [callsign, setCallsign] = useState<string>(loadSavedCallsign);
  const [resetSignal, setResetSignal] = useState(0);
  const [showCoach, setShowCoach] = useState(true);

  const [coachProgress, setCoachProgress] = useState<CoachProgress>({
    shield: false,
    power: false,
    beam: false,
    drone: false,
  });

  const [telemetry, setTelemetry] = useState<SuitTelemetry>({
    mode: 'STANDBY',
    fps: 60,
    score: 0,
    dronesDestroyed: 0,
    handsCount: 1,
    faceLocked: true,
    poseLocked: true,
    opticalBeamActive: false,
  });

  const resolvedCallsign = callsign.trim() || 'PILOT';

  const handleCallsignChange = (value: string) => {
    setCallsign(value);
    try {
      window.localStorage.setItem(CALLSIGN_STORAGE_KEY, value);
    } catch {
      // Ignore storage errors in private browsing modes
    }
  };

  const handleTelemetry = useCallback((next: SuitTelemetry) => {
    setTelemetry(next);
    setCoachProgress((prev) => {
      const shield = prev.shield || next.mode === 'SHIELD';
      const power = prev.power || next.mode === 'POWER';
      const beam = prev.beam || next.opticalBeamActive;
      const drone = prev.drone || next.dronesDestroyed >= 1;
      if (
        shield === prev.shield &&
        power === prev.power &&
        beam === prev.beam &&
        drone === prev.drone
      ) {
        return prev;
      }
      return { shield, power, beam, drone };
    });
  }, []);

  const handleTrackingStatusChange = useCallback(
    (status: TrackingStatus, errorMessage?: string | null) => {
      setTrackingStatus(status);
      if (status === 'error') {
        setCameraError(errorMessage ?? 'Unable to access camera.');
        setCameraActive(false);
      } else if (status === 'live' || status === 'simulation') {
        setCameraError(null);
      }
    },
    []
  );

  const handleSelectMode = (mode: SuitMode) => {
    if (mode === 'STEALTH') {
      setStealthOn(true);
      setSimulatedMode('STANDBY');
    } else {
      setStealthOn(false);
      setSimulatedMode(mode);
    }
  };

  const handleLaunchWithCamera = () => {
    setCameraError(null);
    setActiveTab('hud');
    setCameraActive(true);
  };

  const handleLaunchSimulator = () => {
    setCameraError(null);
    setCameraActive(false);
    setActiveTab('hud');
    suitAudio.speak(
      `AeroVisor online. Welcome, ${resolvedCallsign}. Interactive mode ready.`,
      voiceEnabled
    );
  };

  const handleTopActionClick = () => {
    if (activeTab !== 'hud') {
      handleLaunchWithCamera();
      return;
    }
    setCameraError(null);
    setCameraActive((prev) => !prev);
  };

  const handleToggleStealth = useCallback(() => {
    setStealthOn((prev) => !prev);
  }, []);

  const handleToggleDrones = useCallback(() => {
    setDroneMode((prev) => !prev);
  }, []);

  const handleTestModeFromGuide = (mode: SuitMode, triggerBeam?: boolean) => {
    setCameraActive(false);
    handleSelectMode(mode);
    if (triggerBeam) {
      setSimulatedBeam(true);
      setTimeout(() => setSimulatedBeam(false), 1800);
    }
    setActiveTab('hud');
  };

  // Keyboard shortcuts while inside Live HUD: 1-7 modes, Space for eye beams, S stealth, D drones
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeTab !== 'hud' ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setSimulatedBeam(true);
        return;
      }

      const keyMap: Record<string, SuitMode> = {
        '1': 'STANDBY',
        '2': 'POWER',
        '3': 'SHIELD',
        '4': 'TARGET',
        '5': 'ENERGY_BEAM',
        '6': 'UNIBEAM',
        '7': 'STEALTH',
      };
      if (keyMap[e.key]) {
        handleSelectMode(keyMap[e.key]);
      } else if (e.key.toLowerCase() === 's') {
        setStealthOn((prev) => !prev);
      } else if (e.key.toLowerCase() === 'd') {
        setDroneMode((prev) => !prev);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSimulatedBeam(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeTab]);

  const activeTheme = SUIT_THEMES[telemetry.mode];
  const previewMode: SuitMode =
    stealthOn && simulatedMode === 'STANDBY' ? 'STEALTH' : simulatedMode;

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      {/* Top Bar: strict 3-zone contract */}
      <header className="border-b border-slate-800/90 bg-[#07090E]/95 sticky top-0 z-30 backdrop-blur-xs">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('welcome')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            AeroVisor
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary"
            className="hidden sm:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('welcome')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'welcome'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hud')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'hud'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Live HUD
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'guide'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Gesture Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'source'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              Original Script
            </button>
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleTopActionClick}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'hud' && cameraActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              {activeTab === 'hud' && cameraActive ? (
                <>
                  <CameraOff className="w-3.5 h-3.5" />
                  Stop Camera
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  {activeTab === 'hud' ? 'Enable Camera' : 'Launch Visor'}
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'welcome' && (
          <LandingScreen
            callsign={callsign}
            onCallsignChange={handleCallsignChange}
            selectedMode={previewMode}
            onSelectMode={handleSelectMode}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((prev) => !prev)}
            droneMode={droneMode}
            onToggleDrones={handleToggleDrones}
            onLaunchWithCamera={handleLaunchWithCamera}
            onLaunchSimulator={handleLaunchSimulator}
            onOpenGuide={() => setActiveTab('guide')}
            onOpenSource={() => setActiveTab('source')}
          />
        )}

        {activeTab === 'hud' && (
          <div className="max-w-[1440px] mx-auto px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
            {/* Primary Viewport Stage */}
            <section className="flex-1 min-w-0 w-full space-y-4">
              {cameraError && (
                <div
                  role="alert"
                  className="bg-rose-950/50 border border-rose-800/80 rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-sm text-rose-200"
                >
                  <span>
                    Camera unavailable: {cameraError} Continuing in interactive mouse mode.
                  </span>
                  <button
                    type="button"
                    onClick={() => setCameraError(null)}
                    className="text-xs font-medium text-rose-100 underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <SuitHudCanvas
                cameraActive={cameraActive}
                trackingStatus={trackingStatus}
                onTrackingStatusChange={handleTrackingStatusChange}
                simulatedMode={simulatedMode}
                simulatedBeam={simulatedBeam}
                stealthOn={stealthOn}
                onToggleStealth={handleToggleStealth}
                droneMode={droneMode}
                onToggleDrones={handleToggleDrones}
                voiceEnabled={voiceEnabled}
                sfxEnabled={sfxEnabled}
                mirrorVideo={mirrorVideo}
                callsign={resolvedCallsign}
                resetSignal={resetSignal}
                onTelemetry={handleTelemetry}
                onFallbackToSimulator={() => setCameraActive(false)}
              />

              {/* Clean unboxed telemetry metadata bar below canvas */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-400 px-1">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span className="text-slate-200 font-medium">
                    {trackingStatus === 'live' ? 'Live Webcam' : 'Interactive Mouse Mode'}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{telemetry.fps} FPS</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>Hands: {telemetry.handsCount}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>Face: {telemetry.faceLocked ? 'Locked' : 'Scanning'}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>Pose: {telemetry.poseLocked ? 'Locked' : 'Scanning'}</span>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  {!showCoach && (
                    <button
                      type="button"
                      onClick={() => setShowCoach(true)}
                      className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Show Quick-Start
                    </button>
                  )}
                  <span>Created by Kriyansh Ranjan &amp; AI</span>
                </div>
              </div>

              {/* Interactive Beginner Quick-Start Coach */}
              {showCoach && (
                <GestureCoachBar
                  isLiveCamera={trackingStatus === 'live'}
                  progress={coachProgress}
                  onSelectMode={handleSelectMode}
                  onDismiss={() => setShowCoach(false)}
                />
              )}
            </section>

            {/* Right Tactical Control Console */}
            <aside className="w-full lg:w-[340px] shrink-0 bg-[#0E131D] border border-slate-800 rounded-xl p-5 space-y-5">
              {/* Score & Reset */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">Training Score</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                      {telemetry.score}
                    </span>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {telemetry.dronesDestroyed} drones
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setResetSignal((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              {/* Active Mode Selector */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="font-display text-sm font-semibold text-white">
                    Visor Modes
                  </h2>
                  <span
                    className="text-xs font-mono font-medium"
                    style={{ color: activeTheme.primary }}
                  >
                    {telemetry.mode}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mb-3">
                  {trackingStatus === 'live'
                    ? 'Modes switch automatically as you make hand gestures.'
                    : 'Click any mode below or press keys 1–7 to test.'}
                </p>

                <div className="space-y-1.5">
                  {SUIT_MODE_LIST.map((item) => {
                    const isActive = telemetry.mode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMode(item.id)}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer border ${
                          isActive
                            ? 'bg-slate-800/90 border-slate-600 text-white'
                            : 'bg-transparent border-transparent text-slate-300 hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.primary }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium truncate">
                              {item.label}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {item.gestureHint}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {item.shortcut}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optical Eye Beam Trigger */}
              <div className="pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onPointerDown={() => setSimulatedBeam(true)}
                  onPointerUp={() => setSimulatedBeam(false)}
                  onPointerLeave={() => setSimulatedBeam(false)}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                    telemetry.opticalBeamActive
                      ? 'bg-orange-600 border-orange-400 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <Crosshair className="w-4 h-4" />
                  {telemetry.opticalBeamActive
                    ? 'Optical Beam Firing'
                    : 'Hold to Fire Optical Beam (Space)'}
                </button>
              </div>

              {/* System Toggles */}
              <div className="pt-4 border-t border-slate-800 space-y-2.5">
                <h2 className="font-display text-sm font-semibold text-white mb-2">
                  Visor Systems
                </h2>

                <ToggleRow
                  label="Stealth Edge Vision"
                  active={stealthOn}
                  onToggle={handleToggleStealth}
                />
                <ToggleRow
                  label="Training Drones"
                  active={droneMode}
                  onToggle={handleToggleDrones}
                />
                <ToggleRow
                  label="Voice Assistant"
                  active={voiceEnabled}
                  onToggle={() => {
                    const next = !voiceEnabled;
                    setVoiceEnabled(next);
                    if (next) {
                      suitAudio.speak(
                        `Voice systems online, ${resolvedCallsign}.`,
                        true
                      );
                    }
                  }}
                />
                <ToggleRow
                  label="Sound Effects"
                  active={sfxEnabled}
                  onToggle={() => setSfxEnabled((prev) => !prev)}
                  icon={
                    sfxEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                    )
                  }
                />
                <ToggleRow
                  label="Mirror Webcam"
                  active={mirrorVideo}
                  onToggle={() => setMirrorVideo((prev) => !prev)}
                />
              </div>

              {/* Pilot Callsign */}
              <div className="pt-4 border-t border-slate-800">
                <label
                  htmlFor="pilot-callsign"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Your Visor Name
                </label>
                <input
                  id="pilot-callsign"
                  type="text"
                  maxLength={20}
                  value={callsign}
                  onChange={(e) => handleCallsignChange(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2 text-xs font-mono uppercase bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none rounded-lg text-white placeholder:normal-case placeholder:text-slate-500"
                />
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'guide' && (
          <GestureGuideView onTestMode={handleTestModeFromGuide} />
        )}

        {activeTab === 'source' && <SourceScriptView />}
      </main>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  active: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  active,
  onToggle,
  icon,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={active}
    onClick={onToggle}
    className="w-full flex items-center justify-between gap-3 py-1.5 text-left group cursor-pointer"
  >
    <span className="flex items-center gap-2 text-xs text-slate-300 group-hover:text-white transition-colors">
      {icon}
      {label}
    </span>
    <span
      className={`text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors ${
        active
          ? 'bg-cyan-500/15 text-cyan-300'
          : 'bg-slate-800/80 text-slate-500'
      }`}
    >
      {active ? 'ON' : 'OFF'}
    </span>
  </button>
);
