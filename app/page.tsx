"use client"

import React, { useState, useCallback, useMemo, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { ReminderCard } from '@/components/chrono/reminder-card'
import { BriefingStats } from '@/components/chrono/briefing-stats'
import { Reminder, UserSettings, EmailLog } from '@/app/lib/reminder-types'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Bell, 
  LayoutDashboard, 
  History, 
  Calendar, 
  User,
  ShieldCheck,
  Zap,
  RefreshCw,
  Search,
  CheckCircle2,
  Smartphone,
  Mail,
  Clock,
  ExternalLink,
  Cpu,
  Unplug,
  Link2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { format, parseISO } from 'date-fns'

const AddReminderDialog = dynamic(() => import('@/components/chrono/add-reminder-dialog').then(mod => mod.AddReminderDialog), { ssr: false });
const SettingsDialog = dynamic(() => import('@/components/chrono/settings-dialog').then(mod => mod.SettingsDialog), { ssr: false });
const EscalationOverlay = dynamic(() => import('@/components/chrono/escalation-overlay').then(mod => mod.EscalationOverlay), { ssr: false });

const INITIAL_REMINDERS_TEMPLATE: Omit<Reminder, 'actualDueTime' | 'createdAt' | 'shadowDeadlineTime'>[] = [
  {
    id: '1',
    text: 'Water the garden plants',
    estimatedDurationMinutes: 15,
    status: 'active',
    snoozeCount: 0,
    zipCode: '90210',
    urgencyLevel: 1,
    notificationColor: 'Green',
  },
  {
    id: '2',
    text: 'Email the landlord regarding lease',
    estimatedDurationMinutes: 10,
    status: 'active',
    snoozeCount: 0,
    actionType: 'email_sent',
    actionDetails: { recipient: 'landlord@email.com' },
    urgencyLevel: 1,
    notificationColor: 'Green',
  }
];

type ViewState = 'dashboard' | 'schedule' | 'logs';

export default function NoMinderDashboard() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [activeView, setActiveView] = useState<ViewState>('dashboard');
  const [activeEscalation, setActiveEscalation] = useState<{ taskId: string, taskName: string, level: number } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({
    pilotName: 'Aman Hamza',
    pilotEmail: 'amanhammza@gmail.com',
    friendName: 'Alex Rivers',
    friendContact: '+1 (555) 012-3456',
    mobileNumber: '+1 (555) 987-6543',
    isMobileSynced: false,
    smtpUser: 'amanhammza@gmail.com'
  });

  useEffect(() => {
    setIsMounted(true);
    const now = Date.now();
    const initialReminders: Reminder[] = INITIAL_REMINDERS_TEMPLATE.map((r, i) => ({
      ...r,
      actualDueTime: new Date(now + 1000 * 60 * (i === 0 ? 5 : 120)).toISOString(),
      createdAt: new Date(now).toISOString(),
      shadowDeadlineTime: new Date(now + 1000 * 60 * (i === 0 ? 2 : 60)).toISOString(),
    })) as Reminder[];
    setReminders(initialReminders);
    
    toast({
      title: "NoMinder Active",
      description: "Welcome back, Aman Hamza. Systems core online.",
    });

    const handleEmailSent = (e: any) => {
      setEmailLogs(prev => [e.detail, ...prev]);
    };
    window.addEventListener('nominder-email-sent', handleEmailSent);
    return () => window.removeEventListener('nominder-email-sent', handleEmailSent);
  }, []);

  const handleUpdateReminder = useCallback((id: string, updates: Partial<Reminder>) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  }, []);

  const handleSnooze = useCallback((id: string) => {
    setReminders(prev => prev.map(r => {
      if (r.id === id) {
        const newCount = r.snoozeCount + 1;
        if (newCount === 3) setActiveEscalation({ taskId: r.id, taskName: r.text, level: 2 });
        if (newCount > 3) {
           setActiveEscalation({ taskId: r.id, taskName: r.text, level: 3 });
           toast({ title: "Social Accountability Escalated", description: `A check-in nudge was sent to ${settings.friendName}.` });
        }
        return { ...r, snoozeCount: newCount };
      }
      return r;
    }));
  }, [settings.friendName]);

  const handleAddReminder = (reminder: Reminder) => {
    setReminders(prev => [reminder, ...prev]);
    toast({ title: "Task Initialized", description: "AI monitoring active for Aman Hamza." });
  };

  const simulateGlobalSync = async () => {
    setIsRefreshing(true);
    const event = new CustomEvent('nominder-global-sync');
    window.dispatchEvent(event);
    
    await new Promise(r => setTimeout(r, 2000));
    setIsRefreshing(false);
    toast({ title: "Global Sync Complete", description: "AI engine re-analyzed all active data for Aman Hamza." });
  };

  const activeReminders = useMemo(() => reminders.filter(r => r.status === 'active'), [reminders]);
  const pastReminders = useMemo(() => reminders.filter(r => r.status !== 'active'), [reminders]);
  const criticalCount = useMemo(() => activeReminders.filter(r => r.urgencyLevel === 3).length, [activeReminders]);
  const resolutionRate = useMemo(() => {
    if (reminders.length === 0) return 0;
    return Math.round((pastReminders.length / reminders.length) * 100);
  }, [pastReminders, reminders]);

  const isSmtpConfigured = !!(settings.smtpUser && settings.smtpPass);

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-headline">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Initializing Aman's NoMinder Core...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col font-body text-slate-100">
      {activeEscalation && (
        <EscalationOverlay 
          taskName={activeEscalation.taskName} 
          level={activeEscalation.level} 
          onAcknowledge={() => setActiveEscalation(null)} 
        />
      )}

      <header className="h-20 border-b border-white/5 bg-black/40 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/40 rotate-3 transition-transform hover:rotate-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-headline tracking-tighter text-white leading-none">NoMinder</h1>
            <p className="text-[10px] uppercase font-bold text-primary tracking-[0.2em]">Pilot: Aman Hamza</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center bg-white/5 rounded-full px-4 py-2 border border-white/10">
            <Search className="w-4 h-4 text-muted-foreground mr-2" />
            <Input className="border-none bg-transparent h-6 focus-visible:ring-0 shadow-none text-sm w-48 text-white placeholder:text-muted-foreground" placeholder="Search operations..." />
          </div>
          <Button variant="outline" size="icon" className="relative rounded-full border-white/10 bg-white/5">
            <Bell className="w-5 h-5 text-muted-foreground" />
            {activeReminders.length > 0 && (
              <span className="absolute top-0 right-0 w-3 h-3 bg-primary rounded-full border-2 border-background animate-pulse" />
            )}
          </Button>
          <div className="h-8 w-px bg-white/10" />
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold leading-none text-white">{settings.pilotName}</p>
              <div className="flex items-center justify-end gap-1">
                <p className="text-[10px] text-muted-foreground">{settings.pilotEmail}</p>
                {settings.isMobileSynced && <Smartphone className="w-2.5 h-2.5 text-emerald-400" />}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-primary/40 overflow-hidden flex items-center justify-center">
              <User className="w-6 h-6 text-slate-400" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto p-4 md:p-10 grid md:grid-cols-[260px_1fr] gap-10">
        <aside className="hidden md:flex flex-col gap-3">
          <Button 
            variant={activeView === 'dashboard' ? 'default' : 'ghost'} 
            className={cn("justify-start gap-3 h-12 rounded-xl text-sm font-bold", activeView !== 'dashboard' && "text-muted-foreground hover:bg-white/5")} 
            size="lg"
            onClick={() => setActiveView('dashboard')}
          >
            <LayoutDashboard className="w-5 h-5" /> Dashboard
          </Button>
          <Button 
            variant={activeView === 'schedule' ? 'default' : 'ghost'} 
            className={cn("justify-start gap-3 h-12 rounded-xl text-sm font-bold", activeView !== 'schedule' && "text-muted-foreground hover:bg-white/5")} 
            size="lg"
            onClick={() => setActiveView('schedule')}
          >
            <Calendar className="w-5 h-5" /> Schedule
          </Button>
          <Button 
            variant={activeView === 'logs' ? 'default' : 'ghost'} 
            className={cn("justify-start gap-3 h-12 rounded-xl text-sm font-bold", activeView !== 'logs' && "text-muted-foreground hover:bg-white/5")} 
            size="lg"
            onClick={() => setActiveView('logs')}
          >
            <History className="w-5 h-5" /> Operation Logs
          </Button>
          
          <SettingsDialog settings={settings} onUpdate={setSettings} />

          <div className="mt-10 p-5 glass-panel rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-blue-500 to-primary animate-pulse" />
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                <Cpu className="w-4 h-4 fill-primary" /> Core Pulse
              </h4>
              <Badge variant="outline" className={cn(
                "text-[9px] h-5 px-2 border-none font-black",
                isSmtpConfigured ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
              )}>
                {isSmtpConfigured ? <Link2 className="w-2.5 h-2.5 mr-1" /> : <Unplug className="w-2.5 h-2.5 mr-1" />}
                {isSmtpConfigured ? "SMTP LINKED" : "OFFLINE"}
              </Badge>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">AI Latency</span>
                <span className="text-xs font-headline text-emerald-400">14ms</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full w-[84%] bg-primary shadow-[0_0_10px_rgba(139,92,246,0.5)] transition-all duration-1000" />
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed italic opacity-80">
                {!isSmtpConfigured 
                  ? `"Dispatch module waiting for SMTP credentials."`
                  : settings.isMobileSynced 
                    ? `"Mobile core paired. End-to-end sync enabled."`
                    : `"System monitoring ${settings.pilotEmail} for proactive briefings."`
                }
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full rounded-lg text-[10px] h-8 gap-2 bg-white/5 border-white/10 hover:bg-white/10"
                onClick={simulateGlobalSync}
                disabled={isRefreshing}
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                TRIGGER GLOBAL SYNC
              </Button>
            </div>
          </div>
        </aside>

        <section className="space-y-10">
          {activeView === 'dashboard' && (
            <>
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                  <div>
                    <h2 className="text-4xl font-headline tracking-tighter text-white">Operations Briefing</h2>
                    <p className="text-muted-foreground text-lg">Managing {activeReminders.length} smart-inhibited reminders for Aman.</p>
                  </div>
                  <AddReminderDialog onAdd={handleAddReminder} />
                </div>
                
                <BriefingStats 
                  activeCount={activeReminders.length} 
                  criticalCount={criticalCount} 
                  resolutionRate={resolutionRate} 
                />
              </div>

              <Tabs defaultValue="active" className="w-full">
                <div className="flex justify-between items-center mb-6">
                  <TabsList className="bg-white/5 p-1 h-11 rounded-xl border border-white/10">
                    <TabsTrigger value="active" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white px-8 font-bold text-xs uppercase tracking-widest transition-all">Active Fleet</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white px-8 font-bold text-xs uppercase tracking-widest transition-all">Archive</TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="active">
                  {activeReminders.length === 0 ? (
                    <div className="h-[400px] flex flex-col items-center justify-center glass-panel rounded-3xl text-muted-foreground border-dashed border-2 border-white/10">
                      <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10 animate-float">
                        <CheckCircle2 className="w-10 h-10 text-emerald-400 opacity-40" />
                      </div>
                      <h3 className="text-2xl font-headline text-white">Systems Standby</h3>
                      <p className="text-slate-500 mt-2">No tasks require immediate intervention, Pilot Aman.</p>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-8">
                      {activeReminders.map(reminder => (
                        <ReminderCard 
                          key={reminder.id} 
                          reminder={reminder} 
                          onUpdate={handleUpdateReminder}
                          onSnooze={handleSnooze}
                          userSettings={settings}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="history">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-8 opacity-60 grayscale-[0.5]">
                    {pastReminders.map(reminder => (
                      <ReminderCard 
                        key={reminder.id} 
                        reminder={reminder} 
                        onUpdate={handleUpdateReminder}
                        onSnooze={handleSnooze}
                        userSettings={settings}
                      />
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}

          {activeView === 'schedule' && (
            <div className="glass-panel rounded-3xl p-10 min-h-[500px] flex flex-col items-center justify-center text-center">
              <Calendar className="w-20 h-20 text-primary mb-6 opacity-40" />
              <h2 className="text-3xl font-headline tracking-tight text-white">Mission Schedule</h2>
              <p className="text-muted-foreground max-w-md mx-auto mt-4 leading-relaxed">
                The NoMinder AI is optimizing your timeline. A full-spectrum view of shadow deadlines and travel buffers is being synthesized for <strong>{settings.pilotEmail}</strong>.
              </p>
              <Button variant="outline" className="mt-8 rounded-full border-white/10 bg-white/5 hover:bg-white/10" onClick={() => setActiveView('dashboard')}>
                Return to Command
              </Button>
            </div>
          )}

          {activeView === 'logs' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                 <h2 className="text-4xl font-headline tracking-tighter text-white">Operation Inbox</h2>
                 <Badge variant="outline" className="h-8 gap-2 bg-white/5 border-white/10 px-4 text-emerald-400 font-bold">
                    <Mail className="w-4 h-4" /> {emailLogs.length} AI Briefs Dispatched
                 </Badge>
              </div>

              {emailLogs.length === 0 ? (
                <div className="glass-panel rounded-3xl p-10 min-h-[400px] flex flex-col items-center justify-center text-center border-dashed border-2 border-white/10">
                  <History className="w-20 h-20 text-primary mb-6 opacity-30" />
                  <h3 className="text-2xl font-headline text-white">Inbox Empty</h3>
                  <p className="text-muted-foreground max-w-md mx-auto mt-4 leading-relaxed">
                    No AI briefs have been dispatched. When NoMinder triggers proactive alerts, a complete log of generated briefs will manifest here.
                  </p>
                  <Button variant="outline" className="mt-8 rounded-full border-white/10 bg-white/5" onClick={() => setActiveView('dashboard')}>
                    Check Active Operations
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {emailLogs.map((log) => (
                    <Card key={log.id} className="p-6 border-white/10 bg-slate-900/50 hover:border-primary/50 transition-all group overflow-hidden relative">
                      <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-100 transition-opacity">
                        <ExternalLink className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="md:w-48 space-y-3 shrink-0">
                          <div className="flex items-center gap-2 text-[10px] font-bold text-primary uppercase tracking-widest">
                            <Clock className="w-3 h-3" />
                            {format(parseISO(log.timestamp), 'MMM d, h:mm a')}
                          </div>
                          <Badge className={cn(
                            "uppercase text-[9px] font-bold px-3 py-1",
                            log.urgency === 'critical' ? 'bg-red-600 text-white' : 
                            log.urgency === 'high' ? 'bg-amber-600 text-white' : 'bg-primary text-white'
                          )}>
                            {log.urgency}
                          </Badge>
                          <div className="text-xs font-bold text-slate-300 truncate">
                            Target: {log.recipient}
                          </div>
                        </div>
                        <div className="flex-1 space-y-4">
                          <h4 className="text-xl font-headline tracking-tight text-white group-hover:text-primary transition-colors">
                            {log.subject}
                          </h4>
                          <div className="bg-black/30 p-5 rounded-2xl border border-white/5 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-body italic border-l-4 border-l-primary">
                            {log.body}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="h-16 border-t border-white/5 flex items-center justify-between px-10 text-[10px] text-muted-foreground bg-black/40 backdrop-blur-sm">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Core Online</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> AI Neural Engine</span>
          {settings.isMobileSynced && <span className="flex items-center gap-1.5 text-emerald-400 font-bold"><Smartphone className="w-3 h-3" /> MOBILE TUNNEL ACTIVE</span>}
        </div>
        <div className="tracking-widest uppercase font-bold text-[9px]">
          NoMinder AI Core &copy; 2024 &bull; <span className="text-primary">{settings.pilotEmail}</span>
        </div>
      </footer>
    </div>
  )
}
