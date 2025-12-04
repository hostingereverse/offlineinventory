import { useEffect, useState } from 'react';
import { Package, TrendingUp, AlertTriangle, ShoppingCart } from 'lucide-react';
import axios from 'axios';

export default function Procurement() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [view, setView] = useState('analysis'); // 'analysis' or 'list'

  useEffect(() => {
    fetchGapAnalysis();
  }, [days]);

  const fetchGapAnalysis = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/procurement/gap-analysis', {
        params: { days, minSalesThreshold: 1 }
      });
      setData(response.data);
    } catch (error) {
      console.error('Error fetching gap analysis:', error);
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchProcurementList = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/procurement/procurement-list', {
        params: { days }
      });
      setData({ procurementList: response.data.procurementList, summary: response.data });
    } catch (error) {
      console.error('Error fetching procurement list:', error);
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'list') {
      fetchProcurementList();
    } else {
      fetchGapAnalysis();
    }
  }, [view, days]);

  if (loading) {
    return <div className="text-center py-12">Loading procurement analysis...</div>;
  }

  if (!data) {
    return <div className="text-center py-12 text-red-600">Error loading data</div>;
  }

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'bg-red-100 text-red-700 border-red-300';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      default: return 'bg-blue-100 text-blue-700 border-blue-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Procurement Analysis</h1>
          <p className="text-gray-600 mt-2">Inventory-Sales gap analysis for procurement planning</p>
        </div>
        <div className="flex gap-4 items-center">
          <div>
            <label className="label">Analysis Period (days)</label>
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value) || 30)}
              min="1"
              max="365"
              className="input w-32"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setView('analysis')}
              className={`btn ${view === 'analysis' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Analysis
            </button>
            <button
              onClick={() => setView('list')}
              className={`btn ${view === 'list' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Procurement List
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      {data.summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center gap-3">
              <Package className="text-blue-500" size={24} />
              <div>
                <p className="text-sm text-gray-600">Total Products</p>
                <p className="text-2xl font-bold">{data.summary.totalProducts}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-red-500" size={24} />
              <div>
                <p className="text-sm text-gray-600">High Urgency</p>
                <p className="text-2xl font-bold">{data.summary.highUrgency}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <TrendingUp className="text-green-500" size={24} />
              <div>
                <p className="text-sm text-gray-600">Recommended Qty</p>
                <p className="text-2xl font-bold">{data.summary.totalRecommendedQty}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <ShoppingCart className="text-purple-500" size={24} />
              <div>
                <p className="text-sm text-gray-600">Est. Cost</p>
                <p className="text-2xl font-bold">₹{parseFloat(data.summary.totalEstimatedCost).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Analysis View */}
      {view === 'analysis' && data.recommendations && (
        <div className="card overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Procurement Recommendations</h2>
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 font-semibold">Product</th>
                <th className="text-left py-3 px-4 font-semibold">Category</th>
                <th className="text-right py-3 px-4 font-semibold">Current Stock</th>
                <th className="text-right py-3 px-4 font-semibold">Min Level</th>
                <th className="text-right py-3 px-4 font-semibold">Sold (30d)</th>
                <th className="text-right py-3 px-4 font-semibold">Days of Stock</th>
                <th className="text-right py-3 px-4 font-semibold">Recommended</th>
                <th className="text-center py-3 px-4 font-semibold">Urgency</th>
                <th className="text-right py-3 px-4 font-semibold">Est. Cost</th>
                <th className="text-left py-3 px-4 font-semibold">Supplier</th>
                <th className="text-left py-3 px-4 font-semibold">Last Sale Date</th>
              </tr>
            </thead>
            <tbody>
              {data.recommendations.map((item) => (
                <tr key={item.product_id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium">{item.product_name}</div>
                    {item.sku && <div className="text-sm text-gray-500">{item.sku}</div>}
                  </td>
                  <td className="py-3 px-4">{item.category || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={item.currentStock <= item.minLevel ? 'text-red-600 font-semibold' : ''}>
                      {item.currentStock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">{item.minLevel}</td>
                  <td className="py-3 px-4 text-right">{item.totalSold || 0}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={item.daysOfStock < 7 ? 'text-red-600 font-semibold' : item.daysOfStock < 30 ? 'text-yellow-600' : ''}>
                      {item.daysOfStock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-primary-600">
                    {item.recommendedQty}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-1 rounded text-sm border ${getUrgencyColor(item.urgency)}`}>
                      {item.urgency}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold">
                    ₹{parseFloat(item.estimatedCost).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-sm">{item.supplier_name || '-'}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {item.lastSaleDate ? new Date(item.lastSaleDate).toLocaleDateString() : 'No sales'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Procurement List View */}
      {view === 'list' && data.procurementList && (
        <div className="card overflow-x-auto">
          <h2 className="text-xl font-semibold mb-4">Procurement List</h2>
          <div className="mb-4 text-sm text-gray-600">
            Total Estimated Cost: ₹{parseFloat(data.totalEstimatedCost || 0).toLocaleString()}
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 font-semibold">Product</th>
                <th className="text-left py-3 px-4 font-semibold">SKU</th>
                <th className="text-right py-3 px-4 font-semibold">Current</th>
                <th className="text-right py-3 px-4 font-semibold">Recommended</th>
                <th className="text-right py-3 px-4 font-semibold">Unit Price</th>
                <th className="text-right py-3 px-4 font-semibold">Total Cost</th>
                <th className="text-left py-3 px-4 font-semibold">Supplier</th>
                <th className="text-left py-3 px-4 font-semibold">Contact</th>
                <th className="text-left py-3 px-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.procurementList.map((item) => (
                <tr key={item.productId} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium">{item.productName}</td>
                  <td className="py-3 px-4 text-gray-600">{item.sku || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={item.currentStock <= item.minLevel ? 'text-red-600 font-semibold' : ''}>
                      {item.currentStock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-primary-600">
                    {item.recommendedQty}
                  </td>
                  <td className="py-3 px-4 text-right">₹{parseFloat(item.unitPrice).toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-semibold">
                    ₹{parseFloat(item.totalCost).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">{item.supplier?.name || '-'}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {item.supplier?.phone || item.supplier?.email || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {item.date ? new Date(item.date).toLocaleDateString() : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

