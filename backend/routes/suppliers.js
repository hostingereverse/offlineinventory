import express from 'express';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

// Get all suppliers
router.get('/', (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];

    if (search) {
      query += ` AND (name LIKE ? OR email LIKE ? OR contact_person LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY name';

    const suppliers = db.prepare(query).all(...params);
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single supplier
router.get('/:id', (req, res) => {
  try {
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }

    // Get related inventory count
    const inventoryCount = db.prepare(`
      SELECT COUNT(*) as count FROM inventory WHERE supplier_id = ?
    `).get(req.params.id);

    res.json({ ...supplier, inventory_count: inventoryCount.count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create supplier
router.post('/', (req, res) => {
  try {
    const { name, email, phone, address, contact_person, notes } = req.body;

    const result = db.prepare(`
      INSERT INTO suppliers (name, email, phone, address, contact_person, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, email, phone, address, contact_person, notes);

    const newSupplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newSupplier);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update supplier
router.put('/:id', (req, res) => {
  try {
    const { name, email, phone, address, contact_person, notes } = req.body;

    db.prepare(`
      UPDATE suppliers SET
        name = ?, email = ?, phone = ?, address = ?,
        contact_person = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, email, phone, address, contact_person, notes, req.params.id);

    const updatedSupplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    res.json(updatedSupplier);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete supplier
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(req.params.id);
    res.json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

