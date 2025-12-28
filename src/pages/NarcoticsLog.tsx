import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Lock, FileText, Search } from 'lucide-react';

interface Medicine {
  id: string;
  name: string;
  quantity: number;
}

interface NarcoticEntry {
  id: string;
  medicine_id: string | null;
  medicine_name: string;
  transaction_type: string;
  quantity: number;
  balance_after: number;
  patient_name: string | null;
  prescription_number: string | null;
  prescriber_name: string | null;
  witness_name: string | null;
  notes: string | null;
  created_at: string;
}

const TRANSACTION_TYPES = ['received', 'dispensed', 'destroyed', 'returned', 'adjustment'];

const NarcoticsLog = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<NarcoticEntry[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  const [selectedMedicine, setSelectedMedicine] = useState('');
  const [transactionType, setTransactionType] = useState('dispensed');
  const [quantity, setQuantity] = useState('');
  const [patientName, setPatientName] = useState('');
  const [prescriptionNumber, setPrescriptionNumber] = useState('');
  const [prescriberName, setPrescriberName] = useState('');
  const [witnessName, setWitnessName] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [entriesRes, medicinesRes] = await Promise.all([
      supabase.from('narcotics_log').select('*').order('created_at', { ascending: false }),
      supabase.from('medicines').select('id, name, quantity'),
    ]);

    if (entriesRes.data) setEntries(entriesRes.data);
    if (medicinesRes.data) setMedicines(medicinesRes.data);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!selectedMedicine || !quantity || parseInt(quantity) <= 0) {
      toast.error('Please fill in required fields');
      return;
    }

    if (transactionType === 'dispensed' && (!patientName || !prescriptionNumber || !prescriberName)) {
      toast.error('Dispensing requires patient, prescription, and prescriber info');
      return;
    }

    const medicine = medicines.find((m) => m.id === selectedMedicine);
    if (!medicine) return;

    const qty = parseInt(quantity);
    let newBalance = medicine.quantity;

    if (transactionType === 'received') {
      newBalance += qty;
    } else if (transactionType === 'dispensed' || transactionType === 'destroyed') {
      if (qty > medicine.quantity) {
        toast.error('Quantity exceeds available stock');
        return;
      }
      newBalance -= qty;
    }

    // Create log entry
    const { error: logError } = await supabase.from('narcotics_log').insert({
      medicine_id: selectedMedicine,
      medicine_name: medicine.name,
      transaction_type: transactionType,
      quantity: qty,
      balance_after: newBalance,
      patient_name: patientName || null,
      prescription_number: prescriptionNumber || null,
      prescriber_name: prescriberName || null,
      witness_name: witnessName || null,
      notes: notes || null,
      user_id: user?.id,
    });

    if (logError) {
      toast.error('Failed to create log entry');
      return;
    }

    // Update medicine quantity
    await supabase.from('medicines').update({ quantity: newBalance }).eq('id', selectedMedicine);

    toast.success('Narcotics log entry created');
    setDialogOpen(false);
    resetForm();
    fetchData();
  };

  const resetForm = () => {
    setSelectedMedicine('');
    setTransactionType('dispensed');
    setQuantity('');
    setPatientName('');
    setPrescriptionNumber('');
    setPrescriberName('');
    setWitnessName('');
    setNotes('');
  };

  const getTypeBadge = (type: string) => {
    const variants: Record<string, string> = {
      received: 'bg-green-500/10 text-green-600 border-green-500/20',
      dispensed: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      destroyed: 'bg-red-500/10 text-red-600 border-red-500/20',
      returned: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
      adjustment: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
    };
    return (
      <Badge variant="outline" className={variants[type] || ''}>
        {type}
      </Badge>
    );
  };

  const filteredEntries = entries.filter(
    (e) =>
      e.medicine_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.prescription_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Lock className="h-8 w-8 text-destructive" />
              Controlled Substances Log
            </h1>
            <p className="text-muted-foreground">Digital logbook for narcotics and controlled medications</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Log Controlled Substance Transaction
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Medication *</Label>
                  <Select value={selectedMedicine} onValueChange={setSelectedMedicine}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select medication" />
                    </SelectTrigger>
                    <SelectContent>
                      {medicines.map((med) => (
                        <SelectItem key={med.id} value={med.id}>
                          {med.name} (Stock: {med.quantity})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Transaction Type *</Label>
                    <Select value={transactionType} onValueChange={setTransactionType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSACTION_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Quantity *</Label>
                    <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                  </div>
                </div>

                {transactionType === 'dispensed' && (
                  <>
                    <div className="space-y-2">
                      <Label>Patient Name *</Label>
                      <Input value={patientName} onChange={(e) => setPatientName(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Prescription Number *</Label>
                        <Input value={prescriptionNumber} onChange={(e) => setPrescriptionNumber(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label>Prescriber Name *</Label>
                        <Input value={prescriberName} onChange={(e) => setPrescriberName(e.target.value)} />
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label>Witness Name</Label>
                  <Input value={witnessName} onChange={(e) => setWitnessName(e.target.value)} placeholder="Required for destruction" />
                </div>

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes..." />
                </div>

                <Button onClick={handleSubmit} className="w-full">
                  <Lock className="mr-2 h-4 w-4" />
                  Submit Entry
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Transaction Log</CardTitle>
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by medicine, patient, or prescription..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date/Time</TableHead>
                  <TableHead>Medication</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Rx #</TableHead>
                  <TableHead>Prescriber</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : filteredEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      <div className="space-y-2">
                        <p>No controlled substance entries</p>
                        <p className="text-xs">All dispensed, received, or destroyed narcotics will appear here.</p>
                        <p className="text-xs">Examples: Morphine, Codeine, Diazepam, etc.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEntries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="text-sm">
                        {new Date(entry.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium">{entry.medicine_name}</TableCell>
                      <TableCell>{getTypeBadge(entry.transaction_type)}</TableCell>
                      <TableCell>{entry.quantity}</TableCell>
                      <TableCell>{entry.balance_after}</TableCell>
                      <TableCell>{entry.patient_name || '-'}</TableCell>
                      <TableCell className="font-mono text-sm">{entry.prescription_number || '-'}</TableCell>
                      <TableCell>{entry.prescriber_name || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default NarcoticsLog;
