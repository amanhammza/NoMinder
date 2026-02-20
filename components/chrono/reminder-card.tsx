
"use client"

import React, { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Clock, 
  CheckCircle2, 
  Zap,
  RefreshCw
} from 'lucide-react'
import { format, parseISO, isAfter } from 'date-fns'
import { Reminder, UrgencyLevel, UserSettings } from '@/app/lib/reminder-types'
import { cn } from '@/lib/utils'
import { shadowDeadlineNudging } from '@/ai/flows/shadow-deadline-nudging'
import { audioService } from '@/lib/audio-service'
import { emailService } from '@/lib/email-service'
import { toast } from '@/hooks/use-toast'

interface ReminderCardProps {
  reminder: Reminder;
  onUpdate: (id: string, updates: Partial<Reminder>) => void;
  onSnooze: (id: string) => void;
  userSettings: UserSettings;
}

export function ReminderCard({ reminder, onUpdate, onSnooze, userSettings }: ReminderCardProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const syncAttempted = useRef(false);
  const overdueAlertTriggered = useRef(false);
  const warningEmailSent = useRef(false);
  const criticalEmailSent = useRef(false);
  const previousUrgency = useRef<UrgencyLevel | undefined>(reminder.urgencyLevel);

  const syncAiData = async () => {
    if (reminder.status !== 'active') return;
    
    if (!userSettings.geminiApiKey || userSettings.geminiApiKey.length < 10) {
      return;
    }

    setIsSyncing(true);
    try {
      const updates: Partial<Reminder> = {
        lastAiCheck: new Date().toISOString(),
      };

      const nudging = await shadowDeadlineNudging({
        actualDueTime: reminder.actualDueTime,
        estimatedTaskDurationMinutes: reminder.estimatedDurationMinutes,
        currentTimestamp: new Date().toISOString(),
        apiKey: userSettings.geminiApiKey,
      });

      updates.shadowDeadlineTime = nudging.shadowDeadlineTime;
      updates.urgencyLevel = nudging.urgencyLevel as UrgencyLevel;
      updates.notificationColor = nudging.notificationColor as any;
      updates.nudgeMessage = nudging.nudgeMessage;

      if (updates.urgencyLevel >= 2 && !warningEmailSent.current && updates.urgencyLevel < 3) {
        warningEmailSent.current = true;
        emailService.sendSystemEmail({
          recipientName: userSettings.pilotName,
          recipientEmail: userSettings.pilotEmail,
          taskName: reminder.text,
          urgency: 'medium',
          pilotName: "NoMinder Proactive Core",
          context: "Shadow Deadline reached.",
          userSettings
        });
      }

      if (updates.urgencyLevel === 3 && previousUrgency.current !== 3) {
        audioService.playBuzzer('alert');
        audioService.playVoiceAlert(
          `Attention: You haven't done your project.`, 
          'high',
          userSettings.geminiApiKey
        );
        
        if (!criticalEmailSent.current) {
          criticalEmailSent.current = true;
          emailService.sendSystemEmail({
            recipientName: userSettings.pilotName,
            recipientEmail: userSettings.pilotEmail,
            taskName: reminder.text,
            urgency: 'high',
            pilotName: "NoMinder Core",
            context: "Shadow deadline expired. Urgency Critical.",
            userSettings
          });
        }
      }
      
      previousUrgency.current = updates.urgencyLevel;
      onUpdate(reminder.id, updates);
    } catch (err: any) {
      console.error("NoMinder AI Core Error:", err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (reminder.status !== 'active') return;
    
    const handleGlobalSync = () => syncAiData();
    window.addEventListener('nominder-global-sync', handleGlobalSync);
    
    const checkDeadline = () => {
      const now = new Date();
      const deadline = parseISO(reminder.actualDueTime);
      if (isAfter(now, deadline) && !overdueAlertTriggered.current) {
        overdueAlertTriggered.current = true;
        
        // Visual Notification (The Project Notification)
        toast({
          variant: "destructive",
          title: "🚨 DEADLINE BREACH: " + reminder.text.toUpperCase(),
          description: "Attention: You haven't done your project.",
        });

        audioService.playBuzzer('alarm');
        
        audioService.playVoiceAlert(
          `Attention: You haven't done your project.`, 
          'high',
          userSettings.geminiApiKey
        );
        
        emailService.sendSystemEmail({
          recipientName: userSettings.pilotName,
          recipientEmail: userSettings.pilotEmail,
          taskName: reminder.text,
          urgency: 'critical',
          pilotName: "NoMinder Core",
          context: "DEADLINE BREACH. Task remains unresolved.",
          userSettings
        });
      }
    };
    
    const timer = setInterval(checkDeadline, 5000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('nominder-global-sync', handleGlobalSync);
    };
  }, [reminder.status, reminder.actualDueTime, reminder.text, userSettings, reminder.id]);

  useEffect(() => {
    if (!syncAttempted.current) {
      syncAttempted.current = true;
      setTimeout(syncAiData, 2000);
    }
  }, []);

  const getUrgencyClasses = () => {
    switch (reminder.notificationColor) {
      case 'Red': return 'border-red-500/50 bg-red-950/20 shadow-red-900/20 ring-1 ring-red-500/20';
      case 'Yellow': return 'border-amber-500/50 bg-amber-950/20 ring-1 ring-amber-500/20';
      default: return 'border-emerald-500/50 bg-emerald-950/20 ring-1 ring-emerald-500/20';
    }
  };

  return (
    <Card className={cn(
      "relative transition-all duration-500 overflow-hidden border bg-slate-900/40 backdrop-blur-xl group",
      reminder.status !== 'active' ? "opacity-60 grayscale" : getUrgencyClasses()
    )}>
      {isSyncing && (
        <div className="absolute top-2 right-12 z-10">
          <RefreshCw className="w-3 h-3 text-primary animate-spin" />
        </div>
      )}
      
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start gap-4">
          <div className="space-y-1.5">
            <h3 className="text-xl font-headline tracking-tight text-white flex items-center gap-2">
              {reminder.text}
              {reminder.status === 'done' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            </h3>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest flex items-center gap-1">
              <Clock className="w-3 h-3" />
              DUE: {format(parseISO(reminder.actualDueTime), 'MMM d, h:mm a')}
            </p>
          </div>
          <Badge variant="outline" className={cn(
            "rounded-lg h-7 gap-1.5 border-2 uppercase text-[9px] font-bold",
            reminder.notificationColor === 'Red' ? 'border-red-500 text-red-400' : 
            reminder.notificationColor === 'Yellow' ? 'border-amber-500 text-amber-400' : 'border-emerald-500 text-emerald-400'
          )}>
            <Zap className="w-3 h-3" />
            {reminder.notificationColor || 'STABLE'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {reminder.nudgeMessage && (
          <div className="text-sm font-medium bg-white/5 p-3 rounded-xl border border-white/10 italic text-slate-300">
            "{reminder.nudgeMessage}"
          </div>
        )}

        {reminder.shadowDeadlineTime && (
          <div className="space-y-2">
            <div className="flex justify-between text-[9px] uppercase font-bold text-muted-foreground">
              <span>Shadow Window</span>
              <span className="text-primary">{reminder.estimatedDurationMinutes}m workload</span>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div 
                 className={cn(
                  "h-full transition-all duration-1000",
                  reminder.notificationColor === 'Red' ? 'bg-red-500' : 
                  reminder.notificationColor === 'Yellow' ? 'bg-amber-400' : 'bg-emerald-400'
                 )} 
                 style={{ width: reminder.urgencyLevel === 3 ? '100%' : reminder.urgencyLevel === 2 ? '70%' : '30%' }}
               />
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-3 pt-4 border-t border-white/5">
        <Button size="sm" variant="outline" className="flex-1 rounded-xl h-9 font-bold text-xs" onClick={() => onSnooze(reminder.id)}>
          SNOOZE
        </Button>
        <Button size="sm" className="flex-1 rounded-xl h-9 font-bold text-xs bg-primary" onClick={() => onUpdate(reminder.id, { status: 'done' })}>
          RESOLVED
        </Button>
      </CardFooter>
    </Card>
  )
}
