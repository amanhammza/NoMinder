"use client"

import React, { useState } from 'react'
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
import { Plus, Sparkles, Send, Plane, CloudRain, Clock } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Reminder, ActionType, TravelMethod } from '@/app/lib/reminder-types'
import { v4 as uuidv4 } from 'uuid'

interface AddReminderDialogProps {
  onAdd: (reminder: Reminder) => void;
}

export function AddReminderDialog({ onAdd }: AddReminderDialogProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [duration, setDuration] = useState('30');
  const [zipCode, setZipCode] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [airportCode, setAirportCode] = useState('');
  const [actionType, setActionType] = useState<ActionType | 'none'>('none');
  const [actionRecipient, setActionRecipient] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text || !dueTime) return;

    const newReminder: Reminder = {
      id: uuidv4(),
      text,
      actualDueTime: new Date(dueTime).toISOString(),
      estimatedDurationMinutes: parseInt(duration),
      status: 'active',
      createdAt: new Date().toISOString(),
      snoozeCount: 0,
      zipCode: zipCode || undefined,
      flightNumber: flightNumber || undefined,
      departureAirportCode: airportCode || undefined,
      actionType: actionType === 'none' ? undefined : actionType,
      actionDetails: actionRecipient ? { recipient: actionRecipient } : undefined,
    };

    onAdd(newReminder);
    setOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setText('');
    setDueTime('');
    setDuration('30');
    setZipCode('');
    setFlightNumber('');
    setAirportCode('');
    setActionType('none');
    setActionRecipient('');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="rounded-full shadow-lg bg-primary hover:bg-primary/90">
          <Plus className="w-5 h-5 mr-2" /> New Smart Task
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> Create Proactive Task
          </DialogTitle>
          <DialogDescription>
            Configure your reminder with AI triggers for auto-resolution and awareness.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="text">Task Description</Label>
              <Input 
                id="text" 
                placeholder="e.g., Email the landlord" 
                value={text} 
                onChange={e => setText(e.target.value)} 
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dueTime">Actual Deadline</Label>
                <Input 
                  id="dueTime" 
                  type="datetime-local" 
                  value={dueTime} 
                  onChange={e => setDueTime(e.target.value)} 
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Est. Duration (min)</Label>
                <Input 
                  id="duration" 
                  type="number" 
                  value={duration} 
                  onChange={e => setDuration(e.target.value)} 
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-primary">
              <Sparkles className="w-4 h-4" /> AI Integrations
            </h4>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label className="flex items-center gap-1">
                   <CloudRain className="w-3 h-3" /> Weather (Zip)
                 </Label>
                 <Input 
                   placeholder="90210" 
                   value={zipCode} 
                   onChange={e => setZipCode(e.target.value)}
                 />
               </div>
               <div className="space-y-2">
                 <Label className="flex items-center gap-1">
                   <Plane className="w-3 h-3" /> Flight #
                 </Label>
                 <Input 
                   placeholder="UA123" 
                   value={flightNumber} 
                   onChange={e => setFlightNumber(e.target.value)}
                 />
               </div>
            </div>

            {flightNumber && (
              <div className="space-y-2">
                <Label>Departure Airport Code</Label>
                <Input 
                  placeholder="SFO" 
                  value={airportCode} 
                  onChange={e => setAirportCode(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Send className="w-3 h-3" /> Auto-Resolution Trigger
              </Label>
              <Select value={actionType} onValueChange={(val) => setActionType(val as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Trigger" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Auto-Resolution</SelectItem>
                  <SelectItem value="email_sent">When Email Sent</SelectItem>
                  <SelectItem value="calendar_event_created">When Calendar Event Created</SelectItem>
                  <SelectItem value="file_uploaded">When File Uploaded</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {actionType !== 'none' && (
              <div className="space-y-2">
                <Label>Recipient / Keyword Filter</Label>
                <Input 
                  placeholder="landlord@email.com" 
                  value={actionRecipient} 
                  onChange={e => setActionRecipient(e.target.value)}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" className="w-full bg-primary font-headline">
              Schedule with Shadow Deadline
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}