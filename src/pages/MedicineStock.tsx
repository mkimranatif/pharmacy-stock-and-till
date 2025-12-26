import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Package, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';

interface Medicine {
  id: string;
  name: string;
  quantity: number;
  low_stock_threshold: number;
  expiry_date: string;
}

const MedicineStock = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchMedicines = async () => {
    const { data, error } = await supabase
      .from('medicines')
      .select('id, name, quantity, low_stock_threshold, expiry_date')
      .order('name', { ascending: true });

    if (error) {
      toast.error('Failed to fetch stock data');
    } else {
      setMedicines(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const filteredMedicines = medicines.filter((m) =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const inStock = medicines.filter((m) => m.quantity > m.low_stock_threshold).length;
  const lowStock = medicines.filter(
    (m) => m.quantity > 0 && m.quantity <= m.low_stock_threshold
  ).length;
  const outOfStock = medicines.filter((m) => m.quantity === 0).length;
  const expired = medicines.filter((m) => new Date(m.expiry_date) < new Date()).length;

  const getStockPercentage = (qty: number, threshold: number) => {
    const maxStock = threshold * 5; // Assume max stock is 5x threshold
    return Math.min((qty / maxStock) * 100, 100);
  };

  const getStockColor = (qty: number, threshold: number) => {
    if (qty === 0) return 'bg-destructive';
    if (qty <= threshold) return 'bg-warning';
    return 'bg-success';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
            Medicine Stock
          </h1>
          <p className="mt-1 text-muted-foreground">
            Monitor current inventory levels
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-success/30 bg-success/5">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-success/20 p-3">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">In Stock</p>
                <p className="font-display text-2xl font-bold text-foreground">{inStock}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-warning/30 bg-warning/5">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-warning/20 p-3">
                <AlertTriangle className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Low Stock</p>
                <p className="font-display text-2xl font-bold text-foreground">{lowStock}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-destructive/20 p-3">
                <XCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Out of Stock</p>
                <p className="font-display text-2xl font-bold text-foreground">{outOfStock}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-lg bg-destructive/20 p-3">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Expired</p>
                <p className="font-display text-2xl font-bold text-foreground">{expired}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search medicines..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : filteredMedicines.length === 0 ? (
              <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
                <Package className="mb-2 h-8 w-8" />
                <p>No medicines found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Stock Level</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMedicines.map((medicine) => (
                      <TableRow key={medicine.id}>
                        <TableCell className="font-medium">{medicine.name}</TableCell>
                        <TableCell>{medicine.quantity}</TableCell>
                        <TableCell className="w-48">
                          <Progress
                            value={getStockPercentage(medicine.quantity, medicine.low_stock_threshold)}
                            className={`h-2 ${getStockColor(medicine.quantity, medicine.low_stock_threshold)}`}
                          />
                        </TableCell>
                        <TableCell>
                          {medicine.quantity === 0 ? (
                            <span className="inline-flex items-center rounded-full bg-destructive/20 px-2 py-1 text-xs font-medium text-destructive">
                              <XCircle className="mr-1 h-3 w-3" />
                              Out of Stock
                            </span>
                          ) : medicine.quantity <= medicine.low_stock_threshold ? (
                            <span className="inline-flex items-center rounded-full bg-warning/20 px-2 py-1 text-xs font-medium text-warning">
                              <AlertTriangle className="mr-1 h-3 w-3" />
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-success/20 px-2 py-1 text-xs font-medium text-success">
                              <CheckCircle className="mr-1 h-3 w-3" />
                              In Stock
                            </span>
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

export default MedicineStock;
