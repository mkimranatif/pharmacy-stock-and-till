import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Package, AlertTriangle, ShoppingCart, TrendingUp, XCircle, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, subDays } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface DashboardStats {
  stockMedicines: number;
  totalSales: number;
  stockOutCount: number;
  expiredCount: number;
}

interface TodayStats {
  todayInvoices: number;
  soldAmount: number;
  receivedAmount: number;
  todayPurchases: number;
  purchaseAmount: number;
  paidAmount: number;
}

interface ChartData {
  date: string;
  sales: number;
  purchases: number;
}

const Dashboard = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    stockMedicines: 0,
    totalSales: 0,
    stockOutCount: 0,
    expiredCount: 0,
  });
  const [todayStats, setTodayStats] = useState<TodayStats>({
    todayInvoices: 0,
    soldAmount: 0,
    receivedAmount: 0,
    todayPurchases: 0,
    purchaseAmount: 0,
    paidAmount: 0,
  });
  const [stockOutItems, setStockOutItems] = useState<string[]>([]);
  const [recentStockIn, setRecentStockIn] = useState<string[]>([]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];

        // Fetch medicines for stock stats
        const { data: medicines } = await supabase.from('medicines').select('*');
        
        const stockMedicines = medicines?.filter((m) => m.quantity > 0).length || 0;
        const stockOutCount = medicines?.filter((m) => m.quantity === 0).length || 0;
        const expiredCount = medicines?.filter((m) => new Date(m.expiry_date) < new Date()).length || 0;
        const stockOutItems = medicines?.filter((m) => m.quantity === 0).map((m) => m.name).slice(0, 5) || [];
        
        // Recent stock (medicines with quantity > 0)
        const recentStock = medicines?.filter((m) => m.quantity > 0).slice(0, 5).map((m) => m.name) || [];

        // Today's sales
        const { data: todaySales } = await supabase
          .from('sales')
          .select('total_amount')
          .gte('created_at', `${today}T00:00:00`)
          .lte('created_at', `${today}T23:59:59`);

        const todayInvoices = todaySales?.length || 0;
        const soldAmount = todaySales?.reduce((sum, s) => sum + Number(s.total_amount), 0) || 0;

        // Total sales (all time)
        const { data: allSales } = await supabase.from('sales').select('total_amount');
        const totalSales = allSales?.reduce((sum, s) => sum + Number(s.total_amount), 0) || 0;

        // Today's purchases
        const { data: todayPurchases } = await supabase
          .from('purchases')
          .select('total_amount, paid_amount')
          .gte('purchase_date', `${today}T00:00:00`)
          .lte('purchase_date', `${today}T23:59:59`);

        const todayPurchaseCount = todayPurchases?.length || 0;
        const purchaseAmount = todayPurchases?.reduce((sum, p) => sum + Number(p.total_amount), 0) || 0;
        const paidAmount = todayPurchases?.reduce((sum, p) => sum + Number(p.paid_amount), 0) || 0;

        // Chart data - last 7 days
        const chartData: ChartData[] = [];
        for (let i = 6; i >= 0; i--) {
          const date = subDays(new Date(), i);
          const dateStr = format(date, 'yyyy-MM-dd');
          
          const { data: daySales } = await supabase
            .from('sales')
            .select('total_amount')
            .gte('created_at', `${dateStr}T00:00:00`)
            .lte('created_at', `${dateStr}T23:59:59`);

          const { data: dayPurchases } = await supabase
            .from('purchases')
            .select('total_amount')
            .gte('purchase_date', `${dateStr}T00:00:00`)
            .lte('purchase_date', `${dateStr}T23:59:59`);

          chartData.push({
            date: format(date, 'MMM dd'),
            sales: daySales?.reduce((sum, s) => sum + Number(s.total_amount), 0) || 0,
            purchases: dayPurchases?.reduce((sum, p) => sum + Number(p.total_amount), 0) || 0,
          });
        }

        setStats({ stockMedicines, totalSales, stockOutCount, expiredCount });
        setTodayStats({
          todayInvoices,
          soldAmount,
          receivedAmount: soldAmount,
          todayPurchases: todayPurchaseCount,
          purchaseAmount,
          paidAmount,
        });
        setStockOutItems(stockOutItems);
        setRecentStockIn(recentStock);
        setChartData(chartData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const kpiCards = [
    { title: 'Stock Medicine', value: stats.stockMedicines, icon: Package, color: 'bg-accent text-accent-foreground' },
    { title: 'Total Sales', value: `₹${stats.totalSales.toFixed(2)}`, icon: TrendingUp, color: 'bg-accent text-accent-foreground' },
    { title: 'Stock Out', value: stats.stockOutCount, icon: XCircle, color: 'bg-accent text-accent-foreground' },
    { title: 'Expired Medicines', value: stats.expiredCount, icon: AlertTriangle, color: 'bg-accent text-accent-foreground' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}!
            </h1>
            <p className="mt-1 text-muted-foreground">
              Here's what's happening at your pharmacy today.
            </p>
          </div>
          <Button 
            size="lg"
            onClick={() => navigate('/pos')}
            className="gap-2"
          >
            <ShoppingCart className="h-5 w-5" />
            Point of Sale
          </Button>
        </div>

        {/* KPI Cards - Orange themed */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <Card key={card.title} className="border-accent/30 bg-accent/10">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`rounded-lg p-3 ${card.color}`}>
                  <card.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                  <p className="font-display text-2xl font-bold text-foreground">
                    {loading ? '...' : card.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Daily Tracking Tables */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Today's Sell */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShoppingCart className="h-5 w-5 text-primary" />
                Today's Sell
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Today Invoice</span>
                <span className="font-medium">{todayStats.todayInvoices}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Sold Amount</span>
                <span className="font-medium">₹{todayStats.soldAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Received Amount</span>
                <span className="font-medium text-success">₹{todayStats.receivedAmount.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Today's Purchase */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Package className="h-5 w-5 text-primary" />
                Today's Purchase
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Today Purchase</span>
                <span className="font-medium">{todayStats.todayPurchases}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Purchase Amount</span>
                <span className="font-medium">₹{todayStats.purchaseAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid Amount</span>
                <span className="font-medium text-destructive">₹{todayStats.paidAmount.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Stock Out / Recent Stock In */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <XCircle className="h-5 w-5 text-destructive" />
                Stock Out
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stockOutItems.length === 0 ? (
                <p className="text-center text-success py-4">All Medicines Are In Stock</p>
              ) : (
                <ul className="space-y-2">
                  {stockOutItems.map((item, i) => (
                    <li key={i} className="text-sm text-muted-foreground border-b pb-2 last:border-0">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Purchases & Sales (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="sales" stroke="hsl(168, 76%, 36%)" strokeWidth={2} name="Sales" />
                  <Line type="monotone" dataKey="purchases" stroke="hsl(38, 92%, 50%)" strokeWidth={2} name="Purchases" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
