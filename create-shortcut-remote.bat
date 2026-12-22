@echo off
REM ===========================================
REM  Cria atalho no PC REMOTO (192.168.1.171)
REM  para acessar o app no PC servidor
REM ===========================================
REM Execute este arquivo NO PC 192.168.1.171

set SERVER_IP=192.168.1.171
set PORT=3000
set APP_NAME=Lumen Work Management
set APP_URL=http://%SERVER_IP%:%PORT%

echo ===========================================
echo  Criando atalho para %APP_NAME%
echo  Servidor: %APP_URL%
echo ===========================================
echo.

REM Test connection
echo [1/2] Testando conexao com servidor...
curl -s -o nul -w "%%{http_code}" --max-time 5 "%APP_URL%" >nul 2>&1
if %errorlevel% equ 0 (
    echo   Servidor responde OK
) else (
    echo   AVISO: Nao foi possivel conectar em %APP_URL%
    echo   Verifique se o app esta rodando no servidor e a porta %PORT% esta aberta.
    echo.
    set /p CONTINUE=Deseja criar o atalho mesmo assim? (S/N):
    if /i not "%CONTINUE%"=="S" (
        echo Cancelado.
        pause
        exit /b 1
    )
)

REM Create shortcut using PowerShell
echo [2/2] Criando atalho na Area de Trabalho...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$ws = New-Object -ComObject WScript.Shell; ^
     $url = '%APP_URL%'; ^
     $name = '%APP_NAME%'; ^
     $desk = [Environment]::GetFolderPath('Desktop'); ^
     $sc = $ws.CreateShortcut((Join-Path $desk '$name.lnk')); ^
     $sc.TargetPath = 'cmd.exe'; ^
     $sc.Arguments = '/c start \"' + $name + '\" \"' + $url + '\"'; ^
     $sc.Description = 'Abre %APP_NAME% no navegador'; ^
     $sc.WorkingDirectory = '$env:USERPROFILE'; ^
     $sc.IconLocation = '$env:SystemRoot\System32\shell32.dll,13'; ^
     $sc.Save(); ^
     Write-Host '  Criado: ' $sc.FullName"

echo.
echo ===========================================
echo  ATALHO CRIADO COM SUCESSO!
echo ===========================================
echo.
echo O atalho abre: %APP_URL%
echo Duplo-clique em "%APP_NAME%.lnk" na Area de Trabalho.
echo.
pause