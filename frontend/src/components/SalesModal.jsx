import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';

export default function SalesModal({ sale, onClose }) {
  const [formData, setFormData] = useState({
    order_id: '',
    product_id: '',
    customer_email: '',
    customer_name: '',
    quantity: '1',
    unit_price: '',
    total_amount: '',
    advance_paid: '',
    pending_amount: '',
    payment_method: '',
    delivery_days: '',
    delivery_point: '',
    status: 'pending'
  });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
    if (sale) {
      setFormData({
        order_id: sale.order_id || '',
        product_id: sale.product_id || '',
        customer_email: sale.customer_email || '',
        customer_name: sale.customer_name || '',
        quantity: sale.quantity || '1',
        unit_price: sale.unit_price || '',
        total_amount: sale.total_amount || '',
        advance_paid: sale.advance_paid || '',
        pending_amount: sale.pending_amount || '',
        payment_method: sale.payment_method || '',
        delivery_days: sale.delivery_days || '',
        delivery_point: sale.delivery_point || '',
        status: sale.status || 'pending'
      });
    } else {
      // Generate new order ID
      setFormData(prev => ({
        ...prev,
        order_id: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
      }));
    }
  }, [sale]);

  useEffect(() => {
    if (formData.quantity && formData.unit_price) {
      const total = parseFloat(formData.quantity) * parseFloat(formData.unit_price);
      setFormData(prev => ({ ...prev, total_amount: total.toFixed(2) }));
    }
  }, [formData.quantity, formData.unit_price]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/inventory');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        ...formData,
        product_id: formData.product_id || null,
        quantity: parseInt(formData.quantity) || 1,
        unit_price: parseFloat(formData.unit_price) || 0,
        total_amount: parseFloat(formData.total_amount) || 0,
        advance_paid: formData.advance_paid ? parseFloat(formData.advance_paid) : 0,
        pending_amount: formData.pending_amount ? parseFloat(formData.pending_amount) : 0,
        delivery_days: formData.delivery_days ? parseInt(formData.delivery_days) : null,
        delivery_point: formData.delivery_point || null
      };

      if (sale) {
        await axios.put(`/api/sales/${sale.id}`, data);
      } else {
        await axios.post('/api/sales', data);
      }

      onClose();
    } catch (error) {
      alert('Error saving sale: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{sale ? 'Edit Sale' : 'Add New Sale'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Order ID *</label>
              <input
                type="text"
                required
                value={formData.order_id}
                onChange={(e) => setFormData({ ...formData, order_id: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Product</label>
              <select
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="input"
              >
                <option value="">Select Product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.product_name} {product.sku ? `(${product.sku})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Customer Name</label>
              <input
                type="text"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Customer Email</label>
              <input
                type="email"
                value={formData.customer_email}
                onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Quantity *</label>
              <input
                type="number"
                required
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Unit Price (₹) *</label>
              <input
                type="number"
                required
                step="0.01"
                value={formData.unit_price}
                onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Total Amount (₹) *</label>
              <input
                type="number"
                required
                step="0.01"
                value={formData.total_amount}
                onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Payment Method</label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                className="input"
              >
                <option value="">Select Method</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className="label">Delivery Days</label>
              <input
                type="number"
                value={formData.delivery_days}
                onChange={(e) => setFormData({ ...formData, delivery_days: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">Delivery Point/Pickup Point</label>
              <input
                type="text"
                value={formData.delivery_point}
                onChange={(e) => setFormData({ ...formData, delivery_point: e.target.value })}
                placeholder="e.g., Chennai pickup point"
                className="input"
              />
            </div>

            <div>
              <label className="label">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="input"
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Saving...' : sale ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

