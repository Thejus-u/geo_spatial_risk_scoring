@echo off
REM =====================================================
REM  NILGIRIS GEO-RISK SYSTEM - COMPLETE START
REM =====================================================
REM  This script starts the full system including:
REM  - Web Portal (http://localhost:3000)
REM  - Admin Portal (http://localhost:3001)
REM  - Python Backend (optional, http://localhost:5000)
REM =====================================================

echo.
echo ===================================================
echo   ^(^) NILGIRIS GEO-RISK SYSTEM - COMPLETE START
echo ===================================================
echo.

REM Check if Python backend should be started
set /p PYTHON_BACKEND="Start Python backend for real predictions? (y/n): "

REM Install dependencies
echo [1/3] Checking dependencies...
cd web
call npm install --legacy-peer-deps
cd ..

cd admin  
call npm install --legacy-peer-deps
cd ..

echo.
echo [2/3] Starting Servers...
echo.

REM Start Web Portal
start "Nilgiris WEB Portal (localhost:3000)" cmd /k "cd web && npm run dev"

REM Start Admin Portal
start "Nilgiris ADMIN Portal (localhost:3001)" cmd /k "cd admin && npm run dev -- -p 3001"

REM Start Python Backend if requested
if /i "%PYTHON_BACKEND%"=="y" (
    if exist "python_backend\app.py" (
        start "Python Backend (localhost:5000)" cmd /k "cd python_backend && python app.py"
        echo.
        echo   - Web Portal: http://localhost:3000
        echo   - Admin Portal: http://localhost:3001
        echo   - Python Backend: http://localhost:5000
        echo.
    ) else (
        echo.
        echo   WARNING: python_backend\app.py not found!
        echo   Using mock data mode (no real predictions).
        echo.
        echo   - Web Portal: http://localhost:3000
        echo   - Admin Portal: http://localhost:3001
        echo.
    )
) else (
    echo.
    echo   Using MOCK data mode (no real predictions).
    echo.
    echo   - Web Portal: http://localhost:3000
    echo   - Admin Portal: http://localhost:3001
    echo.
)

echo   (Press Ctrl+C in any window to stop)
echo.

pause
