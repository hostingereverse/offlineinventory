import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Package, Check, X } from 'lucide-react';
import axios from 'axios';

export default function ProductUpload() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const exampleText = `Drones 

1. Neo 2 Motion Combo - 04

2. Neo 2 Combo(Drone Only )- 01

3. Mini 5 Pro with RC N3 Combo - 01

4. Neo 2 Combo - 08

5. Avata 2 Combo - 01

6. Mini 3 Combo - 01

 Handheld/ Mic / Camera 

1. Mobile 7P - 04

2. Mobile 7 - 06

3. Mic Mini - 20

4. Mic 2 -01

5. Mic 3 - 25

6. Pocket 3 Combo - 01

7. Insta 360 X 5 - 02

8. Mic Mici Transmitter - 01`;

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setText(event.target.result);
        setFile(selectedFile);
        setResults(null);
        setError(null);
      };
      reader.readAsText(selectedFile);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setText(event.target.result);
        setFile(droppedFile);
        setResults(null);
        setError(null);
      };
      reader.readAsText(droppedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      alert('Please enter product list text or upload a file');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await axios.post('/api/products/upload/text', { text });
      setResults(response.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!file) {
      alert('Please select a file');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/api/products/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResults(response.data);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (productId) => {
    try {
      await axios.post(`/api/products/approve/${productId}`);
      // Refresh results
      if (text.trim()) {
        handleSubmit({ preventDefault: () => {} });
      }
    } catch (err) {
      alert('Error approving product: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReject = async (productId) => {
    if (!confirm('Are you sure you want to reject and delete this product?')) return;
    
    try {
      await axios.delete(`/api/products/reject/${productId}`);
      // Refresh results
      if (text.trim()) {
        handleSubmit({ preventDefault: () => {} });
      }
    } catch (err) {
      alert('Error rejecting product: ' + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Product Upload</h1>
        <p className="text-gray-600 mt-2">Add new products to inventory (requires approval)</p>
      </div>

      {/* Info Card */}
      <div className="card bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-blue-600 mt-1" size={20} />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">Important</h3>
            <p className="text-sm text-blue-800">
              Products uploaded here will be added with <strong>pending approval</strong> status.
              They will appear highlighted in the Inventory page until approved.
            </p>
          </div>
        </div>
      </div>

      {/* File Upload */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Upload File</h2>
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors"
        >
          <Upload className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-600 mb-2">
            Drag and drop a text file here, or click to select
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt"
            onChange={handleFileSelect}
            className="hidden"
            id="file-input"
          />
          <label
            htmlFor="file-input"
            className="btn btn-primary inline-block cursor-pointer"
          >
            Select File
          </label>
          {file && (
            <div className="mt-4 flex items-center justify-center gap-2 text-primary-600">
              <FileText size={20} />
              <span className="font-medium">{file.name}</span>
            </div>
          )}
        </div>

        {file && (
          <button
            onClick={handleFileUpload}
            disabled={loading}
            className="btn btn-primary w-full mt-4 flex items-center justify-center gap-2"
          >
            {loading ? 'Processing...' : (
              <>
                <Upload size={20} />
                Upload Products
              </>
            )}
          </button>
        )}
      </div>

      {/* Text Input */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Or Paste Text</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Product List Text</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste product list text here..."
              className="input font-mono text-sm"
              rows="15"
            />
            <p className="text-sm text-gray-500 mt-2">
              Format: Category name, then numbered list with "Product Name - Quantity"
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setText(exampleText)}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Load example format
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="btn btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? 'Processing...' : (
              <>
                <Package size={20} />
                Upload Products
              </>
            )}
          </button>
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
          <div className={`card border-${results.summary.errors > 0 ? 'yellow' : 'green'}-500 bg-${results.summary.errors > 0 ? 'yellow' : 'green'}-50`}>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className={`text-${results.summary.errors > 0 ? 'yellow' : 'green'}-600`} size={20} />
              <h3 className="font-semibold">{results.message}</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Total Products</p>
                <p className="text-2xl font-bold">{results.summary.total}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Added (Pending)</p>
                <p className="text-2xl font-bold text-blue-600">{results.summary.added}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Already Exists</p>
                <p className="text-2xl font-bold text-green-600">{results.summary.matched}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Errors</p>
                <p className="text-2xl font-bold text-red-600">{results.summary.errors}</p>
              </div>
            </div>
          </div>

          {/* Detailed Results */}
          {results.details && results.details.length > 0 && (
            <div className="card overflow-x-auto">
              <h3 className="font-semibold mb-4">Product Details</h3>
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4 font-semibold">Product Name</th>
                    <th className="text-left py-2 px-4 font-semibold">Status</th>
                    <th className="text-left py-2 px-4 font-semibold">Matched With</th>
                    <th className="text-center py-2 px-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {results.details.map((detail, index) => (
                    <tr key={index} className={`border-b ${detail.status === 'added_pending' ? 'bg-yellow-50' : ''}`}>
                      <td className="py-2 px-4 font-medium">{detail.product_name}</td>
                      <td className="py-2 px-4">
                        <span className={`px-2 py-1 rounded text-sm ${
                          detail.status === 'added_pending' ? 'bg-yellow-100 text-yellow-700' :
                          detail.status === 'matched' ? 'bg-green-100 text-green-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {detail.status === 'added_pending' ? 'Pending Approval' :
                           detail.status === 'matched' ? 'Already Exists' :
                           'Error'}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-sm text-gray-600">
                        {detail.matched_with || '-'}
                      </td>
                      <td className="py-2 px-4">
                        {detail.status === 'added_pending' && detail.id && (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleApprove(detail.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="Approve"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              onClick={() => handleReject(detail.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="Reject"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        )}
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

