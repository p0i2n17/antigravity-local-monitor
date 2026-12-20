$ErrorActionPreference = 'SilentlyContinue'
$procs = Get-CimInstance Win32_Process | Where-Object {
    $_.Name -eq 'node.exe' -and $_.CommandLine -like '*antigravity-local-monitor*server.mjs*'
}
if ($procs) {
    foreach ($p in $procs) {
        Stop-Process -Id $p.ProcessId -Force
        Write-Host "Stopped monitor server (PID $($p.ProcessId))"
    }
} else {
    Write-Host "Monitor server is not running."
}
