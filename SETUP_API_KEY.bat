@echo off
echo Setting up OpenAI API Key...
echo.

set API_KEY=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

(
echo # Server Configuration
echo PORT=3001
echo.
echo # OpenAI API Key for AI Analytics
echo OPENAI_API_KEY=%API_KEY%
echo.
echo # Database will be created automatically in ./data/inventory.db
) > .env

echo ✅ API key has been configured in .env file
echo.
echo The .env file now contains your OpenAI API key.
echo You can now use AI Analytics features!
echo.
pause

