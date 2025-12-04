/**
 * Sales Update Parser
 * Handles different update formats for existing sales records
 * Uses order ID as reference to update status and product information
 */

import { normalizeOrderId } from './orderIdNormalizer.js';
import { convertToSQL } from '../utils/llmService.js';

/**
 * Parse update message and extract update information
 */
export function parseSalesUpdate(text) {
  if (!text || typeof text !== 'string') {
    return null;
  }

  const normalized = text.trim();
  
  // Try to detect format
  const format = detectUpdateFormat(normalized);
  
  switch (format) {
    case 'full_order':
      return parseFullOrderUpdate(normalized);
    case 'shipping_update':
      return parseShippingUpdate(normalized);
    case 'cancellation_update':
      return parseCancellationUpdate(normalized);
    case 'status_update':
      return parseStatusUpdate(normalized);
    default:
      // Try LLM parsing as fallback
      return parseWithLLM(normalized);
  }
}

/**
 * Detect which update format is being used
 */
function detectUpdateFormat(text) {
  const lowerText = text.toLowerCase();
  
  // Full order format (WhatsApp style)
  if (lowerText.includes('offline order') || 
      (lowerText.includes('name:') && lowerText.includes('email:'))) {
    return 'full_order';
  }
  
  // Shipping update format
  if (lowerText.includes('shipped') || 
      (lowerText.includes('update:') && lowerText.includes('location'))) {
    return 'shipping_update';
  }
  
  // Cancellation format
  if (lowerText.includes('cancelled') || 
      lowerText.includes('canceled') ||
      lowerText.includes('refunded')) {
    return 'cancellation_update';
  }
  
  // Generic status update
  if (lowerText.startsWith('update') || lowerText.includes('update:')) {
    return 'status_update';
  }
  
  return 'unknown';
}

/**
 * Parse full order update (Format 1)
 * Offline order : E1168
 * Name: subhram patel
 * Contact: 8144420013
 * Email: subhram336@gmail.com
 * Billing address: ...
 * Product: Neo 2 fly more combo
 * Price: 63500 (manikandan jhon punith)
 * Delivered at HSR
 * 
 * Also supports new format:
 * 01/12/25, 7:00 pm - Everse.in: Offline order : E1161
 * Sriram Venkat, Ph: 8884300034, Email: v.sriram.1987@gmail.com
 * Address: BS-1, Sai Akshayam...
 * Product: Neo 2 fly more combo
 * Price : 64500
 * Advance : 4500 (Vishal stationary)
 * Pending : 60000
 * Need to deliver to chennai pickup point
 */
function parseFullOrderUpdate(text) {
  const result = {
    order_id: null,
    customer_name: null,
    contact: null,
    customer_email: null,
    billing_address: null,
    product_name: null,
    price: null,
    unit_price: null,
    total_amount: null,
    advance_paid: null,
    pending_amount: null,
    delivery_location: null,
    delivery_point: null,
    status: 'pending',
    notes: null
  };

  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    const originalLine = lines[i];
    
    // Order ID - handle timestamp format: "01/12/25, 7:00 pm - Everse.in: Offline order : E1161"
    if (line.includes('offline order') || line.includes('order id')) {
      const match = originalLine.match(/(?:offline\s+order|order\s*id)[:\s]+([A-Z0-9\-]+)/i);
      if (match) {
        result.order_id = normalizeOrderId(match[1]);
      }
    }
    
    // Customer info in single line format: "Sriram Venkat, Ph: 8884300034, Email: v.sriram.1987@gmail.com"
    if (line.includes('ph:') || line.includes('phone:') || line.includes('email:')) {
      // Extract name (before Ph: or Phone:)
      const nameMatch = originalLine.match(/^([^,]+?)(?:,\s*(?:Ph|Phone|Email):)/i);
      if (nameMatch) {
        result.customer_name = nameMatch[1].trim();
      }
      
      // Extract phone
      const phoneMatch = originalLine.match(/(?:Ph|Phone)[:\s]+(\d{10,})/i);
      if (phoneMatch) {
        result.contact = phoneMatch[1];
      }
      
      // Extract email
      const emailMatch = originalLine.match(/Email[:\s]+([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (emailMatch) {
        result.customer_email = emailMatch[1].trim();
      }
    }
    
    // Name
    if (line.startsWith('name:')) {
      result.customer_name = lines[i].replace(/^name:\s*/i, '').trim();
    }
    
    // Contact
    if (line.startsWith('contact:')) {
      const contact = lines[i].replace(/^contact:\s*/i, '').trim();
      const phoneMatch = contact.match(/(\d{10,})/);
      result.contact = phoneMatch ? phoneMatch[1] : contact;
    }
    
    // Email
    if (line.startsWith('email:')) {
      const emailMatch = lines[i].match(/email:\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (emailMatch) {
        result.customer_email = emailMatch[1].trim();
      }
    }
    
    // Billing Address
    if (line.startsWith('billing address:') || line.startsWith('address:')) {
      let address = originalLine.replace(/^billing\s+address:\s*/i, '').replace(/^address:\s*/i, '').trim();
      let j = i + 1;
      while (j < lines.length && !lines[j].toLowerCase().match(/^(product|price|advance|pending|delivered|payment|status|notes?|need\s+to):/)) {
        address += ' ' + lines[j].trim();
        j++;
      }
      result.billing_address = address.trim();
      i = j - 1;
    }
    
    // Product
    if (line.startsWith('product:')) {
      result.product_name = lines[i].replace(/^product:\s*/i, '').trim();
    }
    
    // Price
    if (line.startsWith('price') || line.startsWith('price:')) {
      const priceLine = originalLine.replace(/^price[:\s]*/i, '');
      const priceMatch = priceLine.match(/(\d+(?:\.\d+)?)/);
      if (priceMatch) {
        result.price = parseFloat(priceMatch[1]);
        result.unit_price = result.price;
        result.total_amount = result.price;
      }
      
      const notesMatch = priceLine.match(/\(([^)]+)\)/);
      if (notesMatch) {
        result.notes = notesMatch[1].trim();
      }
    }
    
    // Advance Paid
    if (line.startsWith('advance') || line.startsWith('advance:')) {
      const advanceLine = originalLine.replace(/^advance[:\s]*/i, '');
      const advanceMatch = advanceLine.match(/(\d+(?:\.\d+)?)/);
      if (advanceMatch) {
        result.advance_paid = parseFloat(advanceMatch[1]);
      }
      
      // Extract notes from parentheses
      const notesMatch = advanceLine.match(/\(([^)]+)\)/);
      if (notesMatch) {
        const advanceNote = `Advance: ${notesMatch[1].trim()}`;
        result.notes = result.notes ? `${result.notes} | ${advanceNote}` : advanceNote;
      }
    }
    
    // Pending/Balance Amount
    if (line.startsWith('pending') || line.startsWith('balance') || line.startsWith('pending:')) {
      const pendingLine = originalLine.replace(/^(pending|balance)[:\s]*/i, '');
      const pendingMatch = pendingLine.match(/(\d+(?:\.\d+)?)/);
      if (pendingMatch) {
        result.pending_amount = parseFloat(pendingMatch[1]);
      }
    }
    
    // Delivery Point/Pickup Point
    if (line.includes('deliver to') || line.includes('pickup point') || line.includes('delivery point')) {
      const deliveryMatch = originalLine.match(/(?:deliver\s+to|pickup\s+point|delivery\s+point)[:\s]+(.+)/i);
      if (deliveryMatch) {
        result.delivery_point = deliveryMatch[1].trim();
      } else {
        // Try to extract location name
        const locationMatch = originalLine.match(/(?:to|at)\s+([a-z\s]+?)(?:\s+pickup|$)/i);
        if (locationMatch) {
          result.delivery_point = locationMatch[1].trim();
        }
      }
    }
    
    // Delivery Location (old format)
    if (line.includes('delivered at')) {
      result.delivery_location = originalLine.replace(/^.*delivered\s+at\s*/i, '').trim();
      result.status = 'completed';
    }
  }
  
  return result;
}

/**
 * Parse shipping update (Format 2)
 * Update: 43036
 * Shipped - CX location- Mini 4 pro combo plus
 */
function parseShippingUpdate(text) {
  const result = {
    order_id: null,
    status: 'completed',
    delivery_location: null,
    product_name: null,
    notes: null
  };
  
  // Extract order ID
  const orderIdMatch = text.match(/update[:\s]+([A-Z0-9\-]+)/i);
  if (orderIdMatch) {
    result.order_id = normalizeOrderId(orderIdMatch[1]);
  }
  
  // Extract shipping location
  const locationMatch = text.match(/(?:CX\s+location|location|shipped\s+to)[:\s-]+([^-]+?)(?:\s*-|$)/i);
  if (locationMatch) {
    result.delivery_location = locationMatch[1].trim();
  }
  
  // Extract product name (after location or after "Shipped")
  const shippedMatch = text.match(/shipped[^:]*[:\s-]+(.+?)(?:\s*-|$)/i);
  if (shippedMatch) {
    const productPart = shippedMatch[1].trim();
    // Remove location if it's in the product part
    result.product_name = productPart.replace(/CX\s+location[:\s-]*/i, '').trim();
  }
  
  // If product not found, try to extract from end
  if (!result.product_name) {
    const parts = text.split('-').map(p => p.trim());
    if (parts.length > 1) {
      result.product_name = parts[parts.length - 1];
    }
  }
  
  result.notes = `Shipped - ${result.delivery_location || 'Location not specified'}`;
  
  return result;
}

/**
 * Parse cancellation update (Format 3)
 * Update E1000
 * Order cancelled - amount refunded
 */
function parseCancellationUpdate(text) {
  const result = {
    order_id: null,
    status: 'cancelled',
    notes: null
  };
  
  // Extract order ID
  const orderIdMatch = text.match(/update[:\s]+([A-Z0-9\-]+)/i);
  if (orderIdMatch) {
    result.order_id = normalizeOrderId(orderIdMatch[1]);
  }
  
  // Extract cancellation reason
  const cancelledMatch = text.match(/(?:order\s+)?cancell?ed[^:]*[:\s-]*(.+)/i);
  if (cancelledMatch) {
    result.notes = cancelledMatch[1].trim();
  } else {
    result.notes = 'Order cancelled';
  }
  
  // Check for refund mention
  if (text.toLowerCase().includes('refund')) {
    result.notes += ' - Amount refunded';
  }
  
  return result;
}

/**
 * Parse generic status update
 */
function parseStatusUpdate(text) {
  const result = {
    order_id: null,
    status: 'pending',
    notes: null
  };
  
  // Extract order ID
  const orderIdMatch = text.match(/update[:\s]+([A-Z0-9\-]+)/i);
  if (orderIdMatch) {
    result.order_id = normalizeOrderId(orderIdMatch[1]);
  }
  
  // Try to extract status keywords
  const lowerText = text.toLowerCase();
  if (lowerText.includes('completed') || lowerText.includes('delivered')) {
    result.status = 'completed';
  } else if (lowerText.includes('pending')) {
    result.status = 'pending';
  } else if (lowerText.includes('cancelled') || lowerText.includes('canceled')) {
    result.status = 'cancelled';
  }
  
  // Extract notes (everything after order ID)
  const notesMatch = text.match(/update[:\s]+[A-Z0-9\-]+\s*(.+)/i);
  if (notesMatch) {
    result.notes = notesMatch[1].trim();
  }
  
  return result;
}

/**
 * Use LLM to parse complex update messages (fallback)
 * For now, uses regex parsing. Can be enhanced with LLM later.
 */
async function parseWithLLM(text) {
  // Fall back to status update parser
  // In future, can integrate with LLM service for complex parsing
  return parseStatusUpdate(text);
}

/**
 * Parse multiple update messages from text
 */
export function parseMultipleUpdates(text) {
  // Split by blank lines or separators
  const messages = text.split(/\n\s*\n|----+/).filter(m => m.trim());
  
  return messages.map(msg => parseSalesUpdate(msg.trim())).filter(result => result && result.order_id);
}

