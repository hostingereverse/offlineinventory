@echo off
echo Installing Local Inventory Management System...
echo.

echo Installing root dependencies...
call npm install

echo.
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo Initializing database...
call npm run db:migrate

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo To start the application, run:
echo   npm run dev
echo.
echo This will start:
echo   - Backend server on http://localhost:3001
echo   - Frontend app on http://localhost:3000
echo.
pause

