import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { getDatabase } from '../db/database.js';
import { parseInventoryUpdate, matchProductName } from '../utils/inventoryUpdateParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const db = getDatabase();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

/**
 * Upload products from text file
 * Products are added with pending approval status
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileContent = fs.readFileSync(filePath, 'utf-8');

    // Parse product list
    const products = parseInventoryUpdate(fileContent);

    if (products.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'No valid products found in file' });
    }

    const results = {
      processed: 0,
      added: 0,
      matched: 0,
      errors: 0,
      details: []
    };

    // Process each product
    for (const product of products) {
      try {
        // Check if product already exists
        const existingProduct = matchProductName(db, product.product_name);

        if (existingProduct) {
          // Product exists - report as matched
          results.matched++;
          results.details.push({
            product_name: product.product_name,
            status: 'matched',
            matched_with: existingProduct.product_name,
            message: 'Product already exists in inventory'
          });
        } else {
          // Add new product with pending approval
          const result = db.prepare(`
            INSERT INTO inventory (
              product_name, category, stock_quantity, min_stock_level,
              approval_status, created_from_upload, pending_product_name
            ) VALUES (?, ?, ?, 10, 'pending', 1, ?)
          `).run(
            product.product_name,
            product.category,
            product.stock_quantity || 0,
            product.product_name // Store original name
          );

          results.added++;
          results.processed++;
          results.details.push({
            product_name: product.product_name,
            status: 'added_pending',
            id: result.lastInsertRowid,
            message: 'Product added with pending approval'
          });
        }
      } catch (error) {
        results.errors++;
        results.details.push({
          product_name: product.product_name,
          status: 'error',
          error: error.message
        });
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      message: 'Products uploaded successfully',
      summary: {
        total: products.length,
        processed: results.processed,
        added: results.added,
        matched: results.matched,
        errors: results.errors
      },
      details: results.details
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Upload products from text (direct text input)
 */
router.post('/upload/text', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Parse product list
    const products = parseInventoryUpdate(text);

    if (products.length === 0) {
      return res.status(400).json({ error: 'No valid products found' });
    }

    const results = {
      processed: 0,
      added: 0,
      matched: 0,
      errors: 0,
      details: []
    };

    // Process each product
    for (const product of products) {
      try {
        // Check if product already exists
        const existingProduct = matchProductName(db, product.product_name);

        if (existingProduct) {
          // Product exists - report as matched
          results.matched++;
          results.details.push({
            product_name: product.product_name,
            status: 'matched',
            matched_with: existingProduct.product_name,
            message: 'Product already exists in inventory'
          });
        } else {
          // Add new product with pending approval
          const result = db.prepare(`
            INSERT INTO inventory (
              product_name, category, stock_quantity, min_stock_level,
              approval_status, created_from_upload, pending_product_name
            ) VALUES (?, ?, ?, 10, 'pending', 1, ?)
          `).run(
            product.product_name,
            product.category,
            product.stock_quantity || 0,
            product.product_name // Store original name
          );

          results.added++;
          results.processed++;
          results.details.push({
            product_name: product.product_name,
            status: 'added_pending',
            id: result.lastInsertRowid,
            message: 'Product added with pending approval'
          });
        }
      } catch (error) {
        results.errors++;
        results.details.push({
          product_name: product.product_name,
          status: 'error',
          error: error.message
        });
      }
    }

    res.json({
      message: 'Products uploaded successfully',
      summary: {
        total: products.length,
        processed: results.processed,
        added: results.added,
        matched: results.matched,
        errors: results.errors
      },
      details: results.details
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Approve pending product
 */
router.post('/approve/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    db.prepare(`
      UPDATE inventory 
      SET approval_status = 'approved',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);

    res.json({ message: 'Product approved successfully', id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Reject pending product
 */
router.delete('/reject/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    db.prepare('DELETE FROM inventory WHERE id = ? AND approval_status = ?').run(id, 'pending');

    res.json({ message: 'Product rejected and removed', id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get pending products
 */
router.get('/pending', (req, res) => {
  try {
    const products = db.prepare(`
      SELECT * FROM inventory 
      WHERE approval_status = 'pending'
      ORDER BY created_at DESC
    `).all();

    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

