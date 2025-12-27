import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DollarSign, TrendingUp, TrendingDown, Percent } from 'lucide-react';

interface Sale {
  id: string;
  total_amount: number;
  created_at: string;
}

interface Purchase {
  id: string;
  total_amount: number;
  purchase_date: string;
}

interface Expense {
  id: string;
  amount: number;
  category: string;
  expense_date: string;
}

interface CustomerReturn {
  id: string;
  total_refund: number;
  return_date: string;
}

const ProfitLoss = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchData();
  }, [startDate, endDate]);

  const fetchData = async () => {
    setLoading(true);
    const [salesRes, purchasesRes, expensesRes, returnsRes] = await Promise.all([
      supabase.from('sales').select('id, total_amount, created_at').gte('created_at', startDate).lte('created_at', `${endDate}T23:59:59`),
      supabase.from('purchases').select('id, total_amount, purchase_date').gte('purchase_date', startDate).lte('purchase_date', `${endDate}T23:59:59`),
      supabase.from('expenses').select('id, amount, category, expense_date').gte('expense_date', startDate).lte('expense_date', endDate),
      supabase.from('customer_returns').select('id, total_refund, return_date').gte('return_date', startDate).lte('return_date', `${endDate}T23:59:59`),
    ]);

    if (salesRes.data) setSales(salesRes.data);
    if (purchasesRes.data) setPurchases(purchasesRes.data);
    if (expensesRes.data) setExpenses(expensesRes.data);
    if (returnsRes.data) setReturns(returnsRes.data);
    setLoading(false);
  };

  // Calculate totals
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalCOGS = purchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
  const totalRefunds = returns.reduce((sum, r) => sum + Number(r.total_refund), 0);
  const netRevenue = totalRevenue - totalRefunds;
  const grossProfit = netRevenue - totalCOGS;
  const grossMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

  // Operating expenses by category
  const expensesByCategory = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
    return acc;
  }, {} as Record<string, number>);

  const totalOperatingExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const netProfit = grossProfit - totalOperatingExpenses;
  const netMargin = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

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
          <h1 className="text-3xl font-bold tracking-tight">Profit & Loss Report</h1>
          <p className="text-muted-foreground">Financial summary for the selected period</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="space-y-1">
            <Label>Start Date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-44" />
          </div>
          <div className="space-y-1">
            <Label>End Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-44" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Net Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${netRevenue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">After refunds</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Gross Profit</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${grossProfit.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Margin: {grossMargin.toFixed(1)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Operating Expenses</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalOperatingExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">{Object.keys(expensesByCategory).length} categories</p>
            </CardContent>
          </Card>
          <Card className={netProfit >= 0 ? 'border-green-500/50' : 'border-red-500/50'}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
              <Percent className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${netProfit.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">Margin: {netMargin.toFixed(1)}%</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Income Statement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Revenue Section */}
            <div className="space-y-2">
              <div className="flex justify-between text-lg font-semibold">
                <span>Revenue</span>
                <span></span>
              </div>
              <div className="flex justify-between pl-4">
                <span>Gross Sales</span>
                <span>${totalRevenue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pl-4 text-red-600">
                <span>Less: Returns & Refunds</span>
                <span>-${totalRefunds.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pl-4 font-medium border-t pt-2">
                <span>Net Revenue</span>
                <span>${netRevenue.toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            {/* Cost of Goods Sold */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Cost of Goods Sold (COGS)</span>
                <span className="text-red-600">-${totalCOGS.toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            {/* Gross Profit */}
            <div className="flex justify-between text-lg font-bold bg-muted p-3 rounded-lg">
              <span>Gross Profit</span>
              <span className={grossProfit >= 0 ? 'text-green-600' : 'text-red-600'}>${grossProfit.toFixed(2)}</span>
            </div>

            <Separator />

            {/* Operating Expenses */}
            <div className="space-y-2">
              <div className="flex justify-between text-lg font-semibold">
                <span>Operating Expenses</span>
                <span></span>
              </div>
              {Object.entries(expensesByCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => (
                  <div key={category} className="flex justify-between pl-4">
                    <span>{category}</span>
                    <span className="text-red-600">-${amount.toFixed(2)}</span>
                  </div>
                ))}
              {Object.keys(expensesByCategory).length === 0 && (
                <div className="pl-4 text-muted-foreground">No operating expenses recorded</div>
              )}
              <div className="flex justify-between pl-4 font-medium border-t pt-2">
                <span>Total Operating Expenses</span>
                <span className="text-red-600">-${totalOperatingExpenses.toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            {/* Net Profit */}
            <div className={`flex justify-between text-xl font-bold p-4 rounded-lg ${netProfit >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
              <span>Net Profit / (Loss)</span>
              <span className={netProfit >= 0 ? 'text-green-600' : 'text-red-600'}>${netProfit.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ProfitLoss;
