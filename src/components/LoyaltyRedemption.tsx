import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Gift, Star, Minus } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface LoyaltyPoints {
  id: string;
  customer_id: string;
  points: number;
  tier: string;
}

interface LoyaltyRedemptionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  cartTotal: number;
  onRedeem: (discountAmount: number, pointsUsed: number) => void;
}

const POINTS_TO_CURRENCY = 0.10; // 1 point = 0.10 BDT
const MIN_POINTS_REDEEM = 100;

const TIERS = {
  bronze: { color: 'bg-amber-700/20 text-amber-700 border-amber-700/30', multiplier: 1 },
  silver: { color: 'bg-gray-400/20 text-gray-600 border-gray-400/30', multiplier: 1.25 },
  gold: { color: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30', multiplier: 1.5 },
  platinum: { color: 'bg-purple-500/20 text-purple-600 border-purple-500/30', multiplier: 2 },
};

const LoyaltyRedemption = ({
  open,
  onOpenChange,
  customer,
  cartTotal,
  onRedeem,
}: LoyaltyRedemptionProps) => {
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyPoints | null>(null);
  const [pointsToRedeem, setPointsToRedeem] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && customer) {
      fetchLoyaltyData();
    }
  }, [open, customer]);

  const fetchLoyaltyData = async () => {
    if (!customer) return;
    
    const { data } = await supabase
      .from('loyalty_points')
      .select('*')
      .eq('customer_id', customer.id)
      .maybeSingle();
    
    setLoyaltyData(data);
    setPointsToRedeem('');
  };

  const availablePoints = loyaltyData?.points || 0;
  const maxRedeemablePoints = Math.min(availablePoints, Math.floor(cartTotal / POINTS_TO_CURRENCY));
  const pointsValue = parseInt(pointsToRedeem || '0') * POINTS_TO_CURRENCY;
  
  const canRedeem = availablePoints >= MIN_POINTS_REDEEM;
  const isValidAmount = parseInt(pointsToRedeem || '0') >= MIN_POINTS_REDEEM && 
                        parseInt(pointsToRedeem || '0') <= maxRedeemablePoints;

  const handleRedeem = async () => {
    if (!loyaltyData || !isValidAmount) return;

    setLoading(true);
    const points = parseInt(pointsToRedeem);
    const discount = points * POINTS_TO_CURRENCY;

    try {
      // Update loyalty points
      const newPoints = loyaltyData.points - points;
      const newTier = calculateTier(newPoints);

      const { error: updateError } = await supabase
        .from('loyalty_points')
        .update({ points: newPoints, tier: newTier })
        .eq('id', loyaltyData.id);

      if (updateError) throw updateError;

      // Log transaction
      await supabase.from('loyalty_transactions').insert({
        customer_id: loyaltyData.customer_id,
        points: -points,
        transaction_type: 'redemption',
        description: `Redeemed ${points} points for ${formatCurrency(discount)} discount`,
      });

      toast.success(`Redeemed ${points} points for ${formatCurrency(discount)} discount`);
      onRedeem(discount, points);
      onOpenChange(false);
    } catch (error: any) {
      toast.error('Failed to redeem points: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateTier = (points: number): string => {
    if (points >= 2500) return 'platinum';
    if (points >= 1000) return 'gold';
    if (points >= 500) return 'silver';
    return 'bronze';
  };

  const tierConfig = TIERS[(loyaltyData?.tier || 'bronze') as keyof typeof TIERS];

  if (!customer) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" />
            Redeem Loyalty Points
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer Info */}
          <div className="p-4 rounded-lg bg-muted">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{customer.name}</p>
                <p className="text-sm text-muted-foreground">{customer.phone}</p>
              </div>
              {loyaltyData && (
                <Badge variant="outline" className={tierConfig.color}>
                  <Star className="h-3 w-3 mr-1" />
                  {loyaltyData.tier.charAt(0).toUpperCase() + loyaltyData.tier.slice(1)}
                </Badge>
              )}
            </div>
          </div>

          {!loyaltyData ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground">Customer not enrolled in loyalty program</p>
              <p className="text-sm text-muted-foreground mt-1">
                Enroll them from the Loyalty Program page
              </p>
            </div>
          ) : (
            <>
              {/* Points Balance */}
              <div className="p-4 rounded-lg border border-primary/20 bg-primary/5 text-center">
                <p className="text-sm text-muted-foreground">Available Points</p>
                <p className="text-3xl font-bold text-primary">{availablePoints.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Worth up to {formatCurrency(availablePoints * POINTS_TO_CURRENCY)}
                </p>
              </div>

              {!canRedeem ? (
                <div className="text-center py-2 text-muted-foreground">
                  <p>Minimum {MIN_POINTS_REDEEM} points required to redeem</p>
                </div>
              ) : (
                <>
                  {/* Redemption Input */}
                  <div className="space-y-2">
                    <Label>Points to Redeem</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={MIN_POINTS_REDEEM}
                        max={maxRedeemablePoints}
                        value={pointsToRedeem}
                        onChange={(e) => setPointsToRedeem(e.target.value)}
                        placeholder={`${MIN_POINTS_REDEEM} - ${maxRedeemablePoints}`}
                      />
                      <Button
                        variant="outline"
                        onClick={() => setPointsToRedeem(maxRedeemablePoints.toString())}
                      >
                        Max
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Max redeemable for this order: {maxRedeemablePoints.toLocaleString()} points
                    </p>
                  </div>

                  {/* Discount Preview */}
                  {isValidAmount && (
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-center">
                      <p className="text-sm text-muted-foreground">Discount Amount</p>
                      <p className="text-xl font-bold text-success">{formatCurrency(pointsValue)}</p>
                    </div>
                  )}

                  {/* Redeem Button */}
                  <Button
                    className="w-full"
                    onClick={handleRedeem}
                    disabled={!isValidAmount || loading}
                  >
                    <Minus className="mr-2 h-4 w-4" />
                    Redeem {pointsToRedeem || 0} Points
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LoyaltyRedemption;
