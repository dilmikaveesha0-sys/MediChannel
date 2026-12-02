# MediChannel Local Launcher for Windows PowerShell 5.1+
param(
    [switch]$BackendOnly,
    [switch]$FrontendOnly,
    [switch]$ResetDb
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$EnvFile = Join-Path $RootDir ".env.local"

function New-RandomBase64([int]$byteCount) {
    $bytes = New-Object byte[] $byteCount
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    return [Convert]::ToBase64String($bytes)
}

if (-not (Test-Path $EnvFile)) {
    Write-Host "Creating .env.local with fresh local cryptographic keys..." -ForegroundColor Yellow
    $jwtKey = New-RandomBase64 32
    $aesKey = New-RandomBase64 32
    $emailHmac = New-RandomBase64 32
    $nicHmac = New-RandomBase64 32
    $content = @(
        "SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/medichannel_db"
        "SPRING_DATASOURCE_USERNAME=postgres"
        "SPRING_DATASOURCE_PASSWORD=123"
        "MEDICHANNEL_EMAIL_HMAC_SECRET=$emailHmac"
        "MEDICHANNEL_NIC_HMAC_SECRET=$nicHmac"
        "MEDICHANNEL_JWT_SECRET_BASE64=$jwtKey"
        "MEDICHANNEL_AES_KEY=$aesKey"
        "MEDICHANNEL_ADMIN_EMAIL=admin@medichannel.lk"
        "MEDICHANNEL_ADMIN_PASSWORD=Admin@2026!"
        "MEDICHANNEL_SEED_ENABLED=true"
        "APP_CORS_ALLOWED_ORIGINS=http://localhost:3000"
        "NEXT_PUBLIC_API_URL=http://localhost:8080"
    ) -join "`r`n"
    [System.IO.File]::WriteAllText($EnvFile, $content)
}

# Load .env.local into current process environment
Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#")) {
        $idx = $line.IndexOf("=")
        if ($idx -gt 0) {
            $name = $line.Substring(0, $idx).Trim()
            $val = $line.Substring($idx + 1).Trim()
            [Environment]::SetEnvironmentVariable($name, $val, "Process")
        }
    }
}

# Ensure PostgreSQL service is running
$pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($pgService -and $pgService.Status -ne "Running") {
    Write-Host "Starting PostgreSQL service ($($pgService.Name))..." -ForegroundColor Cyan
    Start-Service -Name $pgService.Name
}

if ($ResetDb) {
    $psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
    if ($psql) {
        Write-Host "Resetting database schema..." -ForegroundColor Yellow
        $env:PGPASSWORD = $env:SPRING_DATASOURCE_PASSWORD
        & $psql.FullName -U $env:SPRING_DATASOURCE_USERNAME -d medichannel_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
        & $psql.FullName -U $env:SPRING_DATASOURCE_USERNAME -d medichannel_db -v ON_ERROR_STOP=1 -f (Join-Path $RootDir "database\schema.sql")
    }
}

$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

if (-not $FrontendOnly) {
    Write-Host "Launching Spring Boot Backend (http://localhost:8080)..." -ForegroundColor Green
    $backendCmd = "Set-Location '$BackendDir'; .\mvnw.cmd spring-boot:run"
    Start-Process powershell.exe -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $backendCmd
}

if (-not $BackendOnly) {
    Write-Host "Launching Next.js Frontend (http://localhost:3000)..." -ForegroundColor Green
    $frontendCmd = "Set-Location '$FrontendDir'; npm.cmd run dev"
    Start-Process powershell.exe -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $frontendCmd
}

Write-Host ""
Write-Host "MediChannel is starting!" -ForegroundColor Cyan
Write-Host "  Frontend : http://localhost:3000"
Write-Host "  Backend  : http://localhost:8080/api/health"
Write-Host "  Admin    : $env:MEDICHANNEL_ADMIN_EMAIL / $env:MEDICHANNEL_ADMIN_PASSWORD"
