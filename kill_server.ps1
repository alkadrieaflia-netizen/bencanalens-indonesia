# Kill existing python processes on port 8501
$procs = Get-NetTCPConnection -LocalPort 8501 -State Listen -ErrorAction SilentlyContinue
foreach ($p in $procs) {
    try { Stop-Process -Id $p.OwningProcess -Force -ErrorAction SilentlyContinue } catch {}
}
Start-Sleep -Seconds 1
Write-Output 'Port 8501 cleared'
