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
 * Update inventory from text file
 * Format:
 * Category Name
 * 1. Product Name - Quantity
 * 2. Product Name - Quantity
 */
router.post('/update', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileContent = fs.readFileSync(filePath, 'utf-8');

    // Parse inventory update
    const updates = parseInventoryUpdate(fileContent);

    if (updates.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'No valid inventory items found in file' });
    }

    const results = {
      processed: 0,
      updated: 0,
      created: 0,
      notFound: 0,
      errors: 0,
      details: []
    };

    // Process each update
    for (const update of updates) {
      try {
        // Find matching product
        const existingProduct = matchProductName(db, update.product_name);

        if (existingProduct) {
          // Update existing product
          db.prepare(`
            UPDATE inventory 
            SET stock_quantity = ?,
                category = COALESCE(?, category),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(update.stock_quantity, update.category, existingProduct.id);

          results.updated++;
          results.processed++;
          results.details.push({
            product_name: update.product_name,
            status: 'updated',
            matched_with: existingProduct.product_name,
            new_quantity: update.stock_quantity
          });
        } else {
          // Product not found - only report, do not create
          // Products should only be added via Product Upload option
          results.notFound++;
          results.details.push({
            product_name: update.product_name,
            status: 'not_found',
            quantity: update.stock_quantity,
            message: 'Product not found. Please add via Product Upload first.'
          });
        }
      } catch (error) {
        results.errors++;
        results.details.push({
          product_name: update.product_name,
          status: 'error',
          error: error.message
        });
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      message: 'Inventory update processed',
      summary: {
        total: updates.length,
        processed: results.processed,
        updated: results.updated,
        created: results.created,
        notFound: results.notFound,
        errors: results.errors
      },
      details: results.details
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update inventory from text (direct text input)
 */
router.post('/update/text', async (req, res) => {
  try {
    const { text, create_new = false } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Parse inventory update
    const updates = parseInventoryUpdate(text);

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid inventory items found' });
    }

    const results = {
      processed: 0,
      updated: 0,
      created: 0,
      notFound: 0,
      errors: 0,
      details: []
    };

    // Process each update
    for (const update of updates) {
      try {
        // Find matching product
        const existingProduct = matchProductName(db, update.product_name);

        if (existingProduct) {
          // Update existing product
          db.prepare(`
            UPDATE inventory 
            SET stock_quantity = ?,
                category = COALESCE(?, category),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(update.stock_quantity, update.category, existingProduct.id);

          results.updated++;
          results.processed++;
          results.details.push({
            product_name: update.product_name,
            status: 'updated',
            matched_with: existingProduct.product_name,
            old_quantity: existingProduct.stock_quantity,
            new_quantity: update.stock_quantity
          });
        } else {
          // Product not found - only report, do not create
          // Products should only be added via Product Upload option
          results.notFound++;
          results.details.push({
            product_name: update.product_name,
            status: 'not_found',
            quantity: update.stock_quantity,
            message: 'Product not found. Please add via Product Upload first.'
          });
        }
      } catch (error) {
        results.errors++;
        results.details.push({
          product_name: update.product_name,
          status: 'error',
          error: error.message
        });
      }
    }

    res.json({
      message: 'Inventory update processed',
      summary: {
        total: updates.length,
        processed: results.processed,
        updated: results.updated,
        created: results.created,
        notFound: results.notFound,
        errors: results.errors
      },
      details: results.details
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

