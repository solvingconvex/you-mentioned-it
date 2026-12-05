import { gemini } from '../../client.ts';
import { MODELS } from '../../models.ts';

export const RATE = 24_000;

export async function speak(text: string, style: string, voice = 'Kore') {
  const speech = await gemini().interactions.create({
    model: MODELS.voices,
    input: [
      { type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] },
    ],
    response_format: { type: 'audio', mime_type: 'audio/l16' },
    generation_config: { speech_config: [{ voice }] },
  });
  return Buffer.from(speech.output_audio?.data ?? '', 'base64');
}

export function toWav(pcm: Buffer) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
