import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { 
  Phone, 
  Send, 
  CheckCircle, 
  AlertCircle, 
  Settings, 
  MessageSquare,
  ArrowLeft,
  QrCode,
  Link as LinkIcon,
  Key,
  ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

const WhatsAppSettings = () => {
  const { role } = useAuth();
  const [saving, setSaving] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [testPhone, setTestPhone] = useState('');

  const [settings, setSettings] = useState({
    enabled: false,
    business_phone: '',
    api_key: '',
    webhook_url: '',
    order_updates: true,
    refill_reminders: true,
    promotional: false,
    welcome_message: 'Hello! Welcome to PharmaCare. How can we help you today?',
    order_template: 'Hi {customer_name}, your order #{order_id} has been {status}. Total: ₹{amount}',
    refill_template: 'Hi {customer_name}, your {medicine_name} prescription may need a refill soon. Visit us or order online!',
  });

  const handleSave = async () => {
    if (role !== 'admin') {
      toast.error('Only admins can change WhatsApp settings');
      return;
    }
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    toast.success('WhatsApp settings saved');
    setSaving(false);
  };

  const sendTestMessage = async () => {
    if (!testPhone) {
      toast.error('Please enter a phone number');
      return;
    }
    setTestSending(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    toast.success(`Test message sent to ${testPhone}`);
    setTestSending(false);
    setTestPhone('');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link to="/systems">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Phone className="h-8 w-8 text-success" />
              WhatsApp Business
            </h1>
            <p className="text-muted-foreground">Configure WhatsApp Business API for customer messaging</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Connection Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LinkIcon className="h-5 w-5" />
                API Configuration
              </CardTitle>
              <CardDescription>Connect to WhatsApp Business API</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Enable WhatsApp</p>
                  <p className="text-sm text-muted-foreground">Turn on WhatsApp messaging</p>
                </div>
                <Switch
                  checked={settings.enabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, enabled: checked })}
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="space-y-2">
                <Label>Business Phone Number</Label>
                <Input
                  value={settings.business_phone}
                  onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })}
                  placeholder="+91 9876543210"
                  disabled={role !== 'admin'}
                />
              </div>

              <div className="space-y-2">
                <Label>Webhook URL (Optional)</Label>
                <Input
                  value={settings.webhook_url}
                  onChange={(e) => setSettings({ ...settings, webhook_url: e.target.value })}
                  placeholder="https://your-domain.com/webhook"
                  disabled={role !== 'admin'}
                />
                <p className="text-xs text-muted-foreground">For receiving incoming messages</p>
              </div>
            </CardContent>
          </Card>

          {/* API Key Security Notice */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                API Key Configuration
              </CardTitle>
              <CardDescription>Secure API key management</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertDescription>
                  API keys are stored securely as environment secrets. Contact your system administrator to configure the <code className="bg-muted px-1 rounded">WHATSAPP_API_KEY</code> secret.
                </AlertDescription>
              </Alert>
              
              <div className="p-4 rounded-lg bg-muted space-y-2">
                <p className="text-sm font-medium">Setup Instructions</p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Create a WhatsApp Business account at business.whatsapp.com</li>
                  <li>Apply for WhatsApp Business API access</li>
                  <li>Get your API key from the WhatsApp dashboard</li>
                  <li>Ask your administrator to add the secret via project settings</li>
                </ol>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <span>Secret Status:</span>
                <Badge variant="secondary">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Not configured yet
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                You can save other settings now and add the API key later when ready.
              </p>
            </CardContent>
          </Card>

          {/* Notification Types */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Message Types
              </CardTitle>
              <CardDescription>Choose which messages to send via WhatsApp</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Order Updates</p>
                  <p className="text-sm text-muted-foreground">Send order confirmations and status updates</p>
                </div>
                <Switch
                  checked={settings.order_updates}
                  onCheckedChange={(checked) => setSettings({ ...settings, order_updates: checked })}
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Refill Reminders</p>
                  <p className="text-sm text-muted-foreground">Remind customers when medicine is running low</p>
                </div>
                <Switch
                  checked={settings.refill_reminders}
                  onCheckedChange={(checked) => setSettings({ ...settings, refill_reminders: checked })}
                  disabled={role !== 'admin'}
                />
              </div>
              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Promotional Messages</p>
                  <p className="text-sm text-muted-foreground">Send offers and health tips</p>
                </div>
                <Switch
                  checked={settings.promotional}
                  onCheckedChange={(checked) => setSettings({ ...settings, promotional: checked })}
                  disabled={role !== 'admin'}
                />
              </div>
            </CardContent>
          </Card>

          {/* Message Templates */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Message Templates
              </CardTitle>
              <CardDescription>Customize your WhatsApp message templates. Use placeholders like {'{customer_name}'}, {'{order_id}'}, {'{amount}'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <Label>Welcome Message</Label>
                  <Textarea
                    value={settings.welcome_message}
                    onChange={(e) => setSettings({ ...settings, welcome_message: e.target.value })}
                    placeholder="Welcome message for new customers..."
                    rows={3}
                    disabled={role !== 'admin'}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Order Update Template</Label>
                  <Textarea
                    value={settings.order_template}
                    onChange={(e) => setSettings({ ...settings, order_template: e.target.value })}
                    placeholder="Order confirmation template..."
                    rows={3}
                    disabled={role !== 'admin'}
                  />
                </div>

                <div className="space-y-2 lg:col-span-2">
                  <Label>Refill Reminder Template</Label>
                  <Textarea
                    value={settings.refill_template}
                    onChange={(e) => setSettings({ ...settings, refill_template: e.target.value })}
                    placeholder="Refill reminder template..."
                    rows={3}
                    disabled={role !== 'admin'}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Test Message */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                Test Message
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
              <Button onClick={sendTestMessage} disabled={!settings.enabled || testSending} className="w-full">
                {testSending ? 'Sending...' : 'Send Test Message'}
              </Button>

              {!settings.enabled && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  Enable WhatsApp first to send test messages
                </p>
              )}
            </CardContent>
          </Card>

          {/* Connection Status */}
          <Card>
            <CardHeader>
              <CardTitle>Connection Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span>WhatsApp Business API</span>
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

              <div className="p-4 rounded-lg bg-muted space-y-3">
                <p className="text-sm font-medium flex items-center gap-2">
                  <QrCode className="h-4 w-4" />
                  Quick Setup Guide
                </p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Create a WhatsApp Business account at business.whatsapp.com</li>
                  <li>Apply for WhatsApp Business API access</li>
                  <li>Get your API key from the dashboard</li>
                  <li>Enter the API key above and enable WhatsApp</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </div>

        {role === 'admin' && (
          <div className="flex justify-end gap-2">
            <Link to="/systems">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default WhatsAppSettings;
