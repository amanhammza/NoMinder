
"use client"

import React, { useState, useEffect } from 'react'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Settings, User, Phone, BellRing, Volume2, Shield, Mail, Smartphone, RefreshCw, Save, Key, ExternalLink, Info, BrainCircuit, Sparkles } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { UserSettings } from '@/app/lib/reminder-types'
import { toast } from '@/hooks/use-toast'
import { audioService } from '@/lib/audio-service'
import { emailService } from '@/lib/email-service'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface SettingsDialogProps {
  settings: UserSettings;
  onUpdate: (settings: UserSettings) => void;
}

export function SettingsDialog({ settings, onUpdate }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState(settings);
  const [isTestingEmail, setIsTestingEmail] = useState(false);

  useEffect(() => {
    if (open) {
      setFormData(settings);
    }
  }, [open, settings]);

  const handleSave = () => {
    onUpdate(formData);
    toast({
      title: "Pilot Profile Saved",
      description: "Mission configurations updated for Aman Hamza.",
    });
    setOpen(false);
  };

  const testEmail = async () => {
    if (!formData.pilotEmail || !formData.smtpPass) {
      toast({ 
        variant: "destructive", 
        title: "Configuration Incomplete", 
        description: "Please enter your email and 16-character App Password below." 
      });
      return;
    }
    setIsTestingEmail(true);
    toast({ title: "Drafting Test Email...", description: `NoMinder is composing a secure brief for ${formData.pilotEmail}.` });
    
    const success = await emailService.sendSystemEmail({
      recipientName: formData.pilotName,
      recipientEmail: formData.pilotEmail,
      taskName: "System Diagnostic Task",
      urgency: 'medium',
      pilotName: "NoMinder Core",
      context: "User-initiated manual diagnostic of the AI Email Dispatching module.",
      userSettings: formData
    });
    
    setIsTestingEmail(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="justify-start gap-3 text-muted-foreground w-full h-12 rounded-xl" size="lg">
          <Settings className="w-5 h-5" /> Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" /> Pilot Configuration
          </DialogTitle>
          <DialogDescription>
            Configure your callsign, AI engine keys, and real-world email delivery.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-4">
            <h4 className="text-sm font-bold flex items-center gap-2 text-primary">
              <Shield className="w-4 h-4" /> Pilot Identity
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pilotName">Callsign / Name</Label>
                <Input 
                  id="pilotName" 
                  value={formData.pilotName} 
                  onChange={e => setFormData({ ...formData, pilotName: e.target.value })}
                  placeholder="Aman Hamza"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pilotEmail">Designated Email Address</Label>
                <Input 
                  id="pilotEmail" 
                  type="email"
                  value={formData.pilotEmail} 
                  onChange={e => setFormData({ ...formData, pilotEmail: e.target.value })}
                  placeholder="amanhammza@gmail.com"
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h4 className="text-sm font-bold flex items-center gap-2 text-violet-500">
              <BrainCircuit className="w-4 h-4" /> AI Neural Engine (Voice & Nudges)
            </h4>
            <Alert className="bg-violet-500/10 border-violet-500/30">
              <Sparkles className="h-4 w-4 text-violet-500 animate-pulse" />
              <AlertTitle className="text-violet-500 text-xs font-black uppercase tracking-widest">Gemini API Key Required</AlertTitle>
              <AlertDescription className="text-[11px] text-muted-foreground mt-2 leading-relaxed font-medium">
                To hear the "You haven't done your project" voice alert, you must provide a Gemini API Key.
                <br /><br />
                1. Visit <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-violet-500 font-bold underline inline-flex items-center gap-1 hover:text-violet-400 transition-colors">Google AI Studio <ExternalLink className="w-3 h-3" /></a>
                <br />
                2. Click <b>"Get API Key"</b> and copy it.
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label className="text-xs font-bold text-violet-400">Gemini API Key</Label>
              <Input 
                type="password"
                className="bg-black/40 border-violet-500/20 focus-visible:ring-violet-500 h-11"
                value={formData.geminiApiKey || ''} 
                onChange={e => setFormData({ ...formData, geminiApiKey: e.target.value })}
                placeholder="AI Studio Key (required for voice)"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h4 className="text-sm font-bold flex items-center gap-2 text-amber-500">
              <Key className="w-4 h-4" /> SMTP Email Delivery
            </h4>
            
            <Alert className="bg-amber-500/5 border-amber-500/20">
              <Info className="h-4 w-4 text-amber-500" />
              <AlertTitle className="text-amber-500 text-xs font-bold uppercase tracking-wider">Gmail App Password Guide</AlertTitle>
              <AlertDescription className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                1. Go to your <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" className="text-amber-500 underline inline-flex items-center gap-0.5">Google Security <ExternalLink className="w-2.5 h-2.5" /></a> settings.<br />
                2. Search for <b>"App Passwords"</b>.<br />
                3. Paste the <b>16-character code</b> below.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 gap-4 bg-white/5 p-4 rounded-xl border border-white/10">
              <div className="space-y-2">
                <Label className="text-xs">SMTP User (Your Gmail)</Label>
                <Input 
                  className="bg-black/40 border-white/10"
                  value={formData.smtpUser || ''} 
                  onChange={e => setFormData({ ...formData, smtpUser: e.target.value })}
                  placeholder="amanhammza@gmail.com"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">SMTP App Password</Label>
                <Input 
                  className="bg-black/40 border-white/10"
                  type="password"
                  value={formData.smtpPass || ''} 
                  onChange={e => setFormData({ ...formData, smtpPass: e.target.value })}
                  placeholder="xxxx xxxx xxxx xxxx"
                />
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={testEmail} 
                disabled={isTestingEmail}
                className="w-full text-[10px] h-9 gap-2 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20 text-amber-400"
              >
                <Mail className="w-3.5 h-3.5" /> 
                {isTestingEmail ? "DISPATCHING BRIEF..." : "TEST REAL EMAIL DELIVERY"}
              </Button>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h4 className="text-sm font-bold flex items-center gap-2 text-accent">
              <Volume2 className="w-4 h-4" /> Audio Diagnostic
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => audioService.playBuzzer('alert')} className="text-[10px] h-9 border-white/10 hover:bg-white/5">TEST BUZZER</Button>
              <Button variant="outline" size="sm" onClick={() => audioService.playVoiceAlert("Attention: You haven't done your project.", "high", formData.geminiApiKey)} className="text-[10px] h-9 border-white/10 hover:bg-white/5">TEST VOICE</Button>
            </div>
          </div>
        </div>

        <DialogFooter className="sm:justify-start">
          <Button 
            className="w-full font-headline h-12 gap-2 text-lg shadow-xl shadow-primary/20" 
            onClick={handleSave}
          >
            <Save className="w-5 h-5" /> Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
