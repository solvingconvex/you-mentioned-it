import { mkdir, writeFile } from 'node:fs/promises';
import { RATE, speak, toWav } from '../src/gemini/voice/speak/speak.ts';

const accent = 'Singaporean English accent';
const flat = `tired, matter of fact, ${accent}`;
const bright = `suddenly bright and warm, smiling, wistful, ${accent}`;

const notes = [
  {
    name: 'mum',
    voice: 'Sulafat',
    lines: [
      ['Hello dear, I just reached home. The bus took forever today, and my phone almost died.', flat],
      ['Oh, I walked past Chinatown just now.', flat],
      ['You know the diamond egg tarts from Tong Heng? I really miss those.', bright],
      ["Anyway. Remember to bring your umbrella tomorrow, it's going to rain.", flat],
    ],
  },
  {
    name: 'dad',
    voice: 'Algenib',
    lines: [
      ["The aircon man is coming on Saturday morning, so don't sleep in.", flat],
      ['Your uncle called just now. We talked about the old days.', flat],
      ["We used to play carrom every night after dinner. I haven't touched a carrom board since.", bright],
      ["Okay lah, that's all. Drive safe.", flat],
    ],
  },
  {
    name: 'ah-ma',
    voice: 'Gacrux',
    lines: [
      ['Ah boy, Ah Ma here. My knee pain again today, the doctor say must walk more.', flat],
      ['Last time your Ah Gong always buy me tutu kueh, the soft one with coconut inside. Aiyo, I really miss.', bright],
      ['You eat already or not? Don\'t skip dinner.', flat],
    ],
  },
];

const folder = new URL('../src/web/public/voice-notes/', import.meta.url);
const pause = Buffer.alloc(RATE);
await mkdir(folder, { recursive: true });
await Promise.all(
  notes.map(async ({ name, voice, lines }) => {
    const parts = await Promise.all(lines.map(([text, style]) => speak(text, style, voice)));
    await writeFile(new URL(`${name}.wav`, folder), toWav(Buffer.concat(parts.flatMap((part) => [part, pause]))));
    console.log(name);
  }),
);
