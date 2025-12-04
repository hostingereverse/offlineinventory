import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Package, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import axios from 'axios';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/analytics/dashboard');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!stats) {
    return <div className="text-center py-12 text-red-600">Error loading dashboard</div>;
  }

  const statCards = [
    {
      title: 'Total Items',
      value: stats.inventory?.total_items || 0,
      icon: Package,
      color: 'bg-blue-500',
      link: '/inventory'
    },
    {
      title: 'Total Revenue (30d)',
      value: `₹${(stats.sales?.total_revenue || 0).toLocaleString()}`,
      icon: TrendingUp,
      color: 'bg-green-500',
      link: '/sales'
    },
    {
      title: 'Suppliers',
      value: stats.suppliers?.total || 0,
      icon: Users,
      color: 'bg-purple-500',
      link: '/suppliers'
    },
    {
      title: 'Low Stock Items',
      value: stats.inventory?.low_stock_items || 0,
      icon: AlertTriangle,
      color: 'bg-red-500',
      link: '/low-stock'
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your inventory and sales</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Link
              key={index}
              to={stat.link}
              className="card hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Recent Sales</h2>
            <Link to="/sales" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recentSales?.length > 0 ? (
              stats.recentSales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{sale.order_id}</p>
                    <p className="text-sm text-gray-600">{sale.product_name || 'N/A'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₹{sale.total_amount?.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{new Date(sale.order_date).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">No recent sales</p>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Low Stock Alerts</h2>
            <Link to="/low-stock" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="space-y-3">
            {stats.lowStock?.length > 0 ? (
              stats.lowStock.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                  <div>
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-sm text-gray-600">{item.supplier_name || 'No supplier'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-600">
                      {item.stock_quantity} / {item.min_stock_level}
                    </p>
                    <p className="text-xs text-gray-500">Stock</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">All items in stock</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

