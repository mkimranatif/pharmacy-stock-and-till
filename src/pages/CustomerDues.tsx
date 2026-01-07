import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { CreditCard, DollarSign, Users, Search, Banknote, Phone } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface CustomerWithDue {
  id: string;
  name: string;
  phone: string | null;
  due_balance: number;
}

const CustomerDues = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<CustomerWithDue[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [collectDialogOpen, setCollectDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDue | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collecting, setCollecting] = useState(false);

  useEffect(() => {
    fetchCustomersWithDues();
  }, []);

  const fetchCustomersWithDues = async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('id, name, phone, due_balance')
      .gt('due_balance', 0)
      .order('due_balance', { ascending: false });

    if (error) {
      toast.error('Failed to fetch customer dues');
    } else {
      setCustomers(data || []);
    }
    setLoading(false);
  };

  const handleCollectPayment = async () => {
    if (!selectedCustomer || !collectAmount || Number(collectAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    const amount = Number(collectAmount);
    if (amount > selectedCustomer.due_balance) {
      toast.error('Amount exceeds due balance');
      return;
    }

    setCollecting(true);

    try {
      // Update customer due balance
      const newBalance = selectedCustomer.due_balance - amount;
      const { error: updateError } = await supabase
        .from('customers')
        .update({ due_balance: newBalance })
        .eq('id', selectedCustomer.id);

      if (updateError) throw updateError;

      // Log the transaction
      const { error: txError } = await supabase
        .from('credit_transactions')
        .insert({
          customer_id: selectedCustomer.id,
          amount: -amount, // Negative for payment
          transaction_type: 'payment',
          user_id: user?.id,
          notes: `Payment collected: ₹${amount.toFixed(2)}`,
        });

      if (txError) throw txError;

      toast.success(`₹${amount.toFixed(2)} collected from ${selectedCustomer.name}`);
      setCollectDialogOpen(false);
      setSelectedCustomer(null);
      setCollectAmount('');
      fetchCustomersWithDues();
    } catch (error: any) {
      toast.error(error.message || 'Failed to collect payment');
    } finally {
      setCollecting(false);
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone?.includes(searchTerm)
  );

  const totalDue = customers.reduce((sum, c) => sum + Number(c.due_balance), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
            Customer Dues (Khata)
          </h1>
          <p className="mt-1 text-muted-foreground">
            Track and collect pending payments from customers
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-amber-500/50 bg-amber-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-amber-500" />
                Total Outstanding
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-500">₹{totalDue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Pending collection</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Customers with Dues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{customers.length}</div>
              <p className="text-xs text-muted-foreground">Active credit accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                Average Due
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ₹{customers.length > 0 ? (totalDue / customers.length).toFixed(2) : '0.00'}
              </div>
              <p className="text-xs text-muted-foreground">Per customer</p>
            </CardContent>
          </Card>
        </div>

        {/* Customers Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search customers..."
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
            ) : filteredCustomers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <CreditCard className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>{searchTerm ? 'No customers found' : 'No pending dues'}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead className="text-right">Due Amount</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCustomers.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell className="font-medium">{customer.name}</TableCell>
                        <TableCell>
                          {customer.phone ? (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {customer.phone}
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="text-amber-600 border-amber-500">
                            ₹{Number(customer.due_balance).toFixed(2)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedCustomer(customer);
                              setCollectAmount(customer.due_balance.toString());
                              setCollectDialogOpen(true);
                            }}
                          >
                            <Banknote className="h-4 w-4 mr-1" />
                            Collect
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Collect Payment Dialog */}
        <Dialog open={collectDialogOpen} onOpenChange={setCollectDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Collect Payment</DialogTitle>
            </DialogHeader>
            {selectedCustomer && (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <p className="font-medium">{selectedCustomer.name}</p>
                  {selectedCustomer.phone && (
                    <p className="text-sm text-muted-foreground">{selectedCustomer.phone}</p>
                  )}
                  <p className="text-lg font-bold text-amber-600 mt-2">
                    Due: ₹{Number(selectedCustomer.due_balance).toFixed(2)}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Collection Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    min="0"
                    max={selectedCustomer.due_balance}
                    step="0.01"
                    value={collectAmount}
                    onChange={(e) => setCollectAmount(e.target.value)}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setCollectDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleCollectPayment}
                    disabled={collecting || !collectAmount || Number(collectAmount) <= 0}
                  >
                    {collecting ? 'Processing...' : 'Confirm Collection'}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default CustomerDues;
