import { useState } from 'react';
import { Send, BarChart3 } from 'lucide-react';
import axios from 'axios';

export default function Analytics() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const exampleQueries = [
    'Show low stock items',
    'What is the total revenue?',
    'Show top selling products',
    'Forecast sales for next month',
    'Find price differences'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await axios.post('/api/analytics/query', { query });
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
        <h1 className="text-3xl font-bold text-gray-900">AI Analytics</h1>
        <p className="text-gray-600 mt-2">Ask questions about your data in natural language</p>
      </div>

      {/* Query Input */}
      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Ask a Question</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., Show low stock items"
                className="input flex-1"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="btn btn-primary flex items-center gap-2"
              >
                {loading ? 'Processing...' : (
                  <>
                    <Send size={20} />
                    Query
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Example Queries */}
          <div>
            <p className="text-sm text-gray-600 mb-2">Example queries:</p>
            <div className="flex flex-wrap gap-2">
              {exampleQueries.map((example, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setQuery(example)}
                  className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* Results */}
      {error && (
        <div className="card border-red-500 bg-red-50">
          <h3 className="font-semibold text-red-600 mb-2">Error</h3>
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {results && (
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="text-primary-600" size={24} />
              <h2 className="text-xl font-semibold">Query Results</h2>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Query:</span> {results.query}</p>
              <p><span className="font-medium">SQL:</span> <code className="bg-gray-100 px-2 py-1 rounded">{results.sql}</code></p>
              <p><span className="font-medium">Results:</span> {results.count} rows</p>
            </div>
          </div>

          {results.results && results.results.length > 0 && (
            <div className="card overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    {Object.keys(results.results[0]).map((key) => (
                      <th key={key} className="text-left py-2 px-4 font-semibold">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.results.map((row, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      {Object.values(row).map((value, cellIndex) => (
                        <td key={cellIndex} className="py-2 px-4">
                          {value !== null && value !== undefined ? String(value) : '-'}
                        </td>
                      ))}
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

