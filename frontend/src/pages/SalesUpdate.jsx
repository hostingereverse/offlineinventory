import { useState } from 'react';
import { Upload, Send, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function SalesUpdate() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const exampleMessages = [
    `Update: 43036
Shipped - CX location- Mini 4 pro combo plus`,
    `Update E1000
Order cancelled - amount refunded`,
    `Offline order : E1168
Name: subhram patel
Contact: 8144420013
Email: subhram336@gmail.com
Billing address: new elegance mens pg, 4th cross road
Product: Neo 2 fly more combo 
Price: 63500
Delivered at HSR`
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      alert('Please enter an update message');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await axios.post('/api/sales/update', { message });
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpdate = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      alert('Please enter update messages');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await axios.post('/api/sales/update/bulk', { text: message });
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Sales Update</h1>
        <p className="text-gray-600 mt-2">Update existing sales records using order ID</p>
      </div>

      {/* Info Card */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-blue-600 mt-1" size={20} />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">Supported Update Formats</h3>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li><strong>Full Order:</strong> Complete order details with all fields</li>
              <li><strong>Shipping Update:</strong> "Update: 43036, Shipped - CX location- Product name"</li>
              <li><strong>Cancellation:</strong> "Update E1000, Order cancelled - amount refunded"</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Update Form */}
      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Update Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste update message here..."
              className="input"
              rows="8"
            />
            <p className="text-sm text-gray-500 mt-2">
              You can paste single or multiple update messages. Separate multiple updates with blank lines.
            </p>
          </div>

          {/* Example Messages */}
          <div>
            <p className="text-sm text-gray-600 mb-2">Example formats:</p>
            <div className="space-y-2">
              {exampleMessages.map((example, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setMessage(example)}
                  className="block w-full text-left px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded border border-gray-300"
                >
                  <pre className="whitespace-pre-wrap text-xs">{example}</pre>
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || !message.trim()}
              className="btn btn-primary flex items-center gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <Send size={20} />
                  Update Sales
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleBulkUpdate}
              disabled={loading || !message.trim()}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Upload size={20} />
              Bulk Update
            </button>
          </div>
        </form>
      </div>

      {/* Error Display */}
      {error && (
        <div className="card border-red-500 bg-red-50">
          <div className="flex items-center gap-2 text-red-600">
            <XCircle size={20} />
            <h3 className="font-semibold">Error</h3>
          </div>
          <p className="text-red-600 mt-2">{error}</p>
        </div>
      )}

      {/* Results Display */}
      {results && (
        <div className="space-y-4">
          <div className="card border-green-500 bg-green-50">
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <CheckCircle size={20} />
              <h3 className="font-semibold">{results.message}</h3>
            </div>
            {results.summary && (
              <div className="grid grid-cols-4 gap-4 mt-4">
                <div>
                  <p className="text-sm text-gray-600">Total</p>
                  <p className="text-2xl font-bold">{results.summary.total}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Updated</p>
                  <p className="text-2xl font-bold text-green-600">{results.summary.updated}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Not Found</p>
                  <p className="text-2xl font-bold text-yellow-600">{results.summary.not_found || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Errors</p>
                  <p className="text-2xl font-bold text-red-600">{results.summary.errors || 0}</p>
                </div>
              </div>
            )}
          </div>

          {/* Detailed Results */}
          {results.results && results.results.length > 0 && (
            <div className="card overflow-x-auto">
              <h3 className="font-semibold mb-4">Update Details</h3>
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4 font-semibold">Order ID</th>
                    <th className="text-left py-2 px-4 font-semibold">Status</th>
                    <th className="text-left py-2 px-4 font-semibold">Message</th>
                    <th className="text-left py-2 px-4 font-semibold">Changes</th>
                  </tr>
                </thead>
                <tbody>
                  {results.results.map((result, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-4 font-medium">{result.order_id}</td>
                      <td className="py-2 px-4">
                        <span className={`px-2 py-1 rounded text-sm ${
                          result.status === 'updated' ? 'bg-green-100 text-green-700' :
                          result.status === 'not_found' ? 'bg-yellow-100 text-yellow-700' :
                          result.status === 'error' ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {result.status}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-sm">{result.message}</td>
                      <td className="py-2 px-4 text-sm">
                        {result.changes && result.changes.length > 0 ? (
                          <ul className="list-disc list-inside">
                            {result.changes.map((change, i) => (
                              <li key={i}>{change.replace(' = ?', '')}</li>
                            ))}
                          </ul>
                        ) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

