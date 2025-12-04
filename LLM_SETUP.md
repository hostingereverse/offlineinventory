# Open-Source LLM Setup Guide

The application now uses open-source LLMs instead of OpenAI, providing **unlimited queries** at no cost!

## Available Options

### 1. Ollama (Recommended - Local & Unlimited)

**Ollama** runs models locally on your machine - completely free and unlimited!

#### Setup Steps:

1. **Install Ollama**:
   - Download from: https://ollama.ai
   - Install the application
   - Ollama will run as a service on `http://localhost:11434`

2. **Pull a Model** (choose one):
   ```bash
   # Llama 3.2 (recommended - 3GB, fast)
   ollama pull llama3.2
   
   # Mistral (alternative - 4GB)
   ollama pull mistral
   
   # CodeLlama (better for SQL - 3.8GB)
   ollama pull codellama
   
   # Llama 3.1 8B (larger, better quality - 4.7GB)
   ollama pull llama3.1:8b
   ```

3. **Configure in `.env`**:
   ```env
   LLM_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=llama3.2
   ```

4. **Start Ollama** (if not running automatically):
   - On Windows: Ollama should start automatically
   - Check: Open browser to `http://localhost:11434/api/tags`

#### Advantages:
- ✅ Completely free and unlimited
- ✅ Runs locally (no internet required after setup)
- ✅ No API keys needed
- ✅ Privacy - all data stays on your machine
- ✅ Multiple models available

---

### 2. Groq (Alternative - Free API)

**Groq** provides fast inference using open models via API - free tier with high limits!

#### Setup Steps:

1. **Get Free API Key**:
   - Sign up at: https://console.groq.com
   - Get your API key from the dashboard
   - Free tier: Very generous limits (thousands of requests)

2. **Configure in `.env`**:
   ```env
   LLM_PROVIDER=groq
   GROQ_API_KEY=your_groq_api_key_here
   GROQ_MODEL=llama-3.1-8b-instant
   ```

3. **Available Models**:
   - `llama-3.1-8b-instant` (fastest, recommended)
   - `llama-3.1-70b-versatile` (better quality, slower)
   - `mixtral-8x7b-32768` (alternative)

#### Advantages:
- ✅ Free tier with high limits
- ✅ Very fast inference
- ✅ No local installation needed
- ✅ Uses open-source models (Llama, Mixtral)

---

## Configuration

Edit your `.env` file:

```env
# Choose provider: 'ollama' or 'groq'
LLM_PROVIDER=ollama

# Ollama settings (if using Ollama)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Groq settings (if using Groq)
GROQ_API_KEY=your_key_here
GROQ_MODEL=llama-3.1-8b-instant
```

## Check Status

After starting your server, check LLM status:

**Via API:**
```
GET http://localhost:3001/api/analytics/llm/status
```

**Via Browser:**
- Open: `http://localhost:3001/api/analytics/llm/status`

This will show:
- Current provider
- Ollama availability and installed models
- Groq configuration status

## Troubleshooting

### Ollama Issues

**"Ollama is not running" error:**
- Make sure Ollama is installed and running
- Check: `http://localhost:11434/api/tags` in browser
- Restart Ollama service if needed

**"Model not found" error:**
- Pull the model: `ollama pull llama3.2`
- Check available models: `ollama list`
- Update `OLLAMA_MODEL` in `.env` to match

**Slow responses:**
- Use smaller models (llama3.2 instead of llama3.1:70b)
- Ensure you have enough RAM (8GB+ recommended)
- Close other applications

### Groq Issues

**"Invalid API key" error:**
- Verify your API key at https://console.groq.com
- Make sure `GROQ_API_KEY` is set in `.env`
- Restart the server after changing `.env`

**Rate limit errors:**
- Free tier has limits, but they're very high
- Wait a few minutes and try again
- Consider switching to Ollama for unlimited queries

## Model Recommendations

### For SQL Generation:
- **Best**: `codellama` (Ollama) - specifically trained for code
- **Good**: `llama3.2` (Ollama) - fast and accurate
- **Fast**: `llama-3.1-8b-instant` (Groq) - very fast API

### For General Queries:
- **Best Quality**: `llama3.1:8b` (Ollama) or `llama-3.1-70b-versatile` (Groq)
- **Balanced**: `llama3.2` (Ollama) or `llama-3.1-8b-instant` (Groq)
- **Fast**: `mistral` (Ollama)

## Switching Providers

To switch from one provider to another:

1. Update `LLM_PROVIDER` in `.env`
2. Configure the new provider's settings
3. Restart your server
4. Check status endpoint to verify

## Performance Tips

1. **Ollama**: First query may be slower (model loading), subsequent queries are fast
2. **Groq**: Always fast, but requires internet connection
3. **Model Size**: Smaller models = faster, larger models = better quality
4. **Temperature**: Set to 0.1 for consistent SQL generation (already configured)

## Cost Comparison

| Provider | Cost | Limits |
|----------|------|--------|
| **Ollama** | Free | Unlimited |
| **Groq** | Free | Very high limits (thousands/day) |
| ~~OpenAI~~ | Paid | Per token |

Enjoy unlimited AI analytics! 🚀

