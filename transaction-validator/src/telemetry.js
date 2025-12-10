import { NodeSDK } from "@opentelemetry/sdk-node";
import { Resource } from "@opentelemetry/resources";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { getEnv } from "process";
import { diag, DiagConsoleLogger, DiagLogLevel } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";

const env = getEnv();
const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || "http://jaeger:4318";
const otlpHeaders = process.env.OTEL_EXPORTER_OTLP_HEADERS || "";
const otelLogLevel = process.env.OTEL_LOG_LEVEL || "ERROR";

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel[otelLogLevel] || DiagLogLevel.ERROR);

const traceExporter = new OTLPTraceExporter({
  url: `${otlpEndpoint}/v1/traces`,
  headers: otlpHeaders
});

const sdk = new NodeSDK({
  traceExporter,
  resource: new Resource({
    "service.name": process.env.OTEL_SERVICE_NAME || "transaction-validator",
    "service.namespace": process.env.OTEL_SERVICE_NAMESPACE || "payflow-mx",
    "service.version": process.env.SERVICE_VERSION || "1.0.0"
  }),
  instrumentations: [getNodeAutoInstrumentations()]
});

await sdk.start();

process.on("SIGTERM", async () => {
  await sdk.shutdown();
  process.exit(0);
});
