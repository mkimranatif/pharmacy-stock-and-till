import { useEffect, useState } from 'react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Receipt, Eye, Loader2, Download, Printer, Calendar, TrendingUp, DollarSign, ShoppingBag, Percent } from 'lucide-react';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns';
import { exportToCSV, exportSummaryToCSV } from '@/lib/exportUtils';
import ReceiptDialog from '@/components/ReceiptDialog';

interface Sale {
  id: string;
  total_amount: number;
  created_at: string;
  profiles?: { full_name: string } | null;
  subtotal?: number;
  discount_amount?: number;
  discount_type?: string;
}

interface SaleItem {
  id: string;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface SaleWithItems extends Sale {
  items: SaleItem[];
}

const Sales = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Date filters
  const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Receipt dialog
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);

  useEffect(() => {
    fetchSales();
  }, [startDate, endDate]);

  const fetchSales = async () => {
    setLoading(true);
    const start = startOfDay(new Date(startDate));
    const end = endOfDay(new Date(endDate));

    const { data } = await supabase
      .from('sales')
      .select('id, total_amount, created_at, user_id, payment_method, is_credit_sale, subtotal, discount_amount, discount_type')
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString())
      .order('created_at', { ascending: false });

    if (data) {
      // Fetch profiles for all unique user_ids
      const userIds = [...new Set(data.map(s => s.user_id).filter(Boolean))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', userIds);
      
      const profileMap = new Map(profiles?.map(p => [p.user_id, p.full_name]) || []);
      
      setSales(data.map(sale => ({
        ...sale,
        profiles: sale.user_id ? { full_name: profileMap.get(sale.user_id) || 'Unknown' } : null
      })));
    }
    setLoading(false);
  };

  const viewSaleDetails = async (sale: Sale) => {
    setSelectedSale(sale);
    setLoadingItems(true);
    const { data } = await supabase
      .from('sale_items')
      .select('*')
      .eq('sale_id', sale.id);
    if (data) setSaleItems(data);
    setLoadingItems(false);
  };

  const printReceipt = async (sale: Sale) => {
    setLoadingItems(true);
    const { data } = await supabase
      .from('sale_items')
      .select('*')
      .eq('sale_id', sale.id);
    if (data) {
      setSaleItems(data);
      setReceiptSale(sale);
      setShowReceipt(true);
    }
    setLoadingItems(false);
  };

  // Quick date filters
  const setToday = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    setStartDate(today);
    setEndDate(today);
  };

  const setThisWeek = () => {
    setStartDate(format(startOfWeek(new Date()), 'yyyy-MM-dd'));
    setEndDate(format(endOfWeek(new Date()), 'yyyy-MM-dd'));
  };

  const setThisMonth = () => {
    setStartDate(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  };

  // Summary calculations
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalDiscounts = sales.reduce((sum, s) => sum + Number(s.discount_amount || 0), 0);
  const averageOrderValue = sales.length > 0 ? totalRevenue / sales.length : 0;

  // Export functions
  const handleExportDetailed = async () => {
    const salesData: { id: string; date: string; cashier: string; total: number; subtotal?: number; discountAmount?: number; discountType?: string; items: { medicine: string; quantity: number; unit_price: number; subtotal: number }[] }[] = [];

    for (const sale of sales) {
      const { data } = await supabase
        .from('sale_items')
        .select('*')
        .eq('sale_id', sale.id);

      salesData.push({
        id: sale.id,
        date: sale.created_at,
        cashier: sale.profiles?.full_name || 'Unknown',
        total: Number(sale.total_amount),
        subtotal: Number(sale.subtotal || 0),
        discountAmount: Number(sale.discount_amount || 0),
        discountType: sale.discount_type || undefined,
        items: data?.map((item) => ({
          medicine: item.medicine_name,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          subtotal: Number(item.subtotal),
        })) || [],
      });
    }

    exportToCSV(salesData,
      `sales-detailed-${startDate}-to-${endDate}`
    );
  };

  const handleExportSummary = async () => {
    // Fetch all items for product summary
    const productMap: Record<string, { quantity: number; revenue: number }> = {};

    for (const sale of sales) {
      const { data } = await supabase
        .from('sale_items')
        .select('*')
        .eq('sale_id', sale.id);

      data?.forEach((item) => {
        if (!productMap[item.medicine_name]) {
          productMap[item.medicine_name] = { quantity: 0, revenue: 0 };
        }
        productMap[item.medicine_name].quantity += item.quantity;
        productMap[item.medicine_name].revenue += Number(item.subtotal);
      });
    }

    const topProducts = Object.entries(productMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    exportSummaryToCSV(
      {
        totalSales: sales.length,
        totalRevenue,
        totalDiscounts,
        averageOrderValue,
        topProducts,
      },
      `${format(new Date(startDate), 'MMM d, yyyy')} - ${format(new Date(endDate), 'MMM d, yyyy')}`,
      `sales-summary-${startDate}-to-${endDate}`
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Sales Report
            </h1>
            <p className="mt-1 text-muted-foreground">
              View and analyze sales data
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportSummary}>
              <Download className="mr-2 h-4 w-4" />
              Summary
            </Button>
            <Button onClick={handleExportDetailed}>
              <Download className="mr-2 h-4 w-4" />
              Detailed Export
            </Button>
          </div>
        </div>

        {/* Date Filters */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4" />
              Date Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2">
                <Label>From</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-[160px]"
                />
              </div>
              <div className="space-y-2">
                <Label>To</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-[160px]"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={setToday}>Today</Button>
                <Button variant="outline" size="sm" onClick={setThisWeek}>This Week</Button>
                <Button variant="outline" size="sm" onClick={setThisMonth}>This Month</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-primary/10 p-3">
                  <ShoppingBag className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Sales</p>
                  <p className="text-2xl font-bold text-foreground">{sales.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-success/10 p-3">
                  <DollarSign className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold text-foreground">₹{totalRevenue.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-warning/10 p-3">
                  <Percent className="h-6 w-6 text-warning" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Discounts</p>
                  <p className="text-2xl font-bold text-foreground">₹{totalDiscounts.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-info/10 p-3">
                  <TrendingUp className="h-6 w-6 text-info" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Order Value</p>
                  <p className="text-2xl font-bold text-foreground">₹{averageOrderValue.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sales Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : sales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Receipt className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-lg font-medium text-foreground">No sales found</p>
                <p className="text-muted-foreground">
                  Try adjusting your date range
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Receipt #</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Cashier</TableHead>
                      <TableHead className="text-right">Discount</TableHead>
                      <TableHead className="text-right">Amount (₹)</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.map((sale) => (
                      <TableRow key={sale.id}>
                        <TableCell className="font-mono text-sm">
                          {sale.id.slice(0, 8).toUpperCase()}
                        </TableCell>
                        <TableCell>
                          {new Date(sale.created_at).toLocaleString()}
                        </TableCell>
                        <TableCell>{sale.profiles?.full_name || 'Unknown'}</TableCell>
                        <TableCell className="text-right">
                          {sale.discount_amount && Number(sale.discount_amount) > 0 ? (
                            <span className="text-green-600">
                              -₹{Number(sale.discount_amount).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ₹{Number(sale.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => viewSaleDetails(sale)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => printReceipt(sale)}
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sale Details Dialog */}
        <Dialog open={!!selectedSale} onOpenChange={() => setSelectedSale(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Sale Details</DialogTitle>
            </DialogHeader>
            {loadingItems ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  {selectedSale && new Date(selectedSale.created_at).toLocaleString()}
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {saleItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.medicine_name}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          ₹{Number(item.unit_price).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          ₹{Number(item.subtotal).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex items-center justify-between border-t pt-4">
                  <div className="space-y-1">
                    {selectedSale?.discount_amount && Number(selectedSale.discount_amount) > 0 && (
                      <>
                        <div className="flex justify-between text-sm">
                          <span>Subtotal</span>
                          <span>₹{Number(selectedSale.subtotal || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Discount</span>
                          <span>-₹{Number(selectedSale.discount_amount).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-sm text-muted-foreground mr-2">Total</span>
                    <span className="text-lg font-bold text-primary">
                      ₹{selectedSale ? Number(selectedSale.total_amount).toFixed(2) : '0.00'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Receipt Dialog */}
        {receiptSale && (
          <ReceiptDialog
            open={showReceipt}
            onOpenChange={setShowReceipt}
            saleId={receiptSale.id}
            items={saleItems.map((item) => ({
              name: item.medicine_name,
              quantity: item.quantity,
              unit_price: Number(item.unit_price),
              subtotal: Number(item.subtotal),
            }))}
            total={Number(receiptSale.total_amount)}
            date={new Date(receiptSale.created_at)}
            cashier={receiptSale.profiles?.full_name}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default Sales;
