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
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Users, Plus, Calendar, Clock, Edit, Trash2 } from 'lucide-react';

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
}

interface Shift {
  id: string;
  user_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  break_minutes: number;
  status: string;
  notes: string | null;
  profiles?: Profile;
}

const StaffManagement = () => {
  const { role } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(getWeekStart(new Date()));

  // Form state
  const [selectedUser, setSelectedUser] = useState('');
  const [shiftDate, setShiftDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakMins, setBreakMins] = useState('30');
  const [notes, setNotes] = useState('');

  function getWeekStart(date: Date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return d.toISOString().split('T')[0];
  }

  useEffect(() => {
    fetchData();
  }, [selectedWeek]);

  const fetchData = async () => {
    setLoading(true);
    const weekEnd = new Date(selectedWeek);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const [profilesRes, shiftsRes] = await Promise.all([
      supabase.from('profiles').select('id, user_id, full_name'),
      supabase
        .from('staff_shifts')
        .select('*')
        .gte('shift_date', selectedWeek)
        .lte('shift_date', weekEnd.toISOString().split('T')[0])
        .order('shift_date'),
    ]);

    if (profilesRes.data) setProfiles(profilesRes.data);
    if (shiftsRes.data) setShifts(shiftsRes.data);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!selectedUser || !shiftDate || !startTime || !endTime) {
      toast.error('Please fill in all required fields');
      return;
    }

    const { error } = await supabase.from('staff_shifts').insert({
      user_id: selectedUser,
      shift_date: shiftDate,
      start_time: startTime,
      end_time: endTime,
      break_minutes: parseInt(breakMins) || 0,
      notes: notes || null,
    });

    if (error) {
      toast.error('Failed to create shift');
      return;
    }

    toast.success('Shift scheduled');
    setDialogOpen(false);
    resetForm();
    fetchData();
  };

  const resetForm = () => {
    setSelectedUser('');
    setShiftDate('');
    setStartTime('09:00');
    setEndTime('17:00');
    setBreakMins('30');
    setNotes('');
  };

  const deleteShift = async (id: string) => {
    const { error } = await supabase.from('staff_shifts').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete shift');
      return;
    }
    toast.success('Shift deleted');
    fetchData();
  };

  const updateShiftStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('staff_shifts').update({ status }).eq('id', id);
    if (error) {
      toast.error('Failed to update status');
      return;
    }
    toast.success('Status updated');
    fetchData();
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      scheduled: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      completed: 'bg-green-500/10 text-green-600 border-green-500/20',
      absent: 'bg-red-500/10 text-red-600 border-red-500/20',
      late: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
    };
    return (
      <Badge variant="outline" className={variants[status] || ''}>
        {status}
      </Badge>
    );
  };

  const getStaffName = (userId: string) => {
    const profile = profiles.find((p) => p.user_id === userId);
    return profile?.full_name || 'Unknown';
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(selectedWeek);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Users className="h-8 w-8 text-primary" />
              Staff Management
            </h1>
            <p className="text-muted-foreground">Manage shifts and schedules</p>
          </div>
          {role === 'admin' && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Shift
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Schedule Shift</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Staff Member *</Label>
                    <Select value={selectedUser} onValueChange={setSelectedUser}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select staff" />
                      </SelectTrigger>
                      <SelectContent>
                        {profiles.map((p) => (
                          <SelectItem key={p.user_id} value={p.user_id}>
                            {p.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Date *</Label>
                    <Input type="date" value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Time *</Label>
                      <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time *</Label>
                      <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Break (minutes)</Label>
                    <Select value={breakMins} onValueChange={setBreakMins}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No break</SelectItem>
                        <SelectItem value="15">15 min</SelectItem>
                        <SelectItem value="30">30 min</SelectItem>
                        <SelectItem value="45">45 min</SelectItem>
                        <SelectItem value="60">60 min</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" />
                  </div>

                  <Button onClick={handleSubmit} className="w-full">
                    Schedule Shift
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Week Navigation */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => {
              const prev = new Date(selectedWeek);
              prev.setDate(prev.getDate() - 7);
              setSelectedWeek(prev.toISOString().split('T')[0]);
            }}
          >
            Previous Week
          </Button>
          <span className="font-medium">
            Week of {new Date(selectedWeek).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
          </span>
          <Button
            variant="outline"
            onClick={() => {
              const next = new Date(selectedWeek);
              next.setDate(next.getDate() + 7);
              setSelectedWeek(next.toISOString().split('T')[0]);
            }}
          >
            Next Week
          </Button>
        </div>

        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list">List View</TabsTrigger>
            <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Break</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : shifts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No shifts scheduled this week
                        </TableCell>
                      </TableRow>
                    ) : (
                      shifts.map((shift) => (
                        <TableRow key={shift.id}>
                          <TableCell className="font-medium">{getStaffName(shift.user_id)}</TableCell>
                          <TableCell>{new Date(shift.shift_date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            {shift.start_time.slice(0, 5)} - {shift.end_time.slice(0, 5)}
                          </TableCell>
                          <TableCell>{shift.break_minutes} min</TableCell>
                          <TableCell>{getStatusBadge(shift.status)}</TableCell>
                          <TableCell>
                            {role === 'admin' && (
                              <div className="flex gap-2">
                                <Select
                                  value={shift.status}
                                  onValueChange={(v) => updateShiftStatus(shift.id, v)}
                                >
                                  <SelectTrigger className="w-28">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="scheduled">Scheduled</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                    <SelectItem value="absent">Absent</SelectItem>
                                    <SelectItem value="late">Late</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive"
                                  onClick={() => deleteShift(shift.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar">
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day) => (
                <Card key={day.toISOString()} className="min-h-[200px]">
                  <CardHeader className="p-3">
                    <CardTitle className="text-sm">
                      {day.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-2 space-y-2">
                    {shifts
                      .filter((s) => s.shift_date === day.toISOString().split('T')[0])
                      .map((shift) => (
                        <div
                          key={shift.id}
                          className="p-2 rounded bg-primary/10 text-xs"
                        >
                          <p className="font-medium">{getStaffName(shift.user_id)}</p>
                          <p className="text-muted-foreground">
                            {shift.start_time.slice(0, 5)} - {shift.end_time.slice(0, 5)}
                          </p>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Staff Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Staff Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {profiles.map((profile) => {
                const staffShifts = shifts.filter((s) => s.user_id === profile.user_id);
                const totalHours = staffShifts.reduce((acc, s) => {
                  const start = new Date(`2000-01-01T${s.start_time}`);
                  const end = new Date(`2000-01-01T${s.end_time}`);
                  return acc + (end.getTime() - start.getTime()) / 3600000 - s.break_minutes / 60;
                }, 0);

                return (
                  <div key={profile.id} className="p-4 rounded-lg border bg-card">
                    <p className="font-medium">{profile.full_name}</p>
                    <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {staffShifts.length} shifts
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {totalHours.toFixed(1)} hrs
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default StaffManagement;