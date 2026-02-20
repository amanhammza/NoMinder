"use client";

import { generateVoiceAlert } from "@/ai/flows/voice-alert-flow";

/**
 * Service to handle synthetic buzzers and AI voice alerts.
 */
export const audioService = {
  /**
   * Plays a sequence of electronic "beeps" using Web Audio API.
   */
  playBuzzer: async (type: 'alert' | 'alarm' = 'alert') => {
    if (typeof window === 'undefined') return;
    
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Handle browser requirement for user gesture
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(0.1, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      if (type === 'alarm') {
        // High frequency aggressive double beeps
        for (let i = 0; i < 6; i++) {
          const time = audioCtx.currentTime + i * 0.3;
          playTone(1200, time, 0.08);
          playTone(1200, time + 0.12, 0.08);
        }
      } else {
        // Single clean attention beep
        playTone(660, audioCtx.currentTime, 0.2);
      }
    } catch (e) {
      console.warn("Audio service not available", e);
    }
  },

  /**
   * Generates and plays an AI voice alert for a specific message.
   */
  playVoiceAlert: async (text: string, urgency: 'low' | 'medium' | 'high' = 'medium', apiKey?: string) => {
    try {
      const { audioUri } = await generateVoiceAlert({ text, urgency, apiKey });
      const audio = new Audio(audioUri);
      await audio.play();
    } catch (e) {
      console.error("Failed to play voice alert", e);
    }
  }
};
