export type TravelMethod = 'car' | 'public_transport' | 'taxi' | 'ride_share';

export type ActionType = 'email_sent' | 'calendar_event_created' | 'file_uploaded';

export type ReminderStatus = 'active' | 'done' | 'cancelled';

export type UrgencyLevel = 1 | 2 | 3;

export interface EmailLog {
  id: string;
  timestamp: string;
  recipient: string;
  subject: string;
  body: string;
  urgency: string;
}

export interface Reminder {
  id: string;
  text: string;
  actualDueTime: string; // ISO String
  estimatedDurationMinutes: number;
  status: ReminderStatus;
  createdAt: string;
  snoozeCount: number;
  
  // Smart Features
  zipCode?: string;
  flightNumber?: string;
  departureAirportCode?: string;
  currentLocationAddress?: string;
  travelMethod?: TravelMethod;
  actionType?: ActionType;
  actionDetails?: Record<string, string>;

  // AI Driven States
  shadowDeadlineTime?: string;
  urgencyLevel?: UrgencyLevel;
  notificationColor?: 'Green' | 'Yellow' | 'Red';
  nudgeMessage?: string;
  lastAiCheck?: string;
}

export interface UserSettings {
  pilotName: string;
  pilotEmail: string;
  friendContact: string;
  friendName: string;
  mobileNumber: string;
  isMobileSynced: boolean;
  // SMTP Configuration
  smtpHost?: string;
  smtpPort?: string;
  smtpUser?: string;
  smtpPass?: string;
  // AI Configuration
  geminiApiKey?: string;
}
