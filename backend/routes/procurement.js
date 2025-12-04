import express from 'express';
import { getDatabase } from '../db/database.js';

const router = express.Router();
const db = getDatabase();

/**
 * Get Inventory-Sales Gap Analysis for Procurement
 * Shows what needs to be procured based on sales trends and current stock
 */
router.get('/gap-analysis', (req, res) => {
  try {
    const { days = 30, minSalesThreshold = 1 } = req.query;
    const daysNum = parseInt(days);
    const threshold = parseInt(minSalesThreshold);

    // Get sales data for the period
    const salesData = db.prepare(`
      SELECT 
        i.id as product_id,
        i.product_name,
        i.sku,
        i.category,
        i.stock_quantity,
        i.min_stock_level,
        i.purchase_rate,
        i.selling_price,
        s.name as supplier_name,
        COUNT(sales.id) as sales_count,
        SUM(sales.quantity) as total_sold,
        AVG(sales.quantity) as avg_quantity_per_sale,
        MAX(sales.order_date) as last_sale_date
      FROM inventory i
      LEFT JOIN suppliers s ON i.supplier_id = s.id
      LEFT JOIN sales ON sales.product_id = i.id 
        AND DATE(sales.order_date) >= DATE('now', '-' || ? || ' days')
      GROUP BY i.id
      HAVING sales_count >= ? OR i.stock_quantity <= i.min_stock_level
      ORDER BY 
        CASE 
          WHEN MAX(sales.order_date) IS NULL THEN 1
          ELSE 0
        END,
        MAX(sales.order_date) ASC, 
        total_sold DESC, 
        i.stock_quantity ASC
    `).all(daysNum, threshold);

    // Calculate procurement recommendations
    const recommendations = salesData.map(item => {
      const currentStock = item.stock_quantity || 0;
      const minLevel = item.min_stock_level || 10;
      const totalSold = item.total_sold || 0;
      const avgDailySales = totalSold / daysNum;
      const daysOfStock = currentStock > 0 ? Math.floor(currentStock / (avgDailySales || 1)) : 0;
      
      // Calculate recommended quantity
      let recommendedQty = 0;
      let urgency = 'low';
      
      if (currentStock <= minLevel) {
        // Urgent: Below minimum stock
        recommendedQty = Math.max(minLevel * 2, totalSold);
        urgency = 'high';
      } else if (daysOfStock < 7) {
        // Medium: Less than a week of stock
        recommendedQty = Math.ceil(avgDailySales * 30); // 30 days worth
        urgency = 'medium';
      } else if (daysOfStock < 30 && totalSold > 0) {
        // Low: Less than a month
        recommendedQty = Math.ceil(avgDailySales * 30);
        urgency = 'low';
      }

      const estimatedCost = recommendedQty * (item.purchase_rate || 0);

      return {
        ...item,
        currentStock,
        minLevel,
        totalSold,
        avgDailySales: avgDailySales.toFixed(2),
        daysOfStock,
        recommendedQty,
        urgency,
        estimatedCost: estimatedCost.toFixed(2),
        lastSaleDate: item.last_sale_date
      };
    });

    // Summary statistics
    const summary = {
      totalProducts: recommendations.length,
      highUrgency: recommendations.filter(r => r.urgency === 'high').length,
      mediumUrgency: recommendations.filter(r => r.urgency === 'medium').length,
      lowUrgency: recommendations.filter(r => r.urgency === 'low').length,
      totalRecommendedQty: recommendations.reduce((sum, r) => sum + r.recommendedQty, 0),
      totalEstimatedCost: recommendations.reduce((sum, r) => sum + parseFloat(r.estimatedCost), 0).toFixed(2),
      analysisPeriod: daysNum
    };

    res.json({
      summary,
      recommendations: recommendations.filter(r => r.recommendedQty > 0),
      allItems: recommendations
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get procurement list (simplified for ordering)
 */
router.get('/procurement-list', (req, res) => {
  try {
    const { days = 30, urgency = 'all' } = req.query;
    const daysNum = parseInt(days);

    const gapAnalysis = db.prepare(`
      SELECT 
        i.id,
        i.product_name,
        i.sku,
        i.category,
        i.stock_quantity,
        i.min_stock_level,
        i.purchase_rate,
        s.name as supplier_name,
        s.email as supplier_email,
        s.phone as supplier_phone,
        COUNT(sales.id) as sales_count,
        SUM(sales.quantity) as total_sold
      FROM inventory i
      LEFT JOIN suppliers s ON i.supplier_id = s.id
      LEFT JOIN sales ON sales.product_id = i.id 
        AND DATE(sales.order_date) >= DATE('now', '-' || ? || ' days')
      WHERE i.stock_quantity <= i.min_stock_level OR sales_count > 0
      GROUP BY i.id
      ORDER BY 
        CASE 
          WHEN i.stock_quantity <= i.min_stock_level THEN 1
          ELSE 2
        END,
        MAX(sales.order_date) ASC,
        total_sold DESC
    `).all(daysNum);

    const procurementList = gapAnalysis.map(item => {
      const currentStock = item.stock_quantity || 0;
      const minLevel = item.min_stock_level || 10;
      const totalSold = item.total_sold || 0;
      const avgDailySales = totalSold / daysNum;
      
      let recommendedQty = 0;
      if (currentStock <= minLevel) {
        recommendedQty = Math.max(minLevel * 2, Math.ceil(avgDailySales * 30));
      } else if (avgDailySales > 0) {
        recommendedQty = Math.ceil(avgDailySales * 30);
      }

      return {
        productId: item.id,
        productName: item.product_name,
        sku: item.sku,
        category: item.category,
        currentStock,
        minLevel,
        recommendedQty,
        unitPrice: item.purchase_rate || 0,
        totalCost: (recommendedQty * (item.purchase_rate || 0)).toFixed(2),
        supplier: {
          name: item.supplier_name,
          email: item.supplier_email,
          phone: item.supplier_phone
        }
      };
    }).filter(item => item.recommendedQty > 0);

    // Filter by urgency if specified
    let filtered = procurementList;
    if (urgency !== 'all') {
      // This would require the full gap analysis, so we'll use a simple filter
      filtered = procurementList.filter(item => {
        if (urgency === 'high') return item.currentStock <= item.minLevel;
        if (urgency === 'medium') return item.currentStock > item.minLevel && item.currentStock <= item.minLevel * 2;
        return true;
      });
    }

    res.json({
      procurementList: filtered,
      totalItems: filtered.length,
      totalEstimatedCost: filtered.reduce((sum, item) => sum + parseFloat(item.totalCost), 0).toFixed(2)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

