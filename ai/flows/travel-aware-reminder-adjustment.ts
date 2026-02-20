'use server';
/**
 * @fileOverview This file implements a Genkit flow for adjusting travel-related reminders.
 * The flow fetches real-time flight status and local traffic conditions to determine an optimal
 * reminder time for leaving for the airport.
 *
 * - travelAwareReminderAdjustment - The main function to adjust travel reminders.
 * - TravelAwareReminderAdjustmentInput - The input type for the travelAwareReminderAdjustment function.
 * - TravelAwareReminderAdjustmentOutput - The return type for the travelAwareReminderAdjustment function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const FlightStatusSchema = z.object({
  newDepartureTime: z.string().datetime().describe('The updated scheduled departure time for the flight, in ISO 8601 format.'),
  isDelayed: z.boolean().describe('True if the flight is delayed, false otherwise.'),
  delayDurationMinutes: z.number().optional().describe('The duration of the delay in minutes, if any.'),
});

const TrafficEstimateSchema = z.object({
  estimatedTravelTimeMinutes: z.number().describe('Estimated travel time to the airport in minutes.'),
  travelTimeReason: z.string().optional().describe('Additional details about the travel time estimate (e.g., traffic conditions).'),
});

const TravelAwareReminderAdjustmentInputSchema = z.object({
  reminderText: z.string().describe('The original reminder text, e.g., "leave for the airport".'),
  flightNumber: z.string().describe('The flight number (e.g., "UA123").'),
  departureAirportCode: z.string().describe('The IATA code of the departure airport (e.g., "SFO").'),
  currentLocationAddress: z.string().describe('The user\'s current address for traffic calculation.'),
  scheduledDepartureTime: z.string().datetime().describe('The original scheduled flight departure time, in ISO 8601 format.'),
  travelMethod: z.enum(['car', 'public_transport', 'taxi', 'ride_share']).describe('How the user plans to travel to the airport.'),
  airportBufferMinutes: z.number().default(120).describe('The recommended buffer time (in minutes) to arrive at the airport before departure.'),
});
export type TravelAwareReminderAdjustmentInput = z.infer<typeof TravelAwareReminderAdjustmentInputSchema>;

const TravelAwareReminderAdjustmentOutputSchema = z.object({
  adjustedReminderTime: z.string().datetime().describe('The newly calculated optimal time to leave for the airport, in ISO 8601 format.'),
  reasonForAdjustment: z.string().describe('A detailed explanation of why the reminder time was adjusted.'),
  originalDepartureTime: z.string().datetime().describe('The original scheduled flight departure time.'),
  newDepartureTime: z.string().datetime().describe('The flight departure time after considering delays.'),
  estimatedTravelTimeMinutes: z.number().describe('Estimated time to reach the airport in minutes.'),
  airportBufferMinutesUsed: z.number().describe('The buffer time (in minutes) used for calculation.'),
});
export type TravelAwareReminderAdjustmentOutput = z.infer<typeof TravelAwareReminderAdjustmentOutputSchema>;

// Mock tool for fetching flight status
const getFlightStatus = ai.defineTool(
  {
    name: 'getFlightStatus',
    description: 'Fetches real-time flight status, including potential delays and updated departure times.',
    inputSchema: z.object({
      flightNumber: z.string().describe('The flight number.'),
      departureAirportCode: z.string().describe('The departure airport code.'),
      scheduledDepartureTime: z.string().datetime().describe('The original scheduled departure time.'),
    }),
    outputSchema: FlightStatusSchema,
  },
  async (input) => {
    console.log(`Mock: Fetching flight status for ${input.flightNumber} from ${input.departureAirportCode} scheduled at ${input.scheduledDepartureTime}`);
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Mock data for demonstration
    if (input.flightNumber.toLowerCase().includes('ua100') && dayjs(input.scheduledDepartureTime).isBefore(dayjs().add(2, 'hour'))) {
      const delayedTime = dayjs(input.scheduledDepartureTime).add(120, 'minutes'); // 2-hour delay
      return {
        newDepartureTime: delayedTime.toISOString(),
        isDelayed: true,
        delayDurationMinutes: 120,
      };
    } else {
      return {
        newDepartureTime: input.scheduledDepartureTime,
        isDelayed: false,
      };
    }
  }
);

// Mock tool for getting traffic estimate
const getTrafficEstimate = ai.defineTool(
  {
    name: 'getTrafficEstimate',
    description: 'Estimates travel time to a destination considering current traffic conditions.',
    inputSchema: z.object({
      currentLocationAddress: z.string().describe('The starting address.'),
      destinationAirportCode: z.string().describe('The IATA code of the destination airport.'),
      travelMethod: z.enum(['car', 'public_transport', 'taxi', 'ride_share']).describe('The method of travel.'),
    }),
    outputSchema: TrafficEstimateSchema,
  },
  async (input) => {
    console.log(`Mock: Estimating traffic from ${input.currentLocationAddress} to ${input.destinationAirportCode} via ${input.travelMethod}`);
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Mock data for demonstration
    let estimatedTime = 45; // Default 45 minutes

    if (input.currentLocationAddress.toLowerCase().includes('peak hour')) {
      estimatedTime = 75; // Simulate peak hour traffic
    } else if (input.travelMethod === 'public_transport') {
      estimatedTime = 90; // Public transport often takes longer
    }

    return {
      estimatedTravelTimeMinutes: estimatedTime,
      travelTimeReason: `Estimated based on current conditions and ${input.travelMethod}.`,
    };
  }
);

// Define a prompt for generating the reason for adjustment.
const explanationPrompt = ai.definePrompt({
  name: 'travelReminderAdjustmentExplanationPrompt',
  input: {
    schema: z.object({
      originalDepartureTime: z.string().datetime(),
      newDepartureTime: z.string().datetime(),
      isFlightDelayed: z.boolean(),
      flightDelayDurationMinutes: z.number().optional(),
      estimatedTravelTimeMinutes: z.number(),
      airportBufferMinutes: z.number(),
      adjustedReminderTime: z.string().datetime(),
    }),
  },
  output: {
    schema: z.string(), // Output just a string for the reason
  },
  prompt: `Based on the following information, provide a concise and helpful reason for the reminder adjustment:\n\nOriginal scheduled flight departure time: {{{originalDepartureTime}}}\nNew estimated flight departure time: {{{newDepartureTime}}}\nFlight delayed: {{{isFlightDelayed}}}\n{{#if flightDelayDurationMinutes}}\nFlight delay duration: {{{flightDelayDurationMinutes}}} minutes\n{{/if}}\nEstimated travel time to airport: {{{estimatedTravelTimeMinutes}}} minutes\nAirport buffer time: {{{airportBufferMinutes}}} minutes\nCalculated optimal reminder time to leave: {{{adjustedReminderTime}}}\n\nExplain the adjustment considering flight delays and estimated travel time. Highlight any significant changes.\n`,
});

const travelAwareReminderAdjustmentFlow = ai.defineFlow(
  {
    name: 'travelAwareReminderAdjustmentFlow',
    inputSchema: TravelAwareReminderAdjustmentInputSchema,
    outputSchema: TravelAwareReminderAdjustmentOutputSchema,
  },
  async (input) => {
    // 1. Get flight status
    const flightStatus = await getFlightStatus({
      flightNumber: input.flightNumber,
      departureAirportCode: input.departureAirportCode,
      scheduledDepartureTime: input.scheduledDepartureTime,
    });

    // 2. Get traffic estimate
    const trafficEstimate = await getTrafficEstimate({
      currentLocationAddress: input.currentLocationAddress,
      destinationAirportCode: input.departureAirportCode, // Destination is the departure airport
      travelMethod: input.travelMethod,
    });

    // 3. Perform calculations
    const originalDeparture = dayjs(input.scheduledDepartureTime);
    const newDeparture = dayjs(flightStatus.newDepartureTime);
    const estimatedTravelTime = trafficEstimate.estimatedTravelTimeMinutes;
    const airportBuffer = input.airportBufferMinutes;

    // Calculate the adjusted reminder time
    // It's the new departure time minus buffer minus travel time.
    const adjustedReminder = newDeparture
      .subtract(airportBuffer, 'minutes')
      .subtract(estimatedTravelTime, 'minutes');

    // 4. Generate the reason for adjustment using a prompt
    const { output: reasonForAdjustment } = await explanationPrompt({
      originalDepartureTime: originalDeparture.toISOString(),
      newDepartureTime: newDeparture.toISOString(),
      isFlightDelayed: flightStatus.isDelayed,
      flightDelayDurationMinutes: flightStatus.delayDurationMinutes,
      estimatedTravelTimeMinutes: estimatedTravelTime,
      airportBufferMinutes: airportBuffer,
      adjustedReminderTime: adjustedReminder.toISOString(),
    });

    return {
      adjustedReminderTime: adjustedReminder.toISOString(),
      reasonForAdjustment: reasonForAdjustment!,
      originalDepartureTime: originalDeparture.toISOString(),
      newDepartureTime: newDeparture.toISOString(),
      estimatedTravelTimeMinutes: estimatedTravelTime,
      airportBufferMinutesUsed: airportBuffer,
    };
  }
);

export async function travelAwareReminderAdjustment(input: TravelAwareReminderAdjustmentInput): Promise<TravelAwareReminderAdjustmentOutput> {
  return travelAwareReminderAdjustmentFlow(input);
}
