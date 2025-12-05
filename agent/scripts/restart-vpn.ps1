# Restart VPN Adapter
# This script restarts the VPN network adapter

param(
    [string]$AdapterName = "VPN"
)

Write-Host "Searching for VPN adapter..." -ForegroundColor Yellow

# Find VPN adapter
$adapter = Get-NetAdapter | Where-Object { $_.Name -like "*$AdapterName*" -or $_.InterfaceDescription -like "*$AdapterName*" }

if (-not $adapter) {
    Write-Host "VPN adapter not found. Available adapters:" -ForegroundColor Red
    Get-NetAdapter | Select-Object Name, InterfaceDescription | Format-Table
    exit 1
}

Write-Host "Found adapter: $($adapter.Name)" -ForegroundColor Green
Write-Host "Disabling adapter..." -ForegroundColor Yellow
Disable-NetAdapter -Name $adapter.Name -Confirm:$false

Start-Sleep -Seconds 3

Write-Host "Enabling adapter..." -ForegroundColor Yellow
Enable-NetAdapter -Name $adapter.Name -Confirm:$false

Start-Sleep -Seconds 2

$status = Get-NetAdapter -Name $adapter.Name
if ($status.Status -eq "Up") {
    Write-Host "VPN adapter restarted successfully!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "VPN adapter restarted but status is: $($status.Status)" -ForegroundColor Yellow
    exit 0
}

