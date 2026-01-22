import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Building2, Upload, Loader2, Camera } from 'lucide-react';

interface PharmacySettingsProps {
  onSave?: () => void;
}

const PharmacySettings = ({ onSave }: PharmacySettingsProps) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pharmacyName, setPharmacyName] = useState('A - Pharma');
  const [pharmacyAddress, setPharmacyAddress] = useState('');
  const [pharmacyPhone, setPharmacyPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('system_settings')
        .select('key, value')
        .in('key', ['pharmacy_name', 'pharmacy_address', 'pharmacy_phone', 'pharmacy_logo']);

      if (data) {
        data.forEach((setting) => {
          const value = typeof setting.value === 'string' ? setting.value : String(setting.value || '');
          switch (setting.key) {
            case 'pharmacy_name':
              setPharmacyName(value || 'A - Pharma');
              break;
            case 'pharmacy_address':
              setPharmacyAddress(value);
              break;
            case 'pharmacy_phone':
              setPharmacyPhone(value);
              break;
            case 'pharmacy_logo':
              setLogoUrl(value || null);
              break;
          }
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    try {
      // Convert to base64 for storage in settings (simple approach)
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setLogoUrl(base64);
        toast.success('Logo uploaded. Click Save to apply.');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to upload logo');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settings = [
        { key: 'pharmacy_name', value: pharmacyName, description: 'Pharmacy name displayed in app' },
        { key: 'pharmacy_address', value: pharmacyAddress, description: 'Pharmacy address' },
        { key: 'pharmacy_phone', value: pharmacyPhone, description: 'Pharmacy phone number' },
        { key: 'pharmacy_logo', value: logoUrl || '', description: 'Pharmacy logo URL' },
      ];

      for (const setting of settings) {
        await supabase
          .from('system_settings')
          .upsert({
            key: setting.key,
            value: setting.value,
            description: setting.description,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'key' });
      }

      toast.success('Pharmacy settings saved');
      onSave?.();
    } catch (error: any) {
      toast.error('Failed to save: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Pharmacy Profile
        </CardTitle>
        <CardDescription>
          Customize your pharmacy name and branding
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Logo Upload */}
        <div className="flex items-center gap-4">
          <Avatar className="h-20 w-20">
            {logoUrl ? (
              <AvatarImage src={logoUrl} alt="Pharmacy Logo" />
            ) : (
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                {pharmacyName.charAt(0)}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="space-y-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleLogoUpload}
              accept="image/*"
              className="hidden"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="mr-2 h-4 w-4" />
              {logoUrl ? 'Change Logo' : 'Upload Logo'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Recommended: 200x200px, max 2MB
            </p>
          </div>
        </div>

        {/* Pharmacy Name */}
        <div className="space-y-2">
          <Label htmlFor="pharmacy-name">Pharmacy Name</Label>
          <Input
            id="pharmacy-name"
            value={pharmacyName}
            onChange={(e) => setPharmacyName(e.target.value)}
            placeholder="Enter pharmacy name"
          />
        </div>

        {/* Address */}
        <div className="space-y-2">
          <Label htmlFor="pharmacy-address">Address</Label>
          <Input
            id="pharmacy-address"
            value={pharmacyAddress}
            onChange={(e) => setPharmacyAddress(e.target.value)}
            placeholder="123 Main Street, City"
          />
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <Label htmlFor="pharmacy-phone">Phone Number</Label>
          <Input
            id="pharmacy-phone"
            value={pharmacyPhone}
            onChange={(e) => setPharmacyPhone(e.target.value)}
            placeholder="+880 1XXX-XXXXXX"
          />
        </div>

        {/* Save Button */}
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default PharmacySettings;
