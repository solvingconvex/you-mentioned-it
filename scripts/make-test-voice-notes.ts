import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { RATE, speak, toWav } from '../src/gemini/voice/speak/speak.ts';

const folder = new URL('../evals/bright-moment/audio/', import.meta.url);
const pause = Buffer.alloc(RATE);

export async function makeVoiceNote(name: string, sentences: string[], bright: number) {
  const file = new URL(`${name}.wav`, folder);
  if (existsSync(file)) return readFile(file);
  const parts = await Promise.all(
    sentences.map((text, i) => speak(text, i === bright ? 'bright, wistful, smiling' : 'flat, tired, matter of fact')),
  );
  const note = toWav(Buffer.concat(parts.flatMap((part) => [part, pause])));
  await mkdir(folder, { recursive: true });
  await writeFile(file, note);
  return note;
}
