@echo off
echo ========================================
echo Testing Ollama Connection
echo ========================================
echo.

echo Testing connection to Ollama...
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:11434/api/tags' -UseBasicParsing -TimeoutSec 5; Write-Host '[OK] Ollama is running'; $data = $response.Content | ConvertFrom-Json; Write-Host ''; Write-Host 'Installed models:'; $data.models | ForEach-Object { Write-Host ('  - ' + $_.name) } } catch { Write-Host '[X] Ollama is not running or not accessible'; Write-Host 'Error:' $_.Exception.Message }"

echo.
echo Testing gemma3:4b model...
powershell -Command "try { $body = @{ model = 'gemma3:4b'; prompt = 'Test query'; stream = $false } | ConvertTo-Json; $response = Invoke-WebRequest -Uri 'http://localhost:11434/api/generate' -Method Post -Body $body -ContentType 'application/json' -UseBasicParsing -TimeoutSec 30; Write-Host '[OK] gemma3:4b model is working!' } catch { Write-Host '[X] Model test failed'; Write-Host 'Error:' $_.Exception.Message }"

echo.
pause

