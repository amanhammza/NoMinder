'use server';
/**
 * @fileOverview A Genkit flow for composing professional and urgent reminder emails for NoMinder.
 */

import { ai as globalAi } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { genkit, z } from 'genkit';

const ComposeEmailInputSchema = z.object({
  recipientName: z.string().describe('The name of the person receiving the email.'),
  taskName: z.string().describe('The name of the task or reminder.'),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).describe('The urgency level of the email.'),
  pilotName: z.string().describe('The name of the AI Pilot (sender).'),
  context: z.string().optional().describe('Additional context for the email.'),
  apiKey: z.string().optional().describe('Optional Gemini API Key.'),
});
export type ComposeEmailInput = z.infer<typeof ComposeEmailInputSchema>;

const ComposeEmailOutputSchema = z.object({
  subject: z.string().describe('The subject line of the email.'),
  body: z.string().describe('The full body content of the email.'),
});
export type ComposeEmailOutput = z.infer<typeof ComposeEmailOutputSchema>;

export async function composeEmail(input: ComposeEmailInput): Promise<ComposeEmailOutput> {
  return composeEmailFlow(input);
}

const composeEmailFlow = globalAi.defineFlow(
  {
    name: 'composeEmailFlow',
    inputSchema: ComposeEmailInputSchema,
    outputSchema: ComposeEmailOutputSchema,
  },
  async (input) => {
    const key = input.apiKey || process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;

    if (!key || key.length < 10) {
      throw new Error('AI Core: Email composition failed. A Gemini API Key is required.');
    }

    const dynamicAi = genkit({
      plugins: [googleAI({ apiKey: key })],
    });

    const { output } = await dynamicAi.generate({
      model: 'googleai/gemini-1.5-flash',
      output: { schema: ComposeEmailOutputSchema },
      system: 'You are NoMinder, an advanced AI task management core.',
      prompt: `Compose a professional email to ${input.recipientName} regarding the task: "${input.taskName}".

Urgency Level: ${input.urgency}
Pilot Identity: ${input.pilotName}
${input.context ? `Context: ${input.context}` : ''}

The tone should be authoritative yet helpful. 
For 'critical' urgency, use a direct, high-priority tone. 
For 'high' urgency, be firm and proactive.
For 'medium' or 'low', be encouraging and supportive.

Structure the output as a JSON object with 'subject' and 'body'. Do not include markdown formatting in the body string, use plain text with newlines.`,
    });

    if (!output) throw new Error('Failed to compose email.');
    return output;
  }
);
