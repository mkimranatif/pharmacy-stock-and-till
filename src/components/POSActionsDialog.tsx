import { useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, FileText, Tag, MessageCircle, MessageSquare, Eye } from 'lucide-react';
import Receipt from './Receipt';
import LabelPrinter from './LabelPrinter';
import PrintPreviewDialog from './PrintPreviewDialog';
import { toast } from 'sonner';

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
  const labelsRef = useRef<HTMLDivElement>(null);
  const [showPreview, setShowPreview] = useState(false);

  const handlePrintLabels = () => {
    const printContent = labelsRef.current;
    if (!printContent) {
      toast.error('No labels to print');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      toast.error('Please allow popups to print labels');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Labels - ${saleId.slice(0, 8).toUpperCase()}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; font-size: 10px; padding: 10px; }
            .label { 
              border: 1px solid #333; 
              padding: 8px; 
              margin-bottom: 10px; 
              page-break-inside: avoid;
              width: 50mm;
            }
            .pharmacy-name { font-weight: bold; font-size: 11px; margin-bottom: 4px; }
            .medicine-name { font-weight: bold; font-size: 12px; margin: 4px 0; }
            .dosage { margin: 4px 0; font-size: 10px; }
            .patient { font-size: 9px; margin-top: 6px; }
            .date { font-size: 8px; color: #666; }
            @media print {
              @page { margin: 5mm; size: 50mm auto; }
              .label { border: 1px solid #000; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 200);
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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Sale Complete!</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Print Options */}
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={() => setShowPreview(true)} className="h-20 flex-col gap-2">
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

            {/* Hidden Labels for Printing */}
            {labelItems.length > 0 && (
              <div className="absolute -left-[9999px] top-0">
                <LabelPrinter
                  ref={labelsRef}
                  items={labelItems}
                  patientName={customerName}
                  date={date}
                />
              </div>
            )}
          </div>

          <Button onClick={() => onOpenChange(false)} className="w-full mt-2">
            Done
          </Button>
        </DialogContent>
      </Dialog>

      {/* Print Preview Dialog */}
      <PrintPreviewDialog
        open={showPreview}
        onOpenChange={setShowPreview}
        saleId={saleId}
        items={items}
        total={total}
        date={date}
        cashier={cashier}
        subtotal={subtotal}
        discountAmount={discountAmount}
        discountType={discountType}
      />
    </>
  );
};

export default POSActionsDialog;
