export type SignalColorName = 'RED' | 'YELLOW' | 'GREEN';
export type SubGreenName = 'LEFT_ARROW' | 'STRAIGHT_ARROW' | 'RIGHT_ARROW';
export type InboundLane = 'Y0' | 'X1' | 'Z1' | 'W0';
export type OutboundLane = 'Z0' | 'X0' | 'W1' | 'Y1';
export type RouteId =
  | 'Y0_TO_X0'
  | 'Y0_TO_Z0'
  | 'Y0_TO_W1'
  | 'W0_TO_Y1'
  | 'W0_TO_X0'
  | 'W0_TO_Z0'
  | 'Z1_TO_W1'
  | 'Z1_TO_Y1'
  | 'Z1_TO_X0'
  | 'X1_TO_Z0'
  | 'X1_TO_W1'
  | 'X1_TO_Y1';

export type PhasePatternId =
  | 'EW_STRAIGHT'
  | 'Y0_LEFT_W0_GREEN'
  | 'X1_RIGHT_Y0_LEFT'
  | 'Y0_RIGHT_W0_LEFT'
  | 'NS_STRAIGHT'
  | 'Z1_LEFT_X1_GREEN'
  | 'W0_RIGHT_Z1_LEFT'
  | 'Z1_RIGHT_X1_LEFT';

export type JavaThreadState = 'NEW' | 'RUNNABLE' | 'TIMED_WAITING' | 'WAITING' | 'BLOCKED';
export type JavaConceptTag = 'Thread' | 'Runnable' | 'sleep()' | 'enums' | 'synchronized';
export type JavaFileName =
  | 'SignalColor.java'
  | 'JunctionLock.java'
  | 'SignalController.java'
  | 'TrafficWebServer.java';

export type ThreadName = 'Thread-Y0' | 'Thread-X1' | 'Thread-Z1' | 'Thread-W0';

export interface LaneThreadSnapshot {
  name: ThreadName;
  lane: InboundLane;
  laneLabel: string;
  javaState: JavaThreadState;
  signal: SignalColorName;
  activeSubGreens: SubGreenName[];
  activeRoutes: RouteId[];
  remainingSeconds: number;
  currentMethod: string;
  activeFile: JavaFileName;
  activeLine: number;
  concept: JavaConceptTag;
  stateSummary: string;
}

export interface CodeExecutionFrame {
  file: JavaFileName;
  line: number;
  threadName: ThreadName;
  concept: JavaConceptTag;
  explanation: string;
  variables: Record<string, string | number>;
}

export interface TimelineBlock {
  tick: number;
  pattern: PhasePatternId;
  y0Signal: SignalColorName;
  w0Signal: SignalColorName;
  z1Signal: SignalColorName;
  x1Signal: SignalColorName;
  conflictPrevented?: boolean;
}

export interface TraceEvent {
  id: number;
  tick: number;
  timestamp: string;
  threadName: ThreadName | 'System';
  concept: JavaConceptTag;
  file: JavaFileName;
  line: number;
  transition: string;
  details: string;
  kind: 'lock' | 'sleep' | 'enum' | 'conflict' | 'boot';
}

export interface SimulationConfig {
  greenSeconds: number;
  yellowSeconds: number;
  clearanceSeconds: number;
  speedMultiplier: 0.5 | 1 | 2;
}

export interface SimulationState {
  running: boolean;
  tick: number;
  cycleCount: number;
  activePattern: PhasePatternId;
  activeRoutes: RouteId[];
  patternDescription: string;
  safetyInvariantOk: boolean;
  conflictAttemptsBlocked: number;
  lastConflictTick: number | null;
  lanes: Record<InboundLane, LaneThreadSnapshot>;
  activeFrame: CodeExecutionFrame;
  config: SimulationConfig;
  timeline: TimelineBlock[];
  traces: TraceEvent[];
}

export interface JavaSourceFile {
  name: JavaFileName;
  packageName: string;
  conceptFocus: string;
  code: string;
}
