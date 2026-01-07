import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { DollarSign, AlertTriangle, CheckCircle } from 'lucide-react';

interface CashDrawerSession {
  id: string;
  opening_balance: number;
  expected_balance: number | null;
  status: string;
}

interface CashDrawerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'open' | 'close';
  onComplete?: () => void;
}

const CashDrawerDialog = ({ open, onOpenChange, mode, onComplete }: CashDrawerDialogProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [currentSession, setCurrentSession] = useState<CashDrawerSession | null>(null);
  const [expectedBalance, setExpectedBalance] = useState(0);
  const [discrepancy, setDiscrepancy] = useState(0);

  useEffect(() => {
    if (open && mode === 'close') {
      fetchCurrentSession();
    }
  }, [open, mode]);

  const fetchCurrentSession = async () => {
    if (!user) return;

    const { data: session } = await supabase
      .from('cash_drawer_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'open')
      .order('opened_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (session) {
      setCurrentSession(session);
      
      // Calculate expected balance from sales during this session
      const { data: sales } = await supabase
        .from('sales')
        .select('total_amount, payment_method')
        .eq('user_id', user.id)
        .gte('created_at', session.opened_at)
        .in('payment_method', ['cash']);

      const cashSales = sales?.reduce((sum, s) => sum + Number(s.total_amount), 0) || 0;
      const expected = Number(session.opening_balance) + cashSales;
      setExpectedBalance(expected);
    }
  };

  useEffect(() => {
    if (amount && mode === 'close') {
      setDiscrepancy(Number(amount) - expectedBalance);
    }
  }, [amount, expectedBalance, mode]);

  const handleOpenDrawer = async () => {
    if (!user || !amount) return;
    
    setLoading(true);
    
    const { error } = await supabase
      .from('cash_drawer_sessions')
      .insert({
        user_id: user.id,
        opening_balance: Number(amount),
        notes,
      });

    if (error) {
      toast.error('Failed to open cash drawer');
    } else {
      toast.success('Cash drawer opened');
      onComplete?.();
      onOpenChange(false);
    }
    setLoading(false);
    setAmount('');
    setNotes('');
  };

  const handleCloseDrawer = async () => {
    if (!currentSession || !amount) return;
    
    setLoading(true);
    
    const { error } = await supabase
      .from('cash_drawer_sessions')
      .update({
        closing_balance: Number(amount),
        expected_balance: expectedBalance,
        discrepancy,
        closed_at: new Date().toISOString(),
        notes,
        status: 'closed',
      })
      .eq('id', currentSession.id);

    if (error) {
      toast.error('Failed to close cash drawer');
    } else {
      toast.success('Cash drawer closed');
      onComplete?.();
      onOpenChange(false);
    }
    setLoading(false);
    setAmount('');
    setNotes('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            {mode === 'open' ? 'Open Cash Drawer' : 'Close Cash Drawer'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {mode === 'close' && currentSession && (
            <div className="p-4 rounded-lg bg-muted space-y-2">
              <div className="flex justify-between text-sm">
                <span>Opening Balance:</span>
                <span className="font-medium">₹{Number(currentSession.opening_balance).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Expected Balance:</span>
                <span className="font-medium">₹{expectedBalance.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount">
              {mode === 'open' ? 'Opening Balance' : 'Actual Cash in Drawer'}
            </Label>
            <Input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
            />
          </div>

          {mode === 'close' && amount && (
            <div className={`p-3 rounded-lg flex items-center gap-2 ${
              discrepancy === 0 ? 'bg-green-100 text-green-800' :
              discrepancy > 0 ? 'bg-blue-100 text-blue-800' :
              'bg-red-100 text-red-800'
            }`}>
              {discrepancy === 0 ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              <span className="text-sm font-medium">
                {discrepancy === 0 ? 'No discrepancy' :
                 discrepancy > 0 ? `Overage: ₹${discrepancy.toFixed(2)}` :
                 `Shortage: ₹${Math.abs(discrepancy).toFixed(2)}`}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about the drawer..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={mode === 'open' ? handleOpenDrawer : handleCloseDrawer}
            disabled={loading || !amount}
          >
            {loading ? 'Processing...' : mode === 'open' ? 'Open Drawer' : 'Close Drawer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CashDrawerDialog;
