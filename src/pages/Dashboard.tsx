import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, AlertTriangle, ShoppingCart, TrendingUp } from 'lucide-react';

interface DashboardStats {
  totalMedicines: number;
  lowStockCount: number;
  todaySales: number;
  todayRevenue: number;
}

interface LowStockMedicine {
  id: string;
  name: string;
  quantity: number;
  low_stock_threshold: number;
}

const Dashboard = () => {
  const { profile, role } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalMedicines: 0,
    lowStockCount: 0,
    todaySales: 0,
    todayRevenue: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<LowStockMedicine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch total medicines
        const { count: totalMedicines } = await supabase
          .from('medicines')
          .select('*', { count: 'exact', head: true });

        // Fetch low stock medicines
        const { data: lowStock, count: lowStockCount } = await supabase
          .from('medicines')
          .select('id, name, quantity, low_stock_threshold', { count: 'exact' })
          .filter('quantity', 'lte', supabase.rpc ? 'low_stock_threshold' : 10);

        // For low stock, we need a different approach since we can't compare columns directly
        const { data: allMedicines } = await supabase
          .from('medicines')
          .select('id, name, quantity, low_stock_threshold');

        const lowStockMedicines = allMedicines?.filter(
          (m) => m.quantity <= m.low_stock_threshold
        ) || [];

        // Fetch today's sales
        const today = new Date().toISOString().split('T')[0];
        const { data: todaySalesData, count: todaySales } = await supabase
          .from('sales')
          .select('total_amount', { count: 'exact' })
          .gte('created_at', `${today}T00:00:00`)
          .lte('created_at', `${today}T23:59:59`);

        const todayRevenue = todaySalesData?.reduce(
          (sum, sale) => sum + Number(sale.total_amount),
          0
        ) || 0;

        setStats({
          totalMedicines: totalMedicines || 0,
          lowStockCount: lowStockMedicines.length,
          todaySales: todaySales || 0,
          todayRevenue,
        });

        setLowStockItems(lowStockMedicines.slice(0, 5));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    {
      title: 'Total Medicines',
      value: stats.totalMedicines,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Low Stock Items',
      value: stats.lowStockCount,
      icon: AlertTriangle,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
    {
      title: "Today's Sales",
      value: stats.todaySales,
      icon: ShoppingCart,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: "Today's Revenue",
      value: `₹${stats.todayRevenue.toFixed(2)}`,
      icon: TrendingUp,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Welcome */}
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}!
          </h1>
          <p className="mt-1 text-muted-foreground">
            Here's what's happening at your pharmacy today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="border-border/50">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`rounded-lg p-3 ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="font-display text-2xl font-bold text-foreground">
                    {loading ? '...' : stat.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Low Stock Alert */}
        {lowStockItems.length > 0 && (
          <Card className="border-warning/30 bg-warning/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-warning">
                <AlertTriangle className="h-5 w-5" />
                Low Stock Alert
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {lowStockItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-background p-3"
                  >
                    <span className="font-medium text-foreground">{item.name}</span>
                    <span className="text-sm text-destructive">
                      {item.quantity} left (min: {item.low_stock_threshold})
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="font-display">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <a
                href="/pos"
                className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-secondary"
              >
                <ShoppingCart className="h-5 w-5 text-primary" />
                <span className="font-medium">New Sale</span>
              </a>
              {role === 'admin' && (
                <a
                  href="/inventory"
                  className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-secondary"
                >
                  <Package className="h-5 w-5 text-primary" />
                  <span className="font-medium">Add Medicine</span>
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;