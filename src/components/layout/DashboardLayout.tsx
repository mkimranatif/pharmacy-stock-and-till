import { ReactNode, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Receipt,
  Users,
  LogOut,
  Menu,
  Pill,
  UserCircle,
  Factory,
  Truck,
  Settings,
  ShoppingBag,
  Boxes,
  Bell,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Globe,
  DollarSign,
  Shield,
  Lock,
  Gift,
  TrendingUp,
  FileText,
  MessageSquare,
  CalendarDays,
  Barcode,
  Printer,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Notification {
  id: string;
  type: 'low_stock' | 'expired' | 'expiring_soon';
  message: string;
  medicineName: string;
}

interface PharmacySettings {
  name: string;
  logo: string | null;
}

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const { role, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [pharmacySettings, setPharmacySettings] = useState<PharmacySettings>({ name: 'A - Pharma', logo: null });
  const navRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLAnchorElement>(null);

  // Scroll to active nav item when route changes
  useEffect(() => {
    if (activeItemRef.current && navRef.current) {
      const navRect = navRef.current.getBoundingClientRect();
      const itemRect = activeItemRef.current.getBoundingClientRect();
      
      // Only scroll if item is not visible
      if (itemRect.top < navRect.top || itemRect.bottom > navRect.bottom) {
        activeItemRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }, [location.pathname]);

  useEffect(() => {
    const fetchPharmacySettings = async () => {
      const { data } = await supabase
        .from('system_settings')
        .select('key, value')
        .in('key', ['pharmacy_name', 'pharmacy_logo']);
      
      if (data) {
        const settings: PharmacySettings = { name: 'A - Pharma', logo: null };
        data.forEach((s) => {
          if (s.key === 'pharmacy_name' && s.value) {
            settings.name = typeof s.value === 'string' ? s.value : String(s.value);
          }
          if (s.key === 'pharmacy_logo' && s.value) {
            settings.logo = typeof s.value === 'string' ? s.value : null;
          }
        });
        setPharmacySettings(settings);
      }
    };

    fetchPharmacySettings();
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      const { data: medicines } = await supabase.from('medicines').select('id, name, quantity, low_stock_threshold, expiry_date');
      
      if (medicines) {
        const notifs: Notification[] = [];
        const today = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(today.getDate() + 30);

        medicines.forEach((med) => {
          // Low stock alerts
          if (med.quantity <= med.low_stock_threshold && med.quantity > 0) {
            notifs.push({
              id: `low_${med.id}`,
              type: 'low_stock',
              message: `Low stock: ${med.quantity} units remaining`,
              medicineName: med.name,
            });
          }
          // Stock out alerts
          if (med.quantity === 0) {
            notifs.push({
              id: `out_${med.id}`,
              type: 'low_stock',
              message: 'Out of stock',
              medicineName: med.name,
            });
          }
          // Expired alerts
          const expiryDate = new Date(med.expiry_date);
          if (expiryDate < today) {
            notifs.push({
              id: `expired_${med.id}`,
              type: 'expired',
              message: 'Expired',
              medicineName: med.name,
            });
          } else if (expiryDate <= thirtyDaysFromNow) {
            notifs.push({
              id: `expiring_${med.id}`,
              type: 'expiring_soon',
              message: `Expires on ${expiryDate.toLocaleDateString()}`,
              medicineName: med.name,
            });
          }
        });

        setNotifications(notifs);
      }
    };

    fetchNotifications();
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Point of Sale', href: '/pos', icon: ShoppingCart },
    { name: 'Sales', href: '/sales', icon: Receipt },
    { name: 'Customer Dues', href: '/customer-dues', icon: DollarSign },
    { name: 'Online Orders', href: '/online-orders', icon: Globe },
    { name: 'Customers', href: '/customers', icon: UserCircle },
    { name: 'Loyalty Program', href: '/loyalty', icon: Gift },
    { name: 'Medicine Stock', href: '/medicine-stock', icon: Boxes },
    { name: 'Medicines', href: '/medicines', icon: Pill },
    { name: 'Drug Interactions', href: '/drug-interactions', icon: Shield },
    { name: 'Narcotics Log', href: '/narcotics-log', icon: Lock },
    { name: 'Purchases', href: '/purchases', icon: ShoppingBag },
    { name: 'Purchase Returns', href: '/purchase-returns', icon: RotateCcw },
    { name: 'Customer Returns', href: '/customer-returns', icon: RotateCcw },
    { name: 'Refill Reminders', href: '/refill-reminders', icon: Bell },
    ...(role === 'admin'
      ? [
          { name: 'Cash Drawer', href: '/cash-drawer', icon: Printer },
          { name: 'Expenses', href: '/expenses', icon: DollarSign },
          { name: 'Profit & Loss', href: '/profit-loss', icon: FileText },
          { name: 'Analytics', href: '/analytics', icon: TrendingUp },
          { name: 'Inventory Forecast', href: '/inventory-forecast', icon: Barcode },
          { name: 'Inventory', href: '/inventory', icon: Package },
          { name: 'Manufacturers', href: '/manufacturers', icon: Factory },
          { name: 'Vendors', href: '/vendors', icon: Truck },
          { name: 'Users', href: '/users', icon: Users },
          { name: 'Staff Management', href: '/staff', icon: CalendarDays },
          { name: 'Settings', href: '/systems', icon: Settings },
        ]
      : []),
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 transform bg-sidebar transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
            <Avatar className="h-10 w-10">
              {pharmacySettings.logo ? (
                <AvatarImage src={pharmacySettings.logo} alt="Pharmacy Logo" />
              ) : (
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">
                  <Pill className="h-5 w-5" />
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <h1 className="font-display text-lg font-bold text-sidebar-foreground">
                {pharmacySettings.name}
              </h1>
              <p className="text-xs text-sidebar-foreground/60">Management System</p>
            </div>
          </div>

          <nav ref={navRef} className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  ref={isActive ? activeItemRef : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-sidebar-border p-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-accent">
                <span className="text-sm font-medium text-sidebar-accent-foreground">
                  {profile?.full_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-sidebar-foreground">
                  {profile?.full_name || 'User'}
                </p>
                <p className="truncate text-xs capitalize text-sidebar-foreground/60">
                  {role || 'Loading...'}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              onClick={handleSignOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center gap-4 border-b border-border bg-card px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex-1" />
          
          {/* Settings Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/systems')}
            className="text-muted-foreground hover:text-foreground"
          >
            <Settings className="h-5 w-5" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
                  >
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  No notifications
                </div>
              ) : (
                notifications.slice(0, 10).map((notif) => (
                  <DropdownMenuItem key={notif.id} className="flex items-start gap-3 p-3">
                    {notif.type === 'expired' ? (
                      <XCircle className="h-5 w-5 text-destructive mt-0.5" />
                    ) : notif.type === 'expiring_soon' ? (
                      <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                    ) : (
                      <Package className="h-5 w-5 text-accent mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{notif.medicineName}</p>
                      <p className="text-sm text-muted-foreground">{notif.message}</p>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
              {notifications.length > 10 && (
                <div className="p-2 text-center text-sm text-muted-foreground border-t">
                  +{notifications.length - 10} more notifications
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
