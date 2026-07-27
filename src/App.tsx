import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import POS from "./pages/POS";
import Sales from "./pages/Sales";
import Users from "./pages/Users";
import Customers from "./pages/Customers";
import Manufacturers from "./pages/Manufacturers";
import Vendors from "./pages/Vendors";
import Purchases from "./pages/Purchases";
import Medicines from "./pages/Medicines";
import MedicineStock from "./pages/MedicineStock";
import Systems from "./pages/Systems";
import CustomerReturns from "./pages/CustomerReturns";
import PurchaseReturns from "./pages/PurchaseReturns";
import Expenses from "./pages/Expenses";
import OnlineOrders from "./pages/OnlineOrders";
import DrugInteractions from "./pages/DrugInteractions";
import NarcoticsLog from "./pages/NarcoticsLog";
import LoyaltyProgram from "./pages/LoyaltyProgram";
import RefillReminders from "./pages/RefillReminders";
import Analytics from "./pages/Analytics";
import ProfitLoss from "./pages/ProfitLoss";
import StaffManagement from "./pages/StaffManagement";
import SMSSettings from "./pages/SMSSettings";
import WhatsAppSettings from "./pages/WhatsAppSettings";
import CashDrawer from "./pages/CashDrawer";
import CustomerDues from "./pages/CustomerDues";
import InventoryForecast from "./pages/InventoryForecast";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute requiredRole="admin"><Inventory /></ProtectedRoute>} />
            <Route path="/pos" element={<ProtectedRoute><POS /></ProtectedRoute>} />
            <Route path="/sales" element={<ProtectedRoute><Sales /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute requiredRole="admin"><Users /></ProtectedRoute>} />
            <Route path="/customers" element={<ProtectedRoute><Customers /></ProtectedRoute>} />
            <Route path="/manufacturers" element={<ProtectedRoute><Manufacturers /></ProtectedRoute>} />
            <Route path="/vendors" element={<ProtectedRoute><Vendors /></ProtectedRoute>} />
            <Route path="/purchases" element={<ProtectedRoute><Purchases /></ProtectedRoute>} />
            <Route path="/medicines" element={<ProtectedRoute><Medicines /></ProtectedRoute>} />
            <Route path="/medicine-stock" element={<ProtectedRoute><MedicineStock /></ProtectedRoute>} />
            <Route path="/systems" element={<ProtectedRoute><Systems /></ProtectedRoute>} />
            <Route path="/customer-returns" element={<ProtectedRoute><CustomerReturns /></ProtectedRoute>} />
            <Route path="/purchase-returns" element={<ProtectedRoute><PurchaseReturns /></ProtectedRoute>} />
            <Route path="/expenses" element={<ProtectedRoute requiredRole="admin"><Expenses /></ProtectedRoute>} />
            <Route path="/online-orders" element={<ProtectedRoute><OnlineOrders /></ProtectedRoute>} />
            <Route path="/drug-interactions" element={<ProtectedRoute><DrugInteractions /></ProtectedRoute>} />
            <Route path="/narcotics-log" element={<ProtectedRoute><NarcoticsLog /></ProtectedRoute>} />
            <Route path="/loyalty" element={<ProtectedRoute><LoyaltyProgram /></ProtectedRoute>} />
            <Route path="/refill-reminders" element={<ProtectedRoute><RefillReminders /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute requiredRole="admin"><Analytics /></ProtectedRoute>} />
            <Route path="/profit-loss" element={<ProtectedRoute requiredRole="admin"><ProfitLoss /></ProtectedRoute>} />
            <Route path="/staff" element={<ProtectedRoute requiredRole="admin"><StaffManagement /></ProtectedRoute>} />
            <Route path="/sms-settings" element={<ProtectedRoute requiredRole="admin"><SMSSettings /></ProtectedRoute>} />
            <Route path="/whatsapp-settings" element={<ProtectedRoute requiredRole="admin"><WhatsAppSettings /></ProtectedRoute>} />
            <Route path="/cash-drawer" element={<ProtectedRoute requiredRole="admin"><CashDrawer /></ProtectedRoute>} />
            <Route path="/customer-dues" element={<ProtectedRoute><CustomerDues /></ProtectedRoute>} />
            <Route path="/inventory-forecast" element={<ProtectedRoute requiredRole="admin"><InventoryForecast /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
