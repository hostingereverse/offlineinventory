import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Upload, 
  BarChart3,
  AlertTriangle,
  Trash2,
  TrendingUp,
  RefreshCw,
  PackageCheck,
  UploadCloud
} from 'lucide-react';

export default function Layout({ children }) {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/inventory', icon: Package, label: 'Inventory' },
    { path: '/product-upload', icon: UploadCloud, label: 'Product Upload' },
    { path: '/inventory-update', icon: PackageCheck, label: 'Update Inventory' },
    { path: '/sales', icon: ShoppingCart, label: 'Sales' },
    { path: '/sales-update', icon: RefreshCw, label: 'Update Sales' },
    { path: '/suppliers', icon: Users, label: 'Suppliers' },
    { path: '/upload', icon: Upload, label: 'Upload' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/procurement', icon: TrendingUp, label: 'Procurement' },
    { path: '/low-stock', icon: AlertTriangle, label: 'Low Stock' },
    { path: '/data-management', icon: Trash2, label: 'Data Management' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white shadow-lg z-10">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-primary-600">Inventory Pro</h1>
          <p className="text-sm text-gray-500 mt-1">Local Management System</p>
        </div>
        
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {children}
      </main>
    </div>
  );
}

