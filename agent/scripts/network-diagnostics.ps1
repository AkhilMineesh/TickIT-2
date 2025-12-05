# Network Diagnostics
# This script runs basic network diagnostics

Write-Host "=== Network Diagnostics ===" -ForegroundColor Cyan
Write-Host ""

# IP Configuration
Write-Host "IP Configuration:" -ForegroundColor Yellow
ipconfig /all
Write-Host ""

# DNS Servers
Write-Host "DNS Servers:" -ForegroundColor Yellow
Get-DnsClientServerAddress | Format-Table -AutoSize
Write-Host ""

# Network Adapters
Write-Host "Network Adapters:" -ForegroundColor Yellow
Get-NetAdapter | Format-Table Name, Status, LinkSpeed, MacAddress -AutoSize
Write-Host ""

# Ping Test
Write-Host "Ping Test (8.8.8.8):" -ForegroundColor Yellow
$pingResult = Test-Connection -ComputerName 8.8.8.8 -Count 4 -ErrorAction SilentlyContinue
if ($pingResult) {
    $avgLatency = ($pingResult | Measure-Object -Property ResponseTime -Average).Average
    Write-Host "Ping successful. Average latency: $([math]::Round($avgLatency, 2))ms" -ForegroundColor Green
} else {
    Write-Host "Ping failed. No internet connectivity." -ForegroundColor Red
}

Write-Host ""
Write-Host "Diagnostics complete." -ForegroundColor Green
exit 0

