import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { TrendingUp, TrendingDown, AlertTriangle, RefreshCw, Package, Calendar, BarChart3 } from 'lucide-react';
import { format, addDays, differenceInDays } from 'date-fns';

interface ForecastData {
  id: string;
  medicine_id: string;
  medicine_name: string;
  current_quantity: number;
  avg_daily_sales: number;
  predicted_stockout_date: string | null;
  recommended_reorder_qty: number | null;
  seasonal_factor: number;
  days_until_stockout: number | null;
  velocity: 'fast' | 'medium' | 'slow';
}

const InventoryForecast = () => {
  const [forecasts, setForecasts] = useState<ForecastData[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    generateForecasts();
  }, []);

  const generateForecasts = async () => {
    setGenerating(true);
    
    try {
      // Get all medicines
      const { data: medicines } = await supabase
        .from('medicines')
        .select('id, name, quantity, low_stock_threshold');

      if (!medicines) {
        setLoading(false);
        return;
      }

      // Get last 30 days of sales
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: salesData } = await supabase
        .from('sale_items')
        .select('medicine_id, quantity, sale_id, sales!inner(created_at)')
        .gte('sales.created_at', thirtyDaysAgo.toISOString());

      // Calculate daily sales per medicine
      const salesByMedicine: Record<string, number[]> = {};
      
      salesData?.forEach((item: any) => {
        if (!salesByMedicine[item.medicine_id]) {
          salesByMedicine[item.medicine_id] = [];
        }
        salesByMedicine[item.medicine_id].push(item.quantity);
      });

      // Generate forecasts
      const forecastResults: ForecastData[] = medicines.map((med) => {
        const sales = salesByMedicine[med.id] || [];
        const totalSold = sales.reduce((sum, qty) => sum + qty, 0);
        const avgDailySales = totalSold / 30;
        
        // Determine velocity
        let velocity: 'fast' | 'medium' | 'slow';
        if (avgDailySales > 5) velocity = 'fast';
        else if (avgDailySales > 1) velocity = 'medium';
        else velocity = 'slow';

        // Predict stockout
        let daysUntilStockout: number | null = null;
        let predictedStockoutDate: string | null = null;
        
        if (avgDailySales > 0) {
          daysUntilStockout = Math.floor(med.quantity / avgDailySales);
          predictedStockoutDate = format(addDays(new Date(), daysUntilStockout), 'yyyy-MM-dd');
        }

        // Calculate recommended reorder quantity (30 days supply + buffer)
        const recommendedReorder = avgDailySales > 0 
          ? Math.ceil(avgDailySales * 45) // 45 days supply
          : med.low_stock_threshold * 3;

        // Simple seasonal factor (can be enhanced with historical data)
        const month = new Date().getMonth();
        let seasonalFactor = 1.0;
        if (month >= 5 && month <= 8) seasonalFactor = 1.2; // Summer months
        if (month >= 11 || month <= 1) seasonalFactor = 1.3; // Winter/flu season

        return {
          id: med.id,
          medicine_id: med.id,
          medicine_name: med.name,
          current_quantity: med.quantity,
          avg_daily_sales: Math.round(avgDailySales * 100) / 100,
          predicted_stockout_date: predictedStockoutDate,
          recommended_reorder_qty: recommendedReorder,
          seasonal_factor: seasonalFactor,
          days_until_stockout: daysUntilStockout,
          velocity,
        };
      });

      // Sort by urgency (days until stockout)
      forecastResults.sort((a, b) => {
        if (a.days_until_stockout === null) return 1;
        if (b.days_until_stockout === null) return -1;
        return a.days_until_stockout - b.days_until_stockout;
      });

      setForecasts(forecastResults);
    } catch (error) {
      toast.error('Failed to generate forecasts');
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  const urgentItems = forecasts.filter(f => f.days_until_stockout !== null && f.days_until_stockout <= 7);
  const warningItems = forecasts.filter(f => f.days_until_stockout !== null && f.days_until_stockout > 7 && f.days_until_stockout <= 30);
  const fastMoving = forecasts.filter(f => f.velocity === 'fast');
  const slowMoving = forecasts.filter(f => f.velocity === 'slow' && f.current_quantity > 0);

  const getStockoutBadge = (days: number | null) => {
    if (days === null) return <Badge variant="secondary">No Sales</Badge>;
    if (days <= 7) return <Badge variant="destructive">Critical ({days}d)</Badge>;
    if (days <= 30) return <Badge className="bg-warning text-warning-foreground">Warning ({days}d)</Badge>;
    return <Badge variant="secondary">{days}d</Badge>;
  };

  const getVelocityBadge = (velocity: string) => {
    switch (velocity) {
      case 'fast':
        return <Badge className="bg-success text-success-foreground"><TrendingUp className="h-3 w-3 mr-1" />Fast</Badge>;
      case 'medium':
        return <Badge variant="secondary">Medium</Badge>;
      case 'slow':
        return <Badge className="bg-primary text-primary-foreground"><TrendingDown className="h-3 w-3 mr-1" />Slow</Badge>;
      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Inventory Forecast
            </h1>
            <p className="mt-1 text-muted-foreground">
              Predictive analytics based on sales trends
            </p>
          </div>
          <Button onClick={generateForecasts} disabled={generating}>
            <RefreshCw className={`mr-2 h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
            Refresh Forecast
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                Critical Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{urgentItems.length}</div>
              <p className="text-xs text-muted-foreground">Items running out in 7 days</p>
            </CardContent>
          </Card>

          <Card className="border-warning/50 bg-warning/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-warning" />
                Needs Attention
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{warningItems.length}</div>
              <p className="text-xs text-muted-foreground">Items running out in 30 days</p>
            </CardContent>
          </Card>

          <Card className="border-success/50 bg-success/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-success" />
                Fast Moving
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{fastMoving.length}</div>
              <p className="text-xs text-muted-foreground">High demand items</p>
            </CardContent>
          </Card>

          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-primary" />
                Slow Moving
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{slowMoving.length}</div>
              <p className="text-xs text-muted-foreground">Consider promotions</p>
            </CardContent>
          </Card>
        </div>

        {/* Forecast Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Stock Forecast
            </CardTitle>
            <CardDescription>
              Predicted stockout dates and reorder recommendations
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                      <TableHead className="text-right">Avg Daily Sales</TableHead>
                      <TableHead>Velocity</TableHead>
                      <TableHead>Stockout In</TableHead>
                      <TableHead className="text-right">Reorder Qty</TableHead>
                      <TableHead className="text-right">Season Factor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecasts.slice(0, 50).map((forecast) => (
                      <TableRow key={forecast.id}>
                        <TableCell className="font-medium">{forecast.medicine_name}</TableCell>
                        <TableCell className="text-right">{forecast.current_quantity}</TableCell>
                        <TableCell className="text-right">{forecast.avg_daily_sales}</TableCell>
                        <TableCell>{getVelocityBadge(forecast.velocity)}</TableCell>
                        <TableCell>{getStockoutBadge(forecast.days_until_stockout)}</TableCell>
                        <TableCell className="text-right">
                          {forecast.recommended_reorder_qty || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {forecast.seasonal_factor > 1 ? (
                            <span className="text-warning">×{forecast.seasonal_factor}</span>
                          ) : (
                            <span className="text-muted-foreground">Normal</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default InventoryForecast;
