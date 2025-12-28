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
import { Plus, AlertTriangle, Search, Shield } from 'lucide-react';

interface DrugInteraction {
  id: string;
  drug1_name: string;
  drug2_name: string;
  severity: string;
  description: string;
  recommendation: string | null;
  created_at: string;
}

const SEVERITY_LEVELS = ['minor', 'moderate', 'major', 'contraindicated'];

const DrugInteractions = () => {
  const { role } = useAuth();
  const [interactions, setInteractions] = useState<DrugInteraction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  // Check form
  const [checkDrug1, setCheckDrug1] = useState('');
  const [checkDrug2, setCheckDrug2] = useState('');
  const [checkResult, setCheckResult] = useState<DrugInteraction | null>(null);
  const [checkStatus, setCheckStatus] = useState<'idle' | 'checking' | 'found' | 'safe'>('idle');

  // Add form
  const [drug1Name, setDrug1Name] = useState('');
  const [drug2Name, setDrug2Name] = useState('');
  const [severity, setSeverity] = useState('moderate');
  const [description, setDescription] = useState('');
  const [recommendation, setRecommendation] = useState('');

  useEffect(() => {
    fetchInteractions();
  }, []);

  const fetchInteractions = async () => {
    setLoading(true);
    const { data } = await supabase.from('drug_interactions').select('*').order('severity', { ascending: false });
    if (data) setInteractions(data);
    setLoading(false);
  };

  const checkInteraction = async () => {
    if (!checkDrug1 || !checkDrug2) {
      toast.error('Please enter both drug names');
      return;
    }

    setCheckStatus('checking');

    const { data } = await supabase
      .from('drug_interactions')
      .select('*')
      .or(
        `and(drug1_name.ilike.%${checkDrug1}%,drug2_name.ilike.%${checkDrug2}%),and(drug1_name.ilike.%${checkDrug2}%,drug2_name.ilike.%${checkDrug1}%)`
      );

    if (data && data.length > 0) {
      setCheckResult(data[0]);
      setCheckStatus('found');
    } else {
      setCheckResult(null);
      setCheckStatus('safe');
    }
  };

  const handleSubmit = async () => {
    if (!drug1Name || !drug2Name || !description) {
      toast.error('Please fill in required fields');
      return;
    }

    const { error } = await supabase.from('drug_interactions').insert({
      drug1_name: drug1Name,
      drug2_name: drug2Name,
      severity,
      description,
      recommendation: recommendation || null,
    });

    if (error) {
      toast.error('Failed to add interaction');
      return;
    }

    toast.success('Drug interaction added');
    setDialogOpen(false);
    resetForm();
    fetchInteractions();
  };

  const resetForm = () => {
    setDrug1Name('');
    setDrug2Name('');
    setSeverity('moderate');
    setDescription('');
    setRecommendation('');
  };

  const getSeverityBadge = (sev: string) => {
    const variants: Record<string, string> = {
      minor: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      moderate: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
      major: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
      contraindicated: 'bg-red-500/10 text-red-600 border-red-500/20',
    };
    return (
      <Badge variant="outline" className={variants[sev] || ''}>
        {sev}
      </Badge>
    );
  };

  const filteredInteractions = interactions.filter(
    (i) =>
      i.drug1_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.drug2_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Drug Interaction Checker</h1>
            <p className="text-muted-foreground">Check for potential drug interactions and warnings</p>
          </div>
          {role === 'admin' && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Interaction
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Drug Interaction</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Drug 1 *</Label>
                      <Input value={drug1Name} onChange={(e) => setDrug1Name(e.target.value)} placeholder="e.g., Warfarin" />
                    </div>
                    <div className="space-y-2">
                      <Label>Drug 2 *</Label>
                      <Input value={drug2Name} onChange={(e) => setDrug2Name(e.target.value)} placeholder="e.g., Aspirin" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Severity *</Label>
                    <Select value={severity} onValueChange={setSeverity}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SEVERITY_LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level.charAt(0).toUpperCase() + level.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Description *</Label>
                    <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the interaction..." />
                  </div>

                  <div className="space-y-2">
                    <Label>Recommendation</Label>
                    <Textarea value={recommendation} onChange={(e) => setRecommendation(e.target.value)} placeholder="Clinical recommendation..." />
                  </div>

                  <Button onClick={handleSubmit} className="w-full">
                    Add Interaction
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Interaction Checker */}
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Quick Interaction Check
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Input
                placeholder="Enter first drug name..."
                value={checkDrug1}
                onChange={(e) => {
                  setCheckDrug1(e.target.value);
                  setCheckStatus('idle');
                }}
                className="flex-1"
              />
              <Input
                placeholder="Enter second drug name..."
                value={checkDrug2}
                onChange={(e) => {
                  setCheckDrug2(e.target.value);
                  setCheckStatus('idle');
                }}
                className="flex-1"
              />
              <Button onClick={checkInteraction} disabled={checkStatus === 'checking'}>
                <Search className="mr-2 h-4 w-4" />
                Check
              </Button>
            </div>

            {checkStatus === 'found' && checkResult && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-6 w-6 text-destructive mt-0.5" />
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-destructive">Interaction Found!</span>
                      {getSeverityBadge(checkResult.severity)}
                    </div>
                    <p className="text-sm">
                      <strong>{checkResult.drug1_name}</strong> + <strong>{checkResult.drug2_name}</strong>
                    </p>
                    <p className="text-sm">{checkResult.description}</p>
                    {checkResult.recommendation && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Recommendation:</strong> {checkResult.recommendation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {checkStatus === 'safe' && (
              <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                <div className="flex items-center gap-3">
                  <Shield className="h-6 w-6 text-success" />
                  <div>
                    <span className="font-semibold text-success">No Known Interaction</span>
                    <p className="text-sm text-muted-foreground">
                      No interaction found between these drugs in the database. Always consult clinical resources for comprehensive checks.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Interactions Database */}
        <Card>
          <CardHeader>
            <CardTitle>Interactions Database</CardTitle>
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search drugs..."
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
                  <TableHead>Drug 1</TableHead>
                  <TableHead>Drug 2</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : filteredInteractions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      <div className="space-y-2">
                        <p>No interactions in database</p>
                        <p className="text-xs">Try adding common interactions like:</p>
                        <p className="text-xs">Warfarin + Aspirin (Major), Metformin + Alcohol (Moderate)</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInteractions.map((interaction) => (
                    <TableRow key={interaction.id}>
                      <TableCell className="font-medium">{interaction.drug1_name}</TableCell>
                      <TableCell className="font-medium">{interaction.drug2_name}</TableCell>
                      <TableCell>{getSeverityBadge(interaction.severity)}</TableCell>
                      <TableCell className="max-w-md">{interaction.description}</TableCell>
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

export default DrugInteractions;
