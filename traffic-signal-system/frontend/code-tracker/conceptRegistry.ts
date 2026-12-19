import type { JavaConceptTag, JavaFileName } from '../types/simulation';

export interface TrackedFileMeta {
  name: JavaFileName;
  folder: 'backend/java';
  conceptFocus: string;
  role: string;
}

export const TRACKED_FOLDER_NAME = 'backend/java';

export const TRACKED_FILES_META: TrackedFileMeta[] = [
  {
    name: 'SignalColor.java',
    folder: 'backend/java',
    conceptFocus: 'enums · SubGreen (← ↑ →), Lane, Route & PhasePattern',
    role: 'Defines signal colors, 3 sub-green arrow lamps, 12 LHT routes, and conflict rules.',
  },
  {
    name: 'JunctionLock.java',
    folder: 'backend/java',
    conceptFocus: 'synchronized · wait() & notifyAll()',
    role: 'Shared monitor enforcing mutual exclusion so crossing routes stay RED.',
  },
  {
    name: 'SignalController.java',
    folder: 'backend/java',
    conceptFocus: 'Runnable · Thread.sleep(1000L)',
    role: 'Executes Green, Yellow, and All-Red countdown loops via sleep().',
  },
  {
    name: 'TrafficWebServer.java',
    folder: 'backend/java',
    conceptFocus: 'Thread · 4 Lane Threads & HttpServer',
    role: 'Starts Thread-Y0, Thread-X1, Thread-Z1, Thread-W0 and broadcasts SSE events.',
  },
];

export const CONCEPT_DESCRIPTIONS: Record<JavaConceptTag, string> = {
  Thread: 'java.lang.Thread runs each inbound lane controller independently on its own call stack.',
  Runnable: 'SignalController implements Runnable to separate countdown logic from Thread scheduling.',
  'sleep()': 'Thread.sleep(1000L) transitions the thread into TIMED_WAITING for deterministic 1s ticks.',
  enums: 'SignalColor, SubGreen, Lane, and Route enums enforce type-safe states and transitions.',
  synchronized: 'JunctionLock uses synchronized + wait()/notifyAll() to block conflicting green routes.',
};
