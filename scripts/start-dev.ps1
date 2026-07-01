# Otodayroi - Dev startup (Windows PowerShell)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "==> Starting Docker services..." -ForegroundColor Cyan
Set-Location $Root
docker compose up -d
if ($LASTEXITCODE -ne 0) { throw "docker compose failed" }

Write-Host "==> Waiting for PostgreSQL..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        docker compose exec -T postgres pg_isready -U otodayroi | Out-Null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    } catch {}
    Start-Sleep -Seconds 2
}
if (-not $ready) { Write-Warning "PostgreSQL may not be ready yet" }

$Backend = Join-Path $Root "backend"
Set-Location $Backend
$env:PYTHONPATH = $Backend

Write-Host "==> Running migrations..." -ForegroundColor Cyan
& .\venv\Scripts\alembic.exe upgrade head

Write-Host "==> Seeding data..." -ForegroundColor Cyan
& .\venv\Scripts\python.exe scripts\seed.py

Write-Host ""
Write-Host "==> Ready! Start servers in separate terminals:" -ForegroundColor Green
Write-Host "  Backend:  cd backend; `$env:PYTHONPATH='$Backend'; .\venv\Scripts\uvicorn app.main:app --reload --port 8001"
Write-Host "  Frontend: cd frontend; npm run dev"
Write-Host ""
  Write-Host "  Website:  http://localhost:3050"
Write-Host "  API:      http://localhost:8001/docs"
Write-Host "  Admin:    admin@otodayroi.com / admin123"
