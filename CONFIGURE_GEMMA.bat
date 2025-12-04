@echo off
echo ========================================
echo Configuring Ollama with gemma3:4b model
echo ========================================
echo.

echo Updating .env file for gemma3:4b...
(
echo # Server Configuration
echo PORT=3001
echo.
echo # LLM Configuration - Using Ollama with gemma3:4b
echo LLM_PROVIDER=ollama
echo OLLAMA_BASE_URL=http://localhost:11434
echo OLLAMA_MODEL=gemma3:4b
echo.
echo # Database will be created automatically in ./data/inventory.db
) > .env

echo [OK] Configuration complete!
echo.
echo Settings:
echo   - Provider: Ollama
echo   - Model: gemma3:4b
echo   - Base URL: http://localhost:11434
echo.
echo Next steps:
echo   1. Make sure Ollama is running
echo   2. Restart your server
echo   3. Test at: http://localhost:3001/api/analytics/llm/status
echo.
pause

