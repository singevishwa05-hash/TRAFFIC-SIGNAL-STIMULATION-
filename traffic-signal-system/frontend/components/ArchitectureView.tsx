import { ArrowDown, ArrowRight, Layers } from 'lucide-react';
import type { JavaFileName } from '../types/simulation';

interface ArchitectureViewProps {
  onSelectJavaFile: (file: JavaFileName) => void;
}

export function ArchitectureView({ onSelectJavaFile }: ArchitectureViewProps) {
  const jumpToFile = (file: JavaFileName) => {
    onSelectJavaFile(file);
    const el = document.getElementById('java-code');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="architecture"
      aria-label="System Architecture"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            System &amp; Java Concurrency Architecture
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Three-layer flow from Java enums and synchronized locking to live SSE streaming and visual tracking. Click any Java class to inspect it in the code tracker.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span>3 Layers · 4 Java Classes · SSE Stream</span>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4">
        {/* Layer 1: Domain Enums & Synchronized Monitor */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-700 mb-3">
            01. Java Domain Model &amp; Mutual Exclusion Layer (traffic-signal-system/backend/java/)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => jumpToFile('SignalColor.java')}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-sky-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  SignalColor.java
                </span>
                <span className="font-mono text-xs text-sky-700">enums</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Defines <span className="font-mono text-slate-800">SignalColor</span> (RED, YELLOW, GREEN),{' '}
                <span className="font-mono text-slate-800">SubGreen</span> (←, ↑, →),{' '}
                <span className="font-mono text-slate-800">Lane</span> (x0/x1, y0/y1, z0/z1, w0/w1),{' '}
                <span className="font-mono text-slate-800">Route.conflictsWith()</span>, and 8{' '}
                <span className="font-mono text-slate-800">PhasePattern</span> presets.
              </p>
            </button>

            <button
              type="button"
              onClick={() => jumpToFile('JunctionLock.java')}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-sky-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  JunctionLock.java
                </span>
                <span className="font-mono text-xs text-sky-700">synchronized</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Shared monitor coordinating all 4 inbound lanes via{' '}
                <span className="font-mono text-slate-800">acquirePattern()</span>,{' '}
                <span className="font-mono text-slate-800">wait()</span>,{' '}
                <span className="font-mono text-slate-800">notifyAll()</span>, and{' '}
                <span className="font-mono text-slate-800">verifyNoConflicts()</span>.
              </p>
            </button>
          </div>
        </div>

        <div className="flex justify-center text-slate-400" aria-hidden="true">
          <ArrowDown className="w-4 h-4" />
        </div>

        {/* Layer 2: Runnable Threads & Backend Server */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-700 mb-3">
            02. Concurrent Execution &amp; Backend Streaming Layer (traffic-signal-system/backend/)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => jumpToFile('SignalController.java')}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-sky-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  SignalController.java
                </span>
                <span className="font-mono text-xs text-sky-700">Runnable · sleep()</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Implements <span className="font-mono text-slate-800">Runnable</span> and steps through Green, Yellow, and All-Red clearance ticks using{' '}
                <span className="font-mono text-slate-800">Thread.sleep(1000L)</span>.
              </p>
            </button>

            <button
              type="button"
              onClick={() => jumpToFile('TrafficWebServer.java')}
              className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-sky-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  TrafficWebServer.java
                </span>
                <span className="font-mono text-xs text-sky-700">Thread · HTTP</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Spawns <span className="font-mono text-slate-800">Thread-Y0</span>,{' '}
                <span className="font-mono text-slate-800">Thread-X1</span>,{' '}
                <span className="font-mono text-slate-800">Thread-Z1</span>, and{' '}
                <span className="font-mono text-slate-800">Thread-W0</span> and serves HTTP state.
              </p>
            </button>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">
                  Live API &amp; SSE Bridge
                </span>
                <span className="font-mono text-xs text-emerald-700">Real-Time</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                <span className="font-mono text-slate-800">GET /api/stream</span> pushes every tick, active Java line, thread state, and sub-green arrows;{' '}
                <span className="font-mono text-slate-800">POST /api/control</span> handles step, pause, speed, and conflict tests.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center text-slate-400" aria-hidden="true">
          <ArrowDown className="w-4 h-4" />
        </div>

        {/* Layer 3: Visual Frontend Modules */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-700 mb-3">
            03. Frontend Monitoring Interface (traffic-signal-system/frontend/)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <a
              href="#top"
              className="bg-white border border-slate-200 rounded-lg p-3.5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="font-mono text-xs font-semibold text-slate-900">frontend/components/ControlDeck</div>
              <div className="text-xs text-slate-600">
                Start/Pause, Step Tick, Speed (0.5x–2x), Phase Sliders, Conflict Injection
              </div>
            </a>

            <a
              href="#junction"
              className="bg-white border border-slate-200 rounded-lg p-3.5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="font-mono text-xs font-semibold text-slate-900">frontend/components/JunctionStage</div>
              <div className="text-xs text-slate-600">
                LHT x0/x1·y0/y1·z0/z1·w0/w1 SVG, 5-Lamp Signal Heads, 4 Lane Thread Cards
              </div>
            </a>

            <a
              href="#java-code"
              className="bg-white border border-slate-200 rounded-lg p-3.5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="font-mono text-xs font-semibold text-slate-900">frontend/code-tracker/</div>
              <div className="text-xs text-slate-600">
                Folder explorer (backend/java/), auto-following pointer (→), syntax highlighter, variable inspector
              </div>
            </a>

            <a
              href="#timeline"
              className="bg-white border border-slate-200 rounded-lg p-3.5 hover:border-sky-300 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="font-mono text-xs font-semibold text-slate-900">frontend/components/ThreadTimeline</div>
              <div className="text-xs text-slate-600">
                4-Lane Swimlane Gantt + Filterable Step Trace Audit Log
              </div>
            </a>
          </div>
        </div>

        {/* Summary Execution Flow Strip */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-slate-600">
          <span className="text-slate-900 font-semibold">TrafficWebServer</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-semibold">4 Threads (SignalController)</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-semibold">JunctionLock (Route.conflictsWith)</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-semibold">SSE Stream</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-sky-700 font-semibold">Junction + Live Code Pointer</span>
        </div>
      </div>
    </section>
  );
}
