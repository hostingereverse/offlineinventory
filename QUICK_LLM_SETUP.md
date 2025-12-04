# Quick LLM Setup - Choose Your Option

## 🚀 Option 1: Ollama (Recommended - 100% Free & Unlimited)

**Best for**: Unlimited queries, privacy, offline use

### Quick Setup:
1. **Download Ollama**: https://ollama.ai
2. **Run setup script**:
   ```cmd
   SETUP_OLLAMA.bat
   ```
3. **Done!** Restart your server

### What it does:
- Downloads Llama 3.2 model (~3GB)
- Configures `.env` automatically
- Sets up for unlimited local queries

---

## ⚡ Option 2: Groq (Free API - Very Fast)

**Best for**: Fast responses, no local installation

### Quick Setup:
1. **Get free API key**: https://console.groq.com
2. **Run setup script**:
   ```cmd
   SETUP_GROQ.bat
   ```
3. **Paste your API key** when prompted
4. **Done!** Restart your server

### What it does:
- Configures `.env` with your API key
- Uses fast Groq API (free tier)
- No local installation needed

---

## ✅ Verify Setup

After setup, check status:
```
http://localhost:3001/api/analytics/llm/status
```

Or restart server and test a query in Analytics page!

---

## 💡 Which Should I Choose?

| Feature | Ollama | Groq |
|---------|--------|------|
| **Cost** | Free | Free |
| **Queries** | Unlimited | High limit |
| **Speed** | Fast (local) | Very Fast |
| **Internet** | Not needed | Required |
| **Privacy** | 100% local | API call |
| **Setup** | Download app | Just API key |

**Recommendation**: Start with **Ollama** for unlimited queries!

