# Start Postgres + Redis from repo docker-compose.yml when `docker` is not on PATH.
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path $PSScriptRoot -Parent
$composeFile = Join-Path $repoRoot "docker-compose.yml"
if (-not (Test-Path $composeFile)) {
  Write-Error "docker-compose.yml not found at $composeFile"
  exit 1
}

$dockerExe = $null
foreach ($p in @(
    "${env:ProgramFiles}\Docker\Docker\resources\bin\docker.exe",
    "${env:ProgramFiles(x86)}\Docker\Docker\resources\bin\docker.exe"
  )) {
  if (Test-Path $p) {
    $dockerExe = $p
    break
  }
}
if (-not $dockerExe) {
  $cmd = Get-Command docker -ErrorAction SilentlyContinue
  if ($cmd) {
    $dockerExe = $cmd.Source
  }
}
if (-not $dockerExe) {
  Write-Error @"
Docker CLI not found. Docker Desktop is running but PowerShell cannot find docker.exe.
Fix: Docker Desktop → Settings → General → enable 'Use Docker Compose V2', then restart the terminal.
Or add to PATH: $($env:ProgramFiles)\Docker\Docker\resources\bin
"@
  exit 1
}

$dockerBin = Split-Path $dockerExe -Parent
# So `docker-credential-desktop` is found during image pulls (Compose calls the cred helper).
$env:PATH = "$dockerBin;$env:PATH"

Write-Host "Using: $dockerExe"
& $dockerExe compose -f $composeFile up postgres redis -d
exit $LASTEXITCODE
