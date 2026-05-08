import { createLogger } from "@oscp/utils";
import type { CrawlResult } from "./firecrawl.pipeline.js";

const log = createLogger("playwright-fallback");

/**
 * Optional fallback when Firecrawl fails (messy / anti-bot sites).
 * Enable PLAYWRIGHT_FALLBACK_ENABLED=true and add playwright to the worker image/deps.
 */
export async function playwrightFallback(url: string): Promise<CrawlResult | null> {
  if (process.env.PLAYWRIGHT_FALLBACK_ENABLED !== "true") {
    return null;
  }

  try {
    const { chromium } = await import("playwright") as typeof import("playwright");
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle", timeout: 45_000 });
    const text = await page.evaluate(() => document.body?.innerText ?? "");
    await browser.close();
    return {
      markdown: text,
      metadata: { source: "playwright", url },
    };
  } catch (e) {
    log.warn("Playwright fallback failed", e);
    return null;
  }
}
