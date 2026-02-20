'use server';
/**
 * @fileOverview A Genkit flow for generating vocalized alerts for reminders using TTS.
 */

import { ai as globalAi } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { genkit, z } from 'genkit';

const VoiceAlertInputSchema = z.object({
  text: z.string().describe('The text message to be spoken by the AI.'),
  urgency: z.enum(['low', 'medium', 'high']).default('medium'),
  apiKey: z.string().optional().describe('Optional Gemini API Key.'),
});
export type VoiceAlertInput = z.infer<typeof VoiceAlertInputSchema>;

const VoiceAlertOutputSchema = z.object({
  audioUri: z.string().describe('A base64 data URI of the generated audio.'),
});
export type VoiceAlertOutput = z.infer<typeof VoiceAlertOutputSchema>;

export async function generateVoiceAlert(input: VoiceAlertInput): Promise<VoiceAlertOutput> {
  return voiceAlertFlow(input);
}

const voiceAlertFlow = globalAi.defineFlow(
  {
    name: 'voiceAlertFlow',
    inputSchema: VoiceAlertInputSchema,
    outputSchema: VoiceAlertOutputSchema,
  },
  async (input) => {
    const key = input.apiKey || process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;
    
    if (!key || key.length < 10) {
      throw new Error('AI Core: Voice generation failed. A valid Gemini API Key is required in Settings.');
    }

    // Create a local Genkit instance to use the dynamic API key securely
    const dynamicAi = genkit({
      plugins: [googleAI({ apiKey: key })],
    });

    const { media } = await dynamicAi.generate({
      model: 'googleai/gemini-2.5-flash-preview-tts',
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { 
              voiceName: input.urgency === 'high' ? 'Algenib' : 'Achernar' 
            },
          },
        },
      },
      prompt: input.text,
    });

    if (!media || !media.url) {
      throw new Error('AI Core: Voice generation failed. Please verify your Gemini API Key in Settings.');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      audioUri: 'data:audio/wav;base64,' + wavBase64,
    };
  }
);

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  const wav = await import('wav');
  
  return new Promise((resolve, reject) => {
    const writer = new wav.default.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}
