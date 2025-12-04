import { useState } from 'react';
import { Trash2, AlertTriangle, Calendar, Filter } from 'lucide-react';
import axios from 'axios';

export default function DataManagement() {
  const [loading, setLoading] = useState(false);
  const [deleteType, setDeleteType] = useState('single');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [status, setStatus] = useState('');
  const [saleId, setSaleId] = useState('');

  const handleDeleteAll = async (type) => {
    if (!confirm(`Are you sure you want to delete ALL ${type}? This cannot be undone!`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.delete(`/api/delete/${type}/all`);
      alert(`Success! Deleted ${response.data.deletedCount} records.`);
      window.location.reload();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteByDateRange = async () => {
    if (!dateRange.startDate || !dateRange.endDate) {
      alert('Please select both start and end dates');
      return;
    }

    if (!confirm(`Delete all sales between ${dateRange.startDate} and ${dateRange.endDate}?`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.delete('/api/delete/sales/range', {
        data: dateRange
      });
      alert(`Success! Deleted ${response.data.deletedCount} records.`);
      setDateRange({ startDate: '', endDate: '' });
      window.location.reload();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteByStatus = async () => {
    if (!status) {
      alert('Please select a status');
      return;
    }

    if (!confirm(`Delete all sales with status "${status}"?`)) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.delete(`/api/delete/sales/status/${status}`);
      alert(`Success! Deleted ${response.data.deletedCount} records.`);
      setStatus('');
      window.location.reload();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSingle = async () => {
    if (!saleId) {
      alert('Please enter a sale ID');
      return;
    }

    if (!confirm(`Delete sale with ID ${saleId}?`)) {
      return;
    }

    setLoading(true);
    try {
      await axios.delete(`/api/delete/sales/${saleId}`);
      alert('Sale deleted successfully!');
      setSaleId('');
      window.location.reload();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllData = async () => {
    if (!confirm('⚠️ WARNING: This will delete ALL data (Sales, Inventory, Suppliers). This cannot be undone! Are you absolutely sure?')) {
      return;
    }

    if (!confirm('This is your last chance. Delete everything?')) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.delete('/api/delete/all');
      alert(`Success! Deleted:\n- Sales: ${response.data.deletedCounts.sales}\n- Inventory: ${response.data.deletedCounts.inventory}\n- Suppliers: ${response.data.deletedCounts.suppliers}`);
      window.location.reload();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Data Management</h1>
        <p className="text-gray-600 mt-2">Delete and manage your data</p>
      </div>

      {/* Delete Type Selection */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Delete Options</h2>
        <div className="grid grid-cols-4 gap-4 mb-6">
          <button
            onClick={() => setDeleteType('single')}
            className={`p-4 rounded-lg border-2 ${deleteType === 'single' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
          >
            Single Record
          </button>
          <button
            onClick={() => setDeleteType('range')}
            className={`p-4 rounded-lg border-2 ${deleteType === 'range' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
          >
            Date Range
          </button>
          <button
            onClick={() => setDeleteType('status')}
            className={`p-4 rounded-lg border-2 ${deleteType === 'status' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
          >
            By Status
          </button>
          <button
            onClick={() => setDeleteType('all')}
            className={`p-4 rounded-lg border-2 ${deleteType === 'all' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
          >
            Delete All
          </button>
        </div>

        {/* Single Record Delete */}
        {deleteType === 'single' && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="label">Sale ID</label>
              <input
                type="text"
                value={saleId}
                onChange={(e) => setSaleId(e.target.value)}
                placeholder="Enter sale ID"
                className="input"
              />
            </div>
            <button
              onClick={handleDeleteSingle}
              disabled={loading}
              className="btn btn-danger flex items-center gap-2"
            >
              <Trash2 size={20} />
              Delete Sale
            </button>
          </div>
        )}

        {/* Date Range Delete */}
        {deleteType === 'range' && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Start Date</label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">End Date</label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                  className="input"
                />
              </div>
            </div>
            <button
              onClick={handleDeleteByDateRange}
              disabled={loading}
              className="btn btn-danger flex items-center gap-2"
            >
              <Calendar size={20} />
              Delete by Date Range
            </button>
          </div>
        )}

        {/* Status Delete */}
        {deleteType === 'status' && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="label">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="input"
              >
                <option value="">Select Status</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <button
              onClick={handleDeleteByStatus}
              disabled={loading}
              className="btn btn-danger flex items-center gap-2"
            >
              <Filter size={20} />
              Delete by Status
            </button>
          </div>
        )}

        {/* Delete All */}
        {deleteType === 'all' && (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-600 mb-2">
                <AlertTriangle size={20} />
                <span className="font-semibold">Warning: Destructive Actions</span>
              </div>
              <p className="text-sm text-red-700">These actions cannot be undone. Please be careful.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => handleDeleteAll('sales')}
                disabled={loading}
                className="btn btn-danger flex items-center justify-center gap-2"
              >
                <Trash2 size={20} />
                Delete All Sales
              </button>
              <button
                onClick={() => handleDeleteAll('inventory')}
                disabled={loading}
                className="btn btn-danger flex items-center justify-center gap-2"
              >
                <Trash2 size={20} />
                Delete All Inventory
              </button>
              <button
                onClick={() => handleDeleteAll('suppliers')}
                disabled={loading}
                className="btn btn-danger flex items-center justify-center gap-2"
              >
                <Trash2 size={20} />
                Delete All Suppliers
              </button>
            </div>

            <button
              onClick={handleDeleteAllData}
              disabled={loading}
              className="btn btn-danger w-full flex items-center justify-center gap-2 text-lg py-4"
            >
              <AlertTriangle size={24} />
              Delete ALL Data (Complete Reset)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

