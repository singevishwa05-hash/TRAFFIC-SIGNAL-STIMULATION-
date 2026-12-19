import { useCallback, useEffect, useState } from 'react';
import { ControlDeck } from './components/ControlDeck';
import { JunctionStage } from './components/JunctionStage';
import { CodeTrackerPanel } from './code-tracker';
import { ThreadTimeline } from './components/ThreadTimeline';
import { ArchitectureView } from './components/ArchitectureView';
import { BackendApiModal } from './components/BackendApiModal';
import type {
  JavaFileName,
  JavaSourceFile,
  PhasePatternId,
  SimulationConfig,
  SimulationState,
} from './types/simulation';

const CONCEPT_MAP: Record<JavaFileName, string> = {
  'SignalColor.java': 'enums · SubGreen (← ↑ →), Lane, Route & PhasePattern',
  'JunctionLock.java': 'synchronized · wait() & notifyAll()',
  'SignalController.java': 'Runnable · Thread.sleep(1000L)',
  'TrafficWebServer.java': 'Thread · 4 Lane Threads & HttpServer',
};

const INITIAL_FALLBACK_STATE: SimulationState = {
  running: false,
  tick: 0,
  cycleCount: 1,
  activePattern: 'EW_STRAIGHT',
  activeRoutes: [],
  patternDescription: 'Loading backend simulation state...',
  safetyInvariantOk: true,
  conflictAttemptsBlocked: 0,
  lastConflictTick: null,
  lanes: {
    Y0: {
      name: 'Thread-Y0',
      lane: 'Y0',
      laneLabel: 'y0 · West Inbound (→)',
      javaState: 'RUNNABLE',
      signal: 'RED',
      activeSubGreens: [],
      activeRoutes: [],
      remainingSeconds: 0,
      currentMethod: 'TrafficWebServer.main()',
      activeFile: 'TrafficWebServer.java',
      activeLine: 34,
      concept: 'Thread',
      stateSummary: 'Ready at start()',
    },
    X1: {
      name: 'Thread-X1',
      lane: 'X1',
      laneLabel: 'x1 · North Inbound (↓)',
      javaState: 'RUNNABLE',
      signal: 'RED',
      activeSubGreens: [],
      activeRoutes: [],
      remainingSeconds: 0,
      currentMethod: 'TrafficWebServer.main()',
      activeFile: 'TrafficWebServer.java',
      activeLine: 35,
      concept: 'Thread',
      stateSummary: 'Ready at start()',
    },
    Z1: {
      name: 'Thread-Z1',
      lane: 'Z1',
      laneLabel: 'z1 · East Inbound (←)',
      javaState: 'RUNNABLE',
      signal: 'RED',
      activeSubGreens: [],
      activeRoutes: [],
      remainingSeconds: 0,
      currentMethod: 'TrafficWebServer.main()',
      activeFile: 'TrafficWebServer.java',
      activeLine: 36,
      concept: 'Thread',
      stateSummary: 'Ready at start()',
    },
    W0: {
      name: 'Thread-W0',
      lane: 'W0',
      laneLabel: 'w0 · South Inbound (↑)',
      javaState: 'RUNNABLE',
      signal: 'RED',
      activeSubGreens: [],
      activeRoutes: [],
      remainingSeconds: 0,
      currentMethod: 'TrafficWebServer.main()',
      activeFile: 'TrafficWebServer.java',
      activeLine: 37,
      concept: 'Thread',
      stateSummary: 'Ready at start()',
    },
  },
  activeFrame: {
    file: 'TrafficWebServer.java',
    line: 34,
    threadName: 'Thread-Y0',
    concept: 'Thread',
    explanation: 'Loading backend state...',
    variables: {},
  },
  config: {
    greenSeconds: 4,
    yellowSeconds: 2,
    clearanceSeconds: 1,
    speedMultiplier: 1,
  },
  timeline: [],
  traces: [],
};

export default function App() {
  const [simState, setSimState] = useState<SimulationState>(INITIAL_FALLBACK_STATE);
  const [javaFiles, setJavaFiles] = useState<JavaSourceFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<JavaFileName>('TrafficWebServer.java');
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch('/api/java-files')
      .then((res) => res.json())
      .then((data: { files?: Array<{ name: JavaFileName; code: string }> }) => {
        if (!active || !data.files) return;
        setJavaFiles(
          data.files.map((f) => ({
            name: f.name,
            packageName: 'com.signalthread.traffic',
            conceptFocus: CONCEPT_MAP[f.name],
            code: f.code,
          }))
        );
      })
      .catch(() => {
        if (active) setErrorMsg('Could not load Java source files from backend.');
      });

    fetch('/api/state')
      .then((res) => res.json())
      .then((data: SimulationState) => {
        if (active) setSimState(data);
      })
      .catch(() => {
        if (active) setErrorMsg('Could not connect to simulation backend.');
      });

    const source = new EventSource('/api/stream');
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as SimulationState;
        if (active) {
          setSimState(parsed);
          setErrorMsg(null);
        }
      } catch {
        // Ignore malformed SSE frame
      }
    };
    source.onerror = () => {
      if (active) {
        setErrorMsg('Reconnecting to live backend stream...');
      }
    };

    return () => {
      active = false;
      source.close();
    };
  }, []);

  const sendControl = useCallback(
    async (
      action:
        | 'start'
        | 'pause'
        | 'step'
        | 'reset'
        | 'conflict_test'
        | 'jump_pattern'
        | 'update_config',
      payload?: Partial<SimulationConfig> & { pattern?: PhasePatternId }
    ) => {
      try {
        const res = await fetch('/api/control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, ...payload }),
        });
        if (!res.ok) {
          throw new Error('Control request failed');
        }
        const nextState = (await res.json()) as SimulationState;
        setSimState(nextState);
        setErrorMsg(null);
      } catch {
        setErrorMsg('Backend control command failed. Please retry.');
      }
    },
    []
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SignalThread
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#junction"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Junction
            </a>
            <a
              href="#java-code"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Java Code
            </a>
            <a
              href="#timeline"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Thread Timeline
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Backend API
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Share &amp; Export
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 text-balance">
              Traffic Signal Simulation System
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Coordinating <span className="font-mono text-slate-800">y0/y1</span>,{' '}
              <span className="font-mono text-slate-800">x0/x1</span>,{' '}
              <span className="font-mono text-slate-800">z0/z1</span>, and{' '}
              <span className="font-mono text-slate-800">w0/w1</span> routes with Java{' '}
              <span className="font-mono text-slate-800">Thread</span>,{' '}
              <span className="font-mono text-slate-800">Runnable</span>,{' '}
              <span className="font-mono text-slate-800">sleep()</span>, and{' '}
              <span className="font-mono text-slate-800">enums</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Thread</span>
            <span aria-hidden="true">·</span>
            <span>Runnable</span>
            <span aria-hidden="true">·</span>
            <span>sleep()</span>
            <span aria-hidden="true">·</span>
            <span>enums</span>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg px-4 py-2.5">
            {errorMsg}
          </div>
        )}

        <ControlDeck
          state={simState}
          onStart={() => sendControl('start')}
          onPause={() => sendControl('pause')}
          onStep={() => sendControl('step')}
          onReset={() => sendControl('reset')}
          onConflictTest={() => sendControl('conflict_test')}
          onUpdateConfig={(partial) => sendControl('update_config', partial)}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <JunctionStage
              state={simState}
              onSelectFile={setSelectedFile}
              onJumpPattern={(pattern) => sendControl('jump_pattern', { pattern })}
            />
          </div>
          <div className="lg:col-span-7">
            <CodeTrackerPanel
              state={simState}
              files={javaFiles}
              selectedFile={selectedFile}
              onSelectFile={setSelectedFile}
            />
          </div>
        </div>

        <ThreadTimeline state={simState} onJumpToLocation={setSelectedFile} />

        <ArchitectureView onSelectJavaFile={setSelectedFile} />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>SignalThread · Java Concurrency &amp; Signal Simulation</span>
          <button
            type="button"
            onClick={() => setApiModalOpen(true)}
            className="text-slate-700 hover:text-slate-900 hover:underline cursor-pointer"
          >
            Share App &amp; Download Folder (.zip)
          </button>
        </div>
      </footer>

      <BackendApiModal
        open={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        files={javaFiles}
      />
    </div>
  );
}
