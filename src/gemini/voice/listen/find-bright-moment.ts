import type { Interactions } from '@google/genai';
import type { VoiceNote } from '../../../shared/types.ts';
import { gemini, parseJson, readPrompt } from '../../client.ts';
import { MODELS } from '../../models.ts';
import { schema, type Heard } from './schema.ts';
import { getWordTimes, locate } from './word-times.ts';

const prompt = readPrompt('./prompt.md', import.meta.url);

const toSeconds = (clock: string) => clock.split(':').reduce((total, part) => total * 60 + Number(part), 0) || 0;

export async function hearMoments(note: Interactions.AudioContent | Interactions.TextContent): Promise<Heard[]> {
  const heard = await gemini().interactions.create({
    model: MODELS.listen,
    input: [{ type: 'text', text: prompt }, note],
    response_format: { type: 'text', mime_type: 'application/json', schema },
    generation_config: { thinking_level: 'low' },
  });
  const { moments } = parseJson(heard.output_text) as { moments: Heard[] };
  return moments.sort((a, b) => b.lift - a.lift);
}

export async function findBrightMoments(audio: Buffer, mime: string): Promise<Omit<VoiceNote, 'file'>> {
  const data = audio.toString('base64');
  const [heard, words] = await Promise.all([
    hearMoments({ type: 'audio', data, mime_type: mime }),
    getWordTimes(data, mime).catch(() => []),
  ]);
  const moments = heard.map(({ starts_at, ...moment }) => {
    const start = toSeconds(starts_at);
    return { ...moment, ...(locate(words, moment.quote) ?? { start, end: start + 6 }) };
  });
  return { words, moments };
}
