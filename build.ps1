<#
.SYNOPSIS
  Compiles launcher\AntigravityMonitor.cs into AntigravityMonitor.exe (preferring modern Roslyn via
  Visual Studio vswhere or .NET SDK for deterministic PE output, falling back to Windows' built-in
  .NET Framework csc.exe) and optionally creates a Desktop shortcut.
#>
param(
    [switch]$CreateDesktopShortcut,
    [switch]$RequireRoslyn
)

$ErrorActionPreference = 'Stop'
$proj = $PSScriptRoot
$fwRef = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319"

$cscExe = $null
$cscDll = $null

# 1. Discover Roslyn csc.exe via Visual Studio Installer (vswhere)
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path $vswhere) {
    $found = & $vswhere -latest -products * -find "MSBuild\**\Bin\Roslyn\csc.exe" 2>$null | Select-Object -First 1
    if ($found -and (Test-Path $found)) {
        $cscExe = $found
    }
}

# 2. Fallback: Discover Roslyn csc.dll from installed .NET SDK
if (-not $cscExe) {
    $dotnetCmd = Get-Command dotnet -ErrorAction SilentlyContinue
    if ($dotnetCmd) {
        $sdkRoot = Join-Path (Split-Path -Parent $dotnetCmd.Source) "sdk"
        if (Test-Path $sdkRoot) {
            $foundDll = Get-ChildItem $sdkRoot -Recurse -Filter "csc.dll" -ErrorAction SilentlyContinue |
                Where-Object { $_.FullName -like "*Roslyn*bincore*csc.dll" } |
                Select-Object -Last 1 -ExpandProperty FullName
            if ($foundDll -and (Test-Path $foundDll)) {
                $cscDll = $foundDll
            }
        }
    }
}

$useRoslyn = [bool]($cscExe -or $cscDll)

# 3. Fallback: Built-in Windows .NET Framework 4 csc.exe
if (-not $useRoslyn) {
    if ($RequireRoslyn) {
        throw "Roslyn compiler not found (required by -RequireRoslyn)."
    }
    $cscExe = Get-ChildItem "C:\Windows\Microsoft.NET\Framework64" -Recurse -Filter "csc.exe" -ErrorAction SilentlyContinue |
        Select-Object -Last 1 -ExpandProperty FullName
    if (-not $cscExe) {
        throw "Could not find a C# compiler (csc.exe) on this machine."
    }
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
    $argsList += "/reference:mscorlib.dll"
    $argsList += "/reference:System.dll"
}

$argsList += "/reference:System.Windows.Forms.dll"
$argsList += "/reference:System.Drawing.dll"
if (Test-Path $ico) { $argsList += "/win32icon:$ico" }
if (Test-Path $manifest) { $argsList += "/win32manifest:$manifest" }
$argsList += $src

if ($cscDll) {
    & dotnet exec $cscDll @argsList
    $modeLabel = "Roslyn-dotnet"
} else {
    & $cscExe @argsList
    $modeLabel = if ($useRoslyn) { "Roslyn-VS" } else { "NetFx" }
}
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE" }
Write-Host "Built ($modeLabel): $outExe"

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
