import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Wallet, DollarSign, AlertTriangle, CheckCircle, Clock, ArrowUpDown } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';

interface CashSession {
  id: string;
  user_id: string;
  opening_balance: number;
  closing_balance: number | null;
  expected_balance: number | null;
  discrepancy: number | null;
  shift_date: string;
  opened_at: string;
  closed_at: string | null;
  notes: string | null;
  status: string;
  profile?: { full_name: string };
}

const CashDrawer = () => {
  const { role } = useAuth();
  const [sessions, setSessions] = useState<CashSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    const { data } = await supabase
      .from('cash_drawer_sessions')
      .select('*')
      .order('opened_at', { ascending: false })
      .limit(100);
    
    if (data) setSessions(data);
    setLoading(false);
  };

  const openSessions = sessions.filter(s => s.status === 'open');
  const closedSessions = sessions.filter(s => s.status === 'closed');
  
  const totalDiscrepancy = closedSessions.reduce((sum, s) => sum + (s.discrepancy || 0), 0);
  const shortages = closedSessions.filter(s => (s.discrepancy || 0) < 0);
  const overages = closedSessions.filter(s => (s.discrepancy || 0) > 0);

  const getStatusBadge = (session: CashSession) => {
    if (session.status === 'open') {
      return <Badge className="bg-green-500"><Clock className="h-3 w-3 mr-1" />Open</Badge>;
    }
    if ((session.discrepancy || 0) === 0) {
      return <Badge variant="secondary"><CheckCircle className="h-3 w-3 mr-1" />Balanced</Badge>;
    }
    if ((session.discrepancy || 0) < 0) {
      return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Shortage</Badge>;
    }
    return <Badge className="bg-blue-500"><ArrowUpDown className="h-3 w-3 mr-1" />Overage</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
            Cash Drawer Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Track shift handovers and cash reconciliation
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" />
                Open Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openSessions.length}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                Total Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sessions.length}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>

          <Card className={shortages.length > 0 ? 'border-destructive/50' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                Shortages
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{shortages.length}</div>
              <p className="text-xs text-muted-foreground">Sessions with missing cash</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-amber-500" />
                Net Discrepancy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${totalDiscrepancy < 0 ? 'text-destructive' : totalDiscrepancy > 0 ? 'text-green-500' : ''}`}>
                ₹{totalDiscrepancy.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">Cumulative difference</p>
            </CardContent>
          </Card>
        </div>

        {/* Sessions Table */}
        <Card>
          <CardHeader>
            <CardTitle>Shift Sessions</CardTitle>
            <CardDescription>History of all cash drawer sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Wallet className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No cash drawer sessions yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Staff</TableHead>
                      <TableHead className="text-right">Opening</TableHead>
                      <TableHead className="text-right">Expected</TableHead>
                      <TableHead className="text-right">Actual</TableHead>
                      <TableHead className="text-right">Discrepancy</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((session) => (
                      <TableRow key={session.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{format(new Date(session.shift_date), 'MMM d, yyyy')}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(session.opened_at), 'HH:mm')}
                              {session.closed_at && ` - ${format(new Date(session.closed_at), 'HH:mm')}`}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {(session as any).profile?.full_name || 'Unknown'}
                        </TableCell>
                        <TableCell className="text-right">
                          ₹{Number(session.opening_balance).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          {session.expected_balance !== null 
                            ? `₹${Number(session.expected_balance).toFixed(2)}`
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {session.closing_balance !== null 
                            ? `₹${Number(session.closing_balance).toFixed(2)}`
                            : '-'}
                        </TableCell>
                        <TableCell className={`text-right font-medium ${
                          (session.discrepancy || 0) < 0 ? 'text-destructive' :
                          (session.discrepancy || 0) > 0 ? 'text-green-500' : ''
                        }`}>
                          {session.discrepancy !== null 
                            ? `₹${Number(session.discrepancy).toFixed(2)}`
                            : '-'}
                        </TableCell>
                        <TableCell>{getStatusBadge(session)}</TableCell>
                        <TableCell className="max-w-32 truncate">
                          {session.notes || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CashDrawer;
