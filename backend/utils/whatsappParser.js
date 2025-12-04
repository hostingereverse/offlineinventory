/**
 * WhatsApp Sales Message Parser
 * Parses messages in multiple formats:
 * 
 * Format 1 (with timestamp):
 * 01/12/25, 7:00 pm - Everse.in: Offline order : E1161
 * Sriram Venkat, Ph: 8884300034, Email: v.sriram.1987@gmail.com
 * Address: BS-1, Sai Akshayam...
 * Product: Neo 2 fly more combo 
 * Price : 64500
 * Advance : 4500 (Vishal stationary)
 * Pending : 60000
 * Need to deliver to chennai pickup point
 * 
 * Format 2 (standard):
 * Offline order : E1168
 * Name: subhram patel
 * Contact: 8144420013
 * Email: subhram336@gmail.com
 * Billing address: new elegance mens pg, 4th cross road
 * Product: Neo 2 fly more combo 
 * Price: 63500 (manikandan jhon punith)
 * Delivered at HSR
 */

import { normalizeOrderId } from './orderIdNormalizer.js';

export function parseWhatsAppMessage(text) {
  const result = {
    order_id: null,
    customer_name: null,
    contact: null,
    customer_email: null,
    billing_address: null,
    product_name: null,
    price: null,
    advance_paid: null,
    pending_amount: null,
    delivery_location: null,
    delivery_point: null,
    notes: null
  };

  if (!text || typeof text !== 'string') {
    return result;
  }

  // Split into lines and process
  const lines = text.split('\n').map(line => line.trim()).filter(line => line);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lowerLine = line.toLowerCase();

    // Order ID - handle timestamp format: "01/12/25, 7:00 pm - Everse.in: Offline order : E1161"
    // or "Offline order : E1168" or "Order ID: 25891-206"
    if (lowerLine.includes('offline order') || lowerLine.includes('order id') || lowerLine.includes('order:')) {
      // Handle timestamp format first
      const timestampMatch = line.match(/(?:offline\s+order|order\s*id|order)[:\s]+([A-Z0-9\-]+)/i);
      if (timestampMatch) {
        result.order_id = normalizeOrderId(timestampMatch[1].trim());
      }
    }

    // Name - handle single line format: "Sriram Venkat, Ph: 8884300034, Email: v.sriram.1987@gmail.com"
    if (lowerLine.startsWith('name:')) {
      result.customer_name = line.replace(/^name:\s*/i, '').trim();
    } else if (lowerLine.includes('ph:') || lowerLine.includes('phone:') || lowerLine.includes('email:')) {
      // Extract name from single line format
      const nameMatch = line.match(/^([^,]+?)(?:,\s*(?:Ph|Phone|Email):)/i);
      if (nameMatch) {
        result.customer_name = nameMatch[1].trim();
      }
    }

    // Contact/Phone - handle "Ph: 8884300034" format
    if (lowerLine.startsWith('contact:') || lowerLine.startsWith('phone:') || lowerLine.includes('ph:')) {
      const phoneMatch = line.match(/(?:Ph|Phone|Contact)[:\s]+(\d{10,})/i);
      if (phoneMatch) {
        result.contact = phoneMatch[1];
      } else {
        const contact = line.replace(/^(contact|phone):\s*/i, '').trim();
        const digitsMatch = contact.match(/(\d{10,})/);
        if (digitsMatch) {
          result.contact = digitsMatch[1];
        } else {
          result.contact = contact;
        }
      }
    }

    // Email - handle "Email: v.sriram.1987@gmail.com" format
    if (lowerLine.startsWith('email:') || lowerLine.includes('email:')) {
      const emailMatch = line.match(/Email[:\s]+([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (emailMatch) {
        result.customer_email = emailMatch[1].trim();
      } else if (lowerLine.startsWith('email:')) {
        result.customer_email = line.replace(/^email:\s*/i, '').trim();
      }
    }

    // Billing Address (can be multi-line)
    if (lowerLine.startsWith('billing address:') || lowerLine.startsWith('address:')) {
      let address = line.replace(/^billing\s+address:\s*/i, '').replace(/^address:\s*/i, '').trim();
      
      // Check if next lines are part of address (until we hit another field)
      let j = i + 1;
      while (j < lines.length) {
        const nextLine = lines[j].toLowerCase();
        // Stop if we hit another field
        if (nextLine.match(/^(product|price|advance|pending|delivered|payment|status|notes?|need\s+to):/)) {
          break;
        }
        // Add to address if it doesn't look like a field
        if (!nextLine.match(/^[a-z]+\s*:\s*/)) {
          address += ' ' + lines[j].trim();
          j++;
        } else {
          break;
        }
      }
      result.billing_address = address.trim();
      i = j - 1; // Skip processed lines
    }

    // Product
    if (lowerLine.startsWith('product:')) {
      result.product_name = line.replace(/^product:\s*/i, '').trim();
    }

    // Price - handle "Price: 63500" or "Price : 64500"
    if (lowerLine.startsWith('price') || lowerLine.startsWith('price:')) {
      const priceLine = line.replace(/^price[:\s]*/i, '');
      // Extract number
      const priceMatch = priceLine.match(/(\d+(?:\.\d+)?)/);
      if (priceMatch) {
        result.price = parseFloat(priceMatch[1]);
      }
      
      // Extract notes in parentheses
      const notesMatch = priceLine.match(/\(([^)]+)\)/);
      if (notesMatch) {
        result.notes = notesMatch[1].trim();
      }
    }
    
    // Advance Paid - handle "Advance : 4500 (Vishal stationary)"
    if (lowerLine.startsWith('advance') || lowerLine.startsWith('advance:')) {
      const advanceLine = line.replace(/^advance[:\s]*/i, '');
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
    
    // Pending/Balance - handle "Pending : 60000"
    if (lowerLine.startsWith('pending') || lowerLine.startsWith('balance') || lowerLine.startsWith('pending:')) {
      const pendingLine = line.replace(/^(pending|balance)[:\s]*/i, '');
      const pendingMatch = pendingLine.match(/(\d+(?:\.\d+)?)/);
      if (pendingMatch) {
        result.pending_amount = parseFloat(pendingMatch[1]);
      }
    }
    
    // Delivery Point/Pickup Point - handle "Need to deliver to chennai pickup point"
    if (lowerLine.includes('deliver to') || lowerLine.includes('pickup point') || lowerLine.includes('delivery point')) {
      const deliveryMatch = line.match(/(?:deliver\s+to|pickup\s+point|delivery\s+point)[:\s]+(.+)/i);
      if (deliveryMatch) {
        result.delivery_point = deliveryMatch[1].trim();
      } else {
        // Try to extract location name
        const locationMatch = line.match(/(?:to|at)\s+([a-z\s]+?)(?:\s+pickup|$)/i);
        if (locationMatch) {
          result.delivery_point = locationMatch[1].trim();
        }
      }
    }

    // Delivery Location (old format)
    if (lowerLine.includes('delivered at') || lowerLine.includes('delivery location:')) {
      const location = line.replace(/^.*delivered\s+at\s*/i, '').replace(/^delivery\s+location:\s*/i, '').trim();
      result.delivery_location = location;
    }
  }

  return result;
}

/**
 * Parse multiple WhatsApp messages from a text file
 * Messages are separated by blank lines or specific markers
 */
export function parseWhatsAppMessages(text) {
  // Split by double newlines or specific patterns
  const messageBlocks = text.split(/\n\s*\n/).filter(block => block.trim());
  
  const results = [];
  
  for (const block of messageBlocks) {
    const parsed = parseWhatsAppMessage(block);
    // Only add if we found at least an order ID or customer name
    if (parsed.order_id || parsed.customer_name || parsed.product_name) {
      results.push(parsed);
    }
  }

  // If no blocks found, try parsing the whole text as one message
  if (results.length === 0) {
    const parsed = parseWhatsAppMessage(text);
    if (parsed.order_id || parsed.customer_name || parsed.product_name) {
      results.push(parsed);
    }
  }

  return results;
}

