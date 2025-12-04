import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './db/database.js';
import inventoryRoutes from './routes/inventory.js';
import salesRoutes from './routes/sales.js';
import suppliersRoutes from './routes/suppliers.js';
import uploadRoutes from './routes/upload.js';
import analyticsRoutes from './routes/analytics.js';
import scrapeRoutes from './routes/scrape.js';
import templateRoutes from './routes/templates.js';
import deleteRoutes from './routes/delete.js';
import procurementRoutes from './routes/procurement.js';
import salesUpdateRoutes from './routes/sales-update.js';
import inventoryUpdateRoutes from './routes/inventory-update.js';
import productUploadRoutes from './routes/product-upload.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Initialize database
initDatabase();

// Routes
app.use('/api/inventory', inventoryRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/scrape', scrapeRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/delete', deleteRoutes);
app.use('/api/procurement', procurementRoutes);
app.use('/api/sales', salesUpdateRoutes);
app.use('/api/inventory', inventoryUpdateRoutes);
app.use('/api/products', productUploadRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!', message: err.message });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Database initialized`);
});

