@echo off
echo Starting Local Inventory Management System...
echo.

echo Starting backend server on port 3001...
start "Backend Server" cmd /k "node backend/server.js"

timeout /t 3 /nobreak >nul

echo Starting frontend server on port 3000...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================
echo Servers are starting!
echo ========================================
echo.
echo Backend: http://localhost:3001
echo Frontend: http://localhost:3000
echo.
echo Two command windows will open - keep them open!
echo.
echo Once you see "Server running" and "Local: http://localhost:3000"
echo Open your browser to: http://localhost:3000
echo.
pause

