'use server';
/**
 * @fileOverview A Genkit flow for automatically cancelling weather-dependent reminders.
 *
 * - checkWeatherAwareReminderCancellation - A function that checks if a weather-dependent reminder should be cancelled.
 * - WeatherAwareReminderInput - The input type for the checkWeatherAwareReminderCancellation function.
 * - WeatherAwareReminderOutput - The return type for the checkWeatherAwareReminderCancellation function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input Schema
const WeatherAwareReminderInputSchema = z.object({
  reminderText: z.string().describe("The text of the reminder, e.g., 'water the plants'."),
  zipCode: z.string().describe("The zip code relevant to the reminder's location for weather checking."),
});
export type WeatherAwareReminderInput = z.infer<typeof WeatherAwareReminderInputSchema>;

// Output Schema
const WeatherAwareReminderOutputSchema = z.object({
  shouldCancel: z.boolean().describe("True if the reminder should be cancelled based on weather conditions, false otherwise."),
  reason: z.string().describe("A brief explanation for the cancellation decision."),
});
export type WeatherAwareReminderOutput = z.infer<typeof WeatherAwareReminderOutputSchema>;

// Tool Definition: getRainfallStatus
// This tool simulates checking weather conditions for rainfall.
const getRainfallStatus = ai.defineTool(
  {
    name: 'getRainfallStatus',
    description: 'Checks if it has rained today in a given zip code.',
    inputSchema: z.object({
      zipCode: z.string().describe('The zip code for which to check rainfall status.'),
    }),
    outputSchema: z.object({
      rainedToday: z.boolean().describe('True if it rained today, false otherwise.'),
      details: z.string().describe('Details about the weather conditions or API response.'),
    }),
  },
  async (input) => {
    // In a real application, this would call an external weather API.
    // For this example, we'll simulate a simple weather check.
    // Let's assume it rained if the zip code's last digit is even, just for simulation.
    const lastDigit = parseInt(input.zipCode.slice(-1));
    const rained = lastDigit % 2 === 0;

    return {
      rainedToday: rained,
      details: rained ? `It rained today in ${input.zipCode}.` : `It did not rain today in ${input.zipCode}.`,
    };
  }
);

// Prompt Definition
const weatherAwareReminderPrompt = ai.definePrompt({
  name: 'weatherAwareReminderPrompt',
  input: { schema: WeatherAwareReminderInputSchema },
  output: { schema: WeatherAwareReminderOutputSchema },
  tools: [getRainfallStatus],
  prompt: `You are an intelligent reminder system that can interact with external weather data.
Your goal is to determine if a weather-dependent reminder should be cancelled based on current weather conditions.

If the reminder text clearly indicates a dependency on rain (e.g., "water the plants", "check garden for dryness"), you MUST use the 'getRainfallStatus' tool to check if it rained today in the provided zip code.

Based on the tool's output and the reminder's nature, decide whether to cancel the reminder.

Example:
Reminder: "water the plants"
Zip Code: "90210"
If it rained in 90210, then shouldCancel: true, reason: "It rained today, so there's no need to water the plants."
If it did not rain in 90210, then shouldCancel: false, reason: "It did not rain today, so the plants still need watering."

Reminder Text: {{{reminderText}}}
Zip Code: {{{zipCode}}}`,
});

// Flow Definition
const weatherAwareReminderCancellationFlow = ai.defineFlow(
  {
    name: 'weatherAwareReminderCancellationFlow',
    inputSchema: WeatherAwareReminderInputSchema,
    outputSchema: WeatherAwareReminderOutputSchema,
  },
  async (input) => {
    const { output } = await weatherAwareReminderPrompt(input);
    return output!;
  }
);

// Exported wrapper function
export async function checkWeatherAwareReminderCancellation(
  input: WeatherAwareReminderInput
): Promise<WeatherAwareReminderOutput> {
  return weatherAwareReminderCancellationFlow(input);
}
