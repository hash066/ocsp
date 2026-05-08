import { createLogger, oscpStrict } from "@oscp/utils";

const log = createLogger("exa");

export interface ExaHit {
  url: string;
  title: string;
  text?: string;
}

interface ExaSearchResponse {
  results?: Array<{
    url?: string;
    title?: string;
    text?: string;
  }>;
}

export class ExaSearchPipeline {
  constructor(private readonly apiKey: string | undefined) {}

  async search(seedQuery: string, maxResults: number): Promise<ExaHit[]> {
    if (!this.apiKey) {
      if (oscpStrict()) {
        throw new Error("EXA_API_KEY is required when OSCP_STRICT is enabled (or NODE_ENV=production).");
      }
      log.warn("EXA_API_KEY missing — returning empty result set (configure key for real search).");
      return [];
    }

    const res = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
      },
      body: JSON.stringify({
        query: seedQuery,
        numResults: maxResults,
        type: "auto",
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Exa search failed: ${res.status} ${body}`);
    }

    const data = (await res.json()) as ExaSearchResponse;
    const hits: ExaHit[] = [];
    for (const r of data.results ?? []) {
      if (!r.url || !r.title) continue;
      hits.push({ url: r.url, title: r.title, text: r.text });
    }
    return hits;
  }
}
