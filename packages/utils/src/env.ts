/**
 * Production-style ("strict") mode: fail fast on missing credentials and synthetic fallbacks.
 * Use for recorded demos and prod-like runs: set `OSCP_STRICT=true` in `.env`.
 */

export function oscpStrict(): boolean {
  return process.env.OSCP_STRICT === "true" || process.env.NODE_ENV === "production";
}

/**
 * When the DB has no matching StrategyPattern rows, return canned tactics (legacy dev UX).
 * In strict mode this is off unless `OSCP_ALLOW_SYNTHETIC_STRATEGY_FALLBACK=true`.
 */
export function allowSyntheticStrategyFallback(): boolean {
  if (oscpStrict()) {
    return process.env.OSCP_ALLOW_SYNTHETIC_STRATEGY_FALLBACK === "true";
  }
  return process.env.OSCP_ALLOW_SYNTHETIC_STRATEGY_FALLBACK !== "false";
}

export function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    throw new Error(`${name} is required`);
  }
  return v;
}

/** In strict mode, missing env throws (for API keys on the live pipeline path). */
export function requireEnvWhenStrict(name: string): void {
  if (oscpStrict()) {
    requireEnv(name);
  }
}

/**
 * `PIPELINE_DEMO=true` uses offline fixtures (no Exa/Firecrawl spend). Disallowed in strict
 * unless explicitly overridden — keeps recorded demos on the real integration path.
 */
export function assertPipelineDemoAllowed(): void {
  if (!oscpStrict()) return;
  if (process.env.OSCP_ALLOW_PIPELINE_DEMO === "true") return;
  throw new Error(
    "PIPELINE_DEMO=true is not allowed while OSCP_STRICT is enabled (or NODE_ENV=production). " +
      "Unset PIPELINE_DEMO for live Exa/Firecrawl, or set OSCP_ALLOW_PIPELINE_DEMO=true for offline fixtures only.",
  );
}
