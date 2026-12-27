import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './admin/layout/AdminLayout';
import { AiAssistantPage } from './admin/pages/AiAssistantPage';
import { BiAnalyticsPage } from './admin/pages/BiAnalyticsPage';
import { CustomersModulePage } from './admin/pages/CustomersModulePage';
import { DashboardOverview } from './admin/pages/DashboardOverview';
import { InventoryModulePage } from './admin/pages/InventoryModulePage';
import { MarketingModulePage } from './admin/pages/MarketingModulePage';
import { OperationsAndSystemPage } from './admin/pages/OperationsAndSystemPage';
import { ProcurementPage } from './admin/pages/ProcurementPage';
import { KitchenPage } from './pages/KitchenPage';
import { QrStandeesPage } from './pages/QrStandeesPage';
import { TableDiningPage } from './pages/TableDiningPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Existing Preserved QR Ordering, Kitchen & Standee Routes */}
        <Route path="/" element={<Navigate to="/t/D5" replace />} />
        <Route path="/t/:tableId" element={<TableDiningPage />} />
        <Route path="/kitchen" element={<KitchenPage />} />
        <Route path="/qr" element={<QrStandeesPage />} />

        {/* Owner SaaS Admin Routes */}
        <Route path="/admin" element={<AdminLayout><DashboardOverview /></AdminLayout>} />
        <Route path="/admin/assistant" element={<AdminLayout><AiAssistantPage /></AdminLayout>} />
        <Route path="/admin/live" element={<AdminLayout><OperationsAndSystemPage mode="live" /></AdminLayout>} />
        <Route path="/admin/orders" element={<AdminLayout><OperationsAndSystemPage mode="orders" /></AdminLayout>} />
        <Route path="/admin/tables" element={<AdminLayout><OperationsAndSystemPage mode="tables" /></AdminLayout>} />
        <Route path="/admin/menu" element={<AdminLayout><OperationsAndSystemPage mode="menu" /></AdminLayout>} />

        <Route path="/admin/inventory" element={<AdminLayout><InventoryModulePage mode="inventory" /></AdminLayout>} />
        <Route path="/admin/imports" element={<AdminLayout><InventoryModulePage mode="imports" /></AdminLayout>} />
        <Route path="/admin/expiry" element={<AdminLayout><InventoryModulePage mode="expiry" /></AdminLayout>} />
        <Route path="/admin/suppliers" element={<AdminLayout><ProcurementPage mode="suppliers" /></AdminLayout>} />
        <Route path="/admin/purchases" element={<AdminLayout><ProcurementPage mode="purchases" /></AdminLayout>} />
        <Route path="/admin/wastage" element={<AdminLayout><InventoryModulePage mode="wastage" /></AdminLayout>} />
        <Route path="/admin/forecast" element={<AdminLayout><InventoryModulePage mode="forecast" /></AdminLayout>} />

        <Route path="/admin/analytics" element={<AdminLayout><BiAnalyticsPage mode="analytics" /></AdminLayout>} />
        <Route path="/admin/profitability" element={<AdminLayout><BiAnalyticsPage mode="profitability" /></AdminLayout>} />
        <Route path="/admin/menu-engineering" element={<AdminLayout><BiAnalyticsPage mode="menu-engineering" /></AdminLayout>} />
        <Route path="/admin/aggregators" element={<AdminLayout><BiAnalyticsPage mode="aggregators" /></AdminLayout>} />
        <Route path="/admin/expenses" element={<AdminLayout><BiAnalyticsPage mode="expenses" /></AdminLayout>} />

        <Route path="/admin/customers" element={<AdminLayout><CustomersModulePage mode="customers" /></AdminLayout>} />
        <Route path="/admin/loyalty" element={<AdminLayout><CustomersModulePage mode="loyalty" /></AdminLayout>} />
        <Route path="/admin/segments" element={<AdminLayout><CustomersModulePage mode="segments" /></AdminLayout>} />
        <Route path="/admin/whatsapp" element={<AdminLayout><CustomersModulePage mode="whatsapp" /></AdminLayout>} />
        <Route path="/admin/reviews" element={<AdminLayout><CustomersModulePage mode="reviews" /></AdminLayout>} />

        <Route path="/admin/content" element={<AdminLayout><MarketingModulePage mode="content" /></AdminLayout>} />
        <Route path="/admin/marketing" element={<AdminLayout><MarketingModulePage mode="marketing" /></AdminLayout>} />
        <Route path="/admin/calendar" element={<AdminLayout><MarketingModulePage mode="calendar" /></AdminLayout>} />
        <Route path="/admin/coupons" element={<AdminLayout><MarketingModulePage mode="coupons" /></AdminLayout>} />
        <Route path="/admin/roi" element={<AdminLayout><MarketingModulePage mode="roi" /></AdminLayout>} />

        <Route path="/admin/reports" element={<AdminLayout><OperationsAndSystemPage mode="reports" /></AdminLayout>} />
        <Route path="/admin/staff" element={<AdminLayout><OperationsAndSystemPage mode="staff" /></AdminLayout>} />
        <Route path="/admin/integrations" element={<AdminLayout><OperationsAndSystemPage mode="integrations" /></AdminLayout>} />
        <Route path="/admin/audit" element={<AdminLayout><OperationsAndSystemPage mode="audit" /></AdminLayout>} />
        <Route path="/admin/settings" element={<AdminLayout><OperationsAndSystemPage mode="settings" /></AdminLayout>} />

        <Route path="*" element={<Navigate to="/t/D5" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
