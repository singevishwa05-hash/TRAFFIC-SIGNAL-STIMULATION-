package com.signalthread.traffic;

import com.signalthread.traffic.SignalColor.Lane;
import com.signalthread.traffic.SignalColor.PhasePattern;

public class SignalController implements Runnable {
    private final JunctionLock lock;
    private final int greenSeconds;
    private final int yellowSeconds;
    private final int clearanceSeconds;
    private volatile boolean running = true;

    public SignalController(
            JunctionLock lock,
            int greenSeconds,
            int yellowSeconds,
            int clearanceSeconds) {
        this.lock = lock;
        this.greenSeconds = greenSeconds;
        this.yellowSeconds = yellowSeconds;
        this.clearanceSeconds = clearanceSeconds;
    }

    @Override
    public void run() {
        PhasePattern[] sequence = PhasePattern.values();
        int idx = 0;
        try {
            while (running && !Thread.currentThread().isInterrupted()) {
                PhasePattern pattern = sequence[idx % sequence.length];
                Lane leadLane = pattern.getGreenRoutes().iterator().next().getFrom();

                lock.acquirePattern(pattern, leadLane);
                countdown(pattern, SignalColor.GREEN, greenSeconds);

                for (Lane lane : new Lane[] { Lane.Y0, Lane.X1, Lane.Z1, Lane.W0 }) {
                    if (lock.snapshotSignals().get(lane) == SignalColor.GREEN) {
                        lock.setLaneColor(lane, SignalColor.YELLOW);
                    }
                }
                countdown(pattern, SignalColor.YELLOW, yellowSeconds);

                lock.releaseAll();
                countdown(pattern, SignalColor.RED, clearanceSeconds);
                idx++;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private void countdown(PhasePattern pattern, SignalColor color, int seconds)
            throws InterruptedException {
        for (int remaining = seconds; remaining > 0; remaining--) {
            TrafficWebServer.broadcastStep(
                    Thread.currentThread().getName(),
                    pattern,
                    color,
                    remaining);
            Thread.sleep(1000L);
        }
    }

    public void stopController() {
        running = false;
    }
}
