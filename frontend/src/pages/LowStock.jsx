import { useEffect, useState } from 'react';
import { AlertTriangle, Package, Search, Filter } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

export default function LowStock() {
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [minStockFilter, setMinStockFilter] = useState('');
  const [maxStockFilter, setMaxStockFilter] = useState('');

  useEffect(() => {
    fetchLowStockItems();
  }, []);

  useEffect(() => {
    filterItems();
  }, [items, searchTerm, minStockFilter, maxStockFilter]);

  const fetchLowStockItems = async () => {
    try {
      const response = await axios.get('/api/inventory', {
        params: { lowStock: 'true' }
      });
      setItems(response.data);
    } catch (error) {
      console.error('Error fetching low stock items:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterItems = () => {
    let filtered = [...items];

    // Filter by product name
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.sku && item.sku.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filter by stock quantity range
    if (minStockFilter) {
      const min = parseInt(minStockFilter);
      filtered = filtered.filter(item => item.stock_quantity >= min);
    }

    if (maxStockFilter) {
      const max = parseInt(maxStockFilter);
      filtered = filtered.filter(item => item.stock_quantity <= max);
    }

    setFilteredItems(filtered);
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Low Stock Alerts</h1>
        <p className="text-gray-600 mt-2">Items that need restocking</p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-gray-600" />
          <h2 className="text-lg font-semibold">Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Search Product</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Product name or SKU..."
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label className="label">Min Stock Quantity</label>
            <input
              type="number"
              value={minStockFilter}
              onChange={(e) => setMinStockFilter(e.target.value)}
              placeholder="Minimum..."
              className="input"
              min="0"
            />
          </div>
          <div>
            <label className="label">Max Stock Quantity</label>
            <input
              type="number"
              value={maxStockFilter}
              onChange={(e) => setMaxStockFilter(e.target.value)}
              placeholder="Maximum..."
              className="input"
              min="0"
            />
          </div>
        </div>
        {filteredItems.length !== items.length && (
          <div className="mt-4 text-sm text-gray-600">
            Showing {filteredItems.length} of {items.length} items
          </div>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="card text-center py-12">
          <Package className="mx-auto mb-4 text-green-500" size={48} />
          <h2 className="text-xl font-semibold text-green-600 mb-2">All Good!</h2>
          <p className="text-gray-600">All items are above their minimum stock levels.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 font-semibold">Product</th>
                <th className="text-left py-3 px-4 font-semibold">SKU</th>
                <th className="text-left py-3 px-4 font-semibold">Category</th>
                <th className="text-left py-3 px-4 font-semibold">Supplier</th>
                <th className="text-right py-3 px-4 font-semibold">Current Stock</th>
                <th className="text-right py-3 px-4 font-semibold">Min Level</th>
                <th className="text-center py-3 px-4 font-semibold">Status</th>
                <th className="text-left py-3 px-4 font-semibold">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const stockPercentage = (item.stock_quantity / item.min_stock_level) * 100;
                const isCritical = item.stock_quantity === 0;
                const isLow = stockPercentage <= 50;

                return (
                  <tr key={item.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <Link
                        to={`/inventory`}
                        className="font-medium text-primary-600 hover:text-primary-700"
                      >
                        {item.product_name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{item.sku || '-'}</td>
                    <td className="py-3 px-4">
                      {item.category && (
                        <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-sm">
                          {item.category}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{item.supplier_name || '-'}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-semibold ${
                        isCritical ? 'text-red-600' :
                        isLow ? 'text-orange-600' :
                        'text-yellow-600'
                      }`}>
                        {item.stock_quantity} {item.unit}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {item.min_stock_level} {item.unit}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <AlertTriangle
                          className={
                            isCritical ? 'text-red-500' :
                            isLow ? 'text-orange-500' :
                            'text-yellow-500'
                          }
                          size={20}
                        />
                        <span className={`text-sm font-medium ${
                          isCritical ? 'text-red-600' :
                          isLow ? 'text-orange-600' :
                          'text-yellow-600'
                        }`}>
                          {isCritical ? 'Out of Stock' :
                           isLow ? 'Critical' :
                           'Low'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {item.updated_at ? new Date(item.updated_at).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

