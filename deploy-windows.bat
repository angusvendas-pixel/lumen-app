@echo off
REM ===========================================
REM  Lumen Work Management - Windows Deploy (Batch)
REM ===========================================
REM Execute como Administrador (botão direito > Executar como Administrador)

set APP_PATH=C:\lumen-app
set PORT=3000
set PM2_NAME=lumen-app

echo ===========================================
echo  Lumen Work Management - Windows Deploy
echo ===========================================
echo.

REM Check if running as Admin
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERRO: Execute este script como Administrador
    echo (botão direito > Executar como Administrador)
    pause
    exit /b 1
)

REM Check Node.js
echo [1/7] Verificando Node.js...
node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ERRO: Node.js não encontrado. Instale em https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VER=%%i
echo   Node.js: %NODE_VER%
echo   npm: %NPM_VER%

REM Create app directory
echo [2/7] Criando diretório da aplicação...
if not exist "%APP_PATH%" mkdir "%APP_PATH%"
echo   Criado: %APP_PATH%

REM Copy files (script deve estar na raiz do projeto)
echo [3/7] Copiando ficheiros da aplicação...
set SCRIPT_DIR=%~dp0
xcopy "%SCRIPT_DIR%package.json" "%APP_PATH%\" /Y >nul
xcopy "%SCRIPT_DIR%package-lock.json" "%APP_PATH%\" /Y >nul
xcopy "%SCRIPT_DIR%next.config.ts" "%APP_PATH%\" /Y >nul
xcopy "%SCRIPT_DIR%tsconfig.json" "%APP_PATH%\" /Y >nul
xcopy "%SCRIPT_DIR%prisma" "%APP_PATH%prisma\" /E /I /Y >nul
xcopy "%SCRIPT_DIR%src" "%APP_PATH%src\" /E /I /Y >nul
xcopy "%SCRIPT_DIR%public" "%APP_PATH%public\" /E /I /Y >nul
if exist "%SCRIPT_DIR%.env" xcopy "%SCRIPT_DIR%.env" "%APP_PATH%\" /Y >nul
echo   Ficheiros copiados

REM Install dependencies
echo [4/7] Instalando dependências (npm ci)...
cd /d "%APP_PATH%"
npm ci --production=false
if %errorLevel% neq 0 (
    echo ERRO: Falha ao instalar dependências
    pause
    exit /b 1
)
echo   Dependências instaladas

REM Generate Prisma Client
echo [5/7] Gerando Prisma Client...
npx prisma generate
if %errorLevel% neq 0 (
    echo ERRO: Falha ao gerar Prisma Client
    pause
    exit /b 1
)
echo   Prisma Client gerado

REM Build application
echo [6/7] Building aplicação (npm run build)...
npm run build
if %errorLevel% neq 0 (
    echo ERRO: Falha no build
    pause
    exit /b 1
)
echo   Build concluído

REM Install and configure PM2
echo [7/7] Configurando PM2 para auto-início...
npm install -g pm2
if %errorLevel% neq 0 (
    echo ERRO: Falha ao instalar PM2
    pause
    exit /b 1
)

pm2 start npm --name %PM2_NAME% -- start
if %errorLevel% neq 0 (
    echo ERRO: Falha ao iniciar app com PM2
    pause
    exit /b 1
)

pm2 save
pm2 startup windows
echo   PM2 configurado com auto-início

REM Firewall rule
echo [+] Configurando Firewall Windows (porta %PORT%)...
powershell -Command "New-NetFirewallRule -DisplayName 'Lumen App (%PM2_NAME%)' -Direction Inbound -LocalPort %PORT% -Protocol TCP -Action Allow -Profile Any" 2>nul
echo   Regra de firewall criada (se não existia)

REM Get local IP
for /f "tokens=2 delims=[]" %%a in ('ping -n 1 -4 "%COMPUTERNAME%" ^| find "["') do set LOCAL_IP=%%a

echo.
echo ===========================================
echo  DEPLOY CONCLUÍDO COM SUCESSO!
echo ===========================================
echo.
echo Aplicação instalada em: %APP_PATH%
echo PM2 process name: %PM2_NAME%
echo.
echo URLs de acesso:
echo   Local:    http://localhost:%PORT%
if defined LOCAL_IP echo   Rede:     http://%LOCAL_IP%:%PORT%
echo.
echo Comandos PM2 úteis:
echo   pm2 status
echo   pm2 logs %PM2_NAME%
echo   pm2 restart %PM2_NAME%
echo   pm2 stop %PM2_NAME%
echo.
echo Para ver logs em tempo real:
echo   pm2 logs %PM2_NAME% --lines 100
echo.
pause