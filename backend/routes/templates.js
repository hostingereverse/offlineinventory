import express from 'express';
import XLSX from 'xlsx';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

// Generate template file
router.get('/:type', (req, res) => {
  try {
    const { type } = req.params;
    const format = req.query.format || 'csv'; // csv or xlsx

    let data = [];
    let filename = '';
    let headers = [];

    switch (type) {
      case 'sales':
        headers = ['Order ID', 'Product Name', 'Customer Email', 'Customer Name', 'Quantity', 'Unit Price', 'Total Amount', 'Payment Method', 'Delivery Days'];
        data = [headers];
        filename = 'sales_template';
        break;

      case 'inventory':
        headers = ['Product Name', 'SKU', 'Category', 'Supplier Name', 'Purchase Rate', 'Selling Price', 'Stock Quantity', 'Min Stock Level', 'Unit'];
        data = [headers];
        filename = 'inventory_template';
        break;

      case 'suppliers':
        headers = ['Name', 'Email', 'Phone', 'Address', 'Contact Person', 'Notes'];
        data = [headers];
        filename = 'suppliers_template';
        break;

      default:
        return res.status(400).json({ error: 'Invalid template type' });
    }

    if (format === 'xlsx') {
      const worksheet = XLSX.utils.aoa_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      res.send(buffer);
    } else {
      // CSV format
      const csv = data.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
      res.send(csv);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

