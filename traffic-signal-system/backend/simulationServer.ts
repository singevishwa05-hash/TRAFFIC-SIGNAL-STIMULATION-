import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  InboundLane,
  JavaFileName,
  LaneThreadSnapshot,
  PhasePatternId,
  RouteId,
  SignalColorName,
  SimulationConfig,
  SimulationState,
  SubGreenName,
  ThreadName,
  TimelineBlock,
  TraceEvent,
} from '../frontend/types/simulation.ts';
import { createProjectZipBuffer } from './zipExport.ts';
import { buildMicroProjectReportPdf } from './reportPdf.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type InternalStep = 'ACQUIRE_PATTERN' | 'GREEN_COUNTDOWN' | 'YELLOW_COUNTDOWN' | 'CLEARANCE_COUNTDOWN';

interface PatternDefinition {
  id: PhasePatternId;
  label: string;
  ruleNote: string;
  routes: RouteId[];
  lineInEnum: number;
}

const PATTERN_SEQUENCE: PatternDefinition[] = [
  {
    id: 'EW_STRAIGHT',
    label: 'y0 → z0 (Straight) & z1 → y1',
    ruleNote: 'When y0 moves to z0, w0 and x1 stay RED to prevent crossing collisions.',
    routes: ['Y0_TO_Z0', 'Y0_TO_X0', 'Z1_TO_Y1', 'Z1_TO_W1'],
    lineInEnum: 120,
  },
  {
    id: 'Y0_LEFT_W0_GREEN',
    label: 'y0 → x0 (Left) + w0 GREEN',
    ruleNote: 'When y0 turns left to x0, w0 can safely run GREEN (w0 → z0 & w0 → y1).',
    routes: ['Y0_TO_X0', 'W0_TO_Z0', 'W0_TO_Y1'],
    lineInEnum: 121,
  },
  {
    id: 'X1_RIGHT_Y0_LEFT',
    label: 'x1 → y1 (Right) + y0 → x0 (Left)',
    ruleNote: 'When x1 moves right to y1 (and left to z0), y0 can safely turn left to x0.',
    routes: ['X1_TO_Y1', 'X1_TO_Z0', 'Y0_TO_X0'],
    lineInEnum: 122,
  },
  {
    id: 'Y0_RIGHT_W0_LEFT',
    label: 'y0 → w1 (Right) + w0 → y1 (Left)',
    ruleNote: 'When y0 turns right to w1, z1 stays RED while w0 can safely turn left to y1.',
    routes: ['Y0_TO_W1', 'Y0_TO_X0', 'W0_TO_Y1'],
    lineInEnum: 123,
  },
  {
    id: 'NS_STRAIGHT',
    label: 'w0 → x0 (Straight) & x1 → w1',
    ruleNote: 'When w0 moves straight to x0, y0 and z1 stay RED.',
    routes: ['W0_TO_X0', 'W0_TO_Y1', 'X1_TO_W1', 'X1_TO_Z0'],
    lineInEnum: 124,
  },
  {
    id: 'Z1_LEFT_X1_GREEN',
    label: 'z1 → w1 (Left) + x1 GREEN',
    ruleNote: 'When z1 turns left to w1, x1 can safely run GREEN (x1 → y1 & x1 → z0).',
    routes: ['Z1_TO_W1', 'X1_TO_Y1', 'X1_TO_Z0'],
    lineInEnum: 125,
  },
  {
    id: 'W0_RIGHT_Z1_LEFT',
    label: 'w0 → z0 (Right) + z1 → w1 (Left)',
    ruleNote: 'When w0 turns right to z0, x1 stays RED while z1 can safely turn left to w1.',
    routes: ['W0_TO_Z0', 'W0_TO_Y1', 'Z1_TO_W1'],
    lineInEnum: 126,
  },
  {
    id: 'Z1_RIGHT_X1_LEFT',
    label: 'z1 → x0 (Right) + x1 → z0 (Left)',
    ruleNote: 'When z1 turns right to x0, y0 and w0 stay RED while x1 can safely turn left to z0.',
    routes: ['Z1_TO_X0', 'Z1_TO_W1', 'X1_TO_Z0'],
    lineInEnum: 127,
  },
];

const LANE_META: Record<InboundLane, { thread: ThreadName; label: string }> = {
  Y0: { thread: 'Thread-Y0', label: 'y0 · West Inbound (→)' },
  X1: { thread: 'Thread-X1', label: 'x1 · North Inbound (↓)' },
  Z1: { thread: 'Thread-Z1', label: 'z1 · East Inbound (←)' },
  W0: { thread: 'Thread-W0', label: 'w0 · South Inbound (↑)' },
};

const ROUTE_FROM: Record<RouteId, InboundLane> = {
  Y0_TO_X0: 'Y0',
  Y0_TO_Z0: 'Y0',
  Y0_TO_W1: 'Y0',
  W0_TO_Y1: 'W0',
  W0_TO_X0: 'W0',
  W0_TO_Z0: 'W0',
  Z1_TO_W1: 'Z1',
  Z1_TO_Y1: 'Z1',
  Z1_TO_X0: 'Z1',
  X1_TO_Z0: 'X1',
  X1_TO_W1: 'X1',
  X1_TO_Y1: 'X1',
};

const ROUTE_TEXT: Record<RouteId, string> = {
  Y0_TO_X0: 'y0→x0',
  Y0_TO_Z0: 'y0→z0',
  Y0_TO_W1: 'y0→w1',
  W0_TO_Y1: 'w0→y1',
  W0_TO_X0: 'w0→x0',
  W0_TO_Z0: 'w0→z0',
  Z1_TO_W1: 'z1→w1',
  Z1_TO_Y1: 'z1→y1',
  Z1_TO_X0: 'z1→x0',
  X1_TO_Z0: 'x1→z0',
  X1_TO_W1: 'x1→w1',
  X1_TO_Y1: 'x1→y1',
};

function routesConflict(a: RouteId, b: RouteId): boolean {
  if (a === b || ROUTE_FROM[a] === ROUTE_FROM[b]) return false;
  const fromB = ROUTE_FROM[b];
  switch (a) {
    case 'Y0_TO_Z0':
      return fromB === 'W0' || fromB === 'X1' || b === 'Z1_TO_X0';
    case 'Y0_TO_X0':
      return b === 'W0_TO_X0' || b === 'Z1_TO_X0';
    case 'Y0_TO_W1':
      return fromB === 'Z1' || fromB === 'X1' || b === 'W0_TO_X0' || b === 'W0_TO_Z0';
    case 'W0_TO_X0':
      return fromB === 'Y0' || fromB === 'Z1' || b === 'X1_TO_Y1';
    case 'W0_TO_Y1':
      return b === 'X1_TO_Y1' || b === 'Z1_TO_Y1';
    case 'W0_TO_Z0':
      return fromB === 'X1' || b === 'Y0_TO_Z0' || b === 'Y0_TO_W1' || b === 'Z1_TO_Y1' || b === 'Z1_TO_X0';
    case 'Z1_TO_Y1':
      return fromB === 'W0' || fromB === 'X1' || b === 'Y0_TO_W1';
    case 'Z1_TO_W1':
      return b === 'X1_TO_W1' || b === 'Y0_TO_W1';
    case 'Z1_TO_X0':
      return fromB === 'Y0' || fromB === 'W0' || b === 'X1_TO_W1' || b === 'X1_TO_Y1';
    case 'X1_TO_W1':
      return fromB === 'Y0' || fromB === 'Z1' || b === 'W0_TO_Z0';
    case 'X1_TO_Z0':
      return b === 'Y0_TO_Z0' || b === 'W0_TO_Z0';
    case 'X1_TO_Y1':
      return fromB === 'W0' || b === 'Z1_TO_Y1' || b === 'Z1_TO_X0' || b === 'Y0_TO_Z0' || b === 'Y0_TO_W1';
  }
}

interface EngineInternal {
  patternIndex: number;
  step: InternalStep;
  remaining: number;
  traceSeq: number;
}

const DEFAULT_CONFIG: SimulationConfig = {
  greenSeconds: 4,
  yellowSeconds: 2,
  clearanceSeconds: 1,
  speedMultiplier: 1,
};

function formatTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

const ROUTE_SUBGREEN: Record<RouteId, SubGreenName> = {
  Y0_TO_X0: 'LEFT_ARROW',
  Y0_TO_Z0: 'STRAIGHT_ARROW',
  Y0_TO_W1: 'RIGHT_ARROW',
  W0_TO_Y1: 'LEFT_ARROW',
  W0_TO_X0: 'STRAIGHT_ARROW',
  W0_TO_Z0: 'RIGHT_ARROW',
  Z1_TO_W1: 'LEFT_ARROW',
  Z1_TO_Y1: 'STRAIGHT_ARROW',
  Z1_TO_X0: 'RIGHT_ARROW',
  X1_TO_Z0: 'LEFT_ARROW',
  X1_TO_W1: 'STRAIGHT_ARROW',
  X1_TO_Y1: 'RIGHT_ARROW',
};

function makeLaneSnapshot(
  lane: InboundLane,
  signal: SignalColorName,
  activeRoutes: RouteId[],
  remainingSeconds: number,
  javaState: LaneThreadSnapshot['javaState'],
  activeFile: JavaFileName,
  activeLine: number,
  concept: LaneThreadSnapshot['concept'],
  currentMethod: string,
  stateSummary: string
): LaneThreadSnapshot {
  const activeSubGreens = Array.from(
    new Set(activeRoutes.map((r) => ROUTE_SUBGREEN[r]))
  );
  return {
    name: LANE_META[lane].thread,
    lane,
    laneLabel: LANE_META[lane].label,
    javaState,
    signal,
    activeSubGreens,
    activeRoutes,
    remainingSeconds,
    currentMethod,
    activeFile,
    activeLine,
    concept,
    stateSummary,
  };
}

function createInitialState(config: SimulationConfig = { ...DEFAULT_CONFIG }): {
  state: SimulationState;
  internal: EngineInternal;
} {
  const bootTrace: TraceEvent = {
    id: 1,
    tick: 0,
    timestamp: formatTime(),
    threadName: 'System',
    concept: 'Thread',
    file: 'TrafficWebServer.java',
    line: 34,
    transition: 'NEW -> RUNNABLE',
    details: 'Started Thread-Y0, Thread-X1, Thread-Z1, and Thread-W0 with conflict-free LHT route lock.',
    kind: 'boot',
  };

  const state: SimulationState = {
    running: false,
    tick: 0,
    cycleCount: 1,
    activePattern: 'EW_STRAIGHT',
    activeRoutes: [],
    patternDescription: 'Ready: press Start or Step Tick to run the y0/x1/z1/w0 route pattern.',
    safetyInvariantOk: true,
    conflictAttemptsBlocked: 0,
    lastConflictTick: null,
    lanes: {
      Y0: makeLaneSnapshot('Y0', 'RED', [], 0, 'RUNNABLE', 'TrafficWebServer.java', 34, 'Thread', 'TrafficWebServer.main()', 'Ready at start()'),
      X1: makeLaneSnapshot('X1', 'RED', [], 0, 'RUNNABLE', 'TrafficWebServer.java', 35, 'Thread', 'TrafficWebServer.main()', 'Ready at start()'),
      Z1: makeLaneSnapshot('Z1', 'RED', [], 0, 'RUNNABLE', 'TrafficWebServer.java', 36, 'Thread', 'TrafficWebServer.main()', 'Ready at start()'),
      W0: makeLaneSnapshot('W0', 'RED', [], 0, 'RUNNABLE', 'TrafficWebServer.java', 37, 'Thread', 'TrafficWebServer.main()', 'Ready at start()'),
    },
    activeFrame: {
      file: 'TrafficWebServer.java',
      line: 34,
      threadName: 'Thread-Y0',
      concept: 'Thread',
      explanation:
        'Main thread starts Thread-Y0, Thread-X1, Thread-Z1, and Thread-W0 sharing one JunctionLock conflict matrix.',
      variables: {
        threads: '4 (y0, x1, z1, w0)',
        trafficMode: 'Left-Hand Traffic',
        activePattern: 'NONE',
      },
    },
    config,
    timeline: [],
    traces: [bootTrace],
  };

  return {
    state,
    internal: {
      patternIndex: 0,
      step: 'ACQUIRE_PATTERN',
      remaining: config.greenSeconds,
      traceSeq: 1,
    },
  };
}

let { state: simState, internal } = createInitialState();
let timer: ReturnType<typeof setInterval> | null = null;
const sseClients = new Set<express.Response>();

function pushTrace(entry: Omit<TraceEvent, 'id' | 'timestamp'>): void {
  internal.traceSeq += 1;
  const full: TraceEvent = {
    ...entry,
    id: internal.traceSeq,
    timestamp: formatTime(),
  };
  simState.traces = [full, ...simState.traces].slice(0, 80);
}

function pushTimeline(conflictPrevented = false): void {
  const block: TimelineBlock = {
    tick: simState.tick,
    pattern: simState.activePattern,
    y0Signal: simState.lanes.Y0.signal,
    w0Signal: simState.lanes.W0.signal,
    z1Signal: simState.lanes.Z1.signal,
    x1Signal: simState.lanes.X1.signal,
    conflictPrevented,
  };
  simState.timeline = [...simState.timeline, block].slice(-36);
}

function verifyNoActiveConflicts(routes: RouteId[]): boolean {
  for (const a of routes) {
    for (const b of routes) {
      if (routesConflict(a, b)) return false;
    }
  }
  return true;
}

function broadcast(): void {
  const payload = `data: ${JSON.stringify(simState)}\n\n`;
  for (const res of sseClients) {
    res.write(payload);
  }
}

function applyPatternToLanes(
  pattern: PatternDefinition,
  color: SignalColorName,
  remaining: number,
  isSleepTick: boolean
): void {
  const allLanes: InboundLane[] = ['Y0', 'X1', 'Z1', 'W0'];
  for (const lane of allLanes) {
    const laneRoutes = pattern.routes.filter((r) => ROUTE_FROM[r] === lane);
    const isActiveInPattern = laneRoutes.length > 0;
    const laneSignal: SignalColorName = isActiveInPattern ? color : 'RED';

    if (color === 'RED') {
      simState.lanes[lane] = makeLaneSnapshot(
        lane,
        'RED',
        [],
        remaining,
        isSleepTick ? 'TIMED_WAITING' : 'RUNNABLE',
        'SignalController.java',
        43,
        isSleepTick ? 'sleep()' : 'synchronized',
        'JunctionLock.releaseAll()',
        remaining > 0 ? `All-Red clearance (${remaining}s)` : 'Waiting on JunctionLock'
      );
    } else if (isActiveInPattern) {
      const routeStr = laneRoutes.map((r) => ROUTE_TEXT[r]).join(', ');
      simState.lanes[lane] = makeLaneSnapshot(
        lane,
        laneSignal,
        color === 'GREEN' ? laneRoutes : [],
        remaining,
        isSleepTick ? 'TIMED_WAITING' : 'RUNNABLE',
        isSleepTick ? 'SignalController.java' : 'JunctionLock.java',
        isSleepTick ? 55 : 27,
        isSleepTick ? 'sleep()' : 'enums',
        isSleepTick ? 'SignalController.countdown()' : 'JunctionLock.acquirePattern()',
        `${color} (${remaining}s): ${routeStr}`
      );
    } else {
      simState.lanes[lane] = makeLaneSnapshot(
        lane,
        'RED',
        [],
        0,
        'WAITING',
        'JunctionLock.java',
        25,
        'synchronized',
        'JunctionLock.acquirePattern() -> wait()',
        `RED · Blocked by ${pattern.label}`
      );
    }
  }
}

function stepSimulation(): void {
  const pattern = PATTERN_SEQUENCE[internal.patternIndex % PATTERN_SEQUENCE.length];
  const leadLane = ROUTE_FROM[pattern.routes[0]];
  const leadThread = LANE_META[leadLane].thread;

  switch (internal.step) {
    case 'ACQUIRE_PATTERN': {
      simState.tick += 1;
      internal.remaining = simState.config.greenSeconds;
      simState.activePattern = pattern.id;
      simState.activeRoutes = [...pattern.routes];
      simState.patternDescription = pattern.ruleNote;

      applyPatternToLanes(pattern, 'GREEN', internal.remaining, false);
      simState.safetyInvariantOk = verifyNoActiveConflicts(pattern.routes);

      simState.activeFrame = {
        file: 'SignalColor.java',
        line: pattern.lineInEnum,
        threadName: leadThread,
        concept: 'enums',
        explanation: `${pattern.label}: ${pattern.ruleNote}`,
        variables: {
          pattern: pattern.id,
          greenRoutes: pattern.routes.map((r) => ROUTE_TEXT[r]).join(', '),
          conflictCheck: 'PASSED',
        },
      };

      pushTrace({
        tick: simState.tick,
        threadName: leadThread,
        concept: 'enums',
        file: 'SignalColor.java',
        line: pattern.lineInEnum,
        transition: `${pattern.id} -> GREEN`,
        details: `${pattern.label}. ${pattern.ruleNote}`,
        kind: 'enum',
      });

      internal.step = 'GREEN_COUNTDOWN';
      break;
    }

    case 'GREEN_COUNTDOWN': {
      simState.tick += 1;
      const rem = internal.remaining;
      simState.activePattern = pattern.id;
      simState.activeRoutes = [...pattern.routes];
      simState.patternDescription = pattern.ruleNote;

      applyPatternToLanes(pattern, 'GREEN', rem, true);
      simState.safetyInvariantOk = verifyNoActiveConflicts(pattern.routes);

      simState.activeFrame = {
        file: 'SignalController.java',
        line: 55,
        threadName: leadThread,
        concept: 'sleep()',
        explanation: `Thread.sleep(1000L) holds ${pattern.label} for ${rem}s while conflicting lanes remain RED.`,
        variables: {
          pattern: pattern.id,
          remaining: `${rem}s`,
          activeRoutes: pattern.routes.map((r) => ROUTE_TEXT[r]).join(', '),
        },
      };

      pushTrace({
        tick: simState.tick,
        threadName: leadThread,
        concept: 'sleep()',
        file: 'SignalController.java',
        line: 55,
        transition: `${pattern.id} (${rem}s)`,
        details: `sleep(1000L) running routes: ${pattern.routes.map((r) => ROUTE_TEXT[r]).join(', ')}.`,
        kind: 'sleep',
      });

      internal.remaining -= 1;
      if (internal.remaining <= 0) {
        internal.remaining = simState.config.yellowSeconds;
        internal.step = 'YELLOW_COUNTDOWN';
      }
      break;
    }

    case 'YELLOW_COUNTDOWN': {
      simState.tick += 1;
      const rem = internal.remaining;
      simState.activePattern = pattern.id;
      simState.activeRoutes = [];
      simState.patternDescription = `Clearing active lanes (${rem}s Yellow) before switching phase.`;

      applyPatternToLanes(pattern, 'YELLOW', rem, true);
      simState.safetyInvariantOk = true;

      simState.activeFrame = {
        file: 'SignalController.java',
        line: 40,
        threadName: leadThread,
        concept: 'sleep()',
        explanation: `Active lanes switch to SignalColor.YELLOW for ${rem}s so vehicles clear the junction box.`,
        variables: {
          pattern: pattern.id,
          color: 'SignalColor.YELLOW',
          remaining: `${rem}s`,
        },
      };

      pushTrace({
        tick: simState.tick,
        threadName: leadThread,
        concept: 'sleep()',
        file: 'SignalController.java',
        line: 40,
        transition: `${pattern.id} -> YELLOW (${rem}s)`,
        details: `Yellow caution phase holding for ${rem}s before releasing JunctionLock.`,
        kind: 'sleep',
      });

      internal.remaining -= 1;
      if (internal.remaining <= 0) {
        if (simState.config.clearanceSeconds > 0) {
          internal.remaining = simState.config.clearanceSeconds;
          internal.step = 'CLEARANCE_COUNTDOWN';
        } else {
          internal.patternIndex = (internal.patternIndex + 1) % PATTERN_SEQUENCE.length;
          if (internal.patternIndex === 0) simState.cycleCount += 1;
          internal.step = 'ACQUIRE_PATTERN';
        }
      }
      break;
    }

    case 'CLEARANCE_COUNTDOWN': {
      simState.tick += 1;
      const rem = internal.remaining;
      simState.activePattern = pattern.id;
      simState.activeRoutes = [];
      simState.patternDescription = `All-Red safety clearance (${rem}s): notifyAll() ready for next pattern.`;

      applyPatternToLanes(pattern, 'RED', rem, true);
      simState.safetyInvariantOk = true;

      simState.activeFrame = {
        file: 'JunctionLock.java',
        line: 45,
        threadName: leadThread,
        concept: 'synchronized',
        explanation: `JunctionLock.releaseAll() sets all lanes RED and calls notifyAll() so waiting threads advance safely.`,
        variables: {
          y0: 'RED',
          x1: 'RED',
          z1: 'RED',
          w0: 'RED',
          clearanceRemaining: `${rem}s`,
        },
      };

      pushTrace({
        tick: simState.tick,
        threadName: leadThread,
        concept: 'synchronized',
        file: 'JunctionLock.java',
        line: 45,
        transition: `ALL-RED (${rem}s) -> notifyAll()`,
        details: `Released pattern ${pattern.id}; all 4 lanes held at RED for ${rem}s.`,
        kind: 'lock',
      });

      internal.remaining -= 1;
      if (internal.remaining <= 0) {
        internal.patternIndex = (internal.patternIndex + 1) % PATTERN_SEQUENCE.length;
        if (internal.patternIndex === 0) simState.cycleCount += 1;
        internal.step = 'ACQUIRE_PATTERN';
      }
      break;
    }
  }

  pushTimeline(false);
  broadcast();
}

function triggerConflictTest(): void {
  const currentPattern = PATTERN_SEQUENCE.find((p) => p.id === simState.activePattern) ?? PATTERN_SEQUENCE[0];
  let blockedLane: InboundLane = 'W0';
  let conflictDesc = 'w0 -> x0 conflicts with active y0 -> z0 straight traffic.';

  if (currentPattern.id === 'Y0_RIGHT_W0_LEFT') {
    blockedLane = 'Z1';
    conflictDesc = 'z1 -> x0 blocked because y0 -> w1 crosses the center.';
  } else if (currentPattern.id === 'X1_RIGHT_Y0_LEFT') {
    blockedLane = 'W0';
    conflictDesc = 'w0 -> x0 blocked because x1 -> y1 crosses the center.';
  } else if (currentPattern.id === 'Y0_LEFT_W0_GREEN') {
    blockedLane = 'Z1';
    conflictDesc = 'z1 -> y1 blocked because w0 -> z0 is active.';
  } else if (currentPattern.id === 'NS_STRAIGHT') {
    blockedLane = 'Y0';
    conflictDesc = 'y0 -> z0 blocked because w0 -> x0 is active.';
  } else if (currentPattern.id === 'Z1_LEFT_X1_GREEN') {
    blockedLane = 'Y0';
    conflictDesc = 'y0 -> z0 blocked because x1 -> y1 is active.';
  } else if (currentPattern.id === 'W0_RIGHT_Z1_LEFT') {
    blockedLane = 'X1';
    conflictDesc = 'x1 -> w1 blocked because w0 -> z0 crosses the center.';
  } else if (currentPattern.id === 'Z1_RIGHT_X1_LEFT') {
    blockedLane = 'Y0';
    conflictDesc = 'y0 -> w1 blocked because z1 -> x0 crosses the center.';
  }

  const intruderThread = LANE_META[blockedLane].thread;
  simState.tick += 1;
  simState.conflictAttemptsBlocked += 1;
  simState.lastConflictTick = simState.tick;

  simState.lanes[blockedLane] = {
    ...simState.lanes[blockedLane],
    javaState: 'BLOCKED',
    signal: 'RED',
    activeSubGreens: [],
    activeRoutes: [],
    activeFile: 'SignalColor.java',
    activeLine: 100,
    concept: 'synchronized',
    currentMethod: 'Route.conflictsWith() -> BLOCKED',
    stateSummary: `CONFLICT BLOCKED: ${conflictDesc}`,
  };

  simState.activeFrame = {
    file: 'SignalColor.java',
    line: 100,
    threadName: intruderThread,
    concept: 'synchronized',
    explanation: `Conflict test: ${conflictDesc} JunctionLock keeps ${blockedLane.toLowerCase()} in RED.`,
    variables: {
      activePattern: currentPattern.id,
      blockedLane: blockedLane.toLowerCase(),
      conflictsWith: 'TRUE -> wait()',
    },
  };

  pushTrace({
    tick: simState.tick,
    threadName: intruderThread,
    concept: 'synchronized',
    file: 'SignalColor.java',
    line: 77,
    transition: `CONFLICT BLOCKED (${blockedLane.toLowerCase()})`,
    details: conflictDesc,
    kind: 'conflict',
  });

  pushTimeline(true);
  broadcast();
}

function jumpToPattern(patternId: PhasePatternId): void {
  const idx = PATTERN_SEQUENCE.findIndex((p) => p.id === patternId);
  if (idx < 0) return;
  internal.patternIndex = idx;
  internal.step = 'ACQUIRE_PATTERN';
  stepSimulation();
}

function startTimer(): void {
  if (timer) clearInterval(timer);
  const intervalMs = Math.round(1000 / simState.config.speedMultiplier);
  simState.running = true;
  timer = setInterval(() => {
    stepSimulation();
  }, intervalMs);
  broadcast();
}

function stopTimer(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  simState.running = false;
  broadcast();
}

function loadJavaFiles(): Array<{ name: JavaFileName; code: string }> {
  const names: JavaFileName[] = [
    'SignalColor.java',
    'JunctionLock.java',
    'SignalController.java',
    'TrafficWebServer.java',
  ];
  return names.map((name) => {
    const filePath = path.join(__dirname, 'java', name);
    const code = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : '';
    return { name, code };
  });
}

export async function bootstrapServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/state', (_req, res) => {
    res.json(simState);
  });

  app.get('/api/java-files', (_req, res) => {
    res.json({ files: loadJavaFiles() });
  });

  app.get('/api/download-folder', (req, res) => {
    const scope = req.query.scope === 'folder' ? 'folder' : 'full';
    const projectRoot = path.resolve(__dirname, '../..');
    const zipBuffer = createProjectZipBuffer(projectRoot, scope);
    const filename =
      scope === 'folder' ? 'traffic-signal-system.zip' : 'traffic-signal-system-full.zip';
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.send(zipBuffer);
  });

  app.get('/api/download-report-pdf', async (req, res) => {
    try {
      const q = req.query;
      const students = [
        {
          usn: typeof q.s1usn === 'string' && q.s1usn.trim() ? q.s1usn.trim() : '1CEXXXXXXX',
          name: typeof q.s1name === 'string' && q.s1name.trim() ? q.s1name.trim() : 'Student A',
        },
        {
          usn: typeof q.s2usn === 'string' && q.s2usn.trim() ? q.s2usn.trim() : '1CEXXXXXXX',
          name: typeof q.s2name === 'string' && q.s2name.trim() ? q.s2name.trim() : 'Student B',
        },
        {
          usn: typeof q.s3usn === 'string' && q.s3usn.trim() ? q.s3usn.trim() : '1CEXXXXXXX',
          name: typeof q.s3name === 'string' && q.s3name.trim() ? q.s3name.trim() : 'Student C',
        },
      ];
      const pdfBuffer = await buildMicroProjectReportPdf({
        projectTitle:
          typeof q.title === 'string' && q.title.trim()
            ? q.title.trim()
            : 'Traffic Signal Simulation System (SignalThread)',
        guideName:
          typeof q.guide === 'string' && q.guide.trim()
            ? q.guide.trim()
            : 'Prof. Archana Bhat',
        students,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="SignalThread_Micro_Project_Report.pdf"'
      );
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.send(pdfBuffer);
    } catch {
      res.status(500).json({ error: 'Failed to generate Micro Project PDF report' });
    }
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`data: ${JSON.stringify(simState)}\n\n`);
    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.post('/api/control', (req, res) => {
    const {
      action,
      pattern,
      speedMultiplier,
      greenSeconds,
      yellowSeconds,
      clearanceSeconds,
    } = req.body ?? {};

    switch (action) {
      case 'start': {
        if (!simState.running) startTimer();
        break;
      }
      case 'pause': {
        stopTimer();
        break;
      }
      case 'step': {
        if (simState.running) stopTimer();
        stepSimulation();
        break;
      }
      case 'reset': {
        stopTimer();
        const fresh = createInitialState({ ...simState.config });
        simState = fresh.state;
        internal = fresh.internal;
        broadcast();
        break;
      }
      case 'conflict_test': {
        triggerConflictTest();
        break;
      }
      case 'jump_pattern': {
        if (typeof pattern === 'string') {
          jumpToPattern(pattern as PhasePatternId);
        }
        break;
      }
      case 'update_config': {
        const nextConfig: SimulationConfig = {
          greenSeconds:
            typeof greenSeconds === 'number'
              ? Math.max(2, Math.min(12, Math.round(greenSeconds)))
              : simState.config.greenSeconds,
          yellowSeconds:
            typeof yellowSeconds === 'number'
              ? Math.max(1, Math.min(5, Math.round(yellowSeconds)))
              : simState.config.yellowSeconds,
          clearanceSeconds:
            typeof clearanceSeconds === 'number'
              ? Math.max(0, Math.min(3, Math.round(clearanceSeconds)))
              : simState.config.clearanceSeconds,
          speedMultiplier:
            speedMultiplier === 0.5 || speedMultiplier === 1 || speedMultiplier === 2
              ? speedMultiplier
              : simState.config.speedMultiplier,
        };
        const wasRunning = simState.running;
        simState.config = nextConfig;
        if (wasRunning) startTimer();
        else broadcast();
        break;
      }
      default:
        res.status(400).json({ error: 'Unknown action' });
        return;
    }

    res.json(simState);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '../../dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SignalThread server listening on http://localhost:${port}`);
  });
}
