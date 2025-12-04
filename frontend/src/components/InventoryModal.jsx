import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';

export default function InventoryModal({ item, onClose }) {
  const [formData, setFormData] = useState({
    product_name: '',
    sku: '',
    category: '',
    supplier_id: '',
    purchase_rate: '',
    selling_price: '',
    stock_quantity: '',
    min_stock_level: '10',
    unit: 'pcs',
    description: '',
    image_url: ''
  });
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSuppliers();
    fetchProducts();
    if (item) {
      setFormData({
        product_name: item.product_name || '',
        sku: item.sku || '',
        category: item.category || '',
        supplier_id: item.supplier_id || '',
        purchase_rate: item.purchase_rate || '',
        selling_price: item.selling_price || '',
        stock_quantity: item.stock_quantity || '',
        min_stock_level: item.min_stock_level || '10',
        unit: item.unit || 'pcs',
        description: item.description || '',
        image_url: item.image_url || ''
      });
    }
  }, [item]);

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get('/api/suppliers');
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/inventory');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const filteredProducts = products.filter(p =>
    p.product_name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    (p.sku && p.sku.toLowerCase().includes(productSearchTerm.toLowerCase()))
  ).slice(0, 10);

  const handleProductSelect = (selectedProduct) => {
    setFormData({
      ...formData,
      product_name: selectedProduct.product_name,
      sku: selectedProduct.sku || '',
      category: selectedProduct.category || '',
      supplier_id: selectedProduct.supplier_id || '',
      purchase_rate: selectedProduct.purchase_rate || '',
      selling_price: selectedProduct.selling_price || '',
      min_stock_level: selectedProduct.min_stock_level || '10',
      unit: selectedProduct.unit || 'pcs'
    });
    setProductSearchTerm('');
    setShowProductSearch(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        ...formData,
        supplier_id: formData.supplier_id || null,
        purchase_rate: parseFloat(formData.purchase_rate) || 0,
        selling_price: parseFloat(formData.selling_price) || 0,
        stock_quantity: parseInt(formData.stock_quantity) || 0,
        min_stock_level: parseInt(formData.min_stock_level) || 10
      };

      if (item) {
        await axios.put(`/api/inventory/${item.id}`, data);
      } else {
        await axios.post('/api/inventory', data);
      }

      onClose();
    } catch (error) {
      alert('Error saving item: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {item ? 'Edit Item' : 'Add New Item'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <label className="label">Product Name *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.product_name}
                  onChange={(e) => {
                    setFormData({ ...formData, product_name: e.target.value });
                    setProductSearchTerm(e.target.value);
                    setShowProductSearch(e.target.value.length > 0 && !item);
                  }}
                  onFocus={() => {
                    if (!item && formData.product_name.length > 0) {
                      setShowProductSearch(true);
                    }
                  }}
                  className="input"
                  placeholder="Type to search existing products..."
                />
                {showProductSearch && filteredProducts.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleProductSelect(product)}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                      >
                        <div className="font-medium">{product.product_name}</div>
                        {product.sku && (
                          <div className="text-sm text-gray-500">SKU: {product.sku}</div>
                        )}
                        {product.category && (
                          <div className="text-xs text-gray-400">{product.category}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {!item && 'Search existing products or enter a new product name'}
              </p>
            </div>

            <div>
              <label className="label">SKU</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Category</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Supplier</label>
              <select
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                className="input"
              >
                <option value="">Select Supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Purchase Rate (₹)</label>
              <input
                type="number"
                step="0.01"
                value={formData.purchase_rate}
                onChange={(e) => setFormData({ ...formData, purchase_rate: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Selling Price (₹)</label>
              <input
                type="number"
                step="0.01"
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Stock Quantity</label>
              <input
                type="number"
                value={formData.stock_quantity}
                onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Min Stock Level</label>
              <input
                type="number"
                value={formData.min_stock_level}
                onChange={(e) => setFormData({ ...formData, min_stock_level: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Unit</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="input"
              >
                <option value="pcs">Pieces</option>
                <option value="kg">Kilograms</option>
                <option value="l">Liters</option>
                <option value="m">Meters</option>
              </select>
            </div>

            <div>
              <label className="label">Image URL</label>
              <input
                type="url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input"
              rows="3"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? 'Saving...' : item ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

