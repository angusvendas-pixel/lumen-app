<#
.SYNOPSIS
    Deploy script for Lumen Work Management on Windows
.DESCRIPTION
    Installs dependencies, builds the app, configures PM2 for auto-startup, and opens firewall port.
.NOTES
    Run as Administrator (required for firewall rule and PM2 startup)
    Target machine must have Node.js installed
#>

param(
    [string]$AppPath = "C:\lumen-app",
    [int]$Port = 3000,
    [string]$Pm2Name = "lumen-app"
)

Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  Lumen Work Management - Windows Deploy" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as Admin
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "ERRO: Execute este script como Administrador (botão direito > Executar como Administrador)"
    exit 1
}

# Check Node.js
Write-Host "[1/7] Verificando Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    $npmVersion = npm --version
    Write-Host "  Node.js: $nodeVersion" -ForegroundColor Green
    Write-Host "  npm: $npmVersion" -ForegroundColor Green
} catch {
    Write-Error "  Node.js não encontrado. Instale em https://nodejs.org/"
    exit 1
}

# Create app directory
Write-Host "[2/7] Criando diretório da aplicação..." -ForegroundColor Yellow
if (-not (Test-Path $AppPath)) {
    New-Item -ItemType Directory -Path $AppPath -Force | Out-Null
    Write-Host "  Criado: $AppPath" -ForegroundColor Green
} else {
    Write-Host "  Já existe: $AppPath" -ForegroundColor Green
}

# Copy files (assumes script is run from project root)
Write-Host "[3/7] Copiando ficheiros da aplicação..." -ForegroundColor Yellow
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$filesToCopy = @(
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tsconfig.json",
    "prisma",
    "src",
    "public",
    ".env"
)

foreach ($item in $filesToCopy) {
    $src = Join-Path $scriptDir $item
    $dst = Join-Path $AppPath $item
    if (Test-Path $src) {
        if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
        Copy-Item $src $dst -Recurse -Force
        Write-Host "  Copiado: $item" -ForegroundColor Gray
    } else {
        Write-Warning "  Não encontrado (ignorado): $item"
    }
}

# Install dependencies
Write-Host "[4/7] Instalando dependências (npm ci)..." -ForegroundColor Yellow
Set-Location $AppPath
try {
    npm ci --production=false 2>&1 | ForEach-Object { Write-Host "  $_" }
    Write-Host "  Dependências instaladas" -ForegroundColor Green
} catch {
    Write-Error "  Falha ao instalar dependências"
    exit 1
}

# Generate Prisma Client
Write-Host "[5/7] Gerando Prisma Client..." -ForegroundColor Yellow
try {
    npx prisma generate 2>&1 | ForEach-Object { Write-Host "  $_" }
    Write-Host "  Prisma Client gerado" -ForegroundColor Green
} catch {
    Write-Error "  Falha ao gerar Prisma Client"
    exit 1
}

# Build application
Write-Host "[6/7] Building aplicação (npm run build)..." -ForegroundColor Yellow
try {
    npm run build 2>&1 | ForEach-Object { Write-Host "  $_" }
    Write-Host "  Build concluído" -ForegroundColor Green
} catch {
    Write-Error "  Falha no build"
    exit 1
}

# Install and configure PM2
Write-Host "[7/7] Configurando PM2 para auto-início..." -ForegroundColor Yellow
try {
    # Install PM2 globally
    npm install -g pm2 2>&1 | ForEach-Object { Write-Host "  $_" }

    # Start app with PM2
    pm2 start npm --name $Pm2Name -- start 2>&1 | ForEach-Object { Write-Host "  $_" }

    # Save PM2 process list
    pm2 save 2>&1 | ForEach-Object { Write-Host "  $_" }

    # Configure PM2 startup for Windows
    pm2 startup windows 2>&1 | ForEach-Object { Write-Host "  $_" }

    Write-Host "  PM2 configurado com auto-início" -ForegroundColor Green
} catch {
    Write-Error "  Falha ao configurar PM2"
    exit 1
}

# Firewall rule
Write-Host "[+] Configurando Firewall Windows (porta $Port)..." -ForegroundColor Yellow
try {
    $ruleName = "Lumen App ($Pm2Name)"
    if (Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue) {
        Write-Host "  Regra já existe" -ForegroundColor Gray
    } else {
        New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -LocalPort $Port -Protocol TCP -Action Allow -Profile Any
        Write-Host "  Regra de firewall criada" -ForegroundColor Green
    }
} catch {
    Write-Warning "  Não foi possível criar regra de firewall (pode precisar de permissão extra)"
}

# Get local IP
$localIP = (Test-Connection -ComputerName (hostname) -Count 1 -ErrorAction SilentlyContinue).IPV4Address.IPAddressToString

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "  DEPLOY CONCLUÍDO COM SUCESSO!" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Aplicação instalada em: $AppPath" -ForegroundColor White
Write-Host "PM2 process name: $Pm2Name" -ForegroundColor White
Write-Host ""
Write-Host "URLs de acesso:" -ForegroundColor Yellow
Write-Host "  Local:    http://localhost:$Port" -ForegroundColor White
if ($localIP) { Write-Host "  Rede:     http://$localIP:$Port" -ForegroundColor White }
Write-Host ""
Write-Host "Comandos PM2 úteis:" -ForegroundColor Yellow
Write-Host "  pm2 status" -ForegroundColor Gray
Write-Host "  pm2 logs $Pm2Name" -ForegroundColor Gray
Write-Host "  pm2 restart $Pm2Name" -ForegroundColor Gray
Write-Host "  pm2 stop $Pm2Name" -ForegroundColor Gray
Write-Host ""
Write-Host "Para ver logs em tempo real:" -ForegroundColor Yellow
Write-Host "  pm2 logs $Pm2Name --lines 100" -ForegroundColor Gray
Write-Host ""