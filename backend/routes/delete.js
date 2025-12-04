import express from 'express';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

// Delete all sales data
router.delete('/sales/all', (req, res) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM sales').get().count;
    db.prepare('DELETE FROM sales').run();
    res.json({ 
      message: 'All sales data deleted successfully',
      deletedCount: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete sales by date range
router.delete('/sales/range', (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const count = db.prepare(`
      SELECT COUNT(*) as count 
      FROM sales 
      WHERE DATE(order_date) >= ? AND DATE(order_date) <= ?
    `).get(startDate, endDate).count;

    db.prepare(`
      DELETE FROM sales 
      WHERE DATE(order_date) >= ? AND DATE(order_date) <= ?
    `).run(startDate, endDate);

    res.json({ 
      message: 'Sales data deleted successfully',
      deletedCount: count,
      dateRange: { startDate, endDate }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete sales by status
router.delete('/sales/status/:status', (req, res) => {
  try {
    const { status } = req.params;
    const count = db.prepare('SELECT COUNT(*) as count FROM sales WHERE status = ?').get(status).count;
    db.prepare('DELETE FROM sales WHERE status = ?').run(status);
    res.json({ 
      message: `Sales with status '${status}' deleted successfully`,
      deletedCount: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete specific sale by ID
router.delete('/sales/:id', (req, res) => {
  try {
    const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(req.params.id);
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
    res.json({ 
      message: 'Sale deleted successfully',
      deletedSale: sale
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete multiple sales by IDs
router.delete('/sales/bulk', (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'ids array is required' });
    }

    const placeholders = ids.map(() => '?').join(',');
    const count = db.prepare(`SELECT COUNT(*) as count FROM sales WHERE id IN (${placeholders})`).get(...ids).count;
    
    db.prepare(`DELETE FROM sales WHERE id IN (${placeholders})`).run(...ids);
    
    res.json({ 
      message: 'Sales deleted successfully',
      deletedCount: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete all inventory
router.delete('/inventory/all', (req, res) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM inventory').get().count;
    db.prepare('DELETE FROM inventory').run();
    res.json({ 
      message: 'All inventory data deleted successfully',
      deletedCount: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete all suppliers
router.delete('/suppliers/all', (req, res) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM suppliers').get().count;
    db.prepare('DELETE FROM suppliers').run();
    res.json({ 
      message: 'All suppliers data deleted successfully',
      deletedCount: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete all data (complete reset)
router.delete('/all', (req, res) => {
  try {
    const salesCount = db.prepare('SELECT COUNT(*) as count FROM sales').get().count;
    const inventoryCount = db.prepare('SELECT COUNT(*) as count FROM inventory').get().count;
    const suppliersCount = db.prepare('SELECT COUNT(*) as count FROM suppliers').get().count;

    db.prepare('DELETE FROM sales').run();
    db.prepare('DELETE FROM inventory').run();
    db.prepare('DELETE FROM suppliers').run();

    res.json({ 
      message: 'All data deleted successfully',
      deletedCounts: {
        sales: salesCount,
        inventory: inventoryCount,
        suppliers: suppliersCount
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

