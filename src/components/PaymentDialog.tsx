import { useState } from 'react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Banknote, CreditCard, Smartphone, Clock, User } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  due_balance: number | null;
}

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totalAmount: number;
  customer: Customer | null;
  onConfirm: (data: {
    paymentMethod: string;
    amountPaid: number;
    isCreditSale: boolean;
    notes: string;
  }) => void;
  onSelectCustomer: () => void;
}

const PaymentDialog = ({
  open,
  onOpenChange,
  totalAmount,
  customer,
  onConfirm,
  onSelectCustomer,
}: PaymentDialogProps) => {
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState(totalAmount.toString());
  const [notes, setNotes] = useState('');

  const isCreditSale = paymentMethod === 'credit';
  const change = Number(amountPaid) - totalAmount;

  const handleConfirm = () => {
    onConfirm({
      paymentMethod,
      amountPaid: isCreditSale ? 0 : Number(amountPaid),
      isCreditSale,
      notes,
    });
    setPaymentMethod('cash');
    setAmountPaid(totalAmount.toString());
    setNotes('');
  };

  const paymentMethods = [
    { value: 'cash', label: 'Cash', icon: Banknote },
    { value: 'card', label: 'Card', icon: CreditCard },
    { value: 'mobile', label: 'Mobile Payment', icon: Smartphone },
    { value: 'credit', label: 'Credit (Due)', icon: Clock },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer Selection */}
          <div className="p-3 rounded-lg bg-muted flex items-center justify-between">
            {customer ? (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span className="font-medium">{customer.name}</span>
                {(customer.due_balance ?? 0) > 0 && (
                  <span className="text-xs text-amber-600">
                    (₹{Number(customer.due_balance).toFixed(0)} due)
                  </span>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground">Walk-in Customer</span>
            )}
            <Button variant="outline" size="sm" onClick={onSelectCustomer}>
              {customer ? 'Change' : 'Select Customer'}
            </Button>
          </div>

          {/* Total */}
          <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-3xl font-bold text-primary">₹{totalAmount.toFixed(2)}</p>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label>Payment Method</Label>
            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
              <div className="grid grid-cols-2 gap-2">
                {paymentMethods.map((method) => (
                  <div key={method.value}>
                    <RadioGroupItem
                      value={method.value}
                      id={method.value}
                      className="peer sr-only"
                      disabled={method.value === 'credit' && !customer}
                    />
                    <Label
                      htmlFor={method.value}
                      className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors
                        peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5
                        ${method.value === 'credit' && !customer ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent'}
                      `}
                    >
                      <method.icon className="h-4 w-4" />
                      <span className="text-sm">{method.label}</span>
                    </Label>
                  </div>
                ))}
              </div>
            </RadioGroup>
            {paymentMethod === 'credit' && !customer && (
              <p className="text-xs text-destructive">Select a customer for credit sales</p>
            )}
          </div>

          {/* Amount Paid (for cash) */}
          {paymentMethod === 'cash' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="amountPaid">Amount Received</Label>
                <Input
                  id="amountPaid"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                />
              </div>
              {change >= 0 && (
                <div className="p-3 rounded-lg bg-green-100 text-green-800 text-center">
                  <p className="text-sm">Change to Return</p>
                  <p className="text-xl font-bold">₹{change.toFixed(2)}</p>
                </div>
              )}
            </>
          )}

          {/* Credit Sale Warning */}
          {isCreditSale && customer && (
            <div className="p-3 rounded-lg bg-amber-100 text-amber-800 text-sm">
              <p>
                This will add <strong>₹{totalAmount.toFixed(2)}</strong> to{' '}
                <strong>{customer.name}</strong>'s due balance.
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about this sale..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={isCreditSale && !customer}
          >
            Complete Sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentDialog;
