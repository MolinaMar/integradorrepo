# Definición de SLA, SLO, SLI y Presupuesto de Errores

## SLA (externo)
- Disponibilidad mensual del servicio: 99.5%
- La disponibilidad se mide con datos de usuario real y chequeos sintéticos.

## SLO (internos)
- Disponibilidad: 99.7% mensual.
- Latencia: p95 < 250 ms en solicitudes /validate.
- Tasa de errores: 5xx < 0.5% por minuto.
- Trazabilidad: 95% de solicitudes con trace válido.

## SLI (medibles)
- `SLI disponibilidad`: proporción de respuestas HTTP con estado < 500.
- `SLI latencia p95`: `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))`.
- `SLI error_rate`: `sum(rate(http_requests_error_total[5m])) / sum(rate(http_request_duration_seconds_count[5m]))`.
- `SLI trazas`: `traces_conteo / solicitudes_conteo` desde Jaeger/OTEL.

## Presupuesto de errores
- Periodo: 30 días = 43,200 minutos.
- SLO disponibilidad 99.7% → presupuesto 0.3%.
- Presupuesto en minutos: 43,200 × 0.003 = 129.6 minutos.
- Presupuesto en porcentaje de peticiones fallidas: 0.3% del total en el periodo.

## Justificación técnica
- El microservicio instrumenta métricas, logs y trazas de extremo a extremo.
- Los SLI se calculan desde Prometheus y OpenTelemetry con dashboards en Grafana.
- El despliegue Canary permite aumentar tráfico en pasos y hacer rollback automático si se excede el presupuesto.
- El objetivo corrige latencia pico y reduce errores 500 mediante validación automatizada post-despliegue.
