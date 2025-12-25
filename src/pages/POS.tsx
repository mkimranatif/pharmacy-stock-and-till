import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Minus, Trash2, ShoppingCart, Receipt, Loader2, Barcode } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ReceiptDialog from '@/components/ReceiptDialog';

interface Medicine {
  id: string;
  name: string;
  quantity: number;
  selling_price: number;
  barcode: string | null;
}

interface CartItem {
  medicine: Medicine;
  quantity: number;
}

interface ReceiptData {
  saleId: string;
  items: { name: string; quantity: number; unit_price: number; subtotal: number }[];
  total: number;
  date: Date;
  cashier: string;
}

const POS = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [barcodeMode, setBarcodeMode] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');

  useEffect(() => {
    const fetchMedicines = async () => {
      const { data } = await supabase
        .from('medicines')
        .select('id, name, quantity, selling_price, barcode')
        .gt('quantity', 0)
        .order('name');
      if (data) setMedicines(data);
      setLoading(false);
    };
    fetchMedicines();
  }, []);

  const filteredMedicines = medicines.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.barcode && m.barcode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const addToCart = (medicine: Medicine) => {
    const existing = cart.find((item) => item.medicine.id === medicine.id);
    if (existing) {
      if (existing.quantity >= medicine.quantity) {
        toast({ title: 'Insufficient Stock', description: `Only ${medicine.quantity} available.`, variant: 'destructive' });
        return;
      }
      setCart(cart.map((item) =>
        item.medicine.id === medicine.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { medicine, quantity: 1 }]);
    }
    setSearchQuery('');
    setBarcodeInput('');
    searchInputRef.current?.focus();
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const medicine = medicines.find((m) => m.barcode === barcodeInput.trim());
    if (medicine) {
      addToCart(medicine);
      toast({ title: 'Added', description: `${medicine.name} added to cart.` });
    } else {
      toast({ title: 'Not Found', description: 'No medicine found with this barcode.', variant: 'destructive' });
    }
    setBarcodeInput('');
    barcodeInputRef.current?.focus();
  };

  const updateQuantity = (medicineId: string, delta: number) => {
    setCart(cart.map((item) => {
      if (item.medicine.id !== medicineId) return item;
      const newQty = item.quantity + delta;
      if (newQty <= 0) return item;
      if (newQty > item.medicine.quantity) {
        toast({ title: 'Insufficient Stock', description: `Only ${item.medicine.quantity} available.`, variant: 'destructive' });
        return item;
      }
      return { ...item, quantity: newQty };
    }));
  };

  const removeFromCart = (medicineId: string) => {
    setCart(cart.filter((item) => item.medicine.id !== medicineId));
  };

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.quantity * Number(item.medicine.selling_price),
    0
  );

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast({ title: 'Empty Cart', description: 'Add items before checkout.', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);

    try {
      // Create sale record
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert({
          user_id: user?.id,
          total_amount: totalAmount,
        })
        .select()
        .single();

      if (saleError) throw saleError;

      // Create sale items
      const saleItems = cart.map((item) => ({
        sale_id: sale.id,
        medicine_id: item.medicine.id,
        medicine_name: item.medicine.name,
        quantity: item.quantity,
        unit_price: item.medicine.selling_price,
        subtotal: item.quantity * Number(item.medicine.selling_price),
      }));

      const { error: itemsError } = await supabase.from('sale_items').insert(saleItems);
      if (itemsError) throw itemsError;

      // Update medicine quantities
      for (const item of cart) {
        const newQty = item.medicine.quantity - item.quantity;
        await supabase
          .from('medicines')
          .update({ quantity: newQty })
          .eq('id', item.medicine.id);
      }

      // Prepare receipt data
      setReceiptData({
        saleId: sale.id,
        items: cart.map((item) => ({
          name: item.medicine.name,
          quantity: item.quantity,
          unit_price: Number(item.medicine.selling_price),
          subtotal: item.quantity * Number(item.medicine.selling_price),
        })),
        total: totalAmount,
        date: new Date(),
        cashier: profile?.full_name || 'Staff',
      });
      setShowReceipt(true);

      toast({
        title: 'Sale Complete!',
        description: `Total: ₹${totalAmount.toFixed(2)}`,
      });

      // Clear cart and refresh medicines
      setCart([]);
      const { data } = await supabase
        .from('medicines')
        .select('id, name, quantity, selling_price, barcode')
        .gt('quantity', 0)
        .order('name');
      if (data) setMedicines(data);
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="grid h-[calc(100vh-8rem)] gap-6 lg:grid-cols-3">
        {/* Medicine Search */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Point of Sale
              </h1>
              <p className="text-muted-foreground">Search and add medicines to cart</p>
            </div>
            <Button
              variant={barcodeMode ? 'default' : 'outline'}
              onClick={() => {
                setBarcodeMode(!barcodeMode);
                if (!barcodeMode) {
                  setTimeout(() => barcodeInputRef.current?.focus(), 100);
                }
              }}
            >
              <Barcode className="mr-2 h-4 w-4" />
              {barcodeMode ? 'Scanner Active' : 'Barcode Scanner'}
            </Button>
          </div>

          {/* Barcode Input */}
          {barcodeMode && (
            <form onSubmit={handleBarcodeSubmit} className="relative">
              <Barcode className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
              <Input
                ref={barcodeInputRef}
                placeholder="Scan barcode or enter manually..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="pl-10 border-primary"
                autoFocus
              />
            </form>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search medicines by name or barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              autoFocus={!barcodeMode}
            />
          </div>

          {/* Medicine Grid */}
          <div className="h-[calc(100%-10rem)] overflow-y-auto rounded-lg border border-border bg-card p-4">
            {loading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredMedicines.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <ShoppingCart className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  {searchQuery ? 'No medicines found' : 'Start typing to search'}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredMedicines.map((med) => (
                  <button
                    key={med.id}
                    onClick={() => addToCart(med)}
                    className="flex flex-col items-start rounded-lg border border-border bg-background p-4 text-left transition-all hover:border-primary hover:shadow-md"
                  >
                    <p className="font-medium text-foreground">{med.name}</p>
                    {med.barcode && (
                      <p className="text-xs text-muted-foreground mt-1">
                        <Barcode className="inline h-3 w-3 mr-1" />
                        {med.barcode}
                      </p>
                    )}
                    <div className="mt-2 flex w-full items-center justify-between">
                      <span className="text-lg font-bold text-primary">
                        ₹{Number(med.selling_price).toFixed(2)}
                      </span>
                      <Badge variant={med.quantity <= 10 ? 'destructive' : 'secondary'}>
                        {med.quantity} in stock
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cart */}
        <Card className="flex flex-col border-border/50">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 font-display">
              <ShoppingCart className="h-5 w-5" />
              Cart ({cart.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-0">
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <Receipt className="mb-2 h-10 w-10 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">Cart is empty</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.medicine.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-background p-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {item.medicine.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          ₹{Number(item.medicine.selling_price).toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.medicine.id, -1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.medicine.id, 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => removeFromCart(item.medicine.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkout */}
            <div className="border-t border-border p-4">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-lg font-medium text-foreground">Total</span>
                <span className="font-display text-2xl font-bold text-primary">
                  ₹{totalAmount.toFixed(2)}
                </span>
              </div>
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
                disabled={cart.length === 0 || isProcessing}
              >
                {isProcessing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Receipt className="mr-2 h-4 w-4" />
                )}
                Complete Sale
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Receipt Dialog */}
      {receiptData && (
        <ReceiptDialog
          open={showReceipt}
          onOpenChange={setShowReceipt}
          saleId={receiptData.saleId}
          items={receiptData.items}
          total={receiptData.total}
          date={receiptData.date}
          cashier={receiptData.cashier}
        />
      )}
    </DashboardLayout>
  );
};

export default POS;
