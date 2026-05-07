/**
 * Lightweight trace/spans for extraction + outreach experiments.
 * Swap internals for OpenTelemetry or Langfuse without changing call sites.
 */

import { randomBytes } from "node:crypto";

export type SpanAttrs = Record<string, string | number | boolean | undefined>;

export interface PipelineSpan {
  name: string;
  traceId: string;
  spanId: string;
  attrs: SpanAttrs;
  startedAt: number;
}

function randomId(bytes: number) {
  return randomBytes(bytes).toString("hex");
}

export function startTrace(rootName: string, attrs: SpanAttrs = {}): PipelineSpan {
  const traceId = randomId(16);
  const spanId = randomId(8);
  return {
    name: rootName,
    traceId,
    spanId,
    attrs,
    startedAt: Date.now(),
  };
}

export function childSpan(parent: PipelineSpan, name: string, attrs: SpanAttrs = {}): PipelineSpan {
  return {
    name,
    traceId: parent.traceId,
    spanId: randomId(8),
    attrs: { ...parent.attrs, ...attrs },
    startedAt: Date.now(),
  };
}

export function recordSpanEnd(span: PipelineSpan, outcome: "ok" | "error", extra: SpanAttrs = {}) {
  const durationMs = Date.now() - span.startedAt;
  const payload = {
    traceId: span.traceId,
    spanId: span.spanId,
    name: span.name,
    outcome,
    durationMs,
    ...span.attrs,
    ...extra,
  };
  // Hook: forward to Langfuse / OTLP when keys exist in env
  if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT || process.env.LANGFUSE_PUBLIC_KEY) {
    console.info("[telemetry:span]", JSON.stringify(payload));
  }
}
