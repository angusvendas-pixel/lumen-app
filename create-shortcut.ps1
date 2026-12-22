<#
.SYNOPSIS
    Creates shortcuts for Lumen Work Management app
.DESCRIPTION
    Creates Desktop and/or Start Menu shortcuts that open the app in the default browser.
    Optionally starts the PM2 process if not running.
.NOTES
    Run as Administrator for Start Menu shortcut (all users)
#>

param(
    [string]$AppUrl = "http://localhost:3000",
    [string]$AppName = "Lumen Work Management",
    [string]$Pm2Name = "lumen-app",
    [switch]$Desktop,
    [switch]$StartMenu,
    [switch]$AllUsers,
    [switch]$AutoStartPm2
)

Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  Criando atalhos para $AppName" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Default to both if neither specified
if (-not $Desktop -and -not $StartMenu) {
    $Desktop = $true
    $StartMenu = $true
}

# Check if PM2 process is running
function CheckPm2Running {
    try {
        $status = pm2 status $Pm2Name 2>$null
        return $status -match "online"
    } catch {
        return $false
    }
}

# Start PM2 if requested and not running
if ($AutoStartPm2) {
    Write-Host "[1/3] Verificando PM2..." -ForegroundColor Yellow
    if (-not (CheckPm2Running)) {
        Write-Host "  Iniciando $Pm2Name..." -ForegroundColor Yellow
        pm2 start $Pm2Name 2>&1 | ForEach-Object { Write-Host "  $_" }
        Start-Sleep -Seconds 3
    } else {
        Write-Host "  PM2 já está online" -ForegroundColor Green
    }
}

# Create Internet Shortcut (.url file)
function CreateUrlShortcut {
    param(
        [string]$TargetPath,
        [string]$ShortcutName,
        [string]$IconPath = ""
    )

    $content = "[InternetShortcut]`r`nURL=$AppUrl`r`n"
    if ($IconPath) {
        $content += "IconFile=$IconPath`r`nIconIndex=0`r`n"
    }
    $content += "IDList=`r`nHotKey=0`r`n[{000214A0-0000-0000-C000-000000000046}]`r`nProp3=19,2`r`n"

    Set-Content -Path $TargetPath -Value $content -Encoding UTF8 -NoNewline
    Write-Host "  Criado: $TargetPath" -ForegroundColor Green
}

# Create Windows Shortcut (.lnk file) - more reliable
function CreateLnkShortcut {
    param(
        [string]$TargetPath,
        [string]$ShortcutName,
        [string]$Description = "Abre $AppName no navegador",
        [string]$IconPath = ""
    )

    $ws = New-Object -ComObject WScript.Shell
    $shortcut = $ws.CreateShortcut($TargetPath)
    $shortcut.TargetPath = "cmd.exe"
    $shortcut.Arguments = "/c start `"$AppName`" `"$AppUrl`""
    $shortcut.Description = $Description
    $shortcut.WorkingDirectory = $env:USERPROFILE
    if ($IconPath -and (Test-Path $IconPath)) {
        $shortcut.IconLocation = "$IconPath,0"
    }
    $shortcut.Save()
    Write-Host "  Criado: $TargetPath" -ForegroundColor Green
}

# Find icon (try to use app icon if exists, otherwise use default)
$iconPath = ""
$possibleIcons = @(
    "C:\lumen-app\public\favicon.ico",
    "C:\lumen-app\public\next.svg",
    "$env:SystemRoot\System32\shell32.dll"
)
foreach ($icon in $possibleIcons) {
    if (Test-Path $icon) {
        $iconPath = $icon
        break
    }
}

# Desktop Shortcut
if ($Desktop) {
    Write-Host "[2/3] Criando atalho na Área de Trabalho..." -ForegroundColor Yellow
    $desktopPath = [Environment]::GetFolderPath("Desktop")
    $shortcutPath = Join-Path $desktopPath "$AppName.url"
    CreateUrlShortcut -TargetPath $shortcutPath -ShortcutName $AppName -IconPath $iconPath

    # Also create .lnk for better compatibility
    $lnkPath = Join-Path $desktopPath "$AppName.lnk"
    CreateLnkShortcut -TargetPath $lnkPath -ShortcutName $AppName -IconPath $iconPath
}

# Start Menu Shortcut
if ($StartMenu) {
    Write-Host "[3/3] Criando atalho no Menu Iniciar..." -ForegroundColor Yellow

    if ($AllUsers) {
        $startMenuPath = Join-Path $env:ProgramData "Microsoft\Windows\Start Menu\Programs"
        if (-not (Test-Path $startMenuPath)) {
            New-Item -ItemType Directory -Path $startMenuPath -Force | Out-Null
        }
    } else {
        $startMenuPath = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"
    }

    $appFolder = Join-Path $startMenuPath "$AppName"
    if (-not (Test-Path $appFolder)) {
        New-Item -ItemType Directory -Path $appFolder -Force | Out-Null
    }

    $shortcutPath = Join-Path $appFolder "$AppName.url"
    CreateUrlShortcut -TargetPath $shortcutPath -ShortcutName $AppName -IconPath $iconPath

    $lnkPath = Join-Path $appFolder "$AppName.lnk"
    CreateLnkShortcut -TargetPath $lnkPath -ShortcutName $AppName -IconPath $iconPath
}

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  ATALHOS CRIADOS COM SUCESSO!" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "O atalho abre: $AppUrl" -ForegroundColor White
Write-Host ""
if ($AutoStartPm2) {
    Write-Host "Nota: O PM2 será iniciado automaticamente se não estiver rodando." -ForegroundColor Yellow
}
Write-Host ""