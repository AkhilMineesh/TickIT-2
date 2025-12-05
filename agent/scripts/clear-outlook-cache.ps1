# Clear Outlook Cache
# This script clears Outlook's cache files

$outlookPaths = @(
    "$env:LOCALAPPDATA\Microsoft\Outlook\*.ost",
    "$env:LOCALAPPDATA\Microsoft\Outlook\*.nst",
    "$env:APPDATA\Microsoft\Outlook\*.ost",
    "$env:APPDATA\Microsoft\Outlook\*.nst"
)

Write-Host "Clearing Outlook cache files..." -ForegroundColor Yellow

$deletedCount = 0
foreach ($path in $outlookPaths) {
    $files = Get-ChildItem -Path $path -ErrorAction SilentlyContinue
    foreach ($file in $files) {
        try {
            Remove-Item -Path $file.FullName -Force -ErrorAction Stop
            Write-Host "Deleted: $($file.Name)" -ForegroundColor Green
            $deletedCount++
        } catch {
            Write-Host "Could not delete: $($file.Name) - $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
}

if ($deletedCount -gt 0) {
    Write-Host "Cleared $deletedCount Outlook cache file(s). Please restart Outlook." -ForegroundColor Green
    exit 0
} else {
    Write-Host "No Outlook cache files found to delete." -ForegroundColor Yellow
    exit 0
}

