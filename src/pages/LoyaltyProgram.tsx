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
import { Gift, Star, TrendingUp, Users, Search, Plus, Minus } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

interface LoyaltyPoints {
  id: string;
  customer_id: string;
  points: number;
  tier: string;
  customers?: Customer;
}

interface LoyaltyTransaction {
  id: string;
  customer_id: string;
  points: number;
  transaction_type: string;
  description: string | null;
  created_at: string;
}

const TIERS = {
  bronze: { min: 0, color: 'bg-amber-700/20 text-amber-700 border-amber-700/30' },
  silver: { min: 500, color: 'bg-gray-400/20 text-gray-600 border-gray-400/30' },
  gold: { min: 1000, color: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30' },
  platinum: { min: 2500, color: 'bg-purple-500/20 text-purple-600 border-purple-500/30' },
};

const LoyaltyProgram = () => {
  const { role } = useAuth();
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyPoints[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<LoyaltyPoints | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustType, setAdjustType] = useState<'add' | 'subtract'>('add');
  const [adjustDescription, setAdjustDescription] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [loyaltyRes, customersRes, transactionsRes] = await Promise.all([
      supabase.from('loyalty_points').select('*, customers(id, name, phone, email)'),
      supabase.from('customers').select('id, name, phone, email'),
      supabase.from('loyalty_transactions').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    if (loyaltyRes.data) setLoyaltyData(loyaltyRes.data);
    if (customersRes.data) setCustomers(customersRes.data);
    if (transactionsRes.data) setTransactions(transactionsRes.data);
    setLoading(false);
  };

  const calculateTier = (points: number): string => {
    if (points >= TIERS.platinum.min) return 'platinum';
    if (points >= TIERS.gold.min) return 'gold';
    if (points >= TIERS.silver.min) return 'silver';
    return 'bronze';
  };

  const handleAdjustPoints = async () => {
    if (!selectedCustomer || !adjustAmount || parseInt(adjustAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    const amount = parseInt(adjustAmount);
    const adjustment = adjustType === 'add' ? amount : -amount;
    const newPoints = Math.max(0, selectedCustomer.points + adjustment);
    const newTier = calculateTier(newPoints);

    // Update points
    const { error: updateError } = await supabase
      .from('loyalty_points')
      .update({ points: newPoints, tier: newTier })
      .eq('id', selectedCustomer.id);

    if (updateError) {
      toast.error('Failed to adjust points');
      return;
    }

    // Log transaction
    await supabase.from('loyalty_transactions').insert({
      customer_id: selectedCustomer.customer_id,
      points: adjustment,
      transaction_type: adjustType === 'add' ? 'credit' : 'debit',
      description: adjustDescription || (adjustType === 'add' ? 'Points added manually' : 'Points redeemed'),
    });

    toast.success(`Points ${adjustType === 'add' ? 'added' : 'redeemed'} successfully`);
    setAdjustDialogOpen(false);
    setSelectedCustomer(null);
    setAdjustAmount('');
    setAdjustDescription('');
    fetchData();
  };

  const enrollCustomer = async (customerId: string) => {
    const { error } = await supabase.from('loyalty_points').insert({
      customer_id: customerId,
      points: 0,
      tier: 'bronze',
    });

    if (error) {
      if (error.code === '23505') {
        toast.error('Customer already enrolled');
      } else {
        toast.error('Failed to enroll customer');
      }
      return;
    }

    toast.success('Customer enrolled in loyalty program');
    fetchData();
  };

  const getTierBadge = (tier: string) => {
    const tierConfig = TIERS[tier as keyof typeof TIERS] || TIERS.bronze;
    return (
      <Badge variant="outline" className={tierConfig.color}>
        <Star className="h-3 w-3 mr-1" />
        {tier.charAt(0).toUpperCase() + tier.slice(1)}
      </Badge>
    );
  };

  const filteredData = loyaltyData.filter(
    (lp) =>
      lp.customers?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lp.customers?.phone?.includes(searchTerm)
  );

  const totalMembers = loyaltyData.length;
  const totalPoints = loyaltyData.reduce((sum, lp) => sum + lp.points, 0);
  const goldAndAbove = loyaltyData.filter((lp) => lp.tier === 'gold' || lp.tier === 'platinum').length;

  const unenrolledCustomers = customers.filter((c) => !loyaltyData.some((lp) => lp.customer_id === c.id));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Gift className="h-8 w-8 text-primary" />
            Loyalty Program
          </h1>
          <p className="text-muted-foreground">Manage customer loyalty points and tiers</p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalMembers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Points</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalPoints.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Gold+ Members</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{goldAndAbove}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unenrolled</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{unenrolledCustomers.length}</div>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          {unenrolledCustomers.length > 0 && role === 'admin' && (
            <Select onValueChange={enrollCustomer}>
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Enroll customer..." />
              </SelectTrigger>
              <SelectContent>
                {unenrolledCustomers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Loyalty Members</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      <div className="space-y-2">
                        <p>No loyalty members enrolled</p>
                        <p className="text-xs">Enroll customers to earn points on purchases.</p>
                        <p className="text-xs">Tiers: Bronze (0+) → Silver (500+) → Gold (1000+) → Platinum (2500+)</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((lp) => (
                    <TableRow key={lp.id}>
                      <TableCell className="font-medium">{lp.customers?.name}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{lp.customers?.phone || '-'}</p>
                          <p className="text-muted-foreground">{lp.customers?.email || '-'}</p>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold">{lp.points.toLocaleString()}</TableCell>
                      <TableCell>{getTierBadge(lp.tier)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedCustomer(lp);
                              setAdjustType('add');
                              setAdjustDialogOpen(true);
                            }}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedCustomer(lp);
                              setAdjustType('subtract');
                              setAdjustDialogOpen(true);
                            }}
                            disabled={lp.points === 0}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={adjustDialogOpen} onOpenChange={setAdjustDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {adjustType === 'add' ? 'Add Points' : 'Redeem Points'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Customer</p>
                <p className="font-medium">{selectedCustomer?.customers?.name}</p>
                <p className="text-sm">Current balance: {selectedCustomer?.points.toLocaleString()} points</p>
              </div>
              <div className="space-y-2">
                <Label>Points Amount</Label>
                <Input
                  type="number"
                  min="1"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="Enter points"
                />
              </div>
              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Input
                  value={adjustDescription}
                  onChange={(e) => setAdjustDescription(e.target.value)}
                  placeholder={adjustType === 'add' ? 'e.g., Purchase bonus' : 'e.g., Discount redemption'}
                />
              </div>
              <Button onClick={handleAdjustPoints} className="w-full">
                {adjustType === 'add' ? (
                  <>
                    <Plus className="mr-2 h-4 w-4" /> Add Points
                  </>
                ) : (
                  <>
                    <Minus className="mr-2 h-4 w-4" /> Redeem Points
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default LoyaltyProgram;
