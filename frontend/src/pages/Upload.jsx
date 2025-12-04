import { useState, useRef } from 'react';
import { Upload as UploadIcon, FileText, Download, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [uploadType, setUploadType] = useState('auto');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      alert('Please select a file');
      return;
    }

    setUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', uploadType);

      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResult(response.data);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setResult({
        error: error.response?.data?.error || error.message,
        recordsProcessed: 0,
        recordsFailed: 0
      });
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = async (type, format = 'csv') => {
    try {
      const response = await axios.get(`/api/templates/${type}?format=${format}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}_template.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert('Error downloading template: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Upload Data</h1>
        <p className="text-gray-600 mt-2">Upload CSV, Excel, or TXT files to import data</p>
      </div>

      {/* Templates */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Download Templates</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {['sales', 'inventory', 'suppliers'].map((type) => (
            <div key={type} className="border rounded-lg p-4">
              <h3 className="font-medium mb-2 capitalize">{type}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadTemplate(type, 'csv')}
                  className="btn btn-secondary text-sm flex items-center gap-2"
                >
                  <Download size={16} />
                  CSV
                </button>
                <button
                  onClick={() => downloadTemplate(type, 'xlsx')}
                  className="btn btn-secondary text-sm flex items-center gap-2"
                >
                  <Download size={16} />
                  Excel
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload Area */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Upload File</h2>

        <div className="mb-4">
          <label className="label">Data Type</label>
          <select
            value={uploadType}
            onChange={(e) => setUploadType(e.target.value)}
            className="input"
          >
            <option value="auto">Auto-detect</option>
            <option value="sales">Sales</option>
            <option value="inventory">Inventory</option>
            <option value="suppliers">Suppliers</option>
          </select>
        </div>

        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-primary-500 transition-colors"
        >
          <UploadIcon className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-600 mb-2">
            Drag and drop a file here, or click to select
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Supports: CSV, Excel (.xlsx), and TXT files
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.txt"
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
            onClick={handleUpload}
            disabled={uploading}
            className="btn btn-primary w-full mt-4 flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>Uploading...</>
            ) : (
              <>
                <UploadIcon size={20} />
                Upload File
              </>
            )}
          </button>
        )}
      </div>

      {/* Results */}
      {result && (
        <div className={`card ${result.error ? 'border-red-500' : 'border-green-500'}`}>
          <div className="flex items-start gap-3">
            <AlertCircle
              className={result.error ? 'text-red-500' : 'text-green-500'}
              size={24}
            />
            <div className="flex-1">
              {result.error ? (
                <div>
                  <h3 className="font-semibold text-red-600 mb-2">Upload Failed</h3>
                  <p className="text-red-600">{result.error}</p>
                </div>
              ) : (
                <div>
                  <h3 className="font-semibold text-green-600 mb-2">Upload Successful!</h3>
                  <div className="space-y-1 text-sm">
                    <p>Records Processed: <span className="font-semibold">{result.recordsProcessed}</span></p>
                    <p>Records Failed: <span className="font-semibold">{result.recordsFailed}</span></p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

