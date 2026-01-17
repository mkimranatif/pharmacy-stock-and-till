import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Bell, Database, Printer, MessageSquare, Phone, Percent, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const Systems = () => {
  const { role } = useAuth();
  const [saving, setSaving] = useState(false);
  const [pharmacistDiscountLimit, setPharmacistDiscountLimit] = useState<number>(10);
  const [settings, setSettings] = useState({
    pharmacyName: 'PharmaCare',
    pharmacyAddress: '',
    pharmacyPhone: '',
    lowStockAlert: true,
    expiryAlert: true,
    expiryDays: 30,
    receiptHeader: 'Thank you for your purchase!',
    receiptFooter: 'Get well soon!',
    autoBackup: false,
  });

  useEffect(() => {
    fetchDiscountLimit();
  }, []);

  const fetchDiscountLimit = async () => {
    const { data } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'pharmacist_discount_limit')
      .maybeSingle();
    if (data?.value) {
      const rawValue = data.value;
      const limit = typeof rawValue === 'number' ? rawValue : parseInt(String(rawValue), 10);
      setPharmacistDiscountLimit(isNaN(limit) ? 10 : limit);
    }
  };

  const handleSaveDiscountLimit = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .upsert({
          key: 'pharmacist_discount_limit',
          value: pharmacistDiscountLimit,
          description: 'Maximum discount percentage allowed for pharmacists',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });
      
      if (error) throw error;
      toast.success('Discount limit saved successfully');
    } catch (error: any) {
      toast.error('Failed to save: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    toast.success('Settings saved successfully');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
            System Settings
          </h1>
          <p className="mt-1 text-muted-foreground">
            Configure your pharmacy management system
          </p>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
            <TabsTrigger value="general" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              General
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="messaging" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              SMS & WhatsApp
            </TabsTrigger>
          </TabsList>

          {/* General Settings Tab */}
          <TabsContent value="general" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Pharmacy Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Pharmacy Information
                  </CardTitle>
                  <CardDescription>
                    Basic details about your pharmacy
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Pharmacy Name</Label>
                    <Input
                      id="name"
                      value={settings.pharmacyName}
                      onChange={(e) => setSettings({ ...settings, pharmacyName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      value={settings.pharmacyAddress}
                      onChange={(e) => setSettings({ ...settings, pharmacyAddress: e.target.value })}
                      placeholder="123 Main Street, City"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={settings.pharmacyPhone}
                      onChange={(e) => setSettings({ ...settings, pharmacyPhone: e.target.value })}
                      placeholder="+91 9876543210"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Receipt Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Printer className="h-5 w-5" />
                    Receipt Settings
                  </CardTitle>
                  <CardDescription>
                    Customize your printed receipts
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="header">Receipt Header Message</Label>
                    <Input
                      id="header"
                      value={settings.receiptHeader}
                      onChange={(e) => setSettings({ ...settings, receiptHeader: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="footer">Receipt Footer Message</Label>
                    <Input
                      id="footer"
                      value={settings.receiptFooter}
                      onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Data & Backup */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Data & Backup
                  </CardTitle>
                  <CardDescription>
                    Manage your data and backups
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Auto Backup</p>
                      <p className="text-sm text-muted-foreground">
                        Automatically backup data daily
                      </p>
                    </div>
                    <Switch
                      checked={settings.autoBackup}
                      onCheckedChange={(checked) => setSettings({ ...settings, autoBackup: checked })}
                    />
                  </div>
                  <Separator />
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1">
                      Export Data
                    </Button>
                    <Button variant="outline" className="flex-1">
                      Import Data
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Discount Settings - Admin Only */}
            {role === 'admin' && (
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Percent className="h-5 w-5" />
                    Discount Settings
                  </CardTitle>
                  <CardDescription>
                    Configure discount limits for staff members
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 mr-4">
                      <p className="font-medium">Pharmacist Maximum Discount</p>
                      <p className="text-sm text-muted-foreground">
                        Maximum discount percentage pharmacists can apply at POS. Admins have no limit.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={pharmacistDiscountLimit}
                        onChange={(e) => setPharmacistDiscountLimit(parseInt(e.target.value) || 0)}
                        className="w-20"
                      />
                      <span className="text-muted-foreground">%</span>
                      <Button onClick={handleSaveDiscountLimit} disabled={saving} size="sm">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Alert Settings
                </CardTitle>
                <CardDescription>
                  Configure inventory alerts and notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Low Stock Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Get notified when stock is running low
                    </p>
                  </div>
                  <Switch
                    checked={settings.lowStockAlert}
                    onCheckedChange={(checked) => setSettings({ ...settings, lowStockAlert: checked })}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Expiry Alerts</p>
                    <p className="text-sm text-muted-foreground">
                      Get notified before medicines expire
                    </p>
                  </div>
                  <Switch
                    checked={settings.expiryAlert}
                    onCheckedChange={(checked) => setSettings({ ...settings, expiryAlert: checked })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiryDays">Days before expiry to alert</Label>
                  <Input
                    id="expiryDays"
                    type="number"
                    min="1"
                    value={settings.expiryDays}
                    onChange={(e) => setSettings({ ...settings, expiryDays: parseInt(e.target.value) || 30 })}
                    className="max-w-[200px]"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SMS & WhatsApp Tab */}
          <TabsContent value="messaging" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* SMS Settings Link */}
              <Link to="/sms-settings">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-primary" />
                      SMS Notifications
                    </CardTitle>
                    <CardDescription>
                      Configure SMS gateway and notification settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Set up Twilio, MSG91, or other SMS providers to send automated notifications to customers.
                    </p>
                    <Button variant="link" className="px-0 mt-2">
                      Configure SMS Settings →
                    </Button>
                  </CardContent>
                </Card>
              </Link>

              {/* WhatsApp Settings Link */}
              <Link to="/whatsapp-settings">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Phone className="h-5 w-5 text-success" />
                      WhatsApp Business
                    </CardTitle>
                    <CardDescription>
                      Connect WhatsApp for customer messaging
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Send order updates, refill reminders, and promotional messages via WhatsApp Business API.
                    </p>
                    <Button variant="link" className="px-0 mt-2">
                      Configure WhatsApp →
                    </Button>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </TabsContent>
        </Tabs>

        {role === 'admin' && (
          <div className="flex justify-end">
            <Button onClick={handleSave}>Save Settings</Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Systems;
