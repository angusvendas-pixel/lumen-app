<#
.SYNOPSIS
    Creates shortcut on REMOTE PC to access Lumen app on this PC
.DESCRIPTION
    Run this on the TARGET PC (192.168.1.171) to create shortcuts pointing to the server PC.
    The server PC should have the app running on port 3000.
.NOTES
    Run as Administrator for Start Menu shortcut (all users)
#>

param(
    [string]$ServerIP = "192.168.1.171",  # IP do PC onde o app está rodando
    [int]$Port = 3000,
    [string]$AppName = "Lumen Work Management",
    [switch]$Desktop,
    [switch]$StartMenu,
    [switch]$AllUsers
)

$AppUrl = "http://$ServerIP:$Port"

# Default to both if neither specified
if (-not $Desktop -and -not $StartMenu) {
    $Desktop = $true
    $StartMenu = $true
}

Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  Criando atalhos para $AppName" -ForegroundColor Cyan
Write-Host "  Servidor: $AppUrl" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Test connection to server
Write-Host "[1/3] Testando conexão com servidor..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri $AppUrl -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
    Write-Host "  Servidor responde: HTTP $($response.StatusCode)" -ForegroundColor Green
} catch {
    Write-Warning "  AVISO: Não foi possível conectar em $AppUrl"
    Write-Warning "  Verifique se o app está rodando no servidor e a porta $Port está aberta no firewall."
    Write-Host ""
    $continue = Read-Host "Deseja criar os atalhos mesmo assim? (S/N)"
    if ($continue -notmatch '^[sS]') {
        Write-Host "Cancelado." -ForegroundColor Red
        exit 1
    }
}

# Find icon (use default Windows icon since we're on remote PC)
$iconPath = "$env:SystemRoot\System32\shell32.dll"

# Create Windows Shortcut (.lnk file)
function CreateLnkShortcut {
    param(
        [string]$TargetPath,
        [string]$Description = "Abre $AppName no navegador"
    )

    $ws = New-Object -ComObject WScript.Shell
    $shortcut = $ws.CreateShortcut($TargetPath)
    $shortcut.TargetPath = "cmd.exe"
    $shortcut.Arguments = "/c start `"$AppName`" `"$AppUrl`""
    $shortcut.Description = $Description
    $shortcut.WorkingDirectory = $env:USERPROFILE
    $shortcut.IconLocation = "$iconPath,13"  # Globe icon
    $shortcut.Save()
    Write-Host "  Criado: $TargetPath" -ForegroundColor Green
}

# Desktop Shortcut
if ($Desktop) {
    Write-Host "[2/3] Criando atalho na Área de Trabalho..." -ForegroundColor Yellow
    $desktopPath = [Environment]::GetFolderPath("Desktop")
    $lnkPath = Join-Path $desktopPath "$AppName.lnk"
    CreateLnkShortcut -TargetPath $lnkPath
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

    $lnkPath = Join-Path $appFolder "$AppName.lnk"
    CreateLnkShortcut -TargetPath $lnkPath
}

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  ATALHOS CRIADOS COM SUCESSO!" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "O atalho abre: $AppUrl" -ForegroundColor White
Write-Host ""
Write-Host "Pressione Enter para sair..."
Read-Host