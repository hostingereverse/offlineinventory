import express from 'express';
import { getDatabase } from '../db/database.js';
import { parseSalesUpdate, parseMultipleUpdates } from '../utils/salesUpdateParser.js';
import { normalizeOrderId, findOrderByNormalizedId } from '../utils/orderIdNormalizer.js';

const router = express.Router();
const db = getDatabase();

/**
 * Update sales record from update message
 * Supports multiple formats:
 * 1. Full order details (WhatsApp format)
 * 2. Shipping update: "Update: 43036, Shipped - CX location- Mini 4 pro combo plus"
 * 3. Cancellation: "Update E1000, Order cancelled - amount refunded"
 */
router.post('/update', async (req, res) => {
  try {
    const { message, messages } = req.body;
    
    if (!message && !messages) {
      return res.status(400).json({ error: 'message or messages array is required' });
    }

    let updates = [];
    
    if (messages && Array.isArray(messages)) {
      // Process multiple messages
      for (const msg of messages) {
        const parsed = parseSalesUpdate(msg);
        if (parsed && parsed.order_id) {
          updates.push(parsed);
        }
      }
    } else if (message) {
      // Process single message or multi-line text
      const parsed = parseMultipleUpdates(message);
      if (parsed.length > 0) {
        updates = parsed;
      } else {
        const single = parseSalesUpdate(message);
        if (single && single.order_id) {
          updates = [single];
        }
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Could not parse any valid updates from the message' });
    }

    const results = [];
    
    for (const update of updates) {
      const result = await applyUpdate(update);
      results.push(result);
    }

    res.json({
      message: `Processed ${results.length} update(s)`,
      results: results
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Apply update to sales record
 */
async function applyUpdate(update) {
  const { order_id, ...updateData } = update;
  
  if (!order_id) {
    throw new Error('Order ID is required');
  }

  // Find existing sale by normalized order ID
  let sale = findOrderByNormalizedId(db, order_id);
  
  if (!sale) {
    // Try exact match
    sale = db.prepare('SELECT * FROM sales WHERE order_id = ?').get(order_id);
  }
  
  if (!sale) {
    // Try with original format
    sale = db.prepare('SELECT * FROM sales WHERE order_id LIKE ?').get(`%${order_id}%`);
  }

  if (!sale) {
    return {
      order_id,
      status: 'not_found',
      message: `Order ${order_id} not found`
    };
  }

  // Build update query dynamically
  const updates = [];
  const values = [];
  
  // Update status
  if (updateData.status) {
    updates.push('status = ?');
    values.push(updateData.status);
  }
  
  // Update product if product_name is provided
  if (updateData.product_name) {
    // Find product by name
    const product = db.prepare(`
      SELECT id FROM inventory 
      WHERE product_name LIKE ? OR LOWER(product_name) = LOWER(?)
      LIMIT 1
    `).get(`%${updateData.product_name}%`, updateData.product_name);
    
    if (product) {
      updates.push('product_id = ?');
      values.push(product.id);
    }
  }
  
  // Update price
  if (updateData.unit_price || updateData.total_amount || updateData.price) {
    const price = updateData.unit_price || updateData.total_amount || updateData.price;
    updates.push('unit_price = ?');
    updates.push('total_amount = ?');
    values.push(price, price);
  }
  
  // Update advance paid
  if (updateData.advance_paid !== null && updateData.advance_paid !== undefined) {
    updates.push('advance_paid = ?');
    values.push(updateData.advance_paid);
  }
  
  // Update pending amount
  if (updateData.pending_amount !== null && updateData.pending_amount !== undefined) {
    updates.push('pending_amount = ?');
    values.push(updateData.pending_amount);
  }
  
  // Update delivery point
  if (updateData.delivery_point) {
    updates.push('delivery_point = ?');
    values.push(updateData.delivery_point);
  }
  
  // Update customer information
  if (updateData.customer_name) {
    updates.push('customer_name = ?');
    values.push(updateData.customer_name);
  }
  
  if (updateData.customer_email) {
    updates.push('customer_email = ?');
    values.push(updateData.customer_email);
  }
  
  // Update delivery location and date
  if (updateData.delivery_location) {
    if (updateData.status === 'completed' && !sale.delivery_date) {
      updates.push('delivery_date = CURRENT_TIMESTAMP');
    }
  }
  
  // Update notes
  let notes = sale.notes || '';
  if (updateData.notes) {
    // Append new notes
    if (notes) {
      notes = `${notes} | ${updateData.notes}`;
    } else {
      notes = updateData.notes;
    }
  }
  
  if (updateData.delivery_location) {
    const locationNote = `Delivered at: ${updateData.delivery_location}`;
    if (!notes.includes(locationNote)) {
      notes = notes ? `${notes} | ${locationNote}` : locationNote;
    }
  }
  
  if (updateData.billing_address) {
    const addressNote = `Address: ${updateData.billing_address}`;
    if (!notes.includes(updateData.billing_address)) {
      notes = notes ? `${notes} | ${addressNote}` : addressNote;
    }
  }
  
  if (notes !== sale.notes) {
    updates.push('notes = ?');
    values.push(notes);
  }
  
  // Always update updated_at
  updates.push('updated_at = CURRENT_TIMESTAMP');
  
  if (updates.length > 1) { // More than just updated_at
    values.push(sale.id);
    
    const updateQuery = `
      UPDATE sales 
      SET ${updates.join(', ')}
      WHERE id = ?
    `;
    
    db.prepare(updateQuery).run(...values);
    
    // Get updated record
    const updated = db.prepare('SELECT * FROM sales WHERE id = ?').get(sale.id);
    
    return {
      order_id,
      status: 'updated',
      message: 'Sale updated successfully',
      changes: updates.filter(u => u !== 'updated_at = CURRENT_TIMESTAMP'),
      sale: updated
    };
  } else {
    return {
      order_id,
      status: 'no_changes',
      message: 'No changes to apply'
    };
  }
}

/**
 * Bulk update from text file
 */
router.post('/update/bulk', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'text is required' });
    }
    
    const updates = parseMultipleUpdates(text);
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'Could not parse any updates' });
    }
    
    const results = [];
    for (const update of updates) {
      try {
        const result = await applyUpdate(update);
        results.push(result);
      } catch (error) {
        results.push({
          order_id: update.order_id,
          status: 'error',
          message: error.message
        });
      }
    }
    
    const summary = {
      total: results.length,
      updated: results.filter(r => r.status === 'updated').length,
      not_found: results.filter(r => r.status === 'not_found').length,
      errors: results.filter(r => r.status === 'error').length
    };
    
    res.json({
      message: `Processed ${results.length} update(s)`,
      summary,
      results
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

