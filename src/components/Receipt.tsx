import { forwardRef, useState, useEffect } from 'react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

interface ReceiptItem {
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface ReceiptProps {
  saleId: string;
  items: ReceiptItem[];
  total: number;
  date: Date;
  cashier?: string;
  subtotal?: number;
  discountAmount?: number;
  discountType?: string | null;
}

interface PharmacyInfo {
  name: string;
  address: string;
  phone: string;
}

const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  ({ saleId, items, total, date, cashier, subtotal, discountAmount, discountType }, ref) => {
    const [pharmacy, setPharmacy] = useState<PharmacyInfo>({ 
      name: 'A - Pharma', 
      address: '', 
      phone: '+880 1XXX-XXXXXX' 
    });

    useEffect(() => {
      const fetchPharmacyInfo = async () => {
        const { data } = await supabase
          .from('system_settings')
          .select('key, value')
          .in('key', ['pharmacy_name', 'pharmacy_address', 'pharmacy_phone']);
        
        if (data) {
          const info: PharmacyInfo = { ...pharmacy };
          data.forEach((s) => {
            const value = typeof s.value === 'string' ? s.value : String(s.value || '');
            if (s.key === 'pharmacy_name' && value) info.name = value;
            if (s.key === 'pharmacy_address' && value) info.address = value;
            if (s.key === 'pharmacy_phone' && value) info.phone = value;
          });
          setPharmacy(info);
        }
      };
      fetchPharmacyInfo();
    }, []);

    return (
      <div
        ref={ref}
        className="bg-white p-6 text-black"
        style={{
          width: '80mm',
          fontFamily: 'monospace',
          fontSize: '12px',
        }}
      >
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-lg font-bold">{pharmacy.name}</h1>
          <p className="text-xs">Your Health, Our Priority</p>
          {pharmacy.address && <p className="text-xs">{pharmacy.address}</p>}
          <p className="text-xs mt-1">Tel: {pharmacy.phone}</p>
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Sale Info */}
        <div className="text-xs mb-3">
          <div className="flex justify-between">
            <span>Receipt #:</span>
            <span>{saleId.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{format(date, 'dd/MM/yyyy')}</span>
          </div>
          <div className="flex justify-between">
            <span>Time:</span>
            <span>{format(date, 'HH:mm:ss')}</span>
          </div>
          {cashier && (
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{cashier}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Items */}
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-300">
              <th className="text-left py-1">Item</th>
              <th className="text-center py-1">Qty</th>
              <th className="text-right py-1">Price</th>
              <th className="text-right py-1">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b border-gray-200">
                <td className="py-1 max-w-[100px] truncate">{item.name}</td>
                <td className="text-center py-1">{item.quantity}</td>
                <td className="text-right py-1">৳{Number(item.unit_price).toFixed(2)}</td>
                <td className="text-right py-1">৳{Number(item.subtotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Subtotal, Discount, Total */}
        {discountAmount && discountAmount > 0 ? (
          <>
            <div className="flex justify-between text-xs">
              <span>Subtotal:</span>
              <span>৳{(subtotal || total + discountAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-red-600">
              <span>Discount {discountType === 'percent' ? '(%)' : '(৳)'}:</span>
              <span>-৳{discountAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold mt-1">
              <span>TOTAL:</span>
              <span>৳{total.toFixed(2)}</span>
            </div>
          </>
        ) : (
          <div className="flex justify-between text-sm font-bold">
            <span>TOTAL:</span>
            <span>৳{total.toFixed(2)}</span>
          </div>
        )}

        <div className="border-t border-dashed border-gray-400 my-4" />

        {/* Footer */}
        <div className="text-center text-xs">
          <p>Thank you for your purchase!</p>
          <p className="mt-1">Get well soon!</p>
        </div>
      </div>
    );
  }
);

Receipt.displayName = 'Receipt';

export default Receipt;
