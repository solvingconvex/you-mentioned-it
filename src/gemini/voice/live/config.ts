import { Modality, type LiveConnectConfig } from '@google/genai';
import { readPrompt } from '../../client.ts';
import { startHunt } from './tools.ts';

export const liveConfig: LiveConnectConfig = {
  responseModalities: [Modality.AUDIO],
  systemInstruction: readPrompt('./prompt.md', import.meta.url),
  tools: [{ functionDeclarations: [startHunt] }],
  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
  inputAudioTranscription: {},
  outputAudioTranscription: {},
};
