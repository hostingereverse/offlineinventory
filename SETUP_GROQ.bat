@echo off
echo ========================================
echo Groq API Setup for Local Inventory App
echo ========================================
echo.

echo Step 1: Get your free Groq API key
echo.
echo 1. Visit: https://console.groq.com
echo 2. Sign up for free account
echo 3. Go to API Keys section
echo 4. Create a new API key
echo.
echo Paste your API key below (or press Enter to skip):
set /p GROQ_KEY="Groq API Key: "

if "%GROQ_KEY%"=="" (
    echo.
    echo [X] No API key provided. Setup cancelled.
    pause
    exit /b 1
)

echo.
echo Step 2: Updating .env file...
(
echo # Server Configuration
echo PORT=3001
echo.
echo # LLM Configuration - Using Groq (Free API)
echo LLM_PROVIDER=groq
echo GROQ_API_KEY=%GROQ_KEY%
echo GROQ_MODEL=llama-3.1-8b-instant
echo.
echo # Database will be created automatically in ./data/inventory.db
) > .env

echo [OK] .env file configured for Groq
echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Your app is now configured to use Groq API.
echo Restart your server to apply changes.
echo.
echo Note: Groq has free tier with high limits.
echo For unlimited queries, consider using Ollama instead.
echo.
pause

