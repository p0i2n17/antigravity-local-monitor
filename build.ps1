<#
.SYNOPSIS
  Compiles launcher\AntigravityMonitor.cs into AntigravityMonitor.exe (preferring modern Roslyn csc.exe
  with deterministic reproducible builds, falling back to Windows' built-in .NET Framework csc.exe)
  and optionally creates a Desktop shortcut.
#>
param(
    [switch]$CreateDesktopShortcut
)

$ErrorActionPreference = 'Stop'
$proj = $PSScriptRoot
$fwRef = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319"

# Prefer modern Roslyn csc.exe (Visual Studio 2022 / BuildTools) for deterministic PE output
$roslynCandidates = @(
    "C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe",
    "C:\Program Files\Microsoft Visual Studio\2022\Professional\MSBuild\Current\Bin\Roslyn\csc.exe",
    "C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\Roslyn\csc.exe",
    "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin\Roslyn\csc.exe"
)
$csc = $roslynCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
$useRoslyn = $false
if ($csc) {
    $useRoslyn = $true
} else {
    $csc = Get-ChildItem "C:\Windows\Microsoft.NET\Framework64" -Recurse -Filter "csc.exe" -ErrorAction SilentlyContinue |
        Select-Object -Last 1 -ExpandProperty FullName
}

if (-not $csc) {
    throw "Could not find a C# compiler (csc.exe) on this machine."
}

$src = Join-Path $proj "launcher\AntigravityMonitor.cs"
$manifest = Join-Path $proj "launcher\app.manifest"
$outExe = Join-Path $proj "AntigravityMonitor.exe"
$ico = Join-Path $proj "assets\icon.ico"
if (-not (Test-Path $ico)) { $ico = Join-Path $proj "antigravity.ico" }

$argsList = @(
    "/nologo",
    "/target:winexe",
    "/platform:x64",
    "/optimize+",
    "/out:$outExe"
)

if ($useRoslyn) {
    $argsList += "/deterministic"
    $argsList += "/debug:embedded"
    $argsList += "/pathmap:$proj=."
    if (Test-Path $fwRef) { $argsList += "/lib:$fwRef" }
    $argsList += "/reference:System.dll"
}

$argsList += "/reference:System.Windows.Forms.dll"
$argsList += "/reference:System.Drawing.dll"
if (Test-Path $ico) { $argsList += "/win32icon:$ico" }
if (Test-Path $manifest) { $argsList += "/win32manifest:$manifest" }
$argsList += $src

& $csc @argsList
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE" }
Write-Host "Built ($($(if ($useRoslyn) { 'Roslyn' } else { 'NetFx' }))): $outExe"

if ($CreateDesktopShortcut) {
    $desktopLnk = Join-Path $env:USERPROFILE "Desktop\Antigravity 獨立監控面板.lnk"
    $wsh = New-Object -ComObject WScript.Shell
    $sc = $wsh.CreateShortcut($desktopLnk)
    $sc.TargetPath = $outExe
    $sc.WorkingDirectory = $proj
    $sc.Description = "Antigravity 純本機獨立監控程式（Token 費用與即時思考鏈）"
    if (Test-Path $ico) { $sc.IconLocation = $ico }
    $sc.Save()
    Write-Host "Created Desktop shortcut: $desktopLnk"
}
