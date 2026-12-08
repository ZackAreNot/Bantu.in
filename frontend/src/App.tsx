import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { DemoRoleProvider } from "./lib/role-context";
import { DashboardPage } from "./pages/DashboardPage";
import { LandingPage } from "./pages/LandingPage";
import { MasterPage } from "./pages/MasterPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrderFormPage } from "./pages/OrderFormPage";
import { OrdersPage } from "./pages/OrdersPage";

export function App() {
  return (
    <BrowserRouter>
      <DemoRoleProvider>
        <Routes>
          {/* Public marketplace gateway (top header, no sidebar) */}
          <Route path="/" element={<LandingPage />} />

          {/* Operational workspace (neutral sidebar + topbar + Demo Role Switcher) */}
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/new" element={<OrderFormPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/master" element={<MasterPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </DemoRoleProvider>
    </BrowserRouter>
  );
}

export default App;
