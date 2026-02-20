"use client"

import React, { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertCircle, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { audioService } from '@/lib/audio-service'

interface EscalationOverlayProps {
  taskName: string;
  onAcknowledge: () => void;
  level: number;
}

export function EscalationOverlay({ taskName, onAcknowledge, level }: EscalationOverlayProps) {
  useEffect(() => {
    if (level >= 2) {
      // Trigger immediate buzzer
      audioService.playBuzzer('alarm');
      
      // Trigger voice alert after a short delay
      const voiceTimer = setTimeout(() => {
        audioService.playVoiceAlert(
          `Critical escalation detected for task: ${taskName}. Immediate action is required.`,
          'high'
        );
      }, 500);
      
      return () => clearTimeout(voiceTimer);
    }
  }, [level, taskName]);

  if (level < 2) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-destructive/90 backdrop-blur-md animate-in fade-in zoom-in duration-300">
      <div className="max-w-md w-full p-8 bg-card rounded-2xl shadow-2xl border-4 border-destructive text-center space-y-6">
        <div className="flex justify-center">
          <div className="p-4 rounded-full bg-destructive/10">
            <ShieldAlert className="w-16 h-16 text-destructive animate-bounce" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h2 className="text-3xl font-headline text-destructive uppercase tracking-tight">Full System Takeover</h2>
          <p className="text-muted-foreground text-lg">
            You've snoozed <span className="font-bold text-foreground">"{taskName}"</span> more than 3 times. NoMinder has locked your dashboard until you acknowledge this commitment.
          </p>
        </div>

        {level >= 3 && (
          <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
            <p className="text-sm font-medium text-accent">
              <AlertCircle className="inline-block w-4 h-4 mr-2" />
              Social Accountability Active: A message has been sent to your emergency contact.
            </p>
          </div>
        )}

        <Button 
          size="lg" 
          className="w-full h-14 text-xl font-headline bg-destructive hover:bg-destructive/90 text-destructive-foreground"
          onClick={onAcknowledge}
        >
          I WILL START NOW
        </Button>
      </div>
    </div>
  )
}
