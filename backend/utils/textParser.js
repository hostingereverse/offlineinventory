// Smart text parser for extracting order/supplier data from unstructured text
import { parseWhatsAppMessages } from './whatsappParser.js';

export { parseWhatsAppMessages };

export function parseSmartText(text) {
  // First, try WhatsApp format parser
  const whatsappResults = parseWhatsAppMessages(text);
  if (whatsappResults.length > 0) {
    // Convert WhatsApp format to standard format
    return whatsappResults.map(msg => ({
      order_id: msg.order_id,
      customer_name: msg.customer_name,
      customer_email: msg.customer_email,
      contact: msg.contact,
      billing_address: msg.billing_address,
      product_name: msg.product_name,
      price: msg.price,
      unit_price: msg.price,
      total_amount: msg.price,
      advance_paid: msg.advance_paid || 0,
      pending_amount: msg.pending_amount || 0,
      delivery_location: msg.delivery_location,
      delivery_point: msg.delivery_point,
      notes: msg.notes,
      quantity: 1
    }));
  }

  // Fallback to line-by-line parsing
  const lines = text.split('\n').filter(line => line.trim());
  const results = [];

  for (const line of lines) {
    const parsed = parseLine(line);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}

function parseLine(line) {
  const result = {};

  // Order ID patterns
  const orderIdPatterns = [
    /order\s*id[:\s]+([A-Z0-9\-]+)/i,
    /ORD[-\s]?(\d{4}[-\s]?\d+)/i,
    /#([A-Z0-9\-]+)/,
    /order[:\s]+([A-Z0-9\-]+)/i
  ];

  for (const pattern of orderIdPatterns) {
    const match = line.match(pattern);
    if (match) {
      result.order_id = match[1];
      break;
    }
  }

  // Price patterns
  const pricePatterns = [
    /price[:\s]+(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)/i,
    /(?:₹|Rs\.?|INR)\s*(\d+(?:\.\d+)?)/,
    /paid\s+(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*(?:₹|Rs\.?|INR)/
  ];

  for (const pattern of pricePatterns) {
    const match = line.match(pattern);
    if (match) {
      const price = parseFloat(match[1]);
      result.price = price;
      result.unit_price = price;
      result.total_amount = price;
      break;
    }
  }

  // Email patterns
  const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const emailMatch = line.match(emailPattern);
  if (emailMatch) {
    result.customer_email = emailMatch[1];
    result.email = emailMatch[1];
  }

  // Delivery days
  const deliveryPatterns = [
    /delivered?\s+(?:in\s+)?(\d+)\s+days?/i,
    /delivery[:\s]+(\d+)\s+days?/i,
    /(\d+)\s+days?\s+delivery/i
  ];

  for (const pattern of deliveryPatterns) {
    const match = line.match(pattern);
    if (match) {
      result.delivery_days = parseInt(match[1]);
      break;
    }
  }

  // Payment method
  const paymentPatterns = [
    /(?:via|paid\s+via|payment[:\s]+)(UPI|Cash|Card|Bank\s+Transfer|Credit|Debit)/i,
    /(UPI|Cash|Card|Bank\s+Transfer|Credit|Debit)\s+payment/i
  ];

  for (const pattern of paymentPatterns) {
    const match = line.match(pattern);
    if (match) {
      result.payment_method = match[1];
      break;
    }
  }

  // Supplier patterns
  const supplierPatterns = [
    /supplier[:\s]+([A-Za-z0-9\s&]+?)(?:\s*\||\s*Purchase|$)/i,
    /from[:\s]+([A-Za-z0-9\s&]+?)(?:\s*\||\s*Purchase|$)/i
  ];

  for (const pattern of supplierPatterns) {
    const match = line.match(pattern);
    if (match) {
      result.supplier = match[1].trim();
      break;
    }
  }

  // Purchase rate
  const purchaseRatePatterns = [
    /purchase\s+rate[:\s]+(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)/i,
    /cost[:\s]+(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?)/i
  ];

  for (const pattern of purchaseRatePatterns) {
    const match = line.match(pattern);
    if (match) {
      result.purchase_rate = parseFloat(match[1]);
      break;
    }
  }

  // Quantity
  const quantityPatterns = [
    /qty[:\s]+(\d+)/i,
    /quantity[:\s]+(\d+)/i,
    /(\d+)\s*(?:pcs|units?|items?)/i
  ];

  for (const pattern of quantityPatterns) {
    const match = line.match(pattern);
    if (match) {
      result.quantity = parseInt(match[1]);
      break;
    }
  }

  // Date patterns
  const datePatterns = [
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/,
    /(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/
  ];

  for (const pattern of datePatterns) {
    const match = line.match(pattern);
    if (match) {
      result.date = match[1];
      break;
    }
  }

  // Only return if we found at least one meaningful field
  if (Object.keys(result).length > 0) {
    return result;
  }

  return null;
}

