
# OSCP — End-to-end demo (what to run, in order)
# Run from repo root after: pnpm install && pnpm db:deploy && pnpm db:seed
# Infra: pnpm infra:up:win   (Postgres + Redis)

Write-Host "`n=== 0) One command — all processes (Redis + DB must be up) ===" -ForegroundColor Yellow
Write-Host "  pnpm dev:stack"
Write-Host "  (starts: strategy-engine, onboarding, opportunity API, opportunity worker, intent worker, message-gen, dispatch worker)`n"

Write-Host "=== 1) OpenClaw gateway (Strategy Engine HTTP API) ===" -ForegroundColor Cyan
Write-Host "  URL: http://localhost:3000"
Write-Host "  Demo scenarios JSON: GET http://localhost:3000/api/v1/demo/scenarios"
Write-Host "  Run canned OpenClaw demo: POST http://localhost:3000/api/v1/demo/run/hackathon"
Write-Host "  Command: pnpm dev:strategy-engine`n"

Write-Host "=== 2) Core APIs + workers + dashboard (use separate terminals) ===" -ForegroundColor Cyan
Write-Host "  Onboarding + landing page:  pnpm dev:onboarding        -> http://localhost:3060/"
Write-Host "  Opportunity API + queues:    pnpm dev:opportunity       -> http://localhost:3010"
Write-Host "  Opportunity scrape worker:   pnpm worker:opportunity"
Write-Host "  Intent normalization:       pnpm worker:intent"
Write-Host "  Message generation (+plan):  pnpm dev:message-gen      -> http://localhost:3011"
Write-Host "  Dispatch (records send):     pnpm worker:dispatch"
Write-Host "  Notifications (stdout JSON): pnpm dev:notification && pnpm worker:notification"
Write-Host "  Strategy DB (patterns):      pnpm dev:strategy-db      -> http://localhost:3070"
Write-Host "  Connections API (people):   pnpm dev:connections        -> http://localhost:3020"
Write-Host "  Web dashboard:              pnpm dev:dashboard         -> http://localhost:3080`n"

Write-Host "=== 3) Web dashboard (opportunities / connections / drafts) ===" -ForegroundColor Cyan
Write-Host "  pnpm dev:dashboard   -> http://localhost:3080/index.html"
Write-Host "  Or use: pnpm dev:stack-ui   (stack + connections HTTP + dashboard)`n"

Write-Host "=== 4) Happy-path flow you can film ===" -ForegroundColor Green
Write-Host "  A) Open http://localhost:3060 — submit onboarding (email required); copy userId + connectUrls from the JSON response."
Write-Host "  B) After onboarding, the stack auto-chains by default: intent -> scrape -> strategy -> plan.created -> drafts (see OSCP_CHAIN_* in .env.example)."
Write-Host "  Optional manual scrape:"
Write-Host '     curl -s -X POST http://localhost:3010/opportunities/pipeline -H "Content-Type: application/json" -d "{\"seedQuery\":\"YOUR QUERY\",\"maxResults\":5,\"userId\":\"USER_ID\"}"'
Write-Host "  C) GET http://localhost:3010/opportunities — optional; auto-strategy uses the first created row unless OSCP_STRATEGY_ALL_CREATED=true."
Write-Host "  D) Optional manual strategy trigger if chaining is disabled:"
Write-Host '     curl -s -X POST http://localhost:3010/opportunities/OPP_ID/run-strategy -H "Content-Type: application/json" -d "{\"userId\":\"USER_ID\"}"'
Write-Host "     (strategy-engine worker consumes opportunity.matched → emits plan.created → message-gen creates drafts)"
Write-Host "  E) Dashboard + OAuth: open dashboard link from onboarding JSON; Gmail on :3050; GitHub OAuth on :3060; LinkedIn = export ZIP on onboarding form."
Write-Host "  F) Approve draft via email (replace IDs):"
Write-Host '     curl -s -X POST http://localhost:3011/v1/approve -H "Content-Type: application/json" -d "{\"draftId\":\"DRAFT_ID\",\"channel\":\"email\",\"recipientId\":\"their@email.com\",\"subject\":\"Quick note\"}"'
Write-Host "`nTip: Set keys in .env (ANTHROPIC_API_KEY, EXA_API_KEY, FIRECRAWL_API_KEY, REDIS_URL, DATABASE_URL)."
Write-Host "For strict prod-style behavior see .env.example (OSCP_STRICT).`n"
