import { useEffect, useState } from 'react';
import { Plus, Search, Edit, Trash2, Package, CheckCircle } from 'lucide-react';
import axios from 'axios';
import InventoryModal from '../components/InventoryModal';

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, [searchTerm, selectedCategory]);

  const fetchItems = async () => {
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (selectedCategory) params.category = selectedCategory;
      
      const response = await axios.get('/api/inventory', { params });
      setItems(response.data);
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get('/api/inventory/meta/categories');
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    try {
      await axios.delete(`/api/inventory/${id}`);
      fetchItems();
    } catch (error) {
      alert('Error deleting item: ' + error.message);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingItem(null);
    fetchItems();
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-600 mt-2">Manage your product inventory</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          Add Item
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input w-48"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 font-semibold">Product</th>
              <th className="text-left py-3 px-4 font-semibold">SKU</th>
              <th className="text-left py-3 px-4 font-semibold">Category</th>
              <th className="text-left py-3 px-4 font-semibold">Supplier</th>
              <th className="text-right py-3 px-4 font-semibold">Stock</th>
              <th className="text-right py-3 px-4 font-semibold">Purchase Rate</th>
              <th className="text-right py-3 px-4 font-semibold">Selling Price</th>
              <th className="text-left py-3 px-4 font-semibold">Updated</th>
              <th className="text-center py-3 px-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="9" className="text-center py-12 text-gray-500">
                  <Package size={48} className="mx-auto mb-4 opacity-50" />
                  <p>No inventory items found</p>
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className={`border-b hover:bg-gray-50 ${item.approval_status === 'pending' ? 'bg-yellow-50' : ''}`}>
                  <td className="py-3 px-4">
                    <div className="font-medium flex items-center gap-2">
                      {item.product_name}
                      {item.approval_status === 'pending' && (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs font-semibold">
                          Pending Approval
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <div className="text-sm text-gray-500">{item.description}</div>
                    )}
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
                      item.stock_quantity <= item.min_stock_level ? 'text-red-600' : 'text-gray-900'
                    }`}>
                      {item.stock_quantity} {item.unit}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-gray-600">
                    ₹{item.purchase_rate?.toLocaleString() || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold">
                    ₹{item.selling_price?.toLocaleString() || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {item.updated_at ? new Date(item.updated_at).toLocaleDateString() : '-'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      {item.approval_status === 'pending' && (
                        <button
                          onClick={async () => {
                            try {
                              await axios.post(`/api/products/approve/${item.id}`);
                              fetchItems();
                            } catch (err) {
                              alert('Error approving product: ' + err.message);
                            }
                          }}
                          className="p-2 text-green-600 hover:bg-green-50 rounded"
                          title="Approve"
                        >
                          <CheckCircle size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <InventoryModal
          item={editingItem}
          onClose={handleModalClose}
        />
      )}
    </div>
  );
}

