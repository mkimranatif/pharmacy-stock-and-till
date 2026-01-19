import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, RotateCcw } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
}

interface Sale {
  id: string;
  total_amount: number;
  created_at: string;
}

interface Medicine {
  id: string;
  name: string;
  selling_price: number;
}

interface ReturnItem {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface CustomerReturn {
  id: string;
  sale_id: string | null;
  customer_id: string | null;
  return_date: string;
  total_refund: number;
  reason: string | null;
  status: string;
  customers?: { name: string } | null;
}

const CustomerReturns = () => {
  const { user } = useAuth();
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedSale, setSelectedSale] = useState('');
  const [reason, setReason] = useState('');
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [returnsRes, customersRes, salesRes, medicinesRes] = await Promise.all([
      supabase.from('customer_returns').select('*, customers(name)').order('return_date', { ascending: false }),
      supabase.from('customers').select('id, name'),
      supabase.from('sales').select('id, total_amount, created_at').order('created_at', { ascending: false }),
      supabase.from('medicines').select('id, name, selling_price'),
    ]);

    if (returnsRes.data) setReturns(returnsRes.data);
    if (customersRes.data) setCustomers(customersRes.data);
    if (salesRes.data) setSales(salesRes.data);
    if (medicinesRes.data) setMedicines(medicinesRes.data);
    setLoading(false);
  };

  const addItemToReturn = () => {
    const medicine = medicines.find((m) => m.id === selectedMedicine);
    if (!medicine) return;

    const existingIndex = returnItems.findIndex((item) => item.medicine_id === selectedMedicine);
    if (existingIndex >= 0) {
      const updated = [...returnItems];
      updated[existingIndex].quantity += itemQuantity;
      updated[existingIndex].subtotal = updated[existingIndex].quantity * updated[existingIndex].unit_price;
      setReturnItems(updated);
    } else {
      setReturnItems([
        ...returnItems,
        {
          medicine_id: medicine.id,
          medicine_name: medicine.name,
          quantity: itemQuantity,
          unit_price: medicine.selling_price,
          subtotal: itemQuantity * medicine.selling_price,
        },
      ]);
    }
    setSelectedMedicine('');
    setItemQuantity(1);
  };

  const removeItem = (index: number) => {
    setReturnItems(returnItems.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (returnItems.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    const totalRefund = returnItems.reduce((sum, item) => sum + item.subtotal, 0);

    const { data: returnData, error: returnError } = await supabase
      .from('customer_returns')
      .insert({
        customer_id: selectedCustomer || null,
        sale_id: selectedSale || null,
        total_refund: totalRefund,
        reason,
        status: 'completed',
        user_id: user?.id,
      })
      .select()
      .single();

    if (returnError) {
      toast.error('Failed to create return');
      return;
    }

    const returnItemsData = returnItems.map((item) => ({
      return_id: returnData.id,
      medicine_id: item.medicine_id,
      medicine_name: item.medicine_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
    }));

    await supabase.from('return_items').insert(returnItemsData);

    // Update medicine quantities (add back to stock)
    for (const item of returnItems) {
      const { data: medData } = await supabase.from('medicines').select('quantity').eq('id', item.medicine_id).single();
      if (medData) {
        await supabase.from('medicines').update({ quantity: medData.quantity + item.quantity }).eq('id', item.medicine_id);
      }
    }

    toast.success('Return processed successfully');
    setDialogOpen(false);
    resetForm();
    fetchData();
  };

  const resetForm = () => {
    setSelectedCustomer('');
    setSelectedSale('');
    setReason('');
    setReturnItems([]);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success text-success-foreground">Completed</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Customer Returns</h1>
            <p className="text-muted-foreground">Manage customer refunds and stock adjustments</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Return
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Process Customer Return</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Customer (Optional)</Label>
                    <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Original Sale (Optional)</Label>
                    <Select value={selectedSale} onValueChange={setSelectedSale}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select sale" />
                      </SelectTrigger>
                      <SelectContent>
                        {sales.map((sale) => (
                          <SelectItem key={sale.id} value={sale.id}>
                            ${sale.total_amount} - {new Date(sale.created_at).toLocaleDateString()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Reason for Return</Label>
                  <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter reason..." />
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Add Items</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select medicine" />
                        </SelectTrigger>
                        <SelectContent>
                          {medicines.map((med) => (
                            <SelectItem key={med.id} value={med.id}>
                              {med.name} - ${med.selling_price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min={1}
                        value={itemQuantity}
                        onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                        className="w-24"
                      />
                      <Button onClick={addItemToReturn} disabled={!selectedMedicine}>
                        Add
                      </Button>
                    </div>

                    {returnItems.length > 0 && (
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
                          {returnItems.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{item.medicine_name}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>${item.unit_price}</TableCell>
                              <TableCell>${item.subtotal}</TableCell>
                              <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => removeItem(index)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}

                    <div className="flex justify-between font-semibold">
                      <span>Total Refund:</span>
                      <span>${returnItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>

                <Button onClick={handleSubmit} className="w-full">
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Process Return
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Refund Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : returns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      <div className="space-y-2">
                        <p>No customer returns yet</p>
                        <p className="text-xs">Process refunds for damaged, expired, or wrong medicines here.</p>
                        <p className="text-xs">Stock will be automatically added back to inventory.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  returns.map((ret) => (
                    <TableRow key={ret.id}>
                      <TableCell>{new Date(ret.return_date).toLocaleDateString()}</TableCell>
                      <TableCell>{ret.customers?.name || 'Walk-in'}</TableCell>
                      <TableCell className="max-w-xs truncate">{ret.reason || '-'}</TableCell>
                      <TableCell>${Number(ret.total_refund).toFixed(2)}</TableCell>
                      <TableCell>{getStatusBadge(ret.status)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CustomerReturns;
