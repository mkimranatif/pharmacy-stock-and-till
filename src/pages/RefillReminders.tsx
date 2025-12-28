import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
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
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Bell, Plus, Calendar, MessageSquare, Clock, CheckCircle } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface Medicine {
  id: string;
  name: string;
}

interface RefillReminder {
  id: string;
  customer_id: string;
  medicine_id: string | null;
  medicine_name: string;
  last_purchase_date: string;
  days_supply: number;
  reminder_date: string;
  status: string;
  sent_at: string | null;
  customers?: Customer;
}

const RefillReminders = () => {
  const [reminders, setReminders] = useState<RefillReminder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedMedicine, setSelectedMedicine] = useState('');
  const [daysSupply, setDaysSupply] = useState('30');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchData();
  }, [filterStatus]);

  const fetchData = async () => {
    setLoading(true);
    let query = supabase.from('refill_reminders').select('*, customers(id, name, phone)').order('reminder_date', { ascending: true });

    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus);
    }

    const [remindersRes, customersRes, medicinesRes] = await Promise.all([
      query,
      supabase.from('customers').select('id, name, phone'),
      supabase.from('medicines').select('id, name'),
    ]);

    if (remindersRes.data) setReminders(remindersRes.data);
    if (customersRes.data) setCustomers(customersRes.data);
    if (medicinesRes.data) setMedicines(medicinesRes.data);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!selectedCustomer || !selectedMedicine || !daysSupply) {
      toast.error('Please fill in all fields');
      return;
    }

    const medicine = medicines.find((m) => m.id === selectedMedicine);
    if (!medicine) return;

    const days = parseInt(daysSupply);
    const reminderDate = new Date(purchaseDate);
    reminderDate.setDate(reminderDate.getDate() + days - 2); // Remind 2 days before

    const { error } = await supabase.from('refill_reminders').insert({
      customer_id: selectedCustomer,
      medicine_id: selectedMedicine,
      medicine_name: medicine.name,
      last_purchase_date: purchaseDate,
      days_supply: days,
      reminder_date: reminderDate.toISOString().split('T')[0],
      status: 'pending',
    });

    if (error) {
      toast.error('Failed to create reminder');
      return;
    }

    toast.success('Refill reminder created');
    setDialogOpen(false);
    resetForm();
    fetchData();
  };

  const resetForm = () => {
    setSelectedCustomer('');
    setSelectedMedicine('');
    setDaysSupply('30');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
  };

  const markAsSent = async (id: string) => {
    const { error } = await supabase.from('refill_reminders').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', id);

    if (error) {
      toast.error('Failed to update status');
      return;
    }

    toast.success('Marked as sent');
    fetchData();
  };

  const getStatusBadge = (status: string, reminderDate: string) => {
    const today = new Date();
    const reminder = new Date(reminderDate);
    const isOverdue = reminder < today && status === 'pending';

    if (status === 'sent') {
      return <Badge className="bg-success text-success-foreground">Sent</Badge>;
    }
    if (isOverdue) {
      return <Badge variant="destructive">Overdue</Badge>;
    }
    if (status === 'pending') {
      return <Badge variant="secondary">Pending</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  const getDaysUntil = (reminderDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const reminder = new Date(reminderDate);
    const diff = Math.ceil((reminder.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const pendingToday = reminders.filter((r) => {
    const days = getDaysUntil(r.reminder_date);
    return r.status === 'pending' && days <= 0;
  }).length;

  const upcomingThisWeek = reminders.filter((r) => {
    const days = getDaysUntil(r.reminder_date);
    return r.status === 'pending' && days > 0 && days <= 7;
  }).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Bell className="h-8 w-8 text-primary" />
              Refill Reminders
            </h1>
            <p className="text-muted-foreground">Automatic medication refill reminders for patients</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Reminder
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Refill Reminder</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Customer *</Label>
                  <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name} {customer.phone && `(${customer.phone})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Medicine *</Label>
                  <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select medicine" />
                    </SelectTrigger>
                    <SelectContent>
                      {medicines.map((medicine) => (
                        <SelectItem key={medicine.id} value={medicine.id}>
                          {medicine.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Purchase Date</Label>
                    <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Days Supply</Label>
                    <Select value={daysSupply} onValueChange={setDaysSupply}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="14">14 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                        <SelectItem value="60">60 days</SelectItem>
                        <SelectItem value="90">90 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">
                    Reminder will be sent 2 days before the medicine runs out (Day {parseInt(daysSupply) - 2})
                  </p>
                </div>

                <Button onClick={handleSubmit} className="w-full">
                  Create Reminder
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-destructive/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Due Today/Overdue</CardTitle>
              <Clock className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{pendingToday}</div>
              <p className="text-xs text-muted-foreground">Need immediate attention</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcomingThisWeek}</div>
              <p className="text-xs text-muted-foreground">Upcoming reminders</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Active</CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reminders.filter((r) => r.status === 'pending').length}</div>
              <p className="text-xs text-muted-foreground">Pending reminders</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center gap-4">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Reminders</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Purchase Date</TableHead>
                  <TableHead>Days Supply</TableHead>
                  <TableHead>Reminder Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : reminders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      <div className="space-y-2">
                        <p>No refill reminders set up</p>
                        <p className="text-xs">Create reminders for customers on regular medications.</p>
                        <p className="text-xs">Example: 30-day supply of BP medicine → reminder on Day 28</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  reminders.map((reminder) => {
                    const daysUntil = getDaysUntil(reminder.reminder_date);
                    return (
                      <TableRow key={reminder.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{reminder.customers?.name}</p>
                            <p className="text-sm text-muted-foreground">{reminder.customers?.phone}</p>
                          </div>
                        </TableCell>
                        <TableCell>{reminder.medicine_name}</TableCell>
                        <TableCell>{new Date(reminder.last_purchase_date).toLocaleDateString()}</TableCell>
                        <TableCell>{reminder.days_supply} days</TableCell>
                        <TableCell>
                          <div>
                            <p>{new Date(reminder.reminder_date).toLocaleDateString()}</p>
                            <p className="text-xs text-muted-foreground">
                              {daysUntil === 0
                                ? 'Today'
                                : daysUntil < 0
                                ? `${Math.abs(daysUntil)} days ago`
                                : `In ${daysUntil} days`}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(reminder.status, reminder.reminder_date)}</TableCell>
                        <TableCell>
                          {reminder.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => markAsSent(reminder.id)}>
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Mark Sent
                              </Button>
                              <Button variant="ghost" size="sm">
                                <MessageSquare className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default RefillReminders;
