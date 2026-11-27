import client from "prom-client";
import crypto from "crypto";

// Collect default Node.js CPU, Memory, and Event Loop metrics
client.collectDefaultMetrics();

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code", "service"],
  buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5, 15], // Includes 5s-15s buckets for slow flight/hotel APIs
});

export const setupMonitoring = (app, serviceName) => {
  // 1. Attach Correlation ID & Track Latency
  app.use((req, res, next) => {
    req.correlationId = req.headers["x-correlation-id"] || crypto.randomUUID();
    res.setHeader("x-correlation-id", req.correlationId);

    const end = httpRequestDuration.startTimer();
    res.on("finish", () => {
      const route = req.route ? req.route.path : req.path;
      end({
        method: req.method,
        route,
        status_code: res.statusCode,
        service: serviceName,
      });
    });
    next();
  });

  // 2. Expose /metrics endpoint for Prometheus (keep internal, block in Nginx public routes)
  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", client.register.contentType);
    res.end(await client.register.metrics());
  });
};
