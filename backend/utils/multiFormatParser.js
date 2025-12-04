/**
 * Multi-Format Sales Data Parser
 * Supports 3 different upload formats
 */

import { parseWhatsAppMessages } from './whatsappParser.js';
import { normalizeOrderId } from './orderIdNormalizer.js';

/**
 * Detect and parse sales data from multiple formats
 */
export function parseSalesData(data, fileContent = '') {
  // Try to detect format
  const format = detectFormat(data, fileContent);
  
  switch (format) {
    case 'format1':
      return parseFormat1(data);
    case 'format2':
      return parseFormat2(data);
    case 'format3':
      return parseWhatsAppFormat(fileContent);
    default:
      return parseGeneric(data);
  }
}

/**
 * Detect which format the data is in
 */
function detectFormat(data, fileContent = '') {
  if (!data || (Array.isArray(data) && data.length === 0)) {
    // Check if it's WhatsApp format (text file)
    if (fileContent && typeof fileContent === 'string') {
      const whatsappIndicators = [
        /offline\s+order/i,
        /name:\s*/i,
        /contact:\s*/i,
        /billing\s+address:/i,
        /delivered\s+at/i
      ];
      const matches = whatsappIndicators.filter(pattern => pattern.test(fileContent)).length;
      if (matches >= 3) {
        return 'format3';
      }
    }
    return 'unknown';
  }

  // Check if it's an array (CSV/Excel)
  if (Array.isArray(data) && data.length > 0) {
    const firstRow = data[0];
    const keys = Object.keys(firstRow);

    // Format 1: Order id, Date, DELIVERY LOCATION, Product, Status, SP, CP, GST, SALES PERSON, REMARKS
    const format1Keys = ['order id', 'date', 'delivery location', 'product', 'status', 'sp', 'cp', 'gst', 'sales person', 'remarks'];
    const format1Match = format1Keys.filter(key => 
      keys.some(k => k.toLowerCase().includes(key.toLowerCase()))
    ).length;
    
    if (format1Match >= 6) {
      return 'format1';
    }

    // Format 2: Order ID, Order Type, Customer Name, Customer Mobile, Product, Total Price, Payment Status, Address
    const format2Keys = ['order id', 'order type', 'customer name', 'customer mobile', 'product', 'total price', 'payment status', 'address'];
    const format2Match = format2Keys.filter(key => 
      keys.some(k => k.toLowerCase().includes(key.toLowerCase()))
    ).length;
    
    if (format2Match >= 5) {
      return 'format2';
    }
  }

  return 'generic';
}

/**
 * Parse Format 1: Order id, Date, DELIVERY LOCATION, Product, Status, SP, CP, GST, SALES PERSON, REMARKS
 */
function parseFormat1(data) {
  if (!Array.isArray(data)) return [];

  return data.map(row => {
    const result = {};
    
    // Normalize keys (case-insensitive)
    const normalizedRow = {};
    Object.keys(row).forEach(key => {
      normalizedRow[key.toLowerCase()] = row[key];
    });

    // Order ID
    const orderIdKey = Object.keys(normalizedRow).find(k => k.includes('order') && k.includes('id'));
    if (orderIdKey) {
      result.order_id = normalizeOrderId(normalizedRow[orderIdKey]);
    }

    // Date
    const dateKey = Object.keys(normalizedRow).find(k => k.includes('date'));
    if (dateKey) {
      result.order_date = normalizedRow[dateKey];
    }

    // Delivery Location
    const deliveryKey = Object.keys(normalizedRow).find(k => 
      k.includes('delivery') || k.includes('location')
    );
    if (deliveryKey) {
      result.delivery_location = normalizedRow[deliveryKey];
    }

    // Product
    const productKey = Object.keys(normalizedRow).find(k => 
      k.includes('product') || k.includes('item')
    );
    if (productKey) {
      result.product_name = normalizedRow[productKey];
    }

    // Status
    const statusKey = Object.keys(normalizedRow).find(k => k.includes('status'));
    if (statusKey) {
      result.status = normalizedRow[statusKey]?.toLowerCase() || 'pending';
    }

    // SP (Selling Price)
    const spKey = Object.keys(normalizedRow).find(k => k === 'sp' || k.includes('selling'));
    if (spKey) {
      result.unit_price = parseFloat(normalizedRow[spKey]) || 0;
      result.total_amount = result.unit_price;
    }

    // CP (Cost Price)
    const cpKey = Object.keys(normalizedRow).find(k => k === 'cp' || k.includes('cost'));
    if (cpKey) {
      result.cost_price = parseFloat(normalizedRow[cpKey]) || 0;
    }

    // GST
    const gstKey = Object.keys(normalizedRow).find(k => k === 'gst');
    if (gstKey) {
      result.gst = parseFloat(normalizedRow[gstKey]) || 0;
    }

    // Sales Person
    const salesPersonKey = Object.keys(normalizedRow).find(k => 
      k.includes('sales') && k.includes('person')
    );
    if (salesPersonKey) {
      result.sales_person = normalizedRow[salesPersonKey];
    }

    // Remarks
    const remarksKey = Object.keys(normalizedRow).find(k => 
      k.includes('remark') || k.includes('note')
    );
    if (remarksKey) {
      result.notes = normalizedRow[remarksKey];
    }

    // Quantity (default to 1 if not found)
    result.quantity = 1;

    // Combine notes
    let notes = [];
    if (result.notes) notes.push(result.notes);
    if (result.sales_person) notes.push(`Sales Person: ${result.sales_person}`);
    if (result.gst) notes.push(`GST: ${result.gst}`);
    if (result.delivery_location) notes.push(`Delivery: ${result.delivery_location}`);
    result.notes = notes.join(' | ');

    return result;
  }).filter(row => row.order_id || row.product_name); // Filter out empty rows
}

/**
 * Parse Format 2: Order ID, Order Type, Customer Name, Customer Mobile, Product, Total Price, Payment Status, Address
 */
function parseFormat2(data) {
  if (!Array.isArray(data)) return [];

  return data.map(row => {
    const result = {};
    
    // Normalize keys
    const normalizedRow = {};
    Object.keys(row).forEach(key => {
      normalizedRow[key.toLowerCase()] = row[key];
    });

    // Order ID
    const orderIdKey = Object.keys(normalizedRow).find(k => k.includes('order') && k.includes('id'));
    if (orderIdKey) {
      result.order_id = normalizeOrderId(normalizedRow[orderIdKey]);
    }

    // Order Type
    const orderTypeKey = Object.keys(normalizedRow).find(k => 
      k.includes('order') && k.includes('type')
    );
    if (orderTypeKey) {
      result.order_type = normalizedRow[orderTypeKey];
    }

    // Customer Name
    const customerNameKey = Object.keys(normalizedRow).find(k => 
      k.includes('customer') && k.includes('name')
    );
    if (customerNameKey) {
      result.customer_name = normalizedRow[customerNameKey];
    }

    // Customer Mobile
    const customerMobileKey = Object.keys(normalizedRow).find(k => 
      k.includes('customer') && k.includes('mobile') || 
      k.includes('mobile') || k.includes('phone') || k.includes('contact')
    );
    if (customerMobileKey) {
      result.contact = normalizedRow[customerMobileKey];
    }

    // Product
    const productKey = Object.keys(normalizedRow).find(k => 
      k.includes('product') || k.includes('item')
    );
    if (productKey) {
      result.product_name = normalizedRow[productKey];
    }

    // Total Price
    const totalPriceKey = Object.keys(normalizedRow).find(k => 
      k.includes('total') && k.includes('price') || 
      k.includes('amount') || k === 'price'
    );
    if (totalPriceKey) {
      result.total_amount = parseFloat(normalizedRow[totalPriceKey]) || 0;
      result.unit_price = result.total_amount; // Assume quantity 1
    }

    // Payment Status
    const paymentStatusKey = Object.keys(normalizedRow).find(k => 
      k.includes('payment') && k.includes('status')
    );
    if (paymentStatusKey) {
      result.payment_method = normalizedRow[paymentStatusKey];
      result.status = normalizedRow[paymentStatusKey]?.toLowerCase().includes('paid') ? 'completed' : 'pending';
    }

    // Address
    const addressKey = Object.keys(normalizedRow).find(k => 
      k.includes('address') || k.includes('billing')
    );
    if (addressKey) {
      result.billing_address = normalizedRow[addressKey];
    }

    // Quantity (default to 1)
    result.quantity = 1;

    // Combine notes
    let notes = [];
    if (result.order_type) notes.push(`Order Type: ${result.order_type}`);
    if (result.billing_address) notes.push(`Address: ${result.billing_address}`);
    if (result.contact) notes.push(`Contact: ${result.contact}`);
    if (result.advance_paid) notes.push(`Advance: ${result.advance_paid}`);
    if (result.pending_amount) notes.push(`Pending: ${result.pending_amount}`);
    if (result.delivery_point) notes.push(`Delivery Point: ${result.delivery_point}`);
    result.notes = notes.join(' | ');

    return result;
  }).filter(row => row.order_id || row.product_name);
}

/**
 * Parse WhatsApp Format (Format 3)
 */
function parseWhatsAppFormat(fileContent) {
  const whatsappResults = parseWhatsAppMessages(fileContent);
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
    delivery_location: msg.delivery_location,
    notes: msg.notes,
    quantity: 1
  }));
}

/**
 * Parse generic format (fallback)
 */
function parseGeneric(data) {
  if (!Array.isArray(data)) return [];
  return data;
}

