'use server';
/**
 * @fileOverview A Genkit flow for intelligently calculating "shadow deadlines" and providing escalating nudges for tasks in NoMinder.
 */

import {ai as globalAi} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {genkit, z} from 'genkit';

const ShadowDeadlineNudgingInputSchema = z.object({
  actualDueTime: z.string().datetime().describe('The actual deadline for the task in ISO 8601 format.'),
  estimatedTaskDurationMinutes: z.number().int().min(1).describe('The AI\'s estimated time to complete the task in minutes.'),
  currentTimestamp: z.string().datetime().describe('The current time in ISO 8601 format.'),
  apiKey: z.string().optional().describe('Optional Gemini API Key provided by the user settings.'),
});
export type ShadowDeadlineNudgingInput = z.infer<typeof ShadowDeadlineNudgingInputSchema>;

const ShadowDeadlineNudgingOutputSchema = z.object({
  shadowDeadlineTime: z.string().datetime().describe('The calculated shadow deadline in ISO 8601 format, before which the user should ideally start the task.'),
  urgencyLevel: z.number().int().min(1).max(3).describe('An integer (1-3) representing the current urgency level: 1 (Low), 2 (Medium), 3 (High).'),
  notificationColor: z.enum(['Green', 'Yellow', 'Red']).describe('The suggested visual notification color: Green for low urgency, Yellow for medium, Red for high.'),
  nudgeMessage: z.string().describe('A concise and encouraging message for the user based on the urgency.'),
});
export type ShadowDeadlineNudgingOutput = z.infer<typeof ShadowDeadlineNudgingOutputSchema>;

export async function shadowDeadlineNudging(input: ShadowDeadlineNudgingInput): Promise<ShadowDeadlineNudgingOutput> {
  return shadowDeadlineNudgingFlow(input);
}

const shadowDeadlineNudgingFlow = globalAi.defineFlow(
  {
    name: 'shadowDeadlineNudgingFlow',
    inputSchema: ShadowDeadlineNudgingInputSchema,
    outputSchema: ShadowDeadlineNudgingOutputSchema,
  },
  async (input) => {
    const key = input.apiKey || process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;

    if (!key || key.length < 10) {
      throw new Error('NoMinder AI Core: Gemini API Key is missing. Please provide a valid key in Settings.');
    }

    // Create a local Genkit instance to use the dynamic API key securely
    const dynamicAi = genkit({
      plugins: [googleAI({ apiKey: key })],
    });
    
    const { output } = await dynamicAi.generate({
      model: 'googleai/gemini-1.5-flash',
      output: { schema: ShadowDeadlineNudgingOutputSchema },
      system: 'You are NoMinder, an intelligent AI assistant for managing "Shadow Deadlines". Your task is to analyze task deadlines and current time to provide proactive nudges.',
      prompt: `Given the actual due time for a task, its estimated completion duration, and the current time, determine:
1.  **shadowDeadlineTime**: A suggested start time for the task. This should be calculated by taking the 'actualDueTime', subtracting the 'estimatedTaskDurationMinutes', and then subtracting an additional buffer (e.g., 30 minutes).
2.  **urgencyLevel**: An integer from 1 to 3.
3.  **notificationColor**: 'Green', 'Yellow', or 'Red'.
4.  **nudgeMessage**: A concise and encouraging message.

Input Details:
Current Time: ${input.currentTimestamp}
Actual Due Time: ${input.actualDueTime}
Estimated Task Duration (minutes): ${input.estimatedTaskDurationMinutes}`,
    });

    if (!output) {
      throw new Error('Failed to generate shadow deadline nudging output.');
    }
    return output;
  }
);
