import type { TimedWord, VoiceNote } from '../shared/types.ts';

const spoken: [number, string][] = [
  [0.1, 'Hello'], [0.44, 'dear.'], [1.675, 'Work'], [1.96, 'was'], [2.13, 'so'], [2.31, 'long'], [2.605, 'today.'],
  [3.825, 'The'], [3.91, 'printer'], [4.3, 'broke'], [4.59, 'again,'], [5.42, 'and'], [5.54, 'Mister'], [5.885, 'Tan'],
  [6.215, 'wants'], [6.54, 'the'], [6.65, 'report'], [7.085, 'by'], [7.255, 'Friday.'], [8.97, 'Oh,'], [9.57, 'and'],
  [9.68, 'the'], [9.755, 'bus'], [10.055, 'went'], [10.285, 'past'], [10.67, 'my'], [10.875, 'old'], [11.1, 'school.'],
  [12.645, 'I'], [12.76, 'really'], [13.075, 'miss'], [13.315, 'the'], [13.48, 'egg'], [13.72, 'tarts'], [14.085, 'from'],
  [14.295, 'the'], [14.39, 'little'], [14.635, 'shop'], [15.005, 'next'], [15.33, 'door.'], [16.995, 'Anyway.'],
  [18.27, 'Remember'], [18.705, 'to'], [18.835, 'take'], [19.1, 'out'], [19.3, 'the'], [19.435, 'rubbish.'],
];

const words: TimedWord[] = spoken.map(([start, text], i) => ({
  text,
  start,
  end: Math.min(start + 0.5, spoken[i + 1]?.[0] ?? Infinity),
}));

export const sampleNote: Omit<VoiceNote, 'file'> = {
  words,
  moments: [
    {
      quote: 'I really miss the egg tarts from the little shop next door.',
      start: 12.645,
      end: 15.83,
      thing: 'egg tarts',
      clues: ['The shop was next door to her old school', 'A bus still goes past it'],
      voice: 'Brighter and slower, with a smile on "egg tarts"',
      lift: 9,
    },
    {
      quote: 'Oh, and the bus went past my old school.',
      start: 8.97,
      end: 11.6,
      thing: 'her old school',
      clues: ['It is on her bus route'],
      voice: 'A little warmer than the news about work',
      lift: 4,
    },
  ],
};
