import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";

export const options = {
  stages: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 200 },
    { duration: "30s", target: 0 }
  ],
  thresholds: {
    http_req_duration: ["p(95)<250", "p(99)<500"],
    http_req_failed: ["rate<0.008"]
  }
};

const baseUrl = __ENV.BASE_URL || "http://localhost:8080";
const latency = new Trend("validate_latency_ms");

export default function () {
  const payload = JSON.stringify({ amount: 100, currency: "MXN", source: "card", destination: "merchant" });
  const headers = { "Content-Type": "application/json" };
  const res = http.post(`${baseUrl}/validate`, payload, { headers });
  check(res, { "status_ok": (r) => r.status === 200 || r.status === 400 });
  latency.add(res.timings.duration);
  sleep(0.1);
}
