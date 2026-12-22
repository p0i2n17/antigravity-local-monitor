<#
.SYNOPSIS
  Compiles launcher\AntigravityMonitor.cs into AntigravityMonitor.exe using Windows' built-in C# compiler
  and optionally creates a Desktop shortcut.
#>
param(
    [switch]$CreateDesktopShortcut
)

$ErrorActionPreference = 'Stop'
$proj = $PSScriptRoot
$csc = Get-ChildItem "C:\Windows\Microsoft.NET\Framework64" -Recurse -Filter "csc.exe" -ErrorAction SilentlyContinue |
    Select-Object -Last 1 -ExpandProperty FullName

if (-not $csc) {
    throw "Could not find .NET Framework csc.exe on this machine."
}

$src = Join-Path $proj "launcher\AntigravityMonitor.cs"
$outExe = Join-Path $proj "AntigravityMonitor.exe"
$ico = Join-Path $proj "assets\icon.ico"
if (-not (Test-Path $ico)) { $ico = Join-Path $proj "antigravity.ico" }

$argsList = @(
    "/nologo",
    "/target:winexe",
    "/optimize+",
    "/out:$outExe",
    "/reference:System.Windows.Forms.dll",
    "/reference:System.Drawing.dll"
)
if (Test-Path $ico) { $argsList += "/win32icon:$ico" }
$argsList += $src

& $csc @argsList
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE" }
Write-Host "Built: $outExe"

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
