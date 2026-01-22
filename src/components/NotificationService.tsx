import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { MessageSquare, Phone, Send, Loader2, CheckCircle } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface NotificationServiceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  type?: 'low_stock' | 'refill_reminder' | 'custom';
  medicineName?: string;
  onSent?: () => void;
}

const MESSAGE_TEMPLATES = {
  low_stock: {
    sms: 'Dear {name}, your {medicine} supply is running low. Please visit A - Pharma to refill. Call: {pharmacy_phone}',
    whatsapp: 'Hello {name}! 👋\n\nThis is a reminder from *A - Pharma* that your *{medicine}* supply is running low.\n\nPlease visit us to refill your prescription.\n\nThank you! 💊',
  },
  refill_reminder: {
    sms: 'Hi {name}, time to refill your {medicine}. Visit A - Pharma or call {pharmacy_phone}',
    whatsapp: 'Hi {name}! 👋\n\nThis is a friendly reminder from *A - Pharma* that it\'s time to refill your *{medicine}*.\n\n📅 Please visit us at your earliest convenience.\n\nStay healthy! 🌟',
  },
  custom: {
    sms: '',
    whatsapp: '',
  },
};

const NotificationService = ({
  open,
  onOpenChange,
  customer,
  type = 'custom',
  medicineName = '',
  onSent,
}: NotificationServiceProps) => {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [channel, setChannel] = useState<'sms' | 'whatsapp'>('whatsapp');
  const [phoneNumber, setPhoneNumber] = useState(customer?.phone || '');
  const [message, setMessage] = useState('');

  const loadTemplate = () => {
    const template = MESSAGE_TEMPLATES[type][channel];
    const filledMessage = template
      .replace('{name}', customer?.name || 'Customer')
      .replace('{medicine}', medicineName)
      .replace('{pharmacy_phone}', '+880 1XXX-XXXXXX');
    setMessage(filledMessage);
  };

  const handleSend = async () => {
    if (!phoneNumber) {
      toast.error('Phone number is required');
      return;
    }

    if (!message.trim()) {
      toast.error('Message is required');
      return;
    }

    setSending(true);

    try {
      // Format phone number
      let formattedPhone = phoneNumber.replace(/\D/g, '');
      if (!formattedPhone.startsWith('880')) {
        formattedPhone = '880' + formattedPhone;
      }

      if (channel === 'whatsapp') {
        // Open WhatsApp with pre-filled message
        const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
        setSent(true);
        toast.success('WhatsApp opened with message');
      } else {
        // Open SMS app with pre-filled message
        const smsUrl = `sms:+${formattedPhone}?body=${encodeURIComponent(message)}`;
        window.open(smsUrl, '_blank');
        setSent(true);
        toast.success('SMS app opened with message');
      }

      // Log the notification attempt
      if (customer?.id) {
        // Could log to a notifications table here
        console.log('Notification sent:', { customerId: customer.id, channel, type });
      }

      onSent?.();
    } catch (error: any) {
      toast.error('Failed to send notification: ' + error.message);
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setSent(false);
    setMessage('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {channel === 'whatsapp' ? (
              <Phone className="h-5 w-5 text-success" />
            ) : (
              <MessageSquare className="h-5 w-5 text-primary" />
            )}
            Send Notification
          </DialogTitle>
        </DialogHeader>

        {sent ? (
          <div className="text-center py-8 space-y-4">
            <CheckCircle className="h-16 w-16 text-success mx-auto" />
            <p className="text-lg font-medium">Message Ready!</p>
            <p className="text-muted-foreground">
              {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} app opened with your message.
            </p>
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Customer Info */}
            {customer && (
              <div className="p-3 rounded-lg bg-muted">
                <p className="font-medium">{customer.name}</p>
                <p className="text-sm text-muted-foreground">{customer.phone}</p>
              </div>
            )}

            {/* Channel Selection */}
            <div className="space-y-2">
              <Label>Channel</Label>
              <div className="flex gap-2">
                <Button
                  variant={channel === 'whatsapp' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => setChannel('whatsapp')}
                >
                  <Phone className="mr-2 h-4 w-4" />
                  WhatsApp
                </Button>
                <Button
                  variant={channel === 'sms' ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => setChannel('sms')}
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  SMS
                </Button>
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
              />
            </div>

            {/* Message Type & Template */}
            {type !== 'custom' && (
              <Button variant="outline" size="sm" onClick={loadTemplate}>
                Load Template
              </Button>
            )}

            {/* Message */}
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                {message.length} characters
              </p>
            </div>

            {/* Send Button */}
            <Button
              className="w-full"
              onClick={handleSend}
              disabled={sending || !phoneNumber || !message.trim()}
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send via {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NotificationService;
