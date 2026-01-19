import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';

interface Vendor {
  id: string;
  name: string;
}

interface Medicine {
  id: string;
  name: string;
  purchase_price: number;
}

interface Purchase {
  id: string;
  invoice_number: string | null;
  total_amount: number;
  paid_amount: number;
  status: string;
  purchase_date: string;
  vendor_id: string | null;
  vendors?: { name: string } | null;
}

interface PurchaseItem {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

const Purchases = () => {
  const { role, user } = useAuth();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    vendor_id: '',
    invoice_number: '',
    paid_amount: 0,
    status: 'pending',
  });
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);

  const fetchData = async () => {
    const [purchasesRes, vendorsRes, medicinesRes] = await Promise.all([
      supabase
        .from('purchases')
        .select('*, vendors(name)')
        .order('purchase_date', { ascending: false }),
      supabase.from('vendors').select('id, name').order('name'),
      supabase.from('medicines').select('id, name, purchase_price').order('name'),
    ]);

    if (purchasesRes.data) setPurchases(purchasesRes.data);
    if (vendorsRes.data) setVendors(vendorsRes.data);
    if (medicinesRes.data) setMedicines(medicinesRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addItemToPurchase = () => {
    if (!selectedMedicine) return;
    
    const medicine = medicines.find((m) => m.id === selectedMedicine);
    if (!medicine) return;

    const existingIndex = purchaseItems.findIndex((i) => i.medicine_id === selectedMedicine);
    
    if (existingIndex >= 0) {
      const updated = [...purchaseItems];
      updated[existingIndex].quantity += itemQuantity;
      updated[existingIndex].subtotal = updated[existingIndex].quantity * updated[existingIndex].unit_price;
      setPurchaseItems(updated);
    } else {
      setPurchaseItems([
        ...purchaseItems,
        {
          medicine_id: medicine.id,
          medicine_name: medicine.name,
          quantity: itemQuantity,
          unit_price: medicine.purchase_price,
          subtotal: itemQuantity * medicine.purchase_price,
        },
      ]);
    }
    
    setSelectedMedicine('');
    setItemQuantity(1);
  };

  const removeItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index));
  };

  const totalAmount = purchaseItems.reduce((sum, item) => sum + item.subtotal, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (purchaseItems.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    // Create purchase
    const { data: purchase, error: purchaseError } = await supabase
      .from('purchases')
      .insert({
        vendor_id: formData.vendor_id || null,
        invoice_number: formData.invoice_number || null,
        total_amount: totalAmount,
        paid_amount: formData.paid_amount,
        status: formData.status,
        user_id: user?.id,
      })
      .select()
      .single();

    if (purchaseError) {
      toast.error('Failed to create purchase');
      return;
    }

    // Create purchase items
    const items = purchaseItems.map((item) => ({
      purchase_id: purchase.id,
      medicine_id: item.medicine_id,
      medicine_name: item.medicine_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await supabase.from('purchase_items').insert(items);

    if (itemsError) {
      toast.error('Failed to add purchase items');
      return;
    }

    // Update medicine quantities
    for (const item of purchaseItems) {
      const { data: medicine } = await supabase
        .from('medicines')
        .select('quantity')
        .eq('id', item.medicine_id)
        .single();
      
      if (medicine) {
        await supabase
          .from('medicines')
          .update({ quantity: medicine.quantity + item.quantity })
          .eq('id', item.medicine_id);
      }
    }

    toast.success('Purchase created successfully');
    setIsDialogOpen(false);
    setFormData({ vendor_id: '', invoice_number: '', paid_amount: 0, status: 'pending' });
    setPurchaseItems([]);
    fetchData();
  };

  const filteredPurchases = purchases.filter(
    (p) =>
      p.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.vendors?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Purchases
            </h1>
            <p className="mt-1 text-muted-foreground">
              Track purchase orders and stock intake
            </p>
          </div>
          {role === 'admin' && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Purchase
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Purchase Order</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Vendor</Label>
                      <Select
                        value={formData.vendor_id}
                        onValueChange={(v) => setFormData({ ...formData, vendor_id: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select vendor" />
                        </SelectTrigger>
                        <SelectContent>
                          {vendors.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {v.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Invoice Number</Label>
                      <Input
                        value={formData.invoice_number}
                        onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                        placeholder="INV-001"
                      />
                    </div>
                  </div>

                  <Card>
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm">Add Items</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex gap-2">
                        <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select medicine" />
                          </SelectTrigger>
                          <SelectContent>
                            {medicines.map((m) => (
                              <SelectItem key={m.id} value={m.id}>
                                {m.name} - ₹{m.purchase_price}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min="1"
                          value={itemQuantity}
                          onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                          className="w-20"
                        />
                        <Button type="button" onClick={addItemToPurchase}>
                          Add
                        </Button>
                      </div>

                      {purchaseItems.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Medicine</TableHead>
                              <TableHead>Qty</TableHead>
                              <TableHead>Price</TableHead>
                              <TableHead>Subtotal</TableHead>
                              <TableHead></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {purchaseItems.map((item, index) => (
                              <TableRow key={index}>
                                <TableCell>{item.medicine_name}</TableCell>
                                <TableCell>{item.quantity}</TableCell>
                                <TableCell>₹{item.unit_price}</TableCell>
                                <TableCell>₹{item.subtotal}</TableCell>
                                <TableCell>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeItem(index)}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}

                      <div className="flex justify-end">
                        <p className="text-lg font-bold">Total: ₹{totalAmount.toFixed(2)}</p>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Paid Amount</Label>
                      <Input
                        type="number"
                        min="0"
                        value={formData.paid_amount}
                        onChange={(e) => setFormData({ ...formData, paid_amount: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(v) => setFormData({ ...formData, status: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" className="w-full">
                    Create Purchase
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search purchases..."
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
            ) : filteredPurchases.length === 0 ? (
              <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
                <ShoppingBag className="mb-2 h-8 w-8" />
                <p>No purchases found</p>
                <p className="text-xs mt-1">Record purchase orders from vendors to restock inventory.</p>
                <p className="text-xs">Click "New Purchase" to add incoming stock.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPurchases.map((purchase) => (
                      <TableRow key={purchase.id}>
                        <TableCell>
                          {format(new Date(purchase.purchase_date), 'MMM dd, yyyy')}
                        </TableCell>
                        <TableCell>{purchase.invoice_number || '-'}</TableCell>
                        <TableCell>{purchase.vendors?.name || '-'}</TableCell>
                        <TableCell>₹{Number(purchase.total_amount).toFixed(2)}</TableCell>
                        <TableCell>₹{Number(purchase.paid_amount).toFixed(2)}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                              purchase.status === 'completed'
                                ? 'bg-success/20 text-success'
                                : purchase.status === 'cancelled'
                                ? 'bg-destructive/20 text-destructive'
                                : 'bg-warning/20 text-warning'
                            }`}
                          >
                            {purchase.status}
                          </span>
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

export default Purchases;
