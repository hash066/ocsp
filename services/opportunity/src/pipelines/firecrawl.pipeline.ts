import { createLogger, oscpStrict } from "@oscp/utils";

const log = createLogger("firecrawl");

export interface CrawlResult {
  markdown: string;
  metadata: Record<string, unknown>;
}

interface FirecrawlScrapeResponse {
  success?: boolean;
  data?: {
    markdown?: string;
    metadata?: Record<string, unknown>;
  };
}

export class FirecrawlPipeline {
  constructor(private readonly apiKey: string | undefined) {}

  async scrape(url: string): Promise<CrawlResult | null> {
    if (!this.apiKey) {
      if (oscpStrict()) {
        throw new Error(
          "FIRECRAWL_API_KEY is required when OSCP_STRICT is enabled (or NODE_ENV=production).",
        );
      }
      log.warn("FIRECRAWL_API_KEY missing — cannot scrape.");
      return null;
    }

    const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      log.warn(`Firecrawl scrape failed for ${url}: ${res.status} ${body}`);
      return null;
    }

    const payload = (await res.json()) as FirecrawlScrapeResponse;
    const markdown = payload.data?.markdown ?? "";
    if (!markdown) return null;
    return {
      markdown,
      metadata: payload.data?.metadata ?? {},
    };
  }
}
