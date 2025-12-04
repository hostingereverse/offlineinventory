import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';
import { parseSmartText } from '../utils/textParser.js';
import { getDatabase } from '../db/database.js';
import { normalizeOrderId, orderIdExists } from '../utils/orderIdNormalizer.js';
import { parseSalesData } from '../utils/multiFormatParser.js';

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
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Upload and parse file
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    let data = [];

    let fileContent = '';
    if (fileExt === '.txt') {
      fileContent = fs.readFileSync(filePath, 'utf-8');
      // Try multi-format parser first (for WhatsApp format)
      const parsed = parseSalesData(null, fileContent);
      if (parsed && parsed.length > 0) {
        data = parsed;
      } else {
        data = parseSmartText(fileContent);
      }
    } else if (fileExt === '.csv') {
      // CSV parser
      fileContent = fs.readFileSync(filePath, 'utf-8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      });
      data = records;
    } else if (fileExt === '.xlsx' || fileExt === '.xls') {
      // Excel parser
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    } else {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Unsupported file format' });
    }

    // Process data based on type
    const type = req.body.type || 'auto'; // auto, sales, inventory, suppliers
    
    // If it's sales data, try multi-format parser (Format 1, 2, or 3)
    let processedData = data;
    if (type === 'sales' || (type === 'auto' && Array.isArray(data) && data.length > 0 && 
        (data[0]?.order_id || data[0]?.['Order ID'] || data[0]?.['Order id'] || 
         data[0]?.['order id'] || fileContent.includes('Offline order')))) {
      processedData = parseSalesData(data, fileContent);
    }
    
    const result = await processUploadedData(processedData, type);

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      message: 'File processed successfully',
      recordsProcessed: result.processed,
      recordsFailed: result.failed,
      details: result.details
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function processUploadedData(data, type) {
  const result = { processed: 0, failed: 0, details: [] };

  for (const row of data) {
    try {
      if (type === 'sales' || (type === 'auto' && (row.order_id || row['Order ID']))) {
        await processSalesRow(row);
        result.processed++;
      } else if (type === 'suppliers' || (type === 'auto' && (row.supplier || row['Supplier Name']))) {
        await processSupplierRow(row);
        result.processed++;
      } else if (type === 'inventory' || (type === 'auto' && (row.product_name || row['Product Name']))) {
        await processInventoryRow(row);
        result.processed++;
      } else {
        result.failed++;
        result.details.push({ row, error: 'Could not determine data type' });
      }
    } catch (error) {
      result.failed++;
      result.details.push({ row, error: error.message });
    }
  }

  return result;
}

async function processSalesRow(row) {
  // Extract order ID and normalize it
  let rawOrderId = row.order_id || row['Order ID'] || row['orderId'];
  let orderId;
  
  if (rawOrderId) {
    // Normalize order ID (e.g., "25891-206" → "E0206")
    orderId = normalizeOrderId(rawOrderId);
    
    // Check if order already exists (with normalization)
    if (orderIdExists(db, orderId)) {
      // Update existing order instead of creating duplicate
      const existing = db.prepare('SELECT id FROM sales WHERE order_id = ? OR order_id = ?').get(orderId, rawOrderId);
      if (existing) {
        // Update existing record
        updateSalesRow(db, existing.id, row, orderId);
        return;
      }
    }
  } else {
    // Generate new order ID if not provided
    orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  const productName = row.product_name || row['Product Name'] || row.productName;
  const quantity = parseInt(row.quantity || row['Quantity'] || 1);
  const unitPrice = parseFloat(row.unit_price || row['Unit Price'] || row.price || row['Price'] || 0);
  const totalAmount = parseFloat(row.total_amount || row['Total Amount'] || row.total || quantity * unitPrice);
  const customerEmail = row.customer_email || row['Customer Email'] || row.email || row['Email'];
  const customerName = row.customer_name || row['Customer Name'] || row.name;
  const paymentMethod = row.payment_method || row['Payment Method'] || row.payment;
  const deliveryDays = parseInt(row.delivery_days || row['Delivery Days'] || row.deliveryDays || 0);
  const deliveryLocation = row.delivery_location || row['Delivery Location'] || row['Delivered at'];
  const billingAddress = row.billing_address || row['Billing Address'] || row.address;
  const contact = row.contact || row['Contact'] || row.phone;
  const notes = row.notes || row['Notes'];

  // Find product by name (fuzzy match)
  let productId = null;
  if (productName) {
    // Try exact match first
    let product = db.prepare('SELECT id FROM inventory WHERE product_name = ? LIMIT 1').get(productName);
    
    // Try fuzzy match
    if (!product) {
      product = db.prepare('SELECT id FROM inventory WHERE product_name LIKE ? LIMIT 1').get(`%${productName}%`);
    }
    
    // Try case-insensitive match
    if (!product) {
      product = db.prepare('SELECT id FROM inventory WHERE LOWER(product_name) = LOWER(?) LIMIT 1').get(productName);
    }
    
    if (product) productId = product.id;
  }

  // Combine notes with delivery location if available
  let finalNotes = notes || '';
  if (deliveryLocation) {
    finalNotes = finalNotes ? `${finalNotes} | Delivered at: ${deliveryLocation}` : `Delivered at: ${deliveryLocation}`;
  }
  if (billingAddress) {
    finalNotes = finalNotes ? `${finalNotes} | Address: ${billingAddress}` : `Address: ${billingAddress}`;
  }
  if (contact) {
    finalNotes = finalNotes ? `${finalNotes} | Contact: ${contact}` : `Contact: ${contact}`;
  }

  db.prepare(`
    INSERT OR IGNORE INTO sales (
      order_id, product_id, customer_email, customer_name,
      quantity, unit_price, total_amount, payment_method, delivery_days, status, notes,
      advance_paid, pending_amount, delivery_point
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
  `).run(
    orderId, productId, customerEmail, customerName, quantity, unitPrice, totalAmount, 
    paymentMethod, deliveryDays, finalNotes, advancePaid, pendingAmount, deliveryPoint
  );
}

function updateSalesRow(db, saleId, row, orderId) {
  const productName = row.product_name || row['Product Name'] || row.productName;
  const quantity = parseInt(row.quantity || row['Quantity'] || 1);
  const unitPrice = parseFloat(row.unit_price || row['Unit Price'] || row.price || row['Price'] || 0);
  const totalAmount = parseFloat(row.total_amount || row['Total Amount'] || row.total || quantity * unitPrice);
  const customerEmail = row.customer_email || row['Customer Email'] || row.email || row['Email'];
  const customerName = row.customer_name || row['Customer Name'] || row.name;
  const paymentMethod = row.payment_method || row['Payment Method'] || row.payment;
  const deliveryDays = parseInt(row.delivery_days || row['Delivery Days'] || row.deliveryDays || 0);
  const deliveryLocation = row.delivery_location || row['Delivery Location'] || row['Delivered at'];
  const billingAddress = row.billing_address || row['Billing Address'] || row.address;
  const contact = row.contact || row['Contact'] || row.phone;
  const notes = row.notes || row['Notes'];
  const advancePaid = parseFloat(row.advance_paid || row['Advance Paid'] || row['Advance'] || 0);
  const pendingAmount = parseFloat(row.pending_amount || row['Pending Amount'] || row['Pending'] || row['Balance'] || 0);
  const deliveryPoint = row.delivery_point || row['Delivery Point'] || row['Pickup Point'];

  // Find product by name
  let productId = null;
  if (productName) {
    const product = db.prepare('SELECT id FROM inventory WHERE product_name LIKE ? LIMIT 1').get(`%${productName}%`);
    if (product) productId = product.id;
  }

  // Combine notes
  let finalNotes = notes || '';
  if (deliveryLocation) {
    finalNotes = finalNotes ? `${finalNotes} | Delivered at: ${deliveryLocation}` : `Delivered at: ${deliveryLocation}`;
  }
  if (billingAddress) {
    finalNotes = finalNotes ? `${finalNotes} | Address: ${billingAddress}` : `Address: ${billingAddress}`;
  }
  if (contact) {
    finalNotes = finalNotes ? `${finalNotes} | Contact: ${contact}` : `Contact: ${contact}`;
  }

  db.prepare(`
    UPDATE sales SET
      order_id = ?, product_id = ?, customer_email = ?, customer_name = ?,
      quantity = ?, unit_price = ?, total_amount = ?, payment_method = ?,
      delivery_days = ?, notes = ?, updated_at = CURRENT_TIMESTAMP,
      advance_paid = ?, pending_amount = ?, delivery_point = ?
    WHERE id = ?
  `).run(
    orderId, productId, customerEmail, customerName, quantity, unitPrice, totalAmount, 
    paymentMethod, deliveryDays, finalNotes, advancePaid, pendingAmount, deliveryPoint, saleId
  );
}

async function processSupplierRow(row) {
  const name = row.supplier || row['Supplier Name'] || row.name || row['Name'];
  const email = row.email || row['Email'];
  const phone = row.phone || row['Phone'];
  const address = row.address || row['Address'];
  const contactPerson = row.contact_person || row['Contact Person'] || row.contact;

  if (!name) throw new Error('Supplier name is required');

  db.prepare(`
    INSERT OR IGNORE INTO suppliers (name, email, phone, address, contact_person)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, phone, address, contactPerson);
}

async function processInventoryRow(row) {
  const productName = row.product_name || row['Product Name'] || row.name || row['Name'];
  const sku = row.sku || row['SKU'];
  const category = row.category || row['Category'];
  const purchaseRate = parseFloat(row.purchase_rate || row['Purchase Rate'] || row.purchasePrice || 0);
  const sellingPrice = parseFloat(row.selling_price || row['Selling Price'] || row.price || row['Price'] || 0);
  const stockQuantity = parseInt(row.stock_quantity || row['Stock Quantity'] || row.quantity || row['Quantity'] || 0);
  const supplierName = row.supplier || row['Supplier Name'];

  if (!productName) throw new Error('Product name is required');

  let supplierId = null;
  if (supplierName) {
    const supplier = db.prepare('SELECT id FROM suppliers WHERE name LIKE ? LIMIT 1').get(`%${supplierName}%`);
    if (supplier) supplierId = supplier.id;
  }

  db.prepare(`
    INSERT OR IGNORE INTO inventory (
      product_name, sku, category, supplier_id, purchase_rate,
      selling_price, stock_quantity
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(productName, sku, category, supplierId, purchaseRate, sellingPrice, stockQuantity);
}

export default router;

