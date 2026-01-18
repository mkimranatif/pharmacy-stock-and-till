import { forwardRef, useRef, useImperativeHandle } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X, Usb } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface ReceiptItem {
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface PrintPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saleId: string;
  items: ReceiptItem[];
  total: number;
  date: Date;
  cashier?: string;
  subtotal?: number;
  discountAmount?: number;
  discountType?: string | null;
}

const PrintPreviewDialog = ({
  open,
  onOpenChange,
  saleId,
  items,
  total,
  date,
  cashier,
  subtotal,
  discountAmount,
  discountType,
}: PrintPreviewDialogProps) => {
  const previewRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = previewRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      toast.error('Please allow popups to print');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${saleId.slice(0, 8).toUpperCase()}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: monospace; font-size: 12px; padding: 10px; width: 80mm; }
            .header { text-align: center; margin-bottom: 16px; }
            .header h1 { font-size: 16px; font-weight: bold; }
            .header p { font-size: 10px; }
            .divider { border-top: 1px dashed #666; margin: 8px 0; }
            .info-row { display: flex; justify-content: space-between; font-size: 10px; margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th { text-align: left; border-bottom: 1px solid #999; padding: 4px 2px; }
            th:nth-child(2), th:nth-child(3), th:nth-child(4) { text-align: right; }
            td { padding: 4px 2px; border-bottom: 1px solid #eee; }
            td:nth-child(2), td:nth-child(3), td:nth-child(4) { text-align: right; }
            .item-name { max-width: 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .totals { margin-top: 8px; }
            .total-row { display: flex; justify-content: space-between; font-size: 11px; margin: 2px 0; }
            .total-row.discount { color: #dc2626; }
            .total-row.grand { font-size: 13px; font-weight: bold; margin-top: 4px; }
            .footer { text-align: center; font-size: 10px; margin-top: 16px; }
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
    
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 200);
  };

  const generateESCPOS = (): Uint8Array => {
    const ESC = 0x1B;
    const GS = 0x1D;
    const LF = 0x0A;
    
    const encoder = new TextEncoder();
    const commands: number[] = [];
    
    // Initialize printer
    commands.push(ESC, 0x40); // ESC @ - Initialize
    
    // Center align
    commands.push(ESC, 0x61, 0x01); // ESC a 1 - Center
    
    // Bold on, double height
    commands.push(ESC, 0x45, 0x01); // ESC E 1 - Bold on
    commands.push(GS, 0x21, 0x11); // GS ! 17 - Double width/height
    commands.push(...encoder.encode('PHARMACY'));
    commands.push(LF);
    
    // Normal size
    commands.push(GS, 0x21, 0x00);
    commands.push(ESC, 0x45, 0x00); // Bold off
    commands.push(...encoder.encode('Your Health, Our Priority'));
    commands.push(LF);
    commands.push(...encoder.encode('Tel: +91 XXXXXXXXXX'));
    commands.push(LF);
    
    // Divider
    commands.push(...encoder.encode('--------------------------------'));
    commands.push(LF);
    
    // Left align
    commands.push(ESC, 0x61, 0x00);
    
    // Receipt info
    commands.push(...encoder.encode(`Receipt #: ${saleId.slice(0, 8).toUpperCase()}`));
    commands.push(LF);
    commands.push(...encoder.encode(`Date: ${format(date, 'dd/MM/yyyy')}`));
    commands.push(LF);
    commands.push(...encoder.encode(`Time: ${format(date, 'HH:mm:ss')}`));
    commands.push(LF);
    if (cashier) {
      commands.push(...encoder.encode(`Cashier: ${cashier}`));
      commands.push(LF);
    }
    
    // Divider
    commands.push(...encoder.encode('--------------------------------'));
    commands.push(LF);
    
    // Header
    commands.push(...encoder.encode('Item            Qty  Price  Total'));
    commands.push(LF);
    commands.push(...encoder.encode('--------------------------------'));
    commands.push(LF);
    
    // Items
    items.forEach(item => {
      const name = item.name.substring(0, 14).padEnd(14);
      const qty = String(item.quantity).padStart(3);
      const price = item.unit_price.toFixed(0).padStart(6);
      const itemTotal = item.subtotal.toFixed(0).padStart(6);
      commands.push(...encoder.encode(`${name}${qty}${price}${itemTotal}`));
      commands.push(LF);
    });
    
    // Divider
    commands.push(...encoder.encode('--------------------------------'));
    commands.push(LF);
    
    // Totals
    if (discountAmount && discountAmount > 0) {
      const subTotalVal = subtotal || total + discountAmount;
      commands.push(...encoder.encode(`Subtotal:`.padEnd(20) + `₹${subTotalVal.toFixed(2)}`.padStart(12)));
      commands.push(LF);
      commands.push(...encoder.encode(`Discount:`.padEnd(20) + `-₹${discountAmount.toFixed(2)}`.padStart(12)));
      commands.push(LF);
    }
    
    // Grand total - Bold
    commands.push(ESC, 0x45, 0x01);
    commands.push(GS, 0x21, 0x01); // Double width
    commands.push(...encoder.encode(`TOTAL:`.padEnd(10) + `₹${total.toFixed(2)}`.padStart(10)));
    commands.push(LF);
    commands.push(GS, 0x21, 0x00);
    commands.push(ESC, 0x45, 0x00);
    
    // Divider
    commands.push(...encoder.encode('--------------------------------'));
    commands.push(LF);
    
    // Footer - Center
    commands.push(ESC, 0x61, 0x01);
    commands.push(...encoder.encode('Thank you for your purchase!'));
    commands.push(LF);
    commands.push(...encoder.encode('Get well soon!'));
    commands.push(LF);
    commands.push(LF);
    commands.push(LF);
    
    // Cut paper
    commands.push(GS, 0x56, 0x00); // GS V 0 - Full cut
    
    return new Uint8Array(commands);
  };

  const handleThermalPrint = async () => {
    try {
      // Check if Web Serial API is available
      if (!('serial' in navigator)) {
        toast.error('Web Serial API not supported. Use Chrome/Edge browser.');
        return;
      }

      // Request serial port
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });

      const writer = port.writable.getWriter();
      const data = generateESCPOS();
      
      await writer.write(data);
      writer.releaseLock();
      await port.close();

      toast.success('Receipt printed to thermal printer!');
    } catch (error: any) {
      if (error.name === 'NotFoundError') {
        toast.info('No printer selected');
      } else {
        console.error('Thermal print error:', error);
        toast.error('Failed to print. Check printer connection.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Print Preview</DialogTitle>
        </DialogHeader>

        {/* Preview Area */}
        <div className="bg-white border rounded-lg p-4 shadow-inner max-h-[50vh] overflow-auto">
          <div ref={previewRef} className="text-black font-mono text-xs" style={{ width: '72mm' }}>
            {/* Header */}
            <div className="header">
              <h1>PHARMACY</h1>
              <p>Your Health, Our Priority</p>
              <p>Tel: +91 XXXXXXXXXX</p>
            </div>

            <div className="divider" />

            {/* Sale Info */}
            <div className="info-row">
              <span>Receipt #:</span>
              <span>{saleId.slice(0, 8).toUpperCase()}</span>
            </div>
            <div className="info-row">
              <span>Date:</span>
              <span>{format(date, 'dd/MM/yyyy')}</span>
            </div>
            <div className="info-row">
              <span>Time:</span>
              <span>{format(date, 'HH:mm:ss')}</span>
            </div>
            {cashier && (
              <div className="info-row">
                <span>Cashier:</span>
                <span>{cashier}</span>
              </div>
            )}

            <div className="divider" />

            {/* Items Table */}
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index}>
                    <td className="item-name">{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>₹{Number(item.unit_price).toFixed(2)}</td>
                    <td>₹{Number(item.subtotal).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="divider" />

            {/* Totals */}
            <div className="totals">
              {discountAmount && discountAmount > 0 ? (
                <>
                  <div className="total-row">
                    <span>Subtotal:</span>
                    <span>₹{(subtotal || total + discountAmount).toFixed(2)}</span>
                  </div>
                  <div className="total-row discount">
                    <span>Discount {discountType === 'percent' ? '(%)' : '(₹)'}:</span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                  <div className="total-row grand">
                    <span>TOTAL:</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="total-row grand">
                  <span>TOTAL:</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="divider" />

            {/* Footer */}
            <div className="footer">
              <p>Thank you for your purchase!</p>
              <p>Get well soon!</p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="gap-2">
            <X className="h-4 w-4" />
            Cancel
          </Button>
          <Button variant="outline" onClick={handleThermalPrint} className="gap-2">
            <Usb className="h-4 w-4" />
            Thermal Print
          </Button>
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PrintPreviewDialog;
