import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const UPGRADE_ROWS = [
  {
    system: 'Computer Vision',
    python: 'mediapipe.solutions (Hands, FaceMesh, Pose)',
    web: '@mediapipe/tasks-vision WASM + GPU delegate in browser',
  },
  {
    system: 'Stealth Vision',
    python: 'cv2.Canny edge detector + BGR tint',
    web: 'Real-time 60fps Sobel gradient pixel pipeline on Canvas',
  },
  {
    system: 'Voice & Audio',
    python: 'pyttsx3 background thread TTS',
    web: 'Web Speech API announcements + Web Audio API sci-fi SFX',
  },
  {
    system: 'Rendering & FX',
    python: 'OpenCV frame draw + np.roll screen shake',
    web: 'Hardware-accelerated Canvas 2D with radial bloom & plasma arcs',
  },
  {
    system: 'Accessibility',
    python: 'Requires local Python + webcam window',
    web: 'Runs anywhere with instant Simulator Mode + live webcam toggle',
  },
];

export const SourceScriptView: React.FC = () => {
  const [sourceCode, setSourceCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/assets/aistudio/mark50_suit_-_Copy_016849f5.py')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('File unavailable'))))
      .then((text) => {
        if (active) {
          setSourceCode(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSourceCode('# Original mark50_suit.py source file could not be loaded.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async () => {
    if (!sourceCode) return;
    try {
      await navigator.clipboard.writeText(sourceCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in sandboxed contexts
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold text-white tracking-tight text-balance">
          Original Python Script &amp; Browser Port
        </h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Your 178-line Python prototype combined three MediaPipe models, custom gesture math,
          touchless AR air-buttons, Canny edge stealth vision, combat drones, and voice synthesis.
          Here is how each piece maps to this live web app.
        </p>
      </div>

      {/* Porting table */}
      <div className="bg-[#0E131D] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                <th className="py-3 px-5 font-medium">Subsystem</th>
                <th className="py-3 px-5 font-medium">Original Python</th>
                <th className="py-3 px-5 font-medium">Browser Upgrade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {UPGRADE_ROWS.map((row) => (
                <tr key={row.system}>
                  <td className="py-3.5 px-5 font-medium text-white whitespace-nowrap">
                    {row.system}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-400">
                    {row.python}
                  </td>
                  <td className="py-3.5 px-5 text-slate-200">{row.web}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Original Python code */}
      <div className="bg-[#0E131D] border border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800">
          <div className="text-xs font-mono text-slate-400">
            <span className="text-slate-200 font-medium">mark50_suit.py</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
            <span className="tabular-nums">
              {loading ? 'Loading...' : `${sourceCode.split('\n').length} lines`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
        </div>

        <pre className="p-5 overflow-x-auto max-h-[520px] text-xs font-mono leading-relaxed text-slate-300">
          <code>{loading ? 'Loading original Python script...' : sourceCode}</code>
        </pre>
      </div>
    </div>
  );
};
