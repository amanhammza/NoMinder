'use server';
/**
 * @fileOverview A Genkit flow for automatically resolving reminders based on detected user actions.
 *
 * - resolveReminder - A function that triggers the automated reminder resolution process.
 * - AutomatedTaskResolutionInput - The input type for the resolveReminder function.
 * - AutomatedTaskResolutionOutput - The return type for the resolveReminder function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Input Schema for the automated task resolution flow.
const AutomatedTaskResolutionInputSchema = z.object({
  reminderId: z.string().describe('Unique identifier for the reminder.'),
  taskDescription: z.string().describe('The description of the task to be resolved, e.g., "Email the landlord."'),
  actionType: z.enum(['email_sent', 'calendar_event_created', 'file_uploaded']).describe('The type of action that resolves the reminder.'),
  actionDetails: z.record(z.string(), z.string()).describe('Details specific to the action, e.g., { recipient: "landlord@email.com" } for email_sent.'),
});
export type AutomatedTaskResolutionInput = z.infer<typeof AutomatedTaskResolutionInputSchema>;

// Output Schema for the automated task resolution flow.
const AutomatedTaskResolutionOutputSchema = z.object({
  reminderId: z.string().describe('The ID of the reminder that was processed.'),
  isResolved: z.boolean().describe('True if the reminder has been automatically resolved based on the detected action, false otherwise.'),
  resolutionMessage: z.string().describe('A message explaining the resolution status, e.g., "Email to landlord@email.com detected, reminder resolved."'),
});
export type AutomatedTaskResolutionOutput = z.infer<typeof AutomatedTaskResolutionOutputSchema>;

// Define a tool to simulate checking for action completion.
// In a real application, this would integrate with external APIs (e.g., Gmail API, Calendar API).
const checkActionCompletion = ai.defineTool(
  {
    name: 'checkActionCompletion',
    description: 'Checks if a specific user action (like sending an email or creating a calendar event) has been completed.',
    inputSchema: z.object({
      actionType: z.enum(['email_sent', 'calendar_event_created', 'file_uploaded']).describe('The type of action to check for.'),
      details: z.record(z.string(), z.string()).describe('Specific details for the action, e.g., { recipient: "email@example.com" } for an email_sent action.'),
    }),
    outputSchema: z.object({
      completed: z.boolean().describe('True if the action was detected as completed, false otherwise.'),
      message: z.string().describe('A message describing the result of the check.'),
    }),
  },
  async (input) => {
    switch (input.actionType) {
      case 'email_sent':
        // Simulate checking if an email was sent to a specific recipient.
        // For demonstration, an email to 'landlord@email.com' is always detected as sent.
        if (input.details.recipient && input.details.recipient.includes('landlord@email.com')) {
          return { completed: true, message: `Email to ${input.details.recipient} detected as sent.` };
        }
        return { completed: false, message: `No email to ${input.details.recipient || 'specified recipient'} detected.` };
      case 'calendar_event_created':
        // Simulate checking for a calendar event creation.
        // For demonstration, any calendar event creation is detected.
        return { completed: true, message: 'Calendar event creation detected.' };
      case 'file_uploaded':
        // Simulate checking for a file upload.
        // For demonstration, always return false.
        return { completed: false, message: 'File upload not detected.' };
      default:
        return { completed: false, message: `Unsupported action type: ${input.actionType}.` };
    }
  }
);

// Define the Genkit prompt that uses the checkActionCompletion tool.
const checkTaskCompletionPrompt = ai.definePrompt({
  name: 'checkTaskCompletionPrompt',
  input: { schema: AutomatedTaskResolutionInputSchema },
  output: { schema: AutomatedTaskResolutionOutputSchema },
  tools: [checkActionCompletion],
  prompt: `You are an intelligent assistant designed to automatically resolve user reminders by checking for completed actions.
The user has a reminder with ID "{{{reminderId}}}" for the task: "{{{taskDescription}}}".
This reminder is configured to be resolved when an action of type "{{{actionType}}}" with specific details is detected.

To determine if the action has been completed, use the 'checkActionCompletion' tool.
Provide the 'actionType' as '{{{actionType}}}' and pass the 'actionDetails' object as the 'details' argument to the tool.

Based on the tool's response, you must output a JSON object strictly conforming to the output schema provided.
Ensure the 'reminderId' is set to "{{{reminderId}}}".
Set 'isResolved' to true if the tool's 'completed' field is true, otherwise set it to false.
The 'resolutionMessage' should clearly state the outcome, incorporating the tool's 'message}'.`,
});

// Define the Genkit flow for automated task resolution.
const automatedTaskResolutionFlow = ai.defineFlow(
  {
    name: 'automatedTaskResolutionFlow',
    inputSchema: AutomatedTaskResolutionInputSchema,
    outputSchema: AutomatedTaskResolutionOutputSchema,
  },
  async (input) => {
    const { output } = await checkTaskCompletionPrompt(input);

    if (!output) {
      throw new Error('Failed to get output from the prompt.');
    }

    return output;
  }
);

// Exported wrapper function for the flow.
export async function resolveReminder(input: AutomatedTaskResolutionInput): Promise<AutomatedTaskResolutionOutput> {
  return automatedTaskResolutionFlow(input);
}
