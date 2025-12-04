import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Suppliers from './pages/Suppliers';
import Upload from './pages/Upload';
import Analytics from './pages/Analytics';
import LowStock from './pages/LowStock';
import DataManagement from './pages/DataManagement';
import Procurement from './pages/Procurement';
import SalesUpdate from './pages/SalesUpdate';
import InventoryUpdate from './pages/InventoryUpdate';
import ProductUpload from './pages/ProductUpload';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/low-stock" element={<LowStock />} />
        <Route path="/data-management" element={<DataManagement />} />
        <Route path="/procurement" element={<Procurement />} />
        <Route path="/sales-update" element={<SalesUpdate />} />
        <Route path="/inventory-update" element={<InventoryUpdate />} />
        <Route path="/product-upload" element={<ProductUpload />} />
      </Routes>
    </Layout>
  );
}

export default App;

