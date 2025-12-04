@echo off
echo ========================================
echo Ollama Setup for Local Inventory App
echo ========================================
echo.

echo Step 1: Checking if Ollama is installed...
where ollama >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] Ollama is not installed
    echo.
    echo Please install Ollama from: https://ollama.ai
    echo After installation, run this script again.
    pause
    exit /b 1
) else (
    echo [OK] Ollama is installed
)

echo.
echo Step 2: Checking if Ollama is running...
curl -s http://localhost:11434/api/tags >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] Ollama is not running
    echo.
    echo Please start Ollama application, then run this script again.
    pause
    exit /b 1
) else (
    echo [OK] Ollama is running
)

echo.
echo Step 3: Checking installed models...
ollama list

echo.
echo Step 4: Pulling recommended model (llama3.2)...
echo This may take a few minutes (downloads ~3GB)...
ollama pull llama3.2

if %errorlevel% equ 0 (
    echo.
    echo [OK] Model downloaded successfully!
) else (
    echo.
    echo [X] Failed to download model
    echo You can manually pull models using: ollama pull llama3.2
)

echo.
echo Step 5: Updating .env file...
(
echo # Server Configuration
echo PORT=3001
echo.
echo # LLM Configuration - Using Ollama (Local, Unlimited)
echo LLM_PROVIDER=ollama
echo OLLAMA_BASE_URL=http://localhost:11434
echo OLLAMA_MODEL=llama3.2
echo.
echo # Database will be created automatically in ./data/inventory.db
) > .env

echo [OK] .env file configured for Ollama
echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Your app is now configured to use Ollama.
echo Restart your server to apply changes.
echo.
pause

