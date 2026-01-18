import { useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, FileText, Tag, MessageCircle, MessageSquare } from 'lucide-react';
import Receipt from './Receipt';
import LabelPrinter from './LabelPrinter';

interface ReceiptItem {
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  dosage_instructions?: string;
}

interface POSActionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saleId: string;
  items: ReceiptItem[];
  total: number;
  date: Date;
  cashier: string;
  customerPhone?: string;
  customerName?: string;
  subtotal?: number;
  discountAmount?: number;
  discountType?: string | null;
}

const POSActionsDialog = ({
  open,
  onOpenChange,
  saleId,
  items,
  total,
  date,
  cashier,
  customerPhone,
  customerName,
  subtotal,
  discountAmount,
  discountType,
}: POSActionsDialogProps) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  const handlePrintInvoice = () => {
    const printContent = receiptRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      alert('Please allow popups for this website to print invoices.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${saleId.slice(0, 8).toUpperCase()}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: monospace; font-size: 12px; padding: 10px; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
            .text-xs { font-size: 10px; }
            .text-sm { font-size: 11px; }
            .text-lg { font-size: 14px; }
            .font-bold { font-weight: bold; }
            .mb-4 { margin-bottom: 16px; }
            .mb-3 { margin-bottom: 12px; }
            .mt-1 { margin-top: 4px; }
            .my-2 { margin-top: 8px; margin-bottom: 8px; }
            .my-4 { margin-top: 16px; margin-bottom: 16px; }
            .py-1 { padding-top: 4px; padding-bottom: 4px; }
            .p-6 { padding: 24px; }
            .w-full { width: 100%; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .border-t { border-top: 1px dashed #999; }
            .border-b { border-bottom: 1px solid #ddd; }
            .border-dashed { border-style: dashed; }
            .border-gray-400 { border-color: #999; }
            .border-gray-300 { border-color: #ccc; }
            .border-gray-200 { border-color: #eee; }
            .text-green-600 { color: #16a34a; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 4px 2px; }
            .max-w-\\[100px\\] { max-width: 100px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            @media print {
              @page { margin: 0; size: 80mm auto; }
              body { margin: 0; padding: 5px; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    
    // Wait for content to load before printing
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    
    // Fallback for browsers that don't trigger onload
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  };

  const handlePrintLabels = () => {
    const printContent = labelsRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Labels - ${saleId.slice(0, 8).toUpperCase()}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; font-size: 9px; padding: 10px; }
            @media print {
              @page { margin: 5mm; size: 50mm 25mm; }
            }
          </style>
        </head>
        <body>
          ${printContent.outerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const handleWhatsApp = () => {
    if (!customerPhone) return;
    
    let message = `Thank you for your purchase!%0A%0A` +
      `Receipt: ${saleId.slice(0, 8).toUpperCase()}%0A` +
      `Date: ${date.toLocaleDateString()}%0A%0A` +
      `Items:%0A` +
      items.map(i => `• ${i.name} x${i.quantity} - ₹${i.subtotal.toFixed(2)}`).join('%0A');
    
    if (discountAmount && discountAmount > 0) {
      message += `%0A%0ASubtotal: ₹${(subtotal || total + discountAmount).toFixed(2)}`;
      message += `%0ADiscount: -₹${discountAmount.toFixed(2)}`;
    }
    
    message += `%0A%0ATotal: ₹${total.toFixed(2)}%0A%0A` +
      `Thank you for choosing us!`;
    
    const cleanPhone = customerPhone.replace(/\D/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const handleSMS = () => {
    if (!customerPhone) return;
    
    const message = `Thank you! Receipt: ${saleId.slice(0, 8).toUpperCase()}, Total: ₹${total.toFixed(2)}. Get well soon! - PHARMACY`;
    window.open(`sms:${customerPhone}?body=${encodeURIComponent(message)}`, '_blank');
  };

  const labelItems = items
    .filter(i => i.dosage_instructions)
    .map(i => ({
      name: i.name,
      dosage_instructions: i.dosage_instructions || 'As directed',
      quantity: i.quantity,
    }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Sale Complete!</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Print Options */}
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={handlePrintInvoice} className="h-20 flex-col gap-2">
              <FileText className="h-6 w-6" />
              <span>Print Invoice</span>
            </Button>
            <Button 
              onClick={handlePrintLabels} 
              variant="outline" 
              className="h-20 flex-col gap-2"
              disabled={labelItems.length === 0}
            >
              <Tag className="h-6 w-6" />
              <span>Print Labels</span>
              {labelItems.length > 0 && (
                <span className="text-xs text-muted-foreground">({labelItems.length} items)</span>
              )}
            </Button>
          </div>

          {/* Messaging Options */}
          <div className="grid grid-cols-2 gap-3">
            <Button 
              onClick={handleWhatsApp} 
              variant="outline" 
              className="h-16 flex-col gap-1 bg-green-50 hover:bg-green-100 border-green-200"
              disabled={!customerPhone}
            >
              <MessageCircle className="h-5 w-5 text-green-600" />
              <span className="text-green-700">WhatsApp</span>
            </Button>
            <Button 
              onClick={handleSMS} 
              variant="outline" 
              className="h-16 flex-col gap-1 bg-blue-50 hover:bg-blue-100 border-blue-200"
              disabled={!customerPhone}
            >
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <span className="text-blue-700">SMS</span>
            </Button>
          </div>

          {!customerPhone && (
            <p className="text-xs text-center text-muted-foreground">
              Select a customer to enable messaging options
            </p>
          )}

        {/* Hidden Receipt for Printing - using absolute positioning to keep it rendered but off-screen */}
          <div className="absolute -left-[9999px] top-0">
            <Receipt
              ref={receiptRef}
              saleId={saleId}
              items={items}
              total={total}
              date={date}
              cashier={cashier}
              subtotal={subtotal}
              discountAmount={discountAmount}
              discountType={discountType}
            />
            {labelItems.length > 0 && (
              <LabelPrinter
                ref={labelsRef}
                items={labelItems}
                patientName={customerName}
                date={date}
              />
            )}
          </div>
        </div>

        <Button onClick={() => onOpenChange(false)} className="w-full mt-2">
          Done
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default POSActionsDialog;
