import React, { useEffect, useSyncExternalStore } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { DeliveryForm, LowPriceForm, SaleWizard } from './components/forms';
import { AuthProvider, useAuth } from './lib/auth';
import { getVersion, subscribe } from './lib/store';
import { UIProvider, useUI } from './components/ui';
import { ActionsProvider } from './components/actions';
import Shell from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Branches from './pages/Branches';
import Sales from './pages/Sales';
import LowPrice from './pages/LowPrice';
import Deliveries from './pages/Deliveries';
import { MyDeliveries, DeliveryHistory } from './pages/MyDeliveries';
import Approvals from './pages/Approvals';
import Products from './pages/Products';
import StockPage from './pages/Stock';
import PriceList from './pages/PriceList';
import Customers from './pages/Customers';
import Payments from './pages/Payments';
import Staff from './pages/Staff';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Activity from './pages/Activity';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

function Guard({ page, children }: { page: string; children: React.ReactNode }) {
  const { can } = useAuth(); const ui = useUI(); const ok = can(page);
  useEffect(() => { if (!ok) ui.toast('You do not have access to that page.', 'error'); }, [ok]);
  return ok ? <>{children}</> : <Navigate to="/dashboard" replace />;
}
const G = (page: string, el: React.ReactNode) => <Route path={'/' + page} element={<Guard page={page}>{el}</Guard>} />;

function SaleFormRoute() { const nav = useNavigate(); const { id } = useParams(); const { state } = useLocation() as any; return <SaleWizard key={id || 'new'} editId={id} presetLP={state?.preset} onClose={() => nav('/sales')} />; }
function LPFormRoute() { const nav = useNavigate(); return <LowPriceForm onClose={() => nav('/lowprice')} />; }
function DLFormRoute() { const nav = useNavigate(); const sale = new URLSearchParams(useLocation().search).get('sale') || undefined; return <DeliveryForm saleId={sale} onClose={() => nav('/deliveries')} />; }

function Routed() {
  const { user } = useAuth();
  useSyncExternalStore(subscribe, getVersion); // any stored change refreshes the screen
  if (!user) return <Login />;
  return (
    <Shell>
      <Routes>
        <Route path="/sales/new" element={<Guard page="sales"><SaleFormRoute /></Guard>} />
        <Route path="/sales/:id/edit" element={<Guard page="sales"><SaleFormRoute /></Guard>} />
        <Route path="/lowprice/new" element={<Guard page="lowprice"><LPFormRoute /></Guard>} />
        <Route path="/deliveries/new" element={<Guard page="deliveries"><DLFormRoute /></Guard>} />
        {G('dashboard', <Dashboard />)}{G('branches', <Branches />)}{G('sales', <Sales />)}{G('lowprice', <LowPrice />)}{G('deliveries', <Deliveries />)}
        {G('mydeliveries', <MyDeliveries />)}{G('history', <DeliveryHistory />)}{G('approvals', <Approvals />)}{G('products', <Products />)}{G('stock', <StockPage />)}
        {G('pricelist', <PriceList />)}{G('customers', <Customers />)}{G('payments', <Payments />)}{G('staff', <Staff />)}{G('reports', <Reports />)}
        {G('notifications', <Notifications />)}{G('activity', <Activity />)}{G('settings', <Settings />)}{G('profile', <Profile />)}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Shell>
  );
}
export default function App() {
  return <HashRouter><UIProvider><AuthProvider><ActionsProvider><Routed /></ActionsProvider></AuthProvider></UIProvider></HashRouter>;
}
