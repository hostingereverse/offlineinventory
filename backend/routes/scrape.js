import express from 'express';
import * as cheerio from 'cheerio';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

// Scrape product from everse.in
router.post('/everse', async (req, res) => {
  try {
    const { url, productName } = req.body;

    if (!url && !productName) {
      return res.status(400).json({ error: 'URL or product name is required' });
    }

    let scrapeUrl = url;
    if (!scrapeUrl && productName) {
      // Construct search URL (adjust based on actual everse.in structure)
      scrapeUrl = `https://everse.in/search?q=${encodeURIComponent(productName)}`;
    }

    const response = await fetch(scrapeUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Extract product name and price (adjust selectors based on actual site structure)
    const productNameScraped = $('h1.product-title, .product-name, h1').first().text().trim();
    const priceText = $('.price, .product-price, [class*="price"]').first().text().trim();
    const price = parseFloat(priceText.replace(/[^\d.]/g, ''));

    // Find matching product in inventory
    let matchedProduct = null;
    if (productName) {
      matchedProduct = db.prepare(`
        SELECT * FROM inventory 
        WHERE product_name LIKE ? 
        LIMIT 1
      `).get(`%${productName}%`);
    }

    // Auto-update if match found
    if (matchedProduct && price) {
      db.prepare(`
        UPDATE inventory 
        SET selling_price = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(price, matchedProduct.id);
    }

    res.json({
      url: scrapeUrl,
      productName: productNameScraped || productName,
      price: price,
      matched: matchedProduct ? {
        id: matchedProduct.id,
        name: matchedProduct.product_name,
        updated: true
      } : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

