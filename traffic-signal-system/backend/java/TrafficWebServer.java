package com.signalthread.traffic;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class TrafficWebServer {
    private static final List<OutputStream> sseClients = new CopyOnWriteArrayList<>();
    private static final JunctionLock junctionLock = new JunctionLock();

    public static void main(String[] args) throws IOException {
        SignalController coordinator = new SignalController(junctionLock, 4, 2, 1);

        Thread y0Thread = new Thread(coordinator, "Thread-Y0");
        Thread x1Thread = new Thread(coordinator, "Thread-X1");
        Thread z1Thread = new Thread(coordinator, "Thread-Z1");
        Thread w0Thread = new Thread(coordinator, "Thread-W0");

        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        server.createContext("/api/state", exchange -> {
            String json = buildStateJson();
            byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        y0Thread.start();
        x1Thread.start();
        z1Thread.start();
        w0Thread.start();
    }

    public static void broadcastStep(
            String threadName,
            SignalColor.PhasePattern pattern,
            SignalColor color,
            int remaining) {
        String event = String.format(
                "data: {\"thread\":\"%s\",\"pattern\":\"%s\",\"color\":\"%s\",\"remaining\":%d}%n%n",
                threadName, pattern.name(), color.name(), remaining);
        byte[] payload = event.getBytes(StandardCharsets.UTF_8);
        for (OutputStream client : sseClients) {
            try {
                client.write(payload);
                client.flush();
            } catch (IOException ignored) {
                sseClients.remove(client);
            }
        }
    }

    private static String buildStateJson() {
        return "{\"signals\":" + junctionLock.snapshotSignals().toString() + "}";
    }
}
