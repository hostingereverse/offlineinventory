@echo off
echo Checking server status...
echo.

netstat -ano | findstr ":3000" >nul
if %errorlevel% == 0 (
    echo [OK] Frontend server is running on port 3000
    echo      Open: http://localhost:3000
) else (
    echo [X] Frontend server is NOT running on port 3000
)

netstat -ano | findstr ":3001" >nul
if %errorlevel% == 0 (
    echo [OK] Backend server is running on port 3001
    echo      API: http://localhost:3001/api/health
) else (
    echo [X] Backend server is NOT running on port 3001
)

echo.
pause

