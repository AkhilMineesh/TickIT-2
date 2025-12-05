# Flush DNS Cache
# This script flushes the DNS resolver cache on Windows

Write-Host "Flushing DNS cache..." -ForegroundColor Yellow
ipconfig /flushdns

if ($LASTEXITCODE -eq 0) {
    Write-Host "DNS cache flushed successfully!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "Failed to flush DNS cache. Exit code: $LASTEXITCODE" -ForegroundColor Red
    exit 1
}

