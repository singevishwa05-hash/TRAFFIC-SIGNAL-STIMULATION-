package com.signalthread.traffic;

import java.util.EnumSet;
import java.util.Set;

public enum SignalColor {
    RED("STOP"),
    GREEN("GO"),
    YELLOW("CAUTION");

    private final String actionLabel;

    SignalColor(String actionLabel) {
        this.actionLabel = actionLabel;
    }

    public String getActionLabel() {
        return actionLabel;
    }

    public enum SubGreen {
        LEFT_ARROW("← Left Green"),
        STRAIGHT_ARROW("↑ Straight Green"),
        RIGHT_ARROW("→ Right Green");

        private final String arrowLabel;

        SubGreen(String arrowLabel) {
            this.arrowLabel = arrowLabel;
        }

        public String getArrowLabel() {
            return arrowLabel;
        }
    }

    public enum Lane {
        Y0("y0", "West Inbound →"),
        Y1("y1", "West Outbound ←"),
        X0("x0", "North Outbound ↑"),
        X1("x1", "North Inbound ↓"),
        Z0("z0", "East Outbound →"),
        Z1("z1", "East Inbound ←"),
        W0("w0", "South Inbound ↑"),
        W1("w1", "South Outbound ↓");

        private final String code;
        private final String label;

        Lane(String code, String label) {
            this.code = code;
            this.label = label;
        }

        public String getCode() {
            return code;
        }

        public String getLabel() {
            return label;
        }
    }

    public enum Route {
        Y0_TO_X0(Lane.Y0, Lane.X0, SubGreen.LEFT_ARROW),
        Y0_TO_Z0(Lane.Y0, Lane.Z0, SubGreen.STRAIGHT_ARROW),
        Y0_TO_W1(Lane.Y0, Lane.W1, SubGreen.RIGHT_ARROW),
        W0_TO_Y1(Lane.W0, Lane.Y1, SubGreen.LEFT_ARROW),
        W0_TO_X0(Lane.W0, Lane.X0, SubGreen.STRAIGHT_ARROW),
        W0_TO_Z0(Lane.W0, Lane.Z0, SubGreen.RIGHT_ARROW),
        Z1_TO_W1(Lane.Z1, Lane.W1, SubGreen.LEFT_ARROW),
        Z1_TO_Y1(Lane.Z1, Lane.Y1, SubGreen.STRAIGHT_ARROW),
        Z1_TO_X0(Lane.Z1, Lane.X0, SubGreen.RIGHT_ARROW),
        X1_TO_Z0(Lane.X1, Lane.Z0, SubGreen.LEFT_ARROW),
        X1_TO_W1(Lane.X1, Lane.W1, SubGreen.STRAIGHT_ARROW),
        X1_TO_Y1(Lane.X1, Lane.Y1, SubGreen.RIGHT_ARROW);

        private final Lane from;
        private final Lane to;
        private final SubGreen subGreen;

        Route(Lane from, Lane to, SubGreen subGreen) {
            this.from = from;
            this.to = to;
            this.subGreen = subGreen;
        }

        public Lane getFrom() {
            return from;
        }

        public Lane getTo() {
            return to;
        }

        public SubGreen getSubGreen() {
            return subGreen;
        }

        public boolean conflictsWith(Route other) {
            if (this == other || this.from == other.from) return false;
            return switch (this) {
                case Y0_TO_Z0 -> other.from == Lane.W0 || other.from == Lane.X1 || other == Z1_TO_X0;
                case Y0_TO_X0 -> other == W0_TO_X0 || other == Z1_TO_X0;
                case Y0_TO_W1 -> other.from == Lane.Z1 || other.from == Lane.X1 || other == W0_TO_X0 || other == W0_TO_Z0;
                case W0_TO_X0 -> other.from == Lane.Y0 || other.from == Lane.Z1 || other == X1_TO_Y1;
                case W0_TO_Y1 -> other == X1_TO_Y1 || other == Z1_TO_Y1;
                case W0_TO_Z0 -> other.from == Lane.X1 || other == Y0_TO_Z0 || other == Y0_TO_W1 || other == Z1_TO_Y1 || other == Z1_TO_X0;
                case Z1_TO_Y1 -> other.from == Lane.W0 || other.from == Lane.X1 || other == Y0_TO_W1;
                case Z1_TO_W1 -> other == X1_TO_W1 || other == Y0_TO_W1;
                case Z1_TO_X0 -> other.from == Lane.Y0 || other.from == Lane.W0 || other == X1_TO_W1 || other == X1_TO_Y1;
                case X1_TO_W1 -> other.from == Lane.Y0 || other.from == Lane.Z1 || other == W0_TO_Z0;
                case X1_TO_Z0 -> other == Y0_TO_Z0 || other == W0_TO_Z0;
                case X1_TO_Y1 -> other.from == Lane.W0 || other == Z1_TO_Y1 || other == Z1_TO_X0 || other == Y0_TO_Z0 || other == Y0_TO_W1;
            };
        }
    }

    public enum PhasePattern {
        EW_STRAIGHT(EnumSet.of(Route.Y0_TO_Z0, Route.Y0_TO_X0, Route.Z1_TO_Y1, Route.Z1_TO_W1)),
        Y0_LEFT_W0_GREEN(EnumSet.of(Route.Y0_TO_X0, Route.W0_TO_Z0, Route.W0_TO_Y1)),
        X1_RIGHT_Y0_LEFT(EnumSet.of(Route.X1_TO_Y1, Route.X1_TO_Z0, Route.Y0_TO_X0)),
        Y0_RIGHT_W0_LEFT(EnumSet.of(Route.Y0_TO_W1, Route.Y0_TO_X0, Route.W0_TO_Y1)),
        NS_STRAIGHT(EnumSet.of(Route.W0_TO_X0, Route.W0_TO_Y1, Route.X1_TO_W1, Route.X1_TO_Z0)),
        Z1_LEFT_X1_GREEN(EnumSet.of(Route.Z1_TO_W1, Route.X1_TO_Y1, Route.X1_TO_Z0)),
        W0_RIGHT_Z1_LEFT(EnumSet.of(Route.W0_TO_Z0, Route.W0_TO_Y1, Route.Z1_TO_W1)),
        Z1_RIGHT_X1_LEFT(EnumSet.of(Route.Z1_TO_X0, Route.Z1_TO_W1, Route.X1_TO_Z0));

        private final Set<Route> greenRoutes;

        PhasePattern(Set<Route> greenRoutes) {
            this.greenRoutes = greenRoutes;
        }

        public Set<Route> getGreenRoutes() {
            return greenRoutes;
        }
    }
}
