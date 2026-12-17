$ErrorActionPreference = "Stop"

Set-Location (Resolve-Path "$PSScriptRoot\..\..")

$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$pgCtl = Join-Path $pgBin "pg_ctl.exe"
$cluster = Join-Path (Get-Location) "out\projects-pg-Fo9hSn"

$env:Path = "$pgBin;$env:Path"

Get-ChildItem Env: |
    Where-Object { $_.Name -like "PG*" } |
    ForEach-Object { Remove-Item "Env:$($_.Name)" }

Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue

function Test-Port($port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect("127.0.0.1", $port)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Wait-Port($port, $seconds) {
    for ($i = 0; $i -lt $seconds; $i++) {
        if (Test-Port $port) { return }
        Start-Sleep -Seconds 1
    }
    throw "Port $port did not become ready."
}

if (-not (Test-Path "$cluster\PG_VERSION")) {
    throw "Existing fixture database not found."
}

foreach ($port in @(55442, 8198, 3199)) {
    if (Test-Port $port) {
        throw "Port $port is occupied. Stop the old preview first."
    }
}

$api = $null
$app = $null
$dbStarted = $false

try {
    Write-Host "[1/3] Starting PostgreSQL..." -ForegroundColor Cyan

    & $pgCtl -D $cluster -l "$cluster\launcher.log" `
        -o "-h 127.0.0.1 -p 55442" -w start

    if ($LASTEXITCODE -ne 0) {
        throw "Database startup failed."
    }

    $dbStarted = $true
    Wait-Port 55442 30

    Write-Host "[2/3] Starting local API..." -ForegroundColor Cyan

    $api = Start-Process node.exe `
        -ArgumentList "scripts/preview/api.mjs" `
        -NoNewWindow -PassThru

    Wait-Port 8198 30

    Write-Host "[3/3] Starting HelpNote..." -ForegroundColor Cyan

    $app = Start-Process node.exe `
        -ArgumentList "scripts/preview/start.mjs" `
        -NoNewWindow -PassThru

    Wait-Port 3199 120

    Write-Host "`nHelpNote is listening!" -ForegroundColor Green
    Write-Host "http://127.0.0.1:3199/login"
    Write-Host "Email: review@example.test"
    Write-Host "Password: fixture-only"
    Write-Host "Press Ctrl+C to stop."

    Start-Process "http://127.0.0.1:3199/login"

    while ($true) {
        if ($api.HasExited -or $app.HasExited) {
            throw "A preview service stopped."
        }

        if (-not (Test-Port 55442)) {
            throw "Database stopped."
        }

        Start-Sleep -Seconds 3
    }
} finally {
    foreach ($process in @($app, $api)) {
        if ($null -ne $process -and -not $process.HasExited) {
            & taskkill.exe /PID $process.Id /T /F |
                Out-Null
        }
    }

    if ($dbStarted) {
        & $pgCtl -D $cluster -m fast -w stop
    }

    Write-Host "Preview stopped. Database preserved."
}