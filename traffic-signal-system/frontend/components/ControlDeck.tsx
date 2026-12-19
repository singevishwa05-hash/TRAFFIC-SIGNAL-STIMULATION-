import { Play, Pause, StepForward, RotateCcw, ShieldAlert } from 'lucide-react';
import type { SimulationConfig, SimulationState } from '../types/simulation';

interface ControlDeckProps {
  state: SimulationState;
  onStart: () => void;
  onPause: () => void;
  onStep: () => void;
  onReset: () => void;
  onConflictTest: () => void;
  onUpdateConfig: (partial: Partial<SimulationConfig>) => void;
}

const SPEEDS: Array<0.5 | 1 | 2> = [0.5, 1, 2];

export function ControlDeck({
  state,
  onStart,
  onPause,
  onStep,
  onReset,
  onConflictTest,
  onUpdateConfig,
}: ControlDeckProps) {
  const { running, config, tick, cycleCount, conflictAttemptsBlocked, safetyInvariantOk } = state;

  return (
    <section
      aria-label="Simulation Controls"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        {/* Transport Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {running ? (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Start Simulation
            </button>
          )}

          <button
            type="button"
            onClick={onStep}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StepForward className="w-4 h-4" />
            Step Tick
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>

          <button
            type="button"
            onClick={onConflictTest}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-amber-700" />
            Test Conflict Lock
          </button>

          <div
            role="group"
            aria-label="Execution Speed"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 ml-0 sm:ml-1"
          >
            {SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onUpdateConfig({ speedMultiplier: speed })}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.speedMultiplier === speed
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        {/* Timing Parameter Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 xl:gap-6 flex-1 max-w-xl">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Phase Green</span>
              <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                {config.greenSeconds}s
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              step={1}
              value={config.greenSeconds}
              onChange={(e) => onUpdateConfig({ greenSeconds: Number(e.target.value) })}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Yellow Caution</span>
              <span className="font-mono tabular-nums text-amber-700 font-semibold">
                {config.yellowSeconds}s
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={config.yellowSeconds}
              onChange={(e) => onUpdateConfig({ yellowSeconds: Number(e.target.value) })}
              className="w-full accent-amber-600 cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>All-Red Clear</span>
              <span className="font-mono tabular-nums text-rose-700 font-semibold">
                {config.clearanceSeconds}s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={config.clearanceSeconds}
              onChange={(e) => onUpdateConfig({ clearanceSeconds: Number(e.target.value) })}
              className="w-full accent-rose-600 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Quiet Unboxed Telemetry Strip */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-slate-900">
            {running ? 'Running live via Thread.sleep()' : 'Paused · Ready for step inspection'}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums">Tick {tick}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums">Cycle {cycleCount}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums">
            Conflicts Blocked: {conflictAttemptsBlocked}
          </span>
        </div>

        <div className="font-medium text-slate-700">
          Conflict Matrix:{' '}
          <span className={safetyInvariantOk ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
            {safetyInvariantOk ? 'VERIFIED (Zero Crossing Conflicts)' : 'VIOLATION'}
          </span>
        </div>
      </div>
    </section>
  );
}
