import "./telemetry.js";
import express from "express";
import client from "prom-client";
import pino from "pino";
import { context, trace } from "@opentelemetry/api";

const app = express();
const logger = pino({ level: process.env.LOG_LEVEL || "info" });

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const requestHistogram = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "path", "status_code"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

const errorCounter = new client.Counter({
  name: "http_requests_error_total",
  help: "Total number of HTTP 5xx errors",
  labelNames: ["path"]
});

register.registerMetric(requestHistogram);
register.registerMetric(errorCounter);

app.use(express.json());

app.use((req, res, next) => {
  const end = requestHistogram.startTimer({ method: req.method, path: req.path });
  res.on("finish", () => {
    end({ status_code: res.statusCode });
    if (res.statusCode >= 500) errorCounter.inc({ path: req.path });
  });
  next();
});

app.get("/healthz", (req, res) => {
  res.status(200).send("ok");
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.post("/validate", async (req, res) => {
  const span = trace.getSpan(context.active());
  const traceId = span ? span.spanContext().traceId : undefined;
  const start = Date.now();
  const errorRate = Number(process.env.ERROR_RATE || "0.008");
  const p95LatencyMs = Number(process.env.P95_LATENCY_MS || "250");
  const jitter = Math.random() * p95LatencyMs;
  const delay = Math.max(5, jitter);
  await new Promise(r => setTimeout(r, delay));
  const tx = req.body || {};
  const hasFields = tx.amount && tx.currency && tx.source && tx.destination;
  if (!hasFields) {
    logger.warn({ traceId, msg: "invalid_payload" });
    return res.status(400).json({ ok: false, error: "invalid_payload" });
  }
  const shouldFail = Math.random() < errorRate;
  if (shouldFail) {
    logger.error({ traceId, msg: "internal_error" });
    return res.status(500).json({ ok: false, error: "internal_error" });
  }
  const risk = Math.random();
  const approved = risk < 0.98;
  logger.info({ traceId, msg: "validated", approved, latency_ms: Date.now() - start });
  res.status(200).json({ ok: true, approved });
});

const port = Number(process.env.PORT || "8080");
app.listen(port, () => {
  logger.info({ msg: "server_started", port });
});
