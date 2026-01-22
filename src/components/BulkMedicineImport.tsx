import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Upload, FileSpreadsheet, CheckCircle, XCircle, AlertTriangle, Loader2, Download } from 'lucide-react';

interface ParsedMedicine {
  name: string;
  batch_number: string;
  barcode?: string;
  quantity: number;
  purchase_price: number;
  selling_price: number;
  expiry_date: string;
  low_stock_threshold: number;
  isValid: boolean;
  errors: string[];
}

interface BulkMedicineImportProps {
  onImportComplete: () => void;
}

const BulkMedicineImport = ({ onImportComplete }: BulkMedicineImportProps) => {
  const [open, setOpen] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedMedicine[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseCSV = (content: string): ParsedMedicine[] => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
    
    // Map common header variations
    const headerMap: Record<string, string> = {
      'name': 'name',
      'medicine name': 'name',
      'medicine': 'name',
      'batch': 'batch_number',
      'batch number': 'batch_number',
      'batch_number': 'batch_number',
      'barcode': 'barcode',
      'sku': 'barcode',
      'quantity': 'quantity',
      'qty': 'quantity',
      'stock': 'quantity',
      'purchase price': 'purchase_price',
      'purchase_price': 'purchase_price',
      'cost': 'purchase_price',
      'cost price': 'purchase_price',
      'selling price': 'selling_price',
      'selling_price': 'selling_price',
      'price': 'selling_price',
      'mrp': 'selling_price',
      'expiry': 'expiry_date',
      'expiry date': 'expiry_date',
      'expiry_date': 'expiry_date',
      'exp date': 'expiry_date',
      'low stock': 'low_stock_threshold',
      'low_stock_threshold': 'low_stock_threshold',
      'threshold': 'low_stock_threshold',
    };

    const columnIndices: Record<string, number> = {};
    headers.forEach((h, i) => {
      const mapped = headerMap[h];
      if (mapped) columnIndices[mapped] = i;
    });

    const medicines: ParsedMedicine[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length < 2 || values.every(v => !v)) continue;

      const errors: string[] = [];
      
      const name = values[columnIndices['name']] || '';
      const batch_number = values[columnIndices['batch_number']] || `BATCH-${Date.now()}-${i}`;
      const barcode = values[columnIndices['barcode']] || undefined;
      const quantity = parseInt(values[columnIndices['quantity']] || '0');
      const purchase_price = parseFloat(values[columnIndices['purchase_price']] || '0');
      const selling_price = parseFloat(values[columnIndices['selling_price']] || '0');
      const expiry_date = values[columnIndices['expiry_date']] || '';
      const low_stock_threshold = parseInt(values[columnIndices['low_stock_threshold']] || '10');

      if (!name) errors.push('Name is required');
      if (isNaN(quantity) || quantity < 0) errors.push('Invalid quantity');
      if (isNaN(purchase_price) || purchase_price < 0) errors.push('Invalid purchase price');
      if (isNaN(selling_price) || selling_price < 0) errors.push('Invalid selling price');
      if (!expiry_date || isNaN(Date.parse(expiry_date))) errors.push('Invalid expiry date');

      medicines.push({
        name,
        batch_number,
        barcode,
        quantity: isNaN(quantity) ? 0 : quantity,
        purchase_price: isNaN(purchase_price) ? 0 : purchase_price,
        selling_price: isNaN(selling_price) ? 0 : selling_price,
        expiry_date: expiry_date ? new Date(expiry_date).toISOString().split('T')[0] : '',
        low_stock_threshold: isNaN(low_stock_threshold) ? 10 : low_stock_threshold,
        isValid: errors.length === 0,
        errors,
      });
    }

    return medicines;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setFileName(file.name);

    try {
      const content = await file.text();
      const parsed = parseCSV(content);
      setParsedData(parsed);
      
      if (parsed.length === 0) {
        toast.error('No valid data found in file');
      } else {
        const valid = parsed.filter(p => p.isValid).length;
        toast.info(`Found ${parsed.length} items (${valid} valid)`);
      }
    } catch (error) {
      toast.error('Failed to parse file');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    const validItems = parsedData.filter(p => p.isValid);
    if (validItems.length === 0) {
      toast.error('No valid items to import');
      return;
    }

    setIsImporting(true);

    try {
      const { error } = await supabase.from('medicines').insert(
        validItems.map(item => ({
          name: item.name,
          batch_number: item.batch_number,
          barcode: item.barcode || null,
          quantity: item.quantity,
          purchase_price: item.purchase_price,
          selling_price: item.selling_price,
          expiry_date: item.expiry_date,
          low_stock_threshold: item.low_stock_threshold,
        }))
      );

      if (error) throw error;

      toast.success(`Successfully imported ${validItems.length} medicines`);
      setOpen(false);
      setParsedData([]);
      setFileName('');
      onImportComplete();
    } catch (error: any) {
      toast.error(`Import failed: ${error.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const downloadTemplate = () => {
    const template = `Name,Batch Number,Barcode,Quantity,Purchase Price,Selling Price,Expiry Date,Low Stock Threshold
Paracetamol 500mg,BATCH001,8901234567890,100,5.00,8.00,2025-12-31,20
Amoxicillin 250mg,BATCH002,,50,15.00,22.00,2025-06-30,10`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medicine_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validCount = parsedData.filter(p => p.isValid).length;
  const invalidCount = parsedData.filter(p => !p.isValid).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" />
          Bulk Import
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Bulk Medicine Import
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple medicines at once
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* Upload Section */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label htmlFor="csv-file" className="sr-only">Choose CSV file</Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleFileUpload}
                disabled={isLoading}
              />
            </div>
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="mr-2 h-4 w-4" />
              Template
            </Button>
          </div>

          {fileName && (
            <Alert>
              <FileSpreadsheet className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>File: {fileName}</span>
                {parsedData.length > 0 && (
                  <div className="flex gap-2">
                    <Badge className="bg-success text-success-foreground">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {validCount} valid
                    </Badge>
                    {invalidCount > 0 && (
                      <Badge variant="destructive">
                        <XCircle className="h-3 w-3 mr-1" />
                        {invalidCount} invalid
                      </Badge>
                    )}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Preview Table */}
          {parsedData.length > 0 && (
            <div className="flex-1 overflow-auto border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">Status</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Errors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 50).map((item, index) => (
                    <TableRow key={index} className={!item.isValid ? 'bg-destructive/5' : ''}>
                      <TableCell>
                        {item.isValid ? (
                          <CheckCircle className="h-4 w-4 text-success" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{item.name || '-'}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{item.batch_number}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">৳{item.purchase_price.toFixed(2)}</TableCell>
                      <TableCell className="text-right">৳{item.selling_price.toFixed(2)}</TableCell>
                      <TableCell>{item.expiry_date || '-'}</TableCell>
                      <TableCell>
                        {item.errors.length > 0 && (
                          <span className="text-xs text-destructive">{item.errors.join(', ')}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {parsedData.length > 50 && (
                <div className="p-2 text-center text-sm text-muted-foreground border-t">
                  Showing first 50 of {parsedData.length} items
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={validCount === 0 || isImporting}
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Import {validCount} Items
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkMedicineImport;
