"use client";

import { composeEmail } from "@/ai/flows/compose-email-flow";
import { toast } from "@/hooks/use-toast";
import { EmailLog, UserSettings } from "@/app/lib/reminder-types";
import { v4 as uuidv4 } from 'uuid';
import { sendSmtpEmail } from "@/app/actions/email-actions";

/**
 * Service to handle NoMinder email dispatching.
 */
export const emailService = {
  /**
   * Composes and sends an email. 
   * Uses SMTP credentials from UserSettings if available.
   */
  sendSystemEmail: async (params: {
    recipientName: string;
    recipientEmail: string;
    taskName: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    pilotName: string;
    context?: string;
    userSettings?: UserSettings; // Pass settings to use dynamic SMTP
  }) => {
    try {
      let draft;
      try {
        draft = await composeEmail({
          recipientName: params.recipientName,
          taskName: params.taskName,
          urgency: params.urgency,
          pilotName: params.pilotName,
          context: params.context
        });
      } catch (aiError) {
        draft = {
          subject: `NoMinder Operation: ${params.taskName}`,
          body: `Mission-critical objective requires attention: ${params.taskName}\n\nUrgency: ${params.urgency.toUpperCase()}`
        };
      }
      
      // Attempt real delivery via SMTP with dynamic config
      const result = await sendSmtpEmail({
        to: params.recipientEmail,
        subject: draft.subject,
        body: draft.body,
        config: params.userSettings ? {
          host: params.userSettings.smtpHost,
          port: params.userSettings.smtpPort,
          user: params.userSettings.smtpUser,
          pass: params.userSettings.smtpPass,
        } : undefined
      });

      if (result.success) {
        toast({
          title: "📧 INBOX DELIVERY SUCCESS",
          description: `Brief successfully dispatched to ${params.recipientEmail}.`,
        });
      } else {
        const isMissingKeys = result.error?.includes('not configured');
        toast({
          title: isMissingKeys ? "📧 DISPATCH SIMULATED" : "📧 DISPATCH FAILED",
          description: isMissingKeys 
            ? `Brief logged to Operation Logs. Enter your SMTP details in Settings for real delivery.` 
            : `Error: ${result.error}`,
          variant: isMissingKeys ? "default" : "destructive"
        });
      }

      const newLog: EmailLog = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        recipient: params.recipientEmail,
        subject: draft.subject,
        body: draft.body,
        urgency: params.urgency
      };

      const event = new CustomEvent('nominder-email-sent', { detail: newLog });
      window.dispatchEvent(event);

      return true;
    } catch (e) {
      console.error("Email dispatch service failed", e);
      return false;
    }
  }
};
