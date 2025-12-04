import express from 'express';
import { getDatabase } from '../db/database.js';
import { normalizeOrderId, findOrderByNormalizedId } from '../utils/orderIdNormalizer.js';

const router = express.Router();
const db = getDatabase();

// Get all sales
router.get('/', (req, res) => {
  try {
    const { startDate, endDate, status, search } = req.query;
    let query = `
      SELECT 
        s.*, 
        i.product_name, 
        i.sku,
        s.unit_price as price,
        s.customer_email as email
      FROM sales s
      LEFT JOIN inventory i ON s.product_id = i.id
      WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      query += ` AND DATE(s.order_date) >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(s.order_date) <= ?`;
      params.push(endDate);
    }

    if (status) {
      query += ` AND s.status = ?`;
      params.push(status);
    }

    if (search) {
      // Try to normalize search term for order ID matching
      const normalizedSearch = normalizeOrderId(search);
      if (normalizedSearch) {
        query += ` AND (s.order_id LIKE ? OR s.order_id = ? OR s.customer_email LIKE ? OR s.customer_name LIKE ?)`;
        const searchTerm = `%${search}%`;
        params.push(searchTerm, normalizedSearch, searchTerm, searchTerm);
      } else {
        query += ` AND (s.order_id LIKE ? OR s.customer_email LIKE ? OR s.customer_name LIKE ?)`;
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }
    }

    query += ` ORDER BY s.order_date DESC`;

    const sales = db.prepare(query).all(...params);
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single sale
router.get('/:id', (req, res) => {
  try {
    const sale = db.prepare(`
      SELECT s.*, i.product_name, i.sku, i.category
      FROM sales s
      LEFT JOIN inventory i ON s.product_id = i.id
      WHERE s.id = ?
    `).get(req.params.id);

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json(sale);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create sale
router.post('/', (req, res) => {
  try {
    const {
      order_id,
      product_id,
      customer_email,
      customer_name,
      quantity,
      unit_price,
      total_amount,
      payment_method,
      delivery_days,
      delivery_date,
      status,
      notes
    } = req.body;

    // Normalize order ID if provided
    let normalizedOrderId = order_id;
    if (order_id) {
      normalizedOrderId = normalizeOrderId(order_id) || order_id;
    } else {
      normalizedOrderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    // Update inventory stock
    if (product_id) {
      db.prepare(`
        UPDATE inventory 
        SET stock_quantity = stock_quantity - ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(quantity, product_id);
    }

    const result = db.prepare(`
      INSERT INTO sales (
        order_id, product_id, customer_email, customer_name,
        quantity, unit_price, total_amount, advance_paid, pending_amount,
        payment_method, delivery_days, delivery_date, delivery_point, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      normalizedOrderId, product_id, customer_email, customer_name,
      quantity, unit_price, total_amount, advance_paid || 0, pending_amount || 0,
      payment_method, delivery_days, delivery_date, delivery_point, status || 'pending', notes
    );

    const newSale = db.prepare('SELECT * FROM sales WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newSale);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update sale
router.put('/:id', (req, res) => {
  try {
    const {
      order_id,
      product_id,
      customer_email,
      customer_name,
      quantity,
      unit_price,
      total_amount,
      advance_paid,
      pending_amount,
      payment_method,
      delivery_days,
      delivery_date,
      delivery_point,
      status,
      notes
    } = req.body;

    db.prepare(`
      UPDATE sales SET
        order_id = ?, product_id = ?, customer_email = ?, customer_name = ?,
        quantity = ?, unit_price = ?, total_amount = ?, advance_paid = ?, pending_amount = ?,
        payment_method = ?, delivery_days = ?, delivery_date = ?, delivery_point = ?,
        status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      order_id, product_id, customer_email, customer_name,
      quantity, unit_price, total_amount, advance_paid || 0, pending_amount || 0,
      payment_method, delivery_days, delivery_date, delivery_point,
      status, notes, req.params.id
    );

    const updatedSale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    res.json(updatedSale);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete sale
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
    res.json({ message: 'Sale deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get sales statistics
router.get('/stats/summary', (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let query = `
      SELECT 
        COUNT(*) as total_orders,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as avg_order_value,
        SUM(quantity) as total_items_sold
      FROM sales
      WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      query += ` AND DATE(order_date) >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND DATE(order_date) <= ?`;
      params.push(endDate);
    }

    const stats = db.prepare(query).get(...params);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

