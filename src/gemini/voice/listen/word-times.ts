import type { TimedWord } from '../../../shared/types.ts';
import { gemini } from '../../client.ts';
import { MODELS } from '../../models.ts';

const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export async function getWordTimes(data: string, mime: string): Promise<TimedWord[]> {
  const spoken = await gemini().interactions.create({
    model: MODELS.wordTimes,
    input: [{ type: 'audio', data, mime_type: mime }],
    generation_config: {
      transcription_config: { mode: { type: 'verbatim', timestamp_granularities: ['word'] } },
    },
  });
  return spoken.steps
    .flatMap((step) => (step.type === 'model_output' ? (step.content ?? []) : []))
    .flatMap((content) => (content.type === 'text' ? (content.annotations ?? []) : []))
    .flatMap((note) =>
      note.type === 'word_info' && note.text
        ? [{ text: note.text, start: parseFloat(note.start_offset ?? '0'), end: parseFloat(note.end_offset ?? '0') }]
        : [],
    );
}

export function locate(words: TimedWord[], quote: string) {
  const wanted = bare(quote);
  const owners = words.flatMap((word) => Array<TimedWord>(bare(word.text).length).fill(word));
  const at = words.map((word) => bare(word.text)).join('').indexOf(wanted);
  if (!wanted || at < 0) return;
  return { start: owners[at].start, end: owners[at + wanted.length - 1].end };
}
