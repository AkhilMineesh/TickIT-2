# System Information Report
# This script gathers system information

Write-Host "=== System Information ===" -ForegroundColor Cyan
Write-Host ""

# OS Info
Write-Host "Operating System:" -ForegroundColor Yellow
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, InstallDate | Format-List
Write-Host ""

# Computer Info
Write-Host "Computer Information:" -ForegroundColor Yellow
Get-CimInstance Win32_ComputerSystem | Select-Object Name, Manufacturer, Model, TotalPhysicalMemory | Format-List
Write-Host ""

# CPU Info
Write-Host "Processor:" -ForegroundColor Yellow
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed | Format-List
Write-Host ""

# Memory Info
Write-Host "Memory:" -ForegroundColor Yellow
$memory = Get-CimInstance Win32_PhysicalMemory | Measure-Object -Property Capacity -Sum
$totalGB = [math]::Round($memory.Sum / 1GB, 2)
Write-Host "Total RAM: $totalGB GB"
Write-Host ""

# Disk Info
Write-Host "Disk Drives:" -ForegroundColor Yellow
Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID, @{Name="Size(GB)";Expression={[math]::Round($_.Size/1GB,2)}}, @{Name="FreeSpace(GB)";Expression={[math]::Round($_.FreeSpace/1GB,2)}}, FileSystem | Format-Table -AutoSize
Write-Host ""

# Installed Software (first 20)
Write-Host "Installed Software (sample):" -ForegroundColor Yellow
Get-CimInstance Win32_Product | Select-Object Name, Version, Vendor -First 20 | Format-Table -AutoSize
Write-Host ""

# Running Processes Count
Write-Host "Running Processes:" -ForegroundColor Yellow
$processCount = (Get-Process).Count
Write-Host "Total processes: $processCount"
Write-Host ""

Write-Host "System information report complete." -ForegroundColor Green
exit 0

