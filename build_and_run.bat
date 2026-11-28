@echo off
setlocal

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ============================================
echo   CS2DemoPulse - Build ^& Run (System Tray)
echo ============================================

echo [1/4] Stopping running CS2DemoPulse.Api.exe (if any)...
taskkill /F /IM CS2DemoPulse.Api.exe 2>nul

echo [2/4] Building React frontend into backend\wwwroot...
pushd "%ROOT_DIR%\frontend"
call npm run build
if errorlevel 1 (
    popd
    echo [ERROR] Frontend build failed!
    exit /b 1
)
popd

echo [3/4] Publishing self-contained Windows Tray executable...
pushd "%ROOT_DIR%\backend"
dotnet publish -c Release -r win-x64 --self-contained true -p:EnableTray=true -p:PublishSingleFile=true -p:IncludeAllContentForSelfExtract=true -o ./publish
if errorlevel 1 (
    popd
    echo [ERROR] Backend publish failed!
    exit /b 1
)
popd

echo [4/4] Starting backend\publish\CS2DemoPulse.Api.exe (in System Tray)...
start "CS2DemoPulse" /D "%ROOT_DIR%\backend\publish" "%ROOT_DIR%\backend\publish\CS2DemoPulse.Api.exe"

echo Done! CS2DemoPulse is running in Windows System Tray at http://localhost:5055
endlocal
