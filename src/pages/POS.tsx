import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Minus, Trash2, ShoppingCart, Receipt, Loader2, Barcode, DollarSign, Wallet, AlertTriangle, Camera, Gift } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import CustomerSelectDialog from '@/components/CustomerSelectDialog';
import PaymentDialog from '@/components/PaymentDialog';
import POSActionsDialog from '@/components/POSActionsDialog';
import CashDrawerDialog from '@/components/CashDrawerDialog';
import BarcodeScanner from '@/components/BarcodeScanner';
import LoyaltyRedemption from '@/components/LoyaltyRedemption';
import { formatCurrency, CURRENCY_SYMBOL } from '@/lib/currency';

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
  dosage_instructions: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  due_balance: number | null;
}

interface ReceiptData {
  saleId: string;
  items: { name: string; quantity: number; unit_price: number; subtotal: number; dosage_instructions?: string }[];
  total: number;
  date: Date;
  cashier: string;
  customerPhone?: string;
  customerName?: string;
  subtotal?: number;
  discountAmount?: number;
  discountType?: string | null;
}

interface DrugInteraction {
  id: string;
  drug1_name: string;
  drug2_name: string;
  severity: string;
  description: string;
  recommendation: string | null;
}

const POS = () => {
  const { user, profile, role } = useAuth();
  const { toast } = useToast();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [showActions, setShowActions] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [barcodeMode, setBarcodeMode] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  
  // New state for enhanced POS
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showCashDrawer, setShowCashDrawer] = useState(false);
  const [cashDrawerMode, setCashDrawerMode] = useState<'open' | 'close'>('open');
  const [hasOpenDrawer, setHasOpenDrawer] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showLoyaltyRedemption, setShowLoyaltyRedemption] = useState(false);
  
  // Drug interaction state
  const [drugInteractions, setDrugInteractions] = useState<DrugInteraction[]>([]);
  const [activeInteractions, setActiveInteractions] = useState<DrugInteraction[]>([]);
  
  // Discount state
  const [discountValue, setDiscountValue] = useState<string>('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [pharmacistDiscountLimit, setPharmacistDiscountLimit] = useState<number>(10);
  const [loyaltyDiscount, setLoyaltyDiscount] = useState<number>(0);
  const [loyaltyPointsUsed, setLoyaltyPointsUsed] = useState<number>(0);

  useEffect(() => {
    fetchMedicines();
    fetchDrugInteractions();
    checkCashDrawer();
    fetchDiscountLimit();
  }, [user]);

  // Check for drug interactions whenever cart changes
  useEffect(() => {
    checkDrugInteractions();
  }, [cart, drugInteractions]);

  const fetchMedicines = async () => {
    const { data } = await supabase
      .from('medicines')
      .select('id, name, quantity, selling_price, barcode')
      .gt('quantity', 0)
      .order('name');
    if (data) setMedicines(data);
    setLoading(false);
  };

  const fetchDrugInteractions = async () => {
    const { data } = await supabase
      .from('drug_interactions')
      .select('*');
    if (data) setDrugInteractions(data);
  };

  const checkDrugInteractions = () => {
    if (cart.length < 2 || drugInteractions.length === 0) {
      setActiveInteractions([]);
      return;
    }

    const cartDrugNames = cart.map(item => item.medicine.name.toLowerCase());
    const foundInteractions: DrugInteraction[] = [];

    for (const interaction of drugInteractions) {
      const drug1 = interaction.drug1_name.toLowerCase();
      const drug2 = interaction.drug2_name.toLowerCase();
      
      // Check if both drugs in the interaction are in the cart
      const hasDrug1 = cartDrugNames.some(name => name.includes(drug1) || drug1.includes(name));
      const hasDrug2 = cartDrugNames.some(name => name.includes(drug2) || drug2.includes(name));
      
      if (hasDrug1 && hasDrug2) {
        foundInteractions.push(interaction);
      }
    }

    setActiveInteractions(foundInteractions);
  };

  const checkCashDrawer = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('cash_drawer_sessions')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'open')
      .limit(1)
      .maybeSingle();
    setHasOpenDrawer(!!data);
  };

  const fetchDiscountLimit = async () => {
    const { data } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'pharmacist_discount_limit')
      .maybeSingle();
    if (data?.value) {
      const rawValue = data.value;
      const limit = typeof rawValue === 'number' ? rawValue : parseInt(String(rawValue), 10);
      setPharmacistDiscountLimit(isNaN(limit) ? 10 : limit);
    }
  };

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
      setCart([...cart, { medicine, quantity: 1, dosage_instructions: '' }]);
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

  const updateDosage = (medicineId: string, dosage: string) => {
    setCart(cart.map((item) =>
      item.medicine.id === medicineId
        ? { ...item, dosage_instructions: dosage }
        : item
    ));
  };

  const removeFromCart = (medicineId: string) => {
    setCart(cart.filter((item) => item.medicine.id !== medicineId));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.quantity * Number(item.medicine.selling_price),
    0
  );

  // Max discount based on role (admin: unlimited, pharmacist: configurable limit)
  const maxDiscountPercent = role === 'admin' ? 100 : pharmacistDiscountLimit;

  const discountAmount = (() => {
    const value = parseFloat(discountValue) || 0;
    if (value <= 0) return 0;
    if (discountType === 'percent') {
      const percent = Math.min(value, maxDiscountPercent);
      return Math.min((subtotal * percent) / 100, subtotal);
    }
    // For fixed discount, limit to max allowed percentage of subtotal
    const maxFixedDiscount = (subtotal * maxDiscountPercent) / 100;
    return Math.min(value, maxFixedDiscount, subtotal);
  })();

  const isDiscountExceeded = (() => {
    const value = parseFloat(discountValue) || 0;
    if (value <= 0 || subtotal <= 0) return false;
    if (discountType === 'percent') {
      return value > maxDiscountPercent;
    }
    const discountPercent = (value / subtotal) * 100;
    return discountPercent > maxDiscountPercent;
  })();

  const totalAmount = subtotal - discountAmount - loyaltyDiscount;

  const handleLoyaltyRedeem = (discount: number, pointsUsed: number) => {
    setLoyaltyDiscount(discount);
    setLoyaltyPointsUsed(pointsUsed);
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({ title: 'Empty Cart', description: 'Add items before checkout.', variant: 'destructive' });
      return;
    }
    setShowPaymentDialog(true);
  };

  const processPayment = async (paymentData: {
    paymentMethod: string;
    amountPaid: number;
    isCreditSale: boolean;
    notes: string;
  }) => {
    setShowPaymentDialog(false);
    setIsProcessing(true);

    try {
      // Prepare items for atomic processing
      const items = cart.map((item) => ({
        medicine_id: item.medicine.id,
        medicine_name: item.medicine.name,
        quantity: item.quantity,
        unit_price: item.medicine.selling_price,
        subtotal: item.quantity * Number(item.medicine.selling_price),
        dosage_instructions: item.dosage_instructions,
      }));

      // Use atomic database function to prevent race conditions
      const { data: saleId, error: saleError } = await supabase
        .rpc('process_sale', {
          p_user_id: user?.id,
          p_items: items,
          p_total_amount: totalAmount,
          p_payment_method: paymentData.paymentMethod,
          p_amount_paid: paymentData.amountPaid,
          p_is_credit_sale: paymentData.isCreditSale,
          p_customer_id: selectedCustomer?.id || null,
          p_notes: paymentData.notes || null,
          p_discount_amount: discountAmount,
          p_discount_type: discountAmount > 0 ? discountType : null,
        });

      if (saleError) throw saleError;

      // Prepare receipt data
      setReceiptData({
        saleId: saleId,
        items: cart.map((item) => ({
          name: item.medicine.name,
          quantity: item.quantity,
          unit_price: Number(item.medicine.selling_price),
          subtotal: item.quantity * Number(item.medicine.selling_price),
          dosage_instructions: item.dosage_instructions,
        })),
        total: totalAmount,
        date: new Date(),
        cashier: profile?.full_name || 'Staff',
        customerPhone: selectedCustomer?.phone || undefined,
        customerName: selectedCustomer?.name || undefined,
        subtotal: subtotal,
        discountAmount: discountAmount,
        discountType: discountAmount > 0 ? discountType : null,
      });
      setShowActions(true);

      toast({
        title: 'Sale Complete!',
        description: `Total: ${formatCurrency(totalAmount)}`,
      });

      // Clear cart and refresh medicines
      setCart([]);
      setSelectedCustomer(null);
      setDiscountValue('');
      setDiscountType('fixed');
      setLoyaltyDiscount(0);
      setLoyaltyPointsUsed(0);
      fetchMedicines();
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
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCashDrawerMode(hasOpenDrawer ? 'close' : 'open');
                  setShowCashDrawer(true);
                }}
              >
                <Wallet className="mr-2 h-4 w-4" />
                {hasOpenDrawer ? 'Close Drawer' : 'Open Drawer'}
              </Button>
              <Button
                variant={barcodeMode ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setBarcodeMode(!barcodeMode);
                  if (!barcodeMode) {
                    setTimeout(() => barcodeInputRef.current?.focus(), 100);
                  }
                }}
              >
                <Barcode className="mr-2 h-4 w-4" />
                {barcodeMode ? 'Manual Entry' : 'Barcode'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowBarcodeScanner(true)}
              >
                <Camera className="mr-2 h-4 w-4" />
                Camera Scan
              </Button>
            </div>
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
                        {formatCurrency(Number(med.selling_price))}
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
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-display">
              <ShoppingCart className="h-5 w-5" />
              Cart ({cart.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col p-0">
            {/* Customer Selection - At Top */}
            <div className="p-3 border-b border-border flex gap-2">
              <Button
                variant="outline"
                className="flex-1 justify-start text-left"
                onClick={() => setShowCustomerDialog(true)}
              >
                {selectedCustomer ? (
                  <span className="truncate">
                    👤 {selectedCustomer.name}
                    {(selectedCustomer.due_balance ?? 0) > 0 && (
                      <span className="ml-2 text-xs text-warning">
                        ({formatCurrency(Number(selectedCustomer.due_balance))} due)
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Select Customer</span>
                )}
              </Button>
              {selectedCustomer && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowLoyaltyRedemption(true)}
                  title="Redeem Loyalty Points"
                >
                  <Gift className="h-4 w-4 text-primary" />
                </Button>
              )}
            </div>

            {/* Drug Interaction Warning */}
            {activeInteractions.length > 0 && (
              <div className="p-3 border-b border-border">
                {activeInteractions.map((interaction) => (
                  <Alert 
                    key={interaction.id} 
                    variant={interaction.severity === 'severe' ? 'destructive' : 'default'}
                    className={`mb-2 last:mb-0 ${interaction.severity === 'moderate' ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/20' : ''}`}
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle className="text-sm font-semibold">
                      ⚠️ Drug Interaction: {interaction.drug1_name} + {interaction.drug2_name}
                    </AlertTitle>
                    <AlertDescription className="text-xs mt-1">
                      <span className={`font-medium ${interaction.severity === 'severe' ? 'text-destructive' : 'text-warning'}`}>
                        [{interaction.severity.toUpperCase()}]
                      </span>{' '}
                      {interaction.description}
                      {interaction.recommendation && (
                        <div className="mt-1 text-muted-foreground">
                          💡 {interaction.recommendation}
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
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
                      className="rounded-lg border border-border bg-background p-3 space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {item.medicine.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatCurrency(Number(item.medicine.selling_price))} × {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.medicine.id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.medicine.id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => removeFromCart(item.medicine.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {/* Dosage Instructions */}
                      <Input
                        placeholder="Dosage: e.g. 1+0+1, After meal..."
                        value={item.dosage_instructions}
                        onChange={(e) => updateDosage(item.medicine.id, e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkout Section */}
            <div className="border-t border-border p-4 space-y-3">
              {/* Subtotal */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>

              {/* Discount */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-foreground">Discount</label>
                  <span className="text-xs text-muted-foreground">
                    Max: {maxDiscountPercent}%
                  </span>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className={`flex-1 ${isDiscountExceeded ? 'border-amber-500' : ''}`}
                  />
                  <Select value={discountType} onValueChange={(v) => setDiscountType(v as 'fixed' | 'percent')}>
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">{CURRENCY_SYMBOL}</SelectItem>
                      <SelectItem value="percent">%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {isDiscountExceeded && (
                  <p className="text-xs text-warning">
                    ⚠️ Capped at {maxDiscountPercent}% (your role limit)
                  </p>
                )}
                {discountAmount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Discount: -{formatCurrency(discountAmount)}
                  </p>
                )}
              </div>

              {/* Loyalty Discount */}
              {loyaltyDiscount > 0 && (
                <div className="flex items-center justify-between text-sm text-success">
                  <span className="flex items-center gap-1">
                    <Gift className="h-3 w-3" />
                    Loyalty ({loyaltyPointsUsed} pts)
                  </span>
                  <span>-{formatCurrency(loyaltyDiscount)}</span>
                </div>
              )}

              {/* Total */}
              <div className="flex items-center justify-between">
                <span className="text-lg font-medium text-foreground">Total</span>
                <span className="font-display text-2xl font-bold text-primary">
                  {formatCurrency(totalAmount)}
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
                  <DollarSign className="mr-2 h-4 w-4" />
                )}
                Checkout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <CustomerSelectDialog
        open={showCustomerDialog}
        onOpenChange={setShowCustomerDialog}
        onSelect={setSelectedCustomer}
      />

      <PaymentDialog
        open={showPaymentDialog}
        onOpenChange={setShowPaymentDialog}
        totalAmount={totalAmount}
        customer={selectedCustomer}
        onConfirm={processPayment}
        onSelectCustomer={() => {
          setShowPaymentDialog(false);
          setShowCustomerDialog(true);
        }}
      />

      {receiptData && (
        <POSActionsDialog
          open={showActions}
          onOpenChange={setShowActions}
          saleId={receiptData.saleId}
          items={receiptData.items}
          total={receiptData.total}
          date={receiptData.date}
          cashier={receiptData.cashier}
          customerPhone={receiptData.customerPhone}
          customerName={receiptData.customerName}
          subtotal={receiptData.subtotal}
          discountAmount={receiptData.discountAmount}
          discountType={receiptData.discountType}
        />
      )}

      <CashDrawerDialog
        open={showCashDrawer}
        onOpenChange={setShowCashDrawer}
        mode={cashDrawerMode}
        onComplete={() => checkCashDrawer()}
      />

      <BarcodeScanner
        open={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScan={(barcode) => {
          const medicine = medicines.find((m) => m.barcode === barcode);
          if (medicine) {
            addToCart(medicine);
            toast({ title: 'Added', description: `${medicine.name} added to cart.` });
          } else {
            toast({ title: 'Not Found', description: `No medicine found with barcode: ${barcode}`, variant: 'destructive' });
          }
        }}
      />

      <LoyaltyRedemption
        open={showLoyaltyRedemption}
        onOpenChange={setShowLoyaltyRedemption}
        customer={selectedCustomer}
        cartTotal={subtotal - discountAmount}
        onRedeem={handleLoyaltyRedeem}
      />
    </DashboardLayout>
  );
};

export default POS;
