import express from 'express';
import { getDatabase } from '../db/database.js';
import { convertToSQL, checkOllamaAvailable, getLLMInfo } from '../utils/llmService.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();
const db = getDatabase();

// AI-powered analytics query with filters
router.post('/query', async (req, res) => {
  try {
    const { query, filters } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Get database schema info
    const schema = getDatabaseSchema();
    const sampleData = getSampleData();

    // Apply filters to query if provided
    let enhancedQuery = query;
    if (filters) {
      enhancedQuery = applyFiltersToQuery(query, filters);
    }

    // Use open-source LLM to convert natural language to SQL
    let sqlQuery;
    try {
      sqlQuery = await convertToSQL(enhancedQuery, schema, sampleData);
    } catch (error) {
      console.error('LLM error:', error.message);
      // Fallback to keyword matching if LLM fails
      sqlQuery = fallbackSQLConversion(enhancedQuery);
      if (!sqlQuery) {
        return res.status(400).json({ 
          error: 'Could not understand query',
          message: error.message,
          hint: 'Make sure Ollama is running or Groq API key is configured'
        });
      }
    }

    // Apply SQL filters if provided
    if (filters) {
      sqlQuery = applySQLFilters(sqlQuery, filters);
    }

    if (!sqlQuery) {
      return res.status(400).json({ error: 'Could not understand query' });
    }

    // Execute SQL query
    let results;
    try {
      results = db.prepare(sqlQuery).all();
    } catch (error) {
      return res.status(400).json({ 
        error: 'Query execution failed', 
        message: error.message,
        sql: sqlQuery 
      });
    }

    res.json({
      query: query,
      sql: sqlQuery,
      results: results,
      count: results.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard statistics
router.get('/dashboard', (req, res) => {
  try {
    const stats = {
      inventory: db.prepare(`
        SELECT 
          COUNT(*) as total_items,
          SUM(stock_quantity) as total_stock,
          COUNT(CASE WHEN stock_quantity <= min_stock_level THEN 1 END) as low_stock_items,
          SUM(stock_quantity * purchase_rate) as total_inventory_value
        FROM inventory
      `).get(),

      sales: db.prepare(`
        SELECT 
          COUNT(*) as total_orders,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as avg_order_value,
          SUM(quantity) as total_items_sold
        FROM sales
        WHERE DATE(order_date) >= DATE('now', '-30 days')
      `).get(),

      suppliers: db.prepare('SELECT COUNT(*) as total FROM suppliers').get(),

      recentSales: db.prepare(`
        SELECT s.*, i.product_name
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        ORDER BY s.order_date DESC
        LIMIT 10
      `).all(),

      lowStock: db.prepare(`
        SELECT i.*, s.name as supplier_name
        FROM inventory i
        LEFT JOIN suppliers s ON i.supplier_id = s.id
        WHERE i.stock_quantity <= i.min_stock_level
        ORDER BY (i.stock_quantity * 1.0 / i.min_stock_level) ASC
        LIMIT 10
      `).all()
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// LLM conversion is now handled by llmService.js

function getSampleData() {
  try {
    const sampleSales = db.prepare('SELECT * FROM sales LIMIT 3').all();
    const sampleInventory = db.prepare('SELECT * FROM inventory LIMIT 3').all();
    const sampleSuppliers = db.prepare('SELECT * FROM suppliers LIMIT 2').all();
    
    return `
Sample Sales Records:
${JSON.stringify(sampleSales, null, 2)}

Sample Inventory Records:
${JSON.stringify(sampleInventory, null, 2)}

Sample Suppliers:
${JSON.stringify(sampleSuppliers, null, 2)}
    `;
  } catch (error) {
    return 'No sample data available';
  }
}

function fallbackSQLConversion(query) {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes('low stock') || lowerQuery.includes('out of stock')) {
    return `SELECT * FROM inventory WHERE stock_quantity <= min_stock_level ORDER BY stock_quantity ASC`;
  }

  if (lowerQuery.includes('revenue') || lowerQuery.includes('sales total')) {
    return `SELECT SUM(total_amount) as total_revenue FROM sales`;
  }

  if (lowerQuery.includes('top selling') || lowerQuery.includes('best seller')) {
    return `SELECT i.product_name, SUM(s.quantity) as total_sold, SUM(s.total_amount) as revenue 
            FROM sales s 
            JOIN inventory i ON s.product_id = i.id 
            GROUP BY s.product_id 
            ORDER BY total_sold DESC 
            LIMIT 10`;
  }

  if (lowerQuery.includes('forecast') || lowerQuery.includes('predict')) {
    return `SELECT 
              DATE(order_date) as date,
              COUNT(*) as orders,
              SUM(total_amount) as revenue
            FROM sales
            WHERE order_date >= DATE('now', '-30 days')
            GROUP BY DATE(order_date)
            ORDER BY date DESC`;
  }

  return null;
}

function getDatabaseSchema() {
  return `
    suppliers (
      id INTEGER PRIMARY KEY,
      name TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      contact_person TEXT
    )
    
    inventory (
      id INTEGER PRIMARY KEY,
      product_name TEXT,
      sku TEXT,
      category TEXT,
      supplier_id INTEGER,
      purchase_rate REAL,
      selling_price REAL,
      stock_quantity INTEGER,
      min_stock_level INTEGER
    )
    
    sales (
      id INTEGER PRIMARY KEY,
      order_id TEXT,
      product_id INTEGER,
      customer_email TEXT,
      customer_name TEXT,
      quantity INTEGER,
      unit_price REAL,
      total_amount REAL,
      payment_method TEXT,
      order_date DATETIME,
      status TEXT
    )
  `;
}

// Check LLM status
router.get('/llm/status', async (req, res) => {
  try {
    const info = getLLMInfo();
    const ollamaStatus = await checkOllamaAvailable();
    
    res.json({
      provider: info.provider,
      ollama: {
        ...info.ollama,
        available: ollamaStatus.available,
        models: ollamaStatus.models?.map(m => m.name) || []
      },
      groq: {
        ...info.groq,
        configured: !!process.env.GROQ_API_KEY
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Apply filters to natural language query
 */
function applyFiltersToQuery(query, filters) {
  let enhancedQuery = query;
  
  if (filters.dateRange) {
    const { startDate, endDate } = filters.dateRange;
    if (startDate && endDate) {
      enhancedQuery += ` between ${startDate} and ${endDate}`;
    }
  }
  
  if (filters.status) {
    enhancedQuery += ` with status ${filters.status}`;
  }
  
  if (filters.category) {
    enhancedQuery += ` in category ${filters.category}`;
  }
  
  if (filters.supplier) {
    enhancedQuery += ` from supplier ${filters.supplier}`;
  }
  
  return enhancedQuery;
}

/**
 * Apply SQL filters to generated SQL query
 */
function applySQLFilters(sql, filters) {
  // This is a simple implementation - could be enhanced
  const upperSQL = sql.toUpperCase();
  let modifiedSQL = sql;
  
  // Add WHERE clause if not present
  const hasWhere = upperSQL.includes('WHERE');
  
  if (filters.dateRange) {
    const { startDate, endDate } = filters.dateRange;
    if (startDate && endDate) {
      const dateFilter = `DATE(order_date) >= '${startDate}' AND DATE(order_date) <= '${endDate}'`;
      if (hasWhere) {
        modifiedSQL = modifiedSQL.replace(/WHERE/i, `WHERE ${dateFilter} AND`);
      } else {
        // Find the table name and add WHERE
        modifiedSQL = modifiedSQL.replace(/(FROM\s+\w+)/i, `$1 WHERE ${dateFilter}`);
      }
    }
  }
  
  if (filters.status) {
    const statusFilter = `status = '${filters.status}'`;
    if (modifiedSQL.includes('WHERE')) {
      modifiedSQL = modifiedSQL.replace(/WHERE/i, `WHERE ${statusFilter} AND`);
    } else {
      modifiedSQL = modifiedSQL.replace(/(FROM\s+\w+)/i, `$1 WHERE ${statusFilter}`);
    }
  }
  
  return modifiedSQL;
}

// Get filter options
router.get('/filters/options', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT DISTINCT category 
      FROM inventory 
      WHERE category IS NOT NULL AND category != ''
      ORDER BY category
    `).all().map(r => r.category);

    const statuses = db.prepare(`
      SELECT DISTINCT status 
      FROM sales 
      WHERE status IS NOT NULL
      ORDER BY status
    `).all().map(r => r.status);

    const suppliers = db.prepare(`
      SELECT DISTINCT s.name
      FROM suppliers s
      JOIN inventory i ON i.supplier_id = s.id
      ORDER BY s.name
    `).all().map(r => r.name);

    const dateRange = db.prepare(`
      SELECT 
        MIN(DATE(order_date)) as minDate,
        MAX(DATE(order_date)) as maxDate
      FROM sales
    `).get();

    res.json({
      categories,
      statuses,
      suppliers,
      dateRange: {
        min: dateRange?.minDate,
        max: dateRange?.maxDate
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

