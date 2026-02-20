
import { config } from 'dotenv';
config();

import '@/ai/flows/automated-task-resolution.ts';
import '@/ai/flows/shadow-deadline-nudging.ts';
import '@/ai/flows/travel-aware-reminder-adjustment.ts';
import '@/ai/flows/weather-aware-reminder-cancellation.ts';
import '@/ai/flows/voice-alert-flow.ts';
import '@/ai/flows/compose-email-flow.ts';
