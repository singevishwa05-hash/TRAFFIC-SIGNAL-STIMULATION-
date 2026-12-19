import { Lock, ShieldCheck, AlertTriangle } from 'lucide-react';
import type {
  InboundLane,
  JavaFileName,
  JavaThreadState,
  PhasePatternId,
  RouteId,
  SignalColorName,
  SimulationState,
  SubGreenName,
} from '../types/simulation';

interface JunctionStageProps {
  state: SimulationState;
  onSelectFile: (file: JavaFileName) => void;
  onJumpPattern: (pattern: PhasePatternId) => void;
}

const SIGNAL_STYLES: Record<SignalColorName, { label: string; action: string; textClass: string }> = {
  GREEN: { label: 'GREEN', action: 'GO', textClass: 'text-emerald-700' },
  YELLOW: { label: 'YELLOW', action: 'CAUTION', textClass: 'text-amber-700' },
  RED: { label: 'RED', action: 'STOP', textClass: 'text-rose-700' },
};

const THREAD_STATE_TEXT: Record<JavaThreadState, string> = {
  NEW: 'text-slate-600',
  RUNNABLE: 'text-sky-700',
  TIMED_WAITING: 'text-emerald-700',
  WAITING: 'text-amber-700',
  BLOCKED: 'text-rose-700',
};

const PATTERN_BUTTONS: Array<{ id: PhasePatternId; title: string; hint: string }> = [
  { id: 'EW_STRAIGHT', title: 'y0 → z0', hint: 'w0 RED' },
  { id: 'Y0_LEFT_W0_GREEN', title: 'y0 → x0', hint: 'w0 GREEN' },
  { id: 'X1_RIGHT_Y0_LEFT', title: 'x1 → y1', hint: 'y0→x0 GREEN' },
  { id: 'Y0_RIGHT_W0_LEFT', title: 'y0 → w1', hint: 'w0→y1 · z1 RED' },
  { id: 'NS_STRAIGHT', title: 'w0 → x0', hint: 'y0 RED' },
  { id: 'Z1_LEFT_X1_GREEN', title: 'z1 → w1', hint: 'x1 GREEN' },
  { id: 'W0_RIGHT_Z1_LEFT', title: 'w0 → z0', hint: 'z1→w1 GREEN' },
  { id: 'Z1_RIGHT_X1_LEFT', title: 'z1 → x0', hint: 'x1→z0 GREEN' },
];

const ROUTE_LABEL: Record<RouteId, string> = {
  Y0_TO_X0: 'y0→x0 (L)',
  Y0_TO_Z0: 'y0→z0 (S)',
  Y0_TO_W1: 'y0→w1 (R)',
  W0_TO_Y1: 'w0→y1 (L)',
  W0_TO_X0: 'w0→x0 (S)',
  W0_TO_Z0: 'w0→z0 (R)',
  Z1_TO_W1: 'z1→w1 (L)',
  Z1_TO_Y1: 'z1→y1 (S)',
  Z1_TO_X0: 'z1→x0 (R)',
  X1_TO_Z0: 'x1→z0 (L)',
  X1_TO_W1: 'x1→w1 (S)',
  X1_TO_Y1: 'x1→y1 (R)',
};

const ROUTE_PATHS: Record<RouteId, { d: string; color: string }> = {
  // From y0 (West top lane y=190, going East)
  Y0_TO_Z0: { d: 'M 140 190 L 420 190', color: '#10B981' },
  Y0_TO_X0: { d: 'M 155 190 Q 250 190 250 105', color: '#14B8A6' },
  Y0_TO_W1: { d: 'M 155 190 Q 310 190 310 335', color: '#0EA5E9' },
  // From w0 (South left lane x=250, going North)
  W0_TO_X0: { d: 'M 250 345 L 250 95', color: '#10B981' },
  W0_TO_Y1: { d: 'M 250 330 Q 250 250 145 250', color: '#14B8A6' },
  W0_TO_Z0: { d: 'M 250 330 Q 250 190 415 190', color: '#0EA5E9' },
  // From z1 (East bottom lane y=250, going West)
  Z1_TO_Y1: { d: 'M 420 250 L 140 250', color: '#10B981' },
  Z1_TO_W1: { d: 'M 405 250 Q 310 250 310 335', color: '#14B8A6' },
  Z1_TO_X0: { d: 'M 405 250 Q 250 250 250 105', color: '#0EA5E9' },
  // From x1 (North right lane x=310, going South)
  X1_TO_W1: { d: 'M 310 95 L 310 345', color: '#10B981' },
  X1_TO_Z0: { d: 'M 310 110 Q 310 190 415 190', color: '#14B8A6' },
  X1_TO_Y1: { d: 'M 310 110 Q 310 250 145 250', color: '#0EA5E9' },
};

function SignalHeadSvg({
  x,
  y,
  signal,
  activeSubGreens,
  laneCode,
  countdown,
}: {
  x: number;
  y: number;
  signal: SignalColorName;
  activeSubGreens: SubGreenName[];
  laneCode: string;
  countdown: number;
}) {
  const leftLit = signal === 'GREEN' && activeSubGreens.includes('LEFT_ARROW');
  const straightLit = signal === 'GREEN' && activeSubGreens.includes('STRAIGHT_ARROW');
  const rightLit = signal === 'GREEN' && activeSubGreens.includes('RIGHT_ARROW');
  const isRed = signal === 'RED';
  const isYellow = signal === 'YELLOW';

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Five-Lamp Housing: Top (Red + Yellow) & Bottom (Left, Straight, Right Sub-Greens) */}
      <rect
        x={0}
        y={0}
        width={82}
        height={64}
        rx={7}
        fill="#0F172A"
        stroke="#334155"
        strokeWidth={1.5}
      />

      {/* Row 1: Main Red & Yellow Lamps */}
      <circle
        cx={25}
        cy={17}
        r={8.5}
        fill={isRed ? '#EF4444' : '#1E293B'}
        stroke={isRed ? '#FCA5A5' : '#475569'}
        strokeWidth={isRed ? 1.5 : 1}
      />
      <text
        x={25}
        y={20}
        textAnchor="middle"
        className="font-mono text-[8px] font-bold"
        fill={isRed ? '#FFFFFF' : '#64748B'}
      >
        R
      </text>

      <circle
        cx={57}
        cy={17}
        r={8.5}
        fill={isYellow ? '#F59E0B' : '#1E293B'}
        stroke={isYellow ? '#FDE68A' : '#475569'}
        strokeWidth={isYellow ? 1.5 : 1}
      />
      <text
        x={57}
        y={20}
        textAnchor="middle"
        className="font-mono text-[8px] font-bold"
        fill={isYellow ? '#0F172A' : '#64748B'}
      >
        Y
      </text>

      {/* Row 2: Three Sub-Green Arrow Lamps (Left, Straight, Right) */}
      {/* Left Arrow Sub-Green */}
      <circle
        cx={16}
        cy={45}
        r={9.5}
        fill={leftLit ? '#10B981' : '#1E293B'}
        stroke={leftLit ? '#6EE7B7' : '#475569'}
        strokeWidth={leftLit ? 1.5 : 1}
      />
      <path
        d="M 20 45 L 12 45 M 15 41.5 L 11.5 45 L 15 48.5"
        fill="none"
        stroke={leftLit ? '#FFFFFF' : '#64748B'}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Straight Arrow Sub-Green */}
      <circle
        cx={41}
        cy={45}
        r={9.5}
        fill={straightLit ? '#10B981' : '#1E293B'}
        stroke={straightLit ? '#6EE7B7' : '#475569'}
        strokeWidth={straightLit ? 1.5 : 1}
      />
      <path
        d="M 41 49.5 L 41 40.5 M 37.5 44 L 41 40.5 L 44.5 44"
        fill="none"
        stroke={straightLit ? '#FFFFFF' : '#64748B'}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right Arrow Sub-Green */}
      <circle
        cx={66}
        cy={45}
        r={9.5}
        fill={rightLit ? '#10B981' : '#1E293B'}
        stroke={rightLit ? '#6EE7B7' : '#475569'}
        strokeWidth={rightLit ? 1.5 : 1}
      />
      <path
        d="M 62 45 L 70 45 M 67 41.5 L 70.5 45 L 67 48.5"
        fill="none"
        stroke={rightLit ? '#FFFFFF' : '#64748B'}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Lane Code & Countdown Readout */}
      <rect
        x={0}
        y={68}
        width={82}
        height={20}
        rx={4}
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth={1}
      />
      <text
        x={41}
        y={81}
        textAnchor="middle"
        className="font-mono text-[10px] font-semibold"
        fill="#0F172A"
      >
        {laneCode} · {countdown > 0 ? `${countdown}s` : signal.slice(0, 3)}
      </text>
    </g>
  );
}

export function JunctionStage({ state, onSelectFile, onJumpPattern }: JunctionStageProps) {
  const y0 = state.lanes.Y0;
  const x1 = state.lanes.X1;
  const z1 = state.lanes.Z1;
  const w0 = state.lanes.W0;

  const has = (id: RouteId) => state.activeRoutes.includes(id);
  const recentConflict = state.lastConflictTick === state.tick && state.tick > 0;

  const laneOrder: InboundLane[] = ['Y0', 'W0', 'Z1', 'X1'];

  return (
    <div id="junction" className="flex flex-col gap-5">
      {/* Interactive 4-Way Intersection Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Lane Conflict Matrix &amp; Sub-Green Arrow Signals
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {state.patternDescription}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-700">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-semibold text-slate-900">{state.activePattern}</span>
          </div>
        </div>

        {recentConflict && (
          <div className="mt-4 flex items-center gap-2.5 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Conflict Prevented:</strong>{' '}
              <span className="font-mono">Route.conflictsWith()</span> kept the crossing lane in{' '}
              <span className="font-mono">RED</span>.
            </span>
          </div>
        )}

        <div className="mt-4 relative flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden p-3">
          <svg
            viewBox="0 0 560 440"
            className="w-full max-w-[560px] h-auto select-none"
            role="img"
            aria-label="Left-hand traffic four-way junction with Red, Yellow, and Left Straight Right sub-green arrow signals"
          >
            <defs>
              <marker id="arrow-emerald" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#10B981" />
              </marker>
              <marker id="arrow-teal" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#14B8A6" />
              </marker>
              <marker id="arrow-sky" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#0EA5E9" />
              </marker>
            </defs>

            {/* Quadrant Blocks */}
            <rect width="560" height="440" fill="#F1F5F9" />
            <rect x="14" y="14" width="196" height="136" rx="10" fill="#E2E8F0" />
            <rect x="350" y="14" width="196" height="136" rx="10" fill="#E2E8F0" />
            <rect x="14" y="290" width="196" height="136" rx="10" fill="#E2E8F0" />
            <rect x="350" y="290" width="196" height="136" rx="10" fill="#E2E8F0" />

            {/* Vertical Road (x=220..340, center=280) */}
            <rect x="220" y="0" width="120" height="440" fill="#334155" />
            {/* Horizontal Road (y=160..280, center=220) */}
            <rect x="0" y="160" width="560" height="120" fill="#334155" />
            {/* Junction Box */}
            <rect x="220" y="160" width="120" height="120" fill="#1E293B" />

            {/* Dashed Center Dividers */}
            <line x1="280" y1="0" x2="280" y2="154" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />
            <line x1="280" y1="286" x2="280" y2="440" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />
            <line x1="0" y1="220" x2="214" y2="220" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />
            <line x1="346" y1="220" x2="560" y2="220" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />

            {/* Stop Lines on Inbound Halves */}
            <line x1="214" y1="164" x2="214" y2="216" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="284" y1="154" x2="336" y2="154" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="346" y1="224" x2="346" y2="276" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="224" y1="286" x2="276" y2="286" stroke="#FFFFFF" strokeWidth="4" />

            {/* Lane Labels */}
            <rect x="232" y="12" width="36" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="250" y="27" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#F8FAFC">
              x0 ↑
            </text>
            <rect x="292" y="12" width="36" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="310" y="27" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#38BDF8">
              x1 ↓
            </text>

            <rect x="232" y="406" width="36" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="250" y="421" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#38BDF8">
              w0 ↑
            </text>
            <rect x="292" y="406" width="36" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="310" y="421" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#F8FAFC">
              w1 ↓
            </text>

            <rect x="14" y="178" width="40" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="34" y="193" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#38BDF8">
              y0 →
            </text>
            <rect x="14" y="239" width="40" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="34" y="254" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#F8FAFC">
              y1 ←
            </text>

            <rect x="506" y="178" width="40" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="526" y="193" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#F8FAFC">
              z0 →
            </text>
            <rect x="506" y="239" width="40" height="22" rx="4" fill="#0F172A" opacity="0.85" />
            <text x="526" y="254" textAnchor="middle" className="font-mono text-[11px] font-bold" fill="#38BDF8">
              z1 ←
            </text>

            {/* ACTIVE ROUTE PATHS */}
            {state.activeRoutes.map((routeId) => {
              const spec = ROUTE_PATHS[routeId];
              const marker =
                spec.color === '#14B8A6'
                  ? 'url(#arrow-teal)'
                  : spec.color === '#0EA5E9'
                    ? 'url(#arrow-sky)'
                    : 'url(#arrow-emerald)';
              return (
                <path
                  key={routeId}
                  d={spec.d}
                  fill="none"
                  stroke={spec.color}
                  strokeWidth="4"
                  strokeDasharray="8 5"
                  markerEnd={marker}
                />
              );
            })}

            {/* ANIMATED VEHICLES */}
            <g
              style={{
                transform: has('Y0_TO_Z0')
                  ? 'translate(230px, 0px)'
                  : has('Y0_TO_W1')
                    ? 'translate(132px, 125px)'
                    : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="148" y="182" width="32" height="16" rx="4" fill="#0284C7" />
              <rect x="171" y="184" width="6" height="12" rx="1.5" fill="#BAE6FD" />
            </g>
            <g
              style={{
                transform: has('Y0_TO_X0') ? 'translate(76px, -84px)' : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="174" y="166" width="22" height="13" rx="3" fill="#0D9488" />
            </g>

            <g
              style={{
                transform: has('W0_TO_X0')
                  ? 'translate(0px, -220px)'
                  : has('W0_TO_Z0')
                    ? 'translate(135px, -128px)'
                    : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="242" y="312" width="16" height="32" rx="4" fill="#0D9488" />
              <rect x="244" y="315" width="12" height="6" rx="1.5" fill="#CCFBF1" />
            </g>
            <g
              style={{
                transform: has('W0_TO_Y1') ? 'translate(-88px, -68px)' : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="226" y="302" width="13" height="22" rx="3" fill="#14B8A6" />
            </g>

            <g
              style={{
                transform: has('Z1_TO_Y1')
                  ? 'translate(-230px, 0px)'
                  : has('Z1_TO_X0')
                    ? 'translate(-132px, -125px)'
                    : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="378" y="242" width="32" height="16" rx="4" fill="#475569" />
              <rect x="381" y="244" width="6" height="12" rx="1.5" fill="#E2E8F0" />
            </g>
            <g
              style={{
                transform: has('Z1_TO_W1') ? 'translate(-76px, 84px)' : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="364" y="261" width="22" height="13" rx="3" fill="#0F766E" />
            </g>

            <g
              style={{
                transform: has('X1_TO_W1')
                  ? 'translate(0px, 220px)'
                  : has('X1_TO_Y1')
                    ? 'translate(-135px, 128px)'
                    : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="302" y="96" width="16" height="32" rx="4" fill="#64748B" />
              <rect x="304" y="119" width="12" height="6" rx="1.5" fill="#F1F5F9" />
            </g>
            <g
              style={{
                transform: has('X1_TO_Z0') ? 'translate(88px, 68px)' : 'translate(0px, 0px)',
                transition: 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="321" y="116" width="13" height="22" rx="3" fill="#0D9488" />
            </g>

            {/* 4 Five-Lamp Signal Heads (Red + Yellow + Left/Straight/Right Sub-Greens) */}
            <SignalHeadSvg
              x={116}
              y={46}
              signal={y0.signal}
              activeSubGreens={y0.activeSubGreens}
              laneCode="y0"
              countdown={y0.remainingSeconds}
            />
            <SignalHeadSvg
              x={362}
              y={46}
              signal={x1.signal}
              activeSubGreens={x1.activeSubGreens}
              laneCode="x1"
              countdown={x1.remainingSeconds}
            />
            <SignalHeadSvg
              x={362}
              y={304}
              signal={z1.signal}
              activeSubGreens={z1.activeSubGreens}
              laneCode="z1"
              countdown={z1.remainingSeconds}
            />
            <SignalHeadSvg
              x={116}
              y={304}
              signal={w0.signal}
              activeSubGreens={w0.activeSubGreens}
              laneCode="w0"
              countdown={w0.remainingSeconds}
            />
          </svg>
        </div>

        {/* Sub-Green Arrow Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono">
              <strong className="text-rose-700">R</strong> Red Stop
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono">
              <strong className="text-amber-700">Y</strong> Yellow Caution
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono">
              <strong className="text-emerald-700">← ↑ →</strong> Left / Straight / Right Sub-Greens
            </span>
          </div>
        </div>

        {/* Interactive Pattern Selector */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-600 mb-2">
            Jump to Route Rule Pattern:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PATTERN_BUTTONS.map((btn) => {
              const isCurrent = state.activePattern === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onJumpPattern(btn.id)}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-sky-50 border-sky-300 text-sky-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{btn.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{btn.hint}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Lane Thread Cards with Sub-Green Arrow Readout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {laneOrder.map((laneId) => {
          const thread = state.lanes[laneId];
          const sigStyle = SIGNAL_STYLES[thread.signal];
          const isActiveThread = state.activeFrame.threadName === thread.name;
          const leftOn = thread.signal === 'GREEN' && thread.activeSubGreens.includes('LEFT_ARROW');
          const straightOn = thread.signal === 'GREEN' && thread.activeSubGreens.includes('STRAIGHT_ARROW');
          const rightOn = thread.signal === 'GREEN' && thread.activeSubGreens.includes('RIGHT_ARROW');

          return (
            <div
              key={thread.name}
              className={`bg-white border rounded-xl p-3.5 transition-colors ${
                isActiveThread ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900 text-sm">
                      {thread.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{thread.lane.toLowerCase()}</span>
                  </div>
                  <div className="mt-1 text-xs font-mono">
                    State:{' '}
                    <span className={`font-semibold ${THREAD_STATE_TEXT[thread.javaState]}`}>
                      {thread.javaState}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-xs font-mono font-bold ${sigStyle.textClass}`}>
                    {sigStyle.label} · {sigStyle.action}
                  </div>
                  <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 leading-tight mt-0.5">
                    {thread.remainingSeconds}s
                  </div>
                </div>
              </div>

              {/* Three Sub-Green Arrows Status */}
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                <span className={leftOn ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  ← Left: {leftOn ? 'ON' : 'OFF'}
                </span>
                <span className={straightOn ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  ↑ Straight: {straightOn ? 'ON' : 'OFF'}
                </span>
                <span className={rightOn ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  → Right: {rightOn ? 'ON' : 'OFF'}
                </span>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 truncate" title={thread.stateSummary}>
                  {thread.stateSummary}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectFile(thread.activeFile)}
                  className="font-mono text-sky-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {thread.activeFile}:{thread.activeLine}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Safety Invariant Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Active routes:{' '}
            <span className="font-mono text-slate-900">
              {state.activeRoutes.length > 0
                ? state.activeRoutes.map((r) => ROUTE_LABEL[r]).join(', ')
                : 'ALL RED'}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
