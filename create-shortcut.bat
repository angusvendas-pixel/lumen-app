@echo off
REM ===========================================
REM  Cria atalhos para Lumen Work Management
REM ===========================================
REM Uso: create-shortcut.bat [URL] [Nome] [Opções]
REM Exemplo: create-shortcut.bat http://localhost:3000 "Lumen" /desktop /startmenu /autostart

set APP_URL=http://localhost:3000
set APP_NAME=Lumen Work Management
set PM2_NAME=lumen-app
set CREATE_DESKTOP=1
set CREATE_STARTMENU=1
set ALL_USERS=0
set AUTO_START=0

REM Parse arguments
:PARSE_ARGS
if "%~1"=="" goto PARSE_DONE
if "%~1"=="/desktop" set CREATE_DESKTOP=1 & shift & goto PARSE_ARGS
if "%~1"=="/nodesktop" set CREATE_DESKTOP=0 & shift & goto PARSE_ARGS
if "%~1"=="/startmenu" set CREATE_STARTMENU=1 & shift & goto PARSE_ARGS
if "%~1"=="/nostartmenu" set CREATE_STARTMENU=0 & shift & goto PARSE_ARGS
if "%~1"=="/allusers" set ALL_USERS=1 & shift & goto PARSE_ARGS
if "%~1"=="/autostart" set AUTO_START=1 & shift & goto PARSE_ARGS
if not "%APP_URL_ARG%"=="" goto SET_NAME
set APP_URL=%~1
shift
goto PARSE_ARGS
:SET_NAME
set APP_NAME=%~1
shift
goto PARSE_ARGS
:PARSE_DONE

echo ===========================================
echo  Criando atalhos para %APP_NAME%
echo ===========================================
echo.

REM Check if PM2 is running and start if requested
if %AUTO_START%==1 (
    echo [1/3] Verificando PM2...
    pm2 status %PM2_NAME% 2>nul | find "online" >nul
    if errorlevel 1 (
        echo   Iniciando %PM2_NAME%...
        pm2 start %PM2_NAME%
        timeout /t 3 /nobreak >nul
    ) else (
        echo   PM2 ja esta online
    )
)

REM Find icon
set ICON_PATH=
if exist "C:\lumen-app\public\favicon.ico" set ICON_PATH=C:\lumen-app\public\favicon.ico
if exist "C:\lumen-app\public\next.svg" if "%ICON_PATH%"=="" set ICON_PATH=C:\lumen-app\public\next.svg
if "%ICON_PATH%"=="" set ICON_PATH=%SystemRoot%\System32\shell32.dll

REM Create shortcut using PowerShell (more reliable)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$ws = New-Object -ComObject WScript.Shell; ^
     $url = '%APP_URL%'; ^
     $name = '%APP_NAME%'; ^
     $icon = '%ICON_PATH%'; ^
     ^
     function CreateShortcut { ^
         param($path, $desc) ^
         $sc = $ws.CreateShortcut($path); ^
         $sc.TargetPath = 'cmd.exe'; ^
         $sc.Arguments = '/c start \"' + $name + '\" \"' + $url + '\"'; ^
         $sc.Description = $desc; ^
         $sc.WorkingDirectory = '$env:USERPROFILE'; ^
         $sc.IconLocation = $icon + ',0'; ^
         $sc.Save(); ^
         Write-Host '  Criado: ' $path ^
     }; ^
     ^
     if (%CREATE_DESKTOP% -eq 1) { ^
         $desk = [Environment]::GetFolderPath('Desktop'); ^
         CreateShortcut (Join-Path $desk '$name.lnk') 'Abre %APP_NAME% no navegador' ^
     }; ^
     ^
     if (%CREATE_STARTMENU% -eq 1) { ^
         if (%ALL_USERS% -eq 1) { ^
             $sm = Join-Path $env:ProgramData 'Microsoft\Windows\Start Menu\Programs' ^
         } else { ^
             $sm = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs' ^
         }; ^
         $folder = Join-Path $sm '$name'; ^
         if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }; ^
         CreateShortcut (Join-Path $folder '$name.lnk') 'Abre %APP_NAME% no navegador' ^
     }"

echo.
echo ===========================================
echo  ATALHOS CRIADOS COM SUCESSO!
echo ===========================================
echo.
echo O atalho abre: %APP_URL%
if %AUTO_START%==1 echo Nota: O PM2 sera iniciado automaticamente se nao estiver rodando.
echo.
pause