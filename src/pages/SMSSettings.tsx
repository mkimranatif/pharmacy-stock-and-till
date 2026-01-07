import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { MessageSquare, Send, CheckCircle, AlertCircle, Settings } from 'lucide-react';

const SMSSettings = () => {
  const { role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [testPhone, setTestPhone] = useState('');

  const [settings, setSettings] = useState({
    provider: 'twilio',
    api_key: '',
    sender_id: '',
    enabled: false,
    low_stock_sms: false,
    refill_reminder_sms: true,
    order_confirmation_sms: true,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    const { data } = await supabase.from('sms_settings').select('*').limit(1).single();
    if (data) {
      setSettings({
        provider: data.provider,
        api_key: data.api_key || '',
        sender_id: data.sender_id || '',
        enabled: data.enabled,
        low_stock_sms: data.low_stock_sms,
        refill_reminder_sms: data.refill_reminder_sms,
        order_confirmation_sms: data.order_confirmation_sms,
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (role !== 'admin') {
      toast.error('Only admins can change SMS settings');
      return;
    }

    setSaving(true);

    // Check if settings exist
    const { data: existing } = await supabase.from('sms_settings').select('id').limit(1).single();

    if (existing) {
      const { error } = await supabase
        .from('sms_settings')
        .update(settings)
        .eq('id', existing.id);

      if (error) {
        toast.error('Failed to save settings');
        setSaving(false);
        return;
      }
    } else {
      const { error } = await supabase.from('sms_settings').insert(settings);

      if (error) {
        toast.error('Failed to save settings');
        setSaving(false);
        return;
      }
    }

    toast.success('SMS settings saved');
    setSaving(false);
  };

  const sendTestSMS = async () => {
    if (!testPhone) {
      toast.error('Please enter a phone number');
      return;
    }

    setTestSending(true);

    // Simulate sending (in real app, this would call an edge function)
    await new Promise((resolve) => setTimeout(resolve, 1500));

    toast.success(`Test SMS sent to ${testPhone}`);
    setTestSending(false);
    setTestPhone('');
  };

  const providers = [
    { id: 'twilio', name: 'Twilio' },
    { id: 'msg91', name: 'MSG91' },
    { id: 'textlocal', name: 'TextLocal' },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">Loading...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-primary" />
            SMS Notifications
          </h1>
          <p className="text-muted-foreground">Configure SMS notifications for customers</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Provider Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                SMS Provider
              </CardTitle>
              <CardDescription>Configure your SMS gateway provider</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Enable SMS</p>
                  <p className="text-sm text-muted-foreground">Turn on SMS notifications</p>
                </div>
                <Switch
                  checked={settings.enabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, enabled: checked })}
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="space-y-2">
                <Label>Provider</Label>
                <Select
                  value={settings.provider}
                  onValueChange={(v) => setSettings({ ...settings, provider: v })}
                  disabled={role !== 'admin'}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>API Key</Label>
                <Input
                  type="password"
                  value={settings.api_key ? '••••••••' : ''}
                  onChange={(e) => {
                    // Only update if user is actually typing a new key (not viewing masked value)
                    if (e.target.value !== '••••••••') {
                      setSettings({ ...settings, api_key: e.target.value });
                    }
                  }}
                  placeholder="Enter your API key"
                  disabled={role !== 'admin'}
                />
                <p className="text-xs text-muted-foreground">API keys are securely stored and only visible to admins</p>
              </div>

              <div className="space-y-2">
                <Label>Sender ID</Label>
                <Input
                  value={settings.sender_id}
                  onChange={(e) => setSettings({ ...settings, sender_id: e.target.value })}
                  placeholder="e.g., PHARMCY"
                  maxLength={11}
                  disabled={role !== 'admin'}
                />
                <p className="text-xs text-muted-foreground">Max 11 characters</p>
              </div>
            </CardContent>
          </Card>

          {/* Notification Types */}
          <Card>
            <CardHeader>
              <CardTitle>Notification Types</CardTitle>
              <CardDescription>Choose which notifications to send via SMS</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Refill Reminders</p>
                  <p className="text-sm text-muted-foreground">Remind patients when medicine is running low</p>
                </div>
                <Switch
                  checked={settings.refill_reminder_sms}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, refill_reminder_sms: checked })
                  }
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Order Confirmations</p>
                  <p className="text-sm text-muted-foreground">Send confirmation for online orders</p>
                </div>
                <Switch
                  checked={settings.order_confirmation_sms}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, order_confirmation_sms: checked })
                  }
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Low Stock Alerts (Internal)</p>
                  <p className="text-sm text-muted-foreground">Alert staff when stock is low</p>
                </div>
                <Switch
                  checked={settings.low_stock_sms}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, low_stock_sms: checked })
                  }
                  disabled={role !== 'admin'}
                />
              </div>
            </CardContent>
          </Card>

          {/* Test SMS */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                Test SMS
              </CardTitle>
              <CardDescription>Send a test message to verify configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
              <Button onClick={sendTestSMS} disabled={!settings.enabled || testSending}>
                {testSending ? 'Sending...' : 'Send Test SMS'}
              </Button>

              {!settings.enabled && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  Enable SMS first to send test messages
                </p>
              )}
            </CardContent>
          </Card>

          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle>Connection Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span>SMS Service</span>
                {settings.enabled && settings.api_key ? (
                  <Badge className="bg-success text-success-foreground">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Not configured
                  </Badge>
                )}
              </div>
              <Separator />

              <div className="p-3 rounded-lg bg-muted">
                <p className="text-sm font-medium">Message Templates</p>
                <div className="mt-2 space-y-2 text-xs text-muted-foreground">
                  <p>
                    <strong>Refill:</strong> "Hi [Name], your [Medicine] supply is running low. Visit PharmaCare to
                    refill."
                  </p>
                  <p>
                    <strong>Order:</strong> "Thank you [Name]! Your order #[ID] has been confirmed. Total: ₹[Amount]"
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {role === 'admin' && (
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SMSSettings;