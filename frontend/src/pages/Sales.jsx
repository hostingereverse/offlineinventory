import { useEffect, useState, useRef } from 'react';
import { Plus, Search, Edit, Trash2, ShoppingCart, Settings, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';
import SalesModal from '../components/SalesModal';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const columnMenuRef = useRef(null);
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    orderId: true,
    productName: true,
    price: true,
    customerName: true,
    email: true,
    address: true,
    quantity: true,
    amount: true,
    advancePaid: true,
    pendingAmount: true,
    payment: true,
    deliveryStatus: true,
    deliveryPoint: true,
    status: true,
    date: true,
    actions: true
  });

  useEffect(() => {
    fetchSales();
  }, [searchTerm]);

  // Close column menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target)) {
        setShowColumnMenu(false);
      }
    };

    if (showColumnMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showColumnMenu]);

  const fetchSales = async () => {
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      
      const response = await axios.get('/api/sales', { params });
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this sale?')) return;
    
    try {
      await axios.delete(`/api/sales/${id}`);
      fetchSales();
    } catch (error) {
      alert('Error deleting sale: ' + error.message);
    }
  };

  const handleEdit = (sale) => {
    setEditingSale(sale);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingSale(null);
    fetchSales();
  };

  const toggleColumn = (column) => {
    setVisibleColumns(prev => ({
      ...prev,
      [column]: !prev[column]
    }));
  };

  // Extract address from notes
  const extractAddress = (notes) => {
    if (!notes) return '-';
    
    // Try to find "Address:" pattern
    const addressMatch = notes.match(/(?:Address|address|Billing address|billing address):\s*([^|]+)/i);
    if (addressMatch) {
      return addressMatch[1].trim();
    }
    
    // Check if notes itself looks like an address (contains commas and is long)
    if (notes.includes(',') && notes.length > 20 && !notes.includes('|')) {
      return notes.trim();
    }
    
    // Try to extract from pipe-separated notes
    const parts = notes.split('|');
    for (const part of parts) {
      if (part.toLowerCase().includes('address') || (part.includes(',') && part.length > 15)) {
        const cleanPart = part.replace(/(?:Address|address):\s*/i, '').trim();
        if (cleanPart.length > 5) {
          return cleanPart;
        }
      }
    }
    
    return '-';
  };

  // Extract delivery status and location from notes
  const getDeliveryStatus = (sale) => {
    const notes = sale.notes || '';
    const status = sale.status || 'pending';
    
    // Check for delivery indicators in notes
    if (notes.toLowerCase().includes('delivered') || status === 'completed') {
      const locationMatch = notes.match(/(?:Delivered at|delivered at|Delivery location):\s*([^|]+)/i);
      const location = locationMatch ? locationMatch[1].trim() : null;
      return {
        status: 'Delivered',
        location: location
      };
    }
    
    // Check delivery_date
    if (sale.delivery_date) {
      const deliveryDate = new Date(sale.delivery_date);
      const today = new Date();
      if (deliveryDate <= today) {
        return { status: 'Delivered', location: null };
      } else {
        return { status: 'Scheduled', location: null };
      }
    }
    
    return { status: 'Pending', location: null };
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-600 mt-2">Track your sales and orders</p>
        </div>
        <div className="flex gap-2">
          <div className="relative" ref={columnMenuRef}>
            <button
              onClick={() => setShowColumnMenu(!showColumnMenu)}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Settings size={20} />
              Columns
            </button>
            {showColumnMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border z-50 p-4">
                <h3 className="font-semibold mb-3">Show/Hide Columns</h3>
                <div className="space-y-2">
                  {Object.entries(visibleColumns).map(([key, visible]) => {
                    if (key === 'actions') return null; // Always show actions
                    const labels = {
                      orderId: 'Order ID',
                      productName: 'Product Name',
                      price: 'Price',
                      customerName: 'Customer Name',
                      email: 'Email',
                      address: 'Address',
                      quantity: 'Quantity',
                      amount: 'Amount',
                      advancePaid: 'Advance Paid',
                      pendingAmount: 'Pending/Balance',
                      payment: 'Payment',
                      deliveryStatus: 'Delivery Status',
                      deliveryPoint: 'Delivery Point',
                      status: 'Status',
                      date: 'Date'
                    };
                    return (
                      <label key={key} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visible}
                          onChange={() => toggleColumn(key)}
                          className="rounded"
                        />
                        <span className="text-sm">{labels[key]}</span>
                        {visible ? <Eye size={16} className="text-gray-400" /> : <EyeOff size={16} className="text-gray-400" />}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus size={20} />
            Add Sale
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search by order ID, customer email, or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Sales Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              {visibleColumns.orderId && (
                <th className="text-left py-3 px-4 font-semibold">Order ID</th>
              )}
              {visibleColumns.productName && (
                <th className="text-left py-3 px-4 font-semibold">Product Name</th>
              )}
              {visibleColumns.price && (
                <th className="text-right py-3 px-4 font-semibold">Price</th>
              )}
              {visibleColumns.customerName && (
                <th className="text-left py-3 px-4 font-semibold">Customer</th>
              )}
              {visibleColumns.email && (
                <th className="text-left py-3 px-4 font-semibold">Email</th>
              )}
              {visibleColumns.address && (
                <th className="text-left py-3 px-4 font-semibold">Address</th>
              )}
              {visibleColumns.quantity && (
                <th className="text-right py-3 px-4 font-semibold">Quantity</th>
              )}
              {visibleColumns.amount && (
                <th className="text-right py-3 px-4 font-semibold">Amount</th>
              )}
              {visibleColumns.advancePaid && (
                <th className="text-right py-3 px-4 font-semibold">Advance Paid</th>
              )}
              {visibleColumns.pendingAmount && (
                <th className="text-right py-3 px-4 font-semibold">Pending/Balance</th>
              )}
              {visibleColumns.payment && (
                <th className="text-left py-3 px-4 font-semibold">Payment</th>
              )}
              {visibleColumns.deliveryStatus && (
                <th className="text-left py-3 px-4 font-semibold">Delivery Status</th>
              )}
              {visibleColumns.status && (
                <th className="text-left py-3 px-4 font-semibold">Status</th>
              )}
              {visibleColumns.date && (
                <th className="text-left py-3 px-4 font-semibold">Date</th>
              )}
              <th className="text-center py-3 px-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr>
                <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="text-center py-12 text-gray-500">
                  <ShoppingCart size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No sales records found</p>
                </td>
              </tr>
            ) : (
              sales.map((sale) => {
                const address = extractAddress(sale.notes);
                const delivery = getDeliveryStatus(sale);
                
                return (
                  <tr key={sale.id} className="border-b hover:bg-gray-50">
                    {visibleColumns.orderId && (
                      <td className="py-3 px-4 font-medium">{sale.order_id}</td>
                    )}
                    {visibleColumns.productName && (
                      <td className="py-3 px-4">
                        <div className="font-medium">{sale.product_name || 'N/A'}</div>
                        {sale.sku && <div className="text-sm text-gray-500">{sale.sku}</div>}
                      </td>
                    )}
                    {visibleColumns.price && (
                      <td className="py-3 px-4 text-right">
                        ₹{sale.price || sale.unit_price || sale.total_amount ? (sale.price || sale.unit_price || sale.total_amount).toLocaleString() : '-'}
                      </td>
                    )}
                    {visibleColumns.customerName && (
                      <td className="py-3 px-4">
                        <div>{sale.customer_name || '-'}</div>
                      </td>
                    )}
                    {visibleColumns.email && (
                      <td className="py-3 px-4">
                        <div className="text-sm">{sale.email || sale.customer_email || '-'}</div>
                      </td>
                    )}
                    {visibleColumns.address && (
                      <td className="py-3 px-4">
                        <div className="text-sm max-w-xs truncate" title={address}>
                          {address}
                        </div>
                      </td>
                    )}
                    {visibleColumns.quantity && (
                      <td className="py-3 px-4 text-right">{sale.quantity}</td>
                    )}
                    {visibleColumns.amount && (
                      <td className="py-3 px-4 text-right font-semibold">
                        ₹{sale.total_amount?.toLocaleString()}
                      </td>
                    )}
                    {visibleColumns.advancePaid && (
                      <td className="py-3 px-4 text-right">
                        {sale.advance_paid ? (
                          <span className="text-green-600 font-semibold">₹{sale.advance_paid.toLocaleString()}</span>
                        ) : '-'}
                      </td>
                    )}
                    {visibleColumns.pendingAmount && (
                      <td className="py-3 px-4 text-right">
                        {sale.pending_amount ? (
                          <span className={`font-semibold ${sale.pending_amount > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                            ₹{sale.pending_amount.toLocaleString()}
                          </span>
                        ) : '-'}
                      </td>
                    )}
                    {visibleColumns.payment && (
                      <td className="py-3 px-4">{sale.payment_method || '-'}</td>
                    )}
                    {visibleColumns.deliveryStatus && (
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-sm ${
                          delivery.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                          delivery.status === 'Scheduled' ? 'bg-blue-100 text-blue-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {delivery.status}
                          {delivery.location && (
                            <span className="ml-1 text-xs">({delivery.location})</span>
                          )}
                        </span>
                      </td>
                    )}
                    {visibleColumns.deliveryPoint && (
                      <td className="py-3 px-4">
                        <div className="text-sm">{sale.delivery_point || '-'}</div>
                      </td>
                    )}
                    {visibleColumns.status && (
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-sm ${
                          sale.status === 'completed' ? 'bg-green-100 text-green-700' :
                          sale.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {sale.status}
                        </span>
                      </td>
                    )}
                    {visibleColumns.date && (
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(sale.order_date).toLocaleDateString()}
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(sale)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(sale.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <SalesModal
          sale={editingSale}
          onClose={handleModalClose}
        />
      )}
    </div>
  );
}
