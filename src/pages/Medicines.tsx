import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Pill, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

interface Medicine {
  id: string;
  name: string;
  batch_number: string;
  barcode: string | null;
  quantity: number;
  purchase_price: number;
  selling_price: number;
  expiry_date: string;
  low_stock_threshold: number;
  category_id: string | null;
  manufacturer_id: string | null;
  categories?: { name: string } | null;
  manufacturers?: { name: string } | null;
}

const Medicines = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchMedicines = async () => {
    const { data, error } = await supabase
      .from('medicines')
      .select('*, categories(name), manufacturers(name)')
      .order('name', { ascending: true });

    if (error) {
      toast.error('Failed to fetch medicines');
    } else {
      setMedicines(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const filteredMedicines = medicines.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.barcode?.includes(searchTerm)
  );

  const isExpired = (date: string) => new Date(date) < new Date();
  const isLowStock = (qty: number, threshold: number) => qty <= threshold;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Medicines
            </h1>
            <p className="mt-1 text-muted-foreground">
              Complete list of all drug products
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, batch, or barcode..."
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
                <Pill className="mb-2 h-8 w-8" />
                <p>No medicines found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMedicines.map((medicine) => (
                      <TableRow key={medicine.id}>
                        <TableCell className="font-medium">{medicine.name}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {medicine.batch_number}
                        </TableCell>
                        <TableCell>{medicine.categories?.name || '-'}</TableCell>
                        <TableCell>{medicine.manufacturers?.name || '-'}</TableCell>
                        <TableCell>
                          <span
                            className={
                              isLowStock(medicine.quantity, medicine.low_stock_threshold)
                                ? 'text-warning font-medium'
                                : ''
                            }
                          >
                            {medicine.quantity}
                          </span>
                        </TableCell>
                        <TableCell>₹{Number(medicine.selling_price).toFixed(2)}</TableCell>
                        <TableCell>
                          {format(new Date(medicine.expiry_date), 'MMM yyyy')}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {isExpired(medicine.expiry_date) && (
                              <Badge variant="destructive" className="text-xs">
                                <AlertTriangle className="mr-1 h-3 w-3" />
                                Expired
                              </Badge>
                            )}
                            {isLowStock(medicine.quantity, medicine.low_stock_threshold) && (
                              <Badge variant="secondary" className="text-xs bg-warning/20 text-warning">
                                Low Stock
                              </Badge>
                            )}
                            {medicine.quantity === 0 && (
                              <Badge variant="destructive" className="text-xs">
                                Out of Stock
                              </Badge>
                            )}
                            {!isExpired(medicine.expiry_date) &&
                              !isLowStock(medicine.quantity, medicine.low_stock_threshold) && (
                                <Badge variant="secondary" className="text-xs bg-success/20 text-success">
                                  Available
                                </Badge>
                              )}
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
      </div>
    </DashboardLayout>
  );
};

export default Medicines;
