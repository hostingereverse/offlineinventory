/**
 * Open-Source LLM Service
 * Supports Ollama (local) and Groq (free API) as alternatives to OpenAI
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const LLM_PROVIDER = process.env.LLM_PROVIDER || 'ollama'; // 'ollama' or 'groq'
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2'; // llama3.2, mistral, codellama, etc.
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.1-8b-instant'; // llama-3.1-8b-instant, mixtral-8x7b-32768, etc.

/**
 * Convert natural language query to SQL using open-source LLM
 */
export async function convertToSQL(naturalQuery, schema, sampleData = '') {
  const prompt = `You are an expert SQL query generator for a SQLite inventory management database.

Database Schema:
${schema}

${sampleData ? `Sample Data Context:\n${sampleData}\n` : ''}

User Query: "${naturalQuery}"

Instructions:
1. Convert the natural language query to a valid SQLite SQL query
2. Use proper JOINs when needed (sales.product_id → inventory.id, inventory.supplier_id → suppliers.id)
3. Handle date filtering with DATE() function for SQLite
4. Use aggregate functions (SUM, COUNT, AVG) when appropriate
5. Return ONLY the SQL query, no explanations, no markdown formatting, no code blocks
6. Ensure the query is syntactically correct for SQLite
7. Do not include any text before or after the SQL query

Generate the SQL query:`;

  try {
    if (LLM_PROVIDER === 'groq' && GROQ_API_KEY) {
      return await queryGroq(prompt);
    } else {
      return await queryOllama(prompt);
    }
  } catch (error) {
    console.error('LLM query error:', error);
    throw error;
  }
}

/**
 * Query Ollama (local LLM)
 */
async function queryOllama(prompt) {
  try {
    const response = await axios.post(`${OLLAMA_BASE_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 500
      }
    }, {
      timeout: 30000 // 30 second timeout
    });

    let sql = response.data.response.trim();
    
    // Clean up the response
    sql = sql.replace(/```sql\n?/gi, '').replace(/```\n?/g, '').trim();
    sql = sql.replace(/^["']|["']$/g, '');
    
    // Extract SQL if wrapped in text
    const sqlMatch = sql.match(/SELECT[\s\S]*?;/i);
    if (sqlMatch) {
      sql = sqlMatch[0];
    }
    
    // Validate it's a SELECT query
    if (!sql.toUpperCase().trim().startsWith('SELECT')) {
      throw new Error('LLM did not return a valid SELECT query');
    }
    
    return sql;
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error(`Ollama is not running. Please start Ollama and ensure it's running on ${OLLAMA_BASE_URL}`);
    }
    throw error;
  }
}

/**
 * Query Groq (free API with open models)
 */
async function queryGroq(prompt) {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set in .env file');
  }

  try {
    const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
      model: GROQ_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are an expert SQL query generator. Return only valid SQLite SQL queries without explanations, markdown, or code blocks.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.1,
      max_tokens: 500
    }, {
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    let sql = response.data.choices[0].message.content.trim();
    
    // Clean up the response
    sql = sql.replace(/```sql\n?/gi, '').replace(/```\n?/g, '').trim();
    sql = sql.replace(/^["']|["']$/g, '');
    
    // Validate it's a SELECT query
    if (!sql.toUpperCase().trim().startsWith('SELECT')) {
      throw new Error('LLM did not return a valid SELECT query');
    }
    
    return sql;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Invalid Groq API key. Please check your GROQ_API_KEY in .env');
    }
    throw error;
  }
}

/**
 * Check if Ollama is available
 */
export async function checkOllamaAvailable() {
  try {
    const response = await axios.get(`${OLLAMA_BASE_URL}/api/tags`, {
      timeout: 5000
    });
    return {
      available: true,
      models: response.data.models || []
    };
  } catch (error) {
    return {
      available: false,
      error: error.message
    };
  }
}

/**
 * Get available LLM provider info
 */
export function getLLMInfo() {
  return {
    provider: LLM_PROVIDER,
    ollama: {
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL,
      available: null // Will be checked on demand
    },
    groq: {
      apiKey: GROQ_API_KEY ? '***configured***' : 'not set',
      model: GROQ_MODEL
    }
  };
}

