# ──────────────────────────────────────────────────
# YouGet on OpenClaw — Full Stack Demo Launcher
# ──────────────────────────────────────────────────

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║   YouGet on OpenClaw — Demo Launcher     ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── Step 1: Start infrastructure ──────────────────
Write-Host "[1/4] Starting Docker (Postgres + Redis)..." -ForegroundColor Yellow
docker compose up -d 2>$null
Start-Sleep -Seconds 3

# ── Step 2: Check port availability ───────────────
Write-Host "[2/4] Verifying port availability..." -ForegroundColor Yellow

$ports = @{
    "OpenClaw Gateway" = 3000
    "Opportunity"      = 3010
    "Message Gen"      = 3011
    "Connections"      = 3020
    "Strategy Engine"  = 3030
    "Message Dispatch" = 3050
    "Onboarding (UI)"  = 3060
    "Dashboard"         = 3080
    "OpenClaw Bridge"   = 3090
}

$conflicts = @()
foreach ($svc in $ports.GetEnumerator()) {
    $used = Get-NetTCPConnection -LocalPort $svc.Value -ErrorAction SilentlyContinue
    if ($used) {
        $conflicts += "  ! Port $($svc.Value) ($($svc.Key)) is already in use"
    }
}

if ($conflicts.Count -gt 0) {
    Write-Host "  Port conflicts detected:" -ForegroundColor Red
    $conflicts | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    Write-Host "  Fix these before continuing." -ForegroundColor Red
    Write-Host ""
} else {
    Write-Host "  All ports available." -ForegroundColor Green
}

# ── Step 3: Start OCSP services ──────────────────
Write-Host "[3/4] Starting YouGet microservices..." -ForegroundColor Yellow
Write-Host "  Running: pnpm run dev:stack-ui" -ForegroundColor DarkGray
Start-Process pwsh -ArgumentList "-NoProfile", "-Command", "Set-Location '$PSScriptRoot/..'; pnpm run dev:stack-ui"
Start-Sleep -Seconds 5

# ── Step 4: Instructions ─────────────────────────
Write-Host ""
Write-Host "[4/4] YouGet services starting. Now open ANOTHER terminal:" -ForegroundColor Green
Write-Host ""
Write-Host "  # Start the OpenClaw gateway" -ForegroundColor White
Write-Host "  openclaw gateway --port 3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "  # Verify everything is connected" -ForegroundColor White
Write-Host "  openclaw status" -ForegroundColor Cyan
Write-Host "  openclaw skills list" -ForegroundColor Cyan
Write-Host ""
Write-Host "  # Start chatting" -ForegroundColor White
Write-Host "  openclaw chat" -ForegroundColor Cyan
Write-Host ""
Write-Host "  # Or open the YouGet dashboard" -ForegroundColor White
Write-Host "  http://localhost:3060" -ForegroundColor Cyan
Write-Host ""
Write-Host "═══════════════════════════════════════════" -ForegroundColor DarkGray
Write-Host "  Port Matrix:" -ForegroundColor DarkGray
Write-Host "  OpenClaw Gateway  → :3000" -ForegroundColor DarkGray
Write-Host "  Opportunity       → :3010" -ForegroundColor DarkGray
Write-Host "  Message Gen       → :3011" -ForegroundColor DarkGray
Write-Host "  Connections       → :3020" -ForegroundColor DarkGray
Write-Host "  Strategy Engine   → :3030" -ForegroundColor DarkGray
Write-Host "  Message Dispatch  → :3050" -ForegroundColor DarkGray
Write-Host "  Onboarding (UI)   → :3060" -ForegroundColor DarkGray
Write-Host "  Dashboard         → :3080" -ForegroundColor DarkGray
Write-Host "  OpenClaw Bridge   → :3090 (Proactive Daemon)" -ForegroundColor DarkGray
Write-Host "═══════════════════════════════════════════" -ForegroundColor DarkGray
