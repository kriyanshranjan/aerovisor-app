import React from 'react';
import { CheckCircle2, Circle, X } from 'lucide-react';
import type { SuitMode } from '../suit/types';

export interface CoachProgress {
  shield: boolean;
  power: boolean;
  beam: boolean;
  drone: boolean;
}

interface GestureCoachBarProps {
  isLiveCamera: boolean;
  progress: CoachProgress;
  onSelectMode: (mode: SuitMode) => void;
  onDismiss: () => void;
}

export const GestureCoachBar: React.FC<GestureCoachBarProps> = ({
  isLiveCamera,
  progress,
  onSelectMode,
  onDismiss,
}) => {
  const items = [
    {
      id: 'shield',
      done: progress.shield,
      title: 'Deploy Shield',
      hint: isLiveCamera ? 'Show open palm (4–5 fingers)' : 'Press key 3 or click Nano-Shield',
      actionMode: 'SHIELD' as SuitMode,
    },
    {
      id: 'power',
      done: progress.power,
      title: 'Power Overdrive',
      hint: isLiveCamera ? 'Make a closed fist' : 'Press key 2 or click Power Overdrive',
      actionMode: 'POWER' as SuitMode,
    },
    {
      id: 'beam',
      done: progress.beam,
      title: 'Fire Eye Beams',
      hint: isLiveCamera ? 'Open your mouth wide' : 'Click & hold canvas or hold Space',
      actionMode: null,
    },
    {
      id: 'drone',
      done: progress.drone,
      title: 'Clear a Drone',
      hint: isLiveCamera ? 'Move your hand onto a red drone' : 'Move cursor onto a red drone',
      actionMode: null,
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  const allDone = completedCount === items.length;

  return (
    <div className="bg-[#0E131D] border border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-white">
            {allDone
              ? 'Quick-Start Complete — You Know the Core Controls'
              : 'Quick-Start Guide: Try Your First 4 Moves'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {allDone
              ? 'Next, try Peace Sign (Multi-Target), Thumb-Index Pinch (Arc Conduit), Stealth Vision, or bringing both palms together for Unibeam.'
              : `${completedCount} of 4 completed · Each move checks off automatically as you try it.`}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide quick-start guide"
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {items.map((item) => {
          const content = (
            <div className="flex items-start gap-2.5">
              {item.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div
                  className={`text-xs font-medium ${
                    item.done ? 'text-emerald-300 line-through' : 'text-white'
                  }`}
                >
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                  {item.hint}
                </div>
              </div>
            </div>
          );

          if (item.actionMode && !isLiveCamera) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.actionMode)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  item.done
                    ? 'bg-emerald-950/20 border-emerald-800/60'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                }`}
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={item.id}
              className={`px-3 py-2.5 rounded-lg border ${
                item.done
                  ? 'bg-emerald-950/20 border-emerald-800/60'
                  : 'bg-slate-950/60 border-slate-800'
              }`}
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
};
