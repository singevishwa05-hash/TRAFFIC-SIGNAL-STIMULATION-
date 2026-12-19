package com.signalthread.traffic;

import com.signalthread.traffic.SignalColor.Lane;
import com.signalthread.traffic.SignalColor.PhasePattern;
import com.signalthread.traffic.SignalColor.Route;
import com.signalthread.traffic.SignalColor.SubGreen;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public class JunctionLock {
    private PhasePattern activePattern = null;
    private final Map<Lane, SignalColor> laneSignals = new EnumMap<>(Lane.class);
    private final Map<Lane, Set<SubGreen>> laneSubGreens = new EnumMap<>(Lane.class);
    private final Set<Route> activeRoutes = EnumSet.noneOf(Route.class);

    public JunctionLock() {
        for (Lane lane : ListOfInbound()) {
            laneSignals.put(lane, SignalColor.RED);
            laneSubGreens.put(lane, EnumSet.noneOf(SubGreen.class));
        }
    }

    public synchronized void acquirePattern(PhasePattern pattern, Lane lane)
            throws InterruptedException {
        while (activePattern != null && !pattern.getGreenRoutes().stream()
                .anyMatch(r -> r.getFrom() == lane)) {
            wait();
        }
        activePattern = pattern;
        activeRoutes.clear();
        activeRoutes.addAll(pattern.getGreenRoutes());
        syncSignalsFromRoutes();
        verifyNoConflicts();
    }

    public synchronized void setLaneColor(Lane lane, SignalColor color) {
        laneSignals.put(lane, color);
        if (color != SignalColor.GREEN) {
            activeRoutes.removeIf(r -> r.getFrom() == lane);
            laneSubGreens.put(lane, EnumSet.noneOf(SubGreen.class));
        }
    }

    public synchronized void releaseAll() {
        activePattern = null;
        activeRoutes.clear();
        syncSignalsFromRoutes();
        notifyAll();
    }

    private void syncSignalsFromRoutes() {
        for (Lane lane : ListOfInbound()) {
            Set<SubGreen> arrows = EnumSet.noneOf(SubGreen.class);
            for (Route r : activeRoutes) {
                if (r.getFrom() == lane) {
                    arrows.add(r.getSubGreen());
                }
            }
            laneSubGreens.put(lane, arrows);
            laneSignals.put(lane, arrows.isEmpty() ? SignalColor.RED : SignalColor.GREEN);
        }
    }

    private void verifyNoConflicts() {
        for (Route a : activeRoutes) {
            for (Route b : activeRoutes) {
                if (a.conflictsWith(b)) {
                    throw new IllegalStateException(
                            "CONFLICT VIOLATION: " + a + " conflicts with " + b);
                }
            }
        }
    }

    private static Lane[] ListOfInbound() {
        return new Lane[] { Lane.Y0, Lane.X1, Lane.Z1, Lane.W0 };
    }

    public synchronized Map<Lane, SignalColor> snapshotSignals() {
        return new EnumMap<>(laneSignals);
    }

    public synchronized Map<Lane, Set<SubGreen>> snapshotSubGreens() {
        return new EnumMap<>(laneSubGreens);
    }
}
