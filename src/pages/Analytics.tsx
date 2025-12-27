import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Package, AlertCircle, Factory } from 'lucide-react';

interface Medicine {
  id: string;
  name: string;
  quantity: number;
  selling_price: number;
  purchase_price: number;
  manufacturer_id: string | null;
}

interface SaleItem {
  medicine_id: string;
  quantity: number;
  subtotal: number;
  medicine_name: string;
}

interface Manufacturer {
  id: string;
  name: string;
}

interface MovingGoods {
  medicine_id: string;
  medicine_name: string;
  total_sold: number;
  total_revenue: number;
  stock_remaining: number;
  velocity: 'fast' | 'slow' | 'dead';
}

interface ProfitByManufacturer {
  manufacturer_id: string;
  manufacturer_name: string;
  total_revenue: number;
  total_cost: number;
  profit: number;
  margin: number;
  units_sold: number;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088FE', '#00C49F'];

const Analytics = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [medicinesRes, saleItemsRes, manufacturersRes] = await Promise.all([
      supabase.from('medicines').select('id, name, quantity, selling_price, purchase_price, manufacturer_id'),
      supabase.from('sale_items').select('medicine_id, quantity, subtotal, medicine_name'),
      supabase.from('manufacturers').select('id, name'),
    ]);

    if (medicinesRes.data) setMedicines(medicinesRes.data);
    if (saleItemsRes.data) setSaleItems(saleItemsRes.data);
    if (manufacturersRes.data) setManufacturers(manufacturersRes.data);
    setLoading(false);
  };

  // Calculate moving goods data
  const calculateMovingGoods = (): MovingGoods[] => {
    const salesByMedicine = saleItems.reduce((acc, item) => {
      if (!acc[item.medicine_id]) {
        acc[item.medicine_id] = { totalSold: 0, totalRevenue: 0, name: item.medicine_name };
      }
      acc[item.medicine_id].totalSold += item.quantity;
      acc[item.medicine_id].totalRevenue += Number(item.subtotal);
      return acc;
    }, {} as Record<string, { totalSold: number; totalRevenue: number; name: string }>);

    return medicines.map((med) => {
      const sales = salesByMedicine[med.id] || { totalSold: 0, totalRevenue: 0, name: med.name };
      let velocity: 'fast' | 'slow' | 'dead' = 'dead';
      if (sales.totalSold > 50) velocity = 'fast';
      else if (sales.totalSold > 10) velocity = 'slow';

      return {
        medicine_id: med.id,
        medicine_name: sales.name || med.name,
        total_sold: sales.totalSold,
        total_revenue: sales.totalRevenue,
        stock_remaining: med.quantity,
        velocity,
      };
    }).sort((a, b) => b.total_sold - a.total_sold);
  };

  // Calculate profit by manufacturer
  const calculateProfitByManufacturer = (): ProfitByManufacturer[] => {
    const salesByMedicine = saleItems.reduce((acc, item) => {
      if (!acc[item.medicine_id]) {
        acc[item.medicine_id] = { totalSold: 0, totalRevenue: 0 };
      }
      acc[item.medicine_id].totalSold += item.quantity;
      acc[item.medicine_id].totalRevenue += Number(item.subtotal);
      return acc;
    }, {} as Record<string, { totalSold: number; totalRevenue: number }>);

    const profitByMfg = manufacturers.map((mfg) => {
      const mfgMedicines = medicines.filter((m) => m.manufacturer_id === mfg.id);
      let totalRevenue = 0;
      let totalCost = 0;
      let unitsSold = 0;

      mfgMedicines.forEach((med) => {
        const sales = salesByMedicine[med.id];
        if (sales) {
          totalRevenue += sales.totalRevenue;
          totalCost += sales.totalSold * Number(med.purchase_price);
          unitsSold += sales.totalSold;
        }
      });

      const profit = totalRevenue - totalCost;
      const margin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

      return {
        manufacturer_id: mfg.id,
        manufacturer_name: mfg.name,
        total_revenue: totalRevenue,
        total_cost: totalCost,
        profit,
        margin,
        units_sold: unitsSold,
      };
    }).filter((m) => m.units_sold > 0).sort((a, b) => b.profit - a.profit);

    return profitByMfg;
  };

  const movingGoods = calculateMovingGoods();
  const profitByManufacturer = calculateProfitByManufacturer();

  const fastMoving = movingGoods.filter((m) => m.velocity === 'fast').slice(0, 10);
  const slowMoving = movingGoods.filter((m) => m.velocity === 'slow' || m.velocity === 'dead').slice(0, 10);
  const deadStock = movingGoods.filter((m) => m.velocity === 'dead' && m.stock_remaining > 0);

  const totalDeadStockValue = deadStock.reduce((sum, item) => {
    const med = medicines.find((m) => m.id === item.medicine_id);
    return sum + (med ? med.purchase_price * item.stock_remaining : 0);
  }, 0);

  const getVelocityBadge = (velocity: string) => {
    switch (velocity) {
      case 'fast':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Fast Moving</Badge>;
      case 'slow':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Slow Moving</Badge>;
      case 'dead':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Dead Stock</Badge>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">Loading...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Advanced Analytics</h1>
          <p className="text-muted-foreground">Stock movement analysis and profitability reports</p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fast Moving Items</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{fastMoving.length}</div>
              <p className="text-xs text-muted-foreground">High demand products</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Slow Moving Items</CardTitle>
              <TrendingDown className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{slowMoving.length}</div>
              <p className="text-xs text-muted-foreground">Low demand products</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dead Stock Items</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deadStock.length}</div>
              <p className="text-xs text-muted-foreground">No sales recorded</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dead Stock Value</CardTitle>
              <DollarSign className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalDeadStockValue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Capital tied up</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="moving" className="space-y-4">
          <TabsList>
            <TabsTrigger value="moving">Stock Movement</TabsTrigger>
            <TabsTrigger value="profit">Profit by Manufacturer</TabsTrigger>
          </TabsList>

          <TabsContent value="moving" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    Fast Moving Items
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medicine</TableHead>
                        <TableHead>Units Sold</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Stock</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fastMoving.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                            No fast moving items
                          </TableCell>
                        </TableRow>
                      ) : (
                        fastMoving.map((item) => (
                          <TableRow key={item.medicine_id}>
                            <TableCell className="font-medium">{item.medicine_name}</TableCell>
                            <TableCell>{item.total_sold}</TableCell>
                            <TableCell>${item.total_revenue.toFixed(2)}</TableCell>
                            <TableCell>{item.stock_remaining}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-yellow-500" />
                    Slow/Dead Stock
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medicine</TableHead>
                        <TableHead>Units Sold</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slowMoving.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                            No slow moving items
                          </TableCell>
                        </TableRow>
                      ) : (
                        slowMoving.map((item) => (
                          <TableRow key={item.medicine_id}>
                            <TableCell className="font-medium">{item.medicine_name}</TableCell>
                            <TableCell>{item.total_sold}</TableCell>
                            <TableCell>{item.stock_remaining}</TableCell>
                            <TableCell>{getVelocityBadge(item.velocity)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            {fastMoving.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Sales by Product</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={fastMoving.slice(0, 8)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="medicine_name" angle={-45} textAnchor="end" height={80} fontSize={12} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="total_sold" fill="hsl(var(--primary))" name="Units Sold" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="profit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Factory className="h-5 w-5" />
                  Profit by Manufacturer/Brand
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead>Units Sold</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Profit</TableHead>
                      <TableHead>Margin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profitByManufacturer.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No sales data available
                        </TableCell>
                      </TableRow>
                    ) : (
                      profitByManufacturer.map((mfg) => (
                        <TableRow key={mfg.manufacturer_id}>
                          <TableCell className="font-medium">{mfg.manufacturer_name}</TableCell>
                          <TableCell>{mfg.units_sold}</TableCell>
                          <TableCell>${mfg.total_revenue.toFixed(2)}</TableCell>
                          <TableCell>${mfg.total_cost.toFixed(2)}</TableCell>
                          <TableCell className={mfg.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ${mfg.profit.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={mfg.margin >= 20 ? 'default' : 'secondary'}>{mfg.margin.toFixed(1)}%</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {profitByManufacturer.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Profit Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={profitByManufacturer.slice(0, 6).map((m) => ({ name: m.manufacturer_name, value: Math.max(0, m.profit) }))}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {profitByManufacturer.slice(0, 6).map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Revenue vs Cost</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={profitByManufacturer.slice(0, 6)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="manufacturer_name" angle={-45} textAnchor="end" height={80} fontSize={12} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="total_revenue" fill="hsl(var(--primary))" name="Revenue" />
                        <Bar dataKey="total_cost" fill="hsl(var(--muted-foreground))" name="Cost" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Analytics;
