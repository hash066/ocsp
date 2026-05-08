# OpenClaw Tool Registry

To maintain high fidelity and deterministic outputs, the OpenClaw orchestrator is equipped with a strict registry of external capabilities (Function Calling / Tools). OpenClaw autonomously routes tasks to these tools depending on the event state.

## Authorized Tools

### `Tool: ExaSearch`
- **Description:** Semantic web search API used to find target profiles, public posts, and cohort pages matching the user's intent.
- **Agent Owner:** Scraper Agent (`Opportunity Service`)
- **Usage Context:** Triggered when the system needs to resolve vague user intents into concrete URLs.

### `Tool: FirecrawlExtractor`
- **Description:** Advanced web crawler capable of bypassing basic JavaScript challenges and converting raw DOM into clean Markdown.
- **Agent Owner:** Scraper Agent (`Opportunity Service`)
- **Usage Context:** Invoked on target profile URLs to extract structured data via schemas.

### `Tool: PlaywrightFallback`
- **Description:** Headless browser automation.
- **Agent Owner:** Scraper Agent (`Opportunity Service`)
- **Usage Context:** Autonomously invoked as a self-healing mechanism if `FirecrawlExtractor` returns a 403/Blocked response.

### `Tool: VectorMatch (pgvector)`
- **Description:** PostgreSQL extension enabling semantic similarity searches across the user's memory and opportunities.
- **Agent Owner:** Intent / Opportunity Services
- **Usage Context:** Used to calculate the exact distance between the user's "Proof of Work" embeddings and the extracted opportunity requirements.

## Execution Paradigm
OpenClaw does not hardcode tool paths. Instead, it maintains context through distributed `traceIds` (e.g., `oc-1234`), passing the extracted artifacts downstream. If a tool fails, OpenClaw logs the failure and routes to a fallback without crashing the event bus.
