# SignalThread — Java Traffic Signal Simulation System

Interactive multi-threaded traffic signal simulation and live Java code tracker built around:
- `Thread` (`Thread-Y0`, `Thread-X1`, `Thread-Z1`, `Thread-W0`)
- `Runnable` (`SignalController`)
- `sleep()` (`Thread.sleep(1000L)` deterministic countdown ticks)
- `enums` (`SignalColor`, `SubGreen` (`←`, `↑`, `→`), `Lane`, `Route`, `PhasePattern`)
- `synchronized` / `wait()` / `notifyAll()` (`JunctionLock` mutual exclusion)

## Folder Structure

```text
traffic-signal-system/
├── backend/
│   ├── java/
│   │   ├── SignalColor.java
│   │   ├── JunctionLock.java
│   │   ├── SignalController.java
│   │   └── TrafficWebServer.java
│   ├── simulationServer.ts
│   └── zipExport.ts
└── frontend/
    ├── App.tsx
    ├── index.css
    ├── code-tracker/
    ├── components/
    └── types/
```

## Run the Full Web App (Frontend + Backend)

From the project root:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Run the Pure Java 17+ Backend Standalone

```bash
mkdir -p out
javac -d out traffic-signal-system/backend/java/*.java
java -cp out com.signalthread.traffic.TrafficWebServer
```
