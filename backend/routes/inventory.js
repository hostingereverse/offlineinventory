import express from 'express';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

// Get all inventory items
router.get('/', (req, res) => {
  try {
    const { search, category, lowStock } = req.query;
    let query = `
      SELECT i.*, s.name as supplier_name 
      FROM inventory i 
      LEFT JOIN suppliers s ON i.supplier_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (i.product_name LIKE ? OR i.sku LIKE ? OR i.description LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (category) {
      query += ` AND i.category = ?`;
      params.push(category);
    }

    if (lowStock === 'true') {
      query += ` AND i.stock_quantity <= i.min_stock_level`;
    }

    query += ` ORDER BY i.created_at DESC`;

    const items = db.prepare(query).all(...params);
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single inventory item
router.get('/:id', (req, res) => {
  try {
    const item = db.prepare(`
      SELECT i.*, s.name as supplier_name, s.email as supplier_email
      FROM inventory i 
      LEFT JOIN suppliers s ON i.supplier_id = s.id
      WHERE i.id = ?
    `).get(req.params.id);

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create inventory item
router.post('/', (req, res) => {
  try {
    const {
      product_name,
      sku,
      category,
      supplier_id,
      purchase_rate,
      selling_price,
      stock_quantity,
      min_stock_level,
      unit,
      description,
      image_url
    } = req.body;

    const result = db.prepare(`
      INSERT INTO inventory (
        product_name, sku, category, supplier_id, purchase_rate,
        selling_price, stock_quantity, min_stock_level, unit, description, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      product_name, sku, category, supplier_id, purchase_rate,
      selling_price, stock_quantity || 0, min_stock_level || 10, unit || 'pcs', description, image_url
    );

    const newItem = db.prepare('SELECT * FROM inventory WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update inventory item
router.put('/:id', (req, res) => {
  try {
    const {
      product_name,
      sku,
      category,
      supplier_id,
      purchase_rate,
      selling_price,
      stock_quantity,
      min_stock_level,
      unit,
      description,
      image_url
    } = req.body;

    db.prepare(`
      UPDATE inventory SET
        product_name = ?, sku = ?, category = ?, supplier_id = ?,
        purchase_rate = ?, selling_price = ?, stock_quantity = ?,
        min_stock_level = ?, unit = ?, description = ?, image_url = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      product_name, sku, category, supplier_id, purchase_rate,
      selling_price, stock_quantity, min_stock_level, unit, description, image_url,
      req.params.id
    );

    const updatedItem = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete inventory item
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM inventory WHERE id = ?').run(req.params.id);
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get categories
router.get('/meta/categories', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT DISTINCT category 
      FROM inventory 
      WHERE category IS NOT NULL AND category != ''
      ORDER BY category
    `).all();
    res.json(categories.map(c => c.category));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

