/**
 * Order ID Normalization
 * Converts order IDs like "25891-206" to "E0206"
 * Rules:
 * - Ignore prefix (before dash)
 * - Extract suffix (after dash)
 * - Add "E" prefix
 * - Pad with zeros to 4 digits: 206 → E0206, 1206 → E1206
 */

export function normalizeOrderId(orderId) {
  if (!orderId) return null;

  // Convert to string and trim
  const id = String(orderId).trim();

  // Handle formats like "25891-206" or "E1168" or "206"
  let suffix = '';

  // If it already starts with E, check if it's valid format
  if (id.toUpperCase().startsWith('E')) {
    // Already normalized, return as is (uppercase)
    return id.toUpperCase();
  }

  // Check for dash-separated format (e.g., "25891-206")
  if (id.includes('-')) {
    const parts = id.split('-');
    // Take the last part (suffix)
    suffix = parts[parts.length - 1].trim();
  } else {
    // No dash, assume the whole thing is the suffix
    suffix = id;
  }

  // Extract only digits from suffix
  const digits = suffix.replace(/\D/g, '');
  
  if (!digits) {
    return null; // No digits found
  }

  // Convert to number and pad to 4 digits
  const num = parseInt(digits, 10);
  const padded = String(num).padStart(4, '0');
  
  // Return with E prefix
  return `E${padded}`;
}

/**
 * Find sales record by normalized order ID
 * Matches order IDs by normalizing both the search term and database values
 */
export function findOrderByNormalizedId(db, searchId) {
  const normalized = normalizeOrderId(searchId);
  if (!normalized) return null;

  // Try exact match first
  let order = db.prepare('SELECT * FROM sales WHERE order_id = ?').get(normalized);
  if (order) return order;

  // Try matching with normalization
  // Get all orders and normalize them
  const allOrders = db.prepare('SELECT * FROM sales').all();
  for (const order of allOrders) {
    const orderNormalized = normalizeOrderId(order.order_id);
    if (orderNormalized === normalized) {
      return order;
    }
  }

  return null;
}

/**
 * Check if order ID already exists (with normalization)
 */
export function orderIdExists(db, orderId) {
  const normalized = normalizeOrderId(orderId);
  if (!normalized) return false;

  // Check exact match
  const exact = db.prepare('SELECT id FROM sales WHERE order_id = ?').get(normalized);
  if (exact) return true;

  // Check normalized matches
  const allOrders = db.prepare('SELECT order_id FROM sales').all();
  for (const order of allOrders) {
    const orderNormalized = normalizeOrderId(order.order_id);
    if (orderNormalized === normalized) {
      return true;
    }
  }

  return false;
}

