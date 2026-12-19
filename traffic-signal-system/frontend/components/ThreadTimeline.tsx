import { useMemo, useState } from 'react';
import type {
  JavaFileName,
  SignalColorName,
  SimulationState,
  TraceEvent,
} from '../types/simulation';

interface ThreadTimelineProps {
  state: SimulationState;
  onJumpToLocation: (file: JavaFileName) => void;
}

type TraceFilter = 'all' | TraceEvent['kind'];

const FILTERS: Array<{ id: TraceFilter; label: string }> = [
  { id: 'all', label: 'All Events' },
  { id: 'lock', label: 'Mutex Locks' },
  { id: 'sleep', label: 'Sleep Cycles' },
  { id: 'enum', label: 'Enum Transitions' },
  { id: 'conflict', label: 'Conflicts Blocked' },
];

const SIGNAL_CELL_STYLE: Record<SignalColorName, { bg: string; short: string; text: string }> = {
  GREEN: { bg: 'bg-emerald-500 text-white', short: 'G', text: 'GREEN (GO)' },
  YELLOW: { bg: 'bg-amber-400 text-slate-950', short: 'Y', text: 'YELLOW (CAUTION)' },
  RED: { bg: 'bg-rose-100 text-rose-800 border border-rose-200', short: 'R', text: 'RED (HOLD)' },
};

export function ThreadTimeline({ state, onJumpToLocation }: ThreadTimelineProps) {
  const [filter, setFilter] = useState<TraceFilter>('all');

  const filteredTraces = useMemo(() => {
    if (filter === 'all') return state.traces;
    return state.traces.filter((t) => t.kind === filter);
  }, [state.traces, filter]);

  const laneRows: Array<{ label: string; key: 'y0Signal' | 'w0Signal' | 'z1Signal' | 'x1Signal' }> = [
    { label: 'Thread-Y0 (y0)', key: 'y0Signal' },
    { label: 'Thread-W0 (w0)', key: 'w0Signal' },
    { label: 'Thread-Z1 (z1)', key: 'z1Signal' },
    { label: 'Thread-X1 (x1)', key: 'x1Signal' },
  ];

  return (
    <section id="timeline" className="flex flex-col gap-5">
      {/* 4-Lane Swimlane Gantt */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Four-Lane Thread Execution Swimlanes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare y0, w0, z1, and x1 per tick: e.g., when y0→z0 is GREEN, w0 is RED; when y0→x0 is GREEN, w0 can be GREEN.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span>G = GREEN</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Y = YELLOW</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>R = RED</span>
          </div>
        </div>

        {state.timeline.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Press <strong>Start Simulation</strong>, <strong>Step Tick</strong>, or click a pattern button to record live thread swimlanes.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto pb-1">
            <div className="min-w-[640px] flex flex-col gap-2">
              {/* Tick Header */}
              <div className="flex items-center gap-2">
                <div className="w-32 shrink-0 text-xs font-mono text-slate-500">Tick</div>
                <div className="flex items-center gap-1 flex-1">
                  {state.timeline.map((block) => (
                    <div
                      key={block.tick}
                      className="w-7 shrink-0 text-center text-[11px] font-mono tabular-nums text-slate-500"
                    >
                      {block.tick}
                    </div>
                  ))}
                </div>
              </div>

              {laneRows.map((row) => (
                <div key={row.key} className="flex items-center gap-2">
                  <div className="w-32 shrink-0 text-xs font-mono font-semibold text-slate-900">
                    {row.label}
                  </div>
                  <div className="flex items-center gap-1 flex-1">
                    {state.timeline.map((block) => {
                      const sig = block[row.key];
                      const st = SIGNAL_CELL_STYLE[sig];
                      return (
                        <div
                          key={block.tick}
                          title={`Tick ${block.tick} · ${row.label}: ${st.text} (${block.pattern})`}
                          className={`w-7 h-6 shrink-0 rounded flex items-center justify-center text-[10px] font-mono font-semibold ${
                            st.bg
                          } ${block.conflictPrevented && sig === 'RED' ? 'ring-1 ring-amber-400' : ''}`}
                        >
                          {st.short}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Step-by-Step Execution Trace Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Execution Step Trace Log
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chronological audit of Java Thread, Runnable, sleep(), and enum state transitions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter trace events"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === f.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Tick</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Time</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Thread</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Java Concept</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Location</th>
                <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Transition</th>
                <th className="py-2.5 px-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTraces.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-slate-500">
                    No trace entries match the current filter.
                  </td>
                </tr>
              ) : (
                filteredTraces.map((trace) => (
                  <tr
                    key={trace.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      trace.kind === 'conflict' ? 'bg-amber-50/70' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      #{trace.tick}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {trace.timestamp}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {trace.threadName}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-sky-700 font-medium whitespace-nowrap">
                      {trace.concept}
                    </td>
                    <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onJumpToLocation(trace.file)}
                        className="text-sky-700 hover:underline cursor-pointer"
                      >
                        {trace.file}:{trace.line}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {trace.transition}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 min-w-[260px]">
                      {trace.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
