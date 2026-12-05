import type { TimedWord, Word } from '../../shared/types.ts';

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function loudness(samples: Float32Array) {
  const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / (samples.length || 1);
  return 10 * Math.log10(power + 1e-9);
}

function pitch(samples: Float32Array, rate: number) {
  let best = { match: 0.3, hertz: 0 };
  for (let lag = Math.floor(rate / 450); lag <= rate / 80; lag++) {
    let product = 0;
    let energy = 1e-9;
    for (let i = 0; i + lag < samples.length; i++) {
      product += samples[i] * samples[i + lag];
      energy += (samples[i] ** 2 + samples[i + lag] ** 2) / 2;
    }
    if (product / energy > best.match * 1.02) best = { match: product / energy, hertz: rate / lag };
  }
  return best.hertz && Math.log2(best.hertz);
}

function scale(values: number[]) {
  const heard = values.filter(Boolean).sort((a, b) => a - b);
  const at = (share: number) => heard[Math.floor(share * (heard.length - 1))] ?? 0;
  const [low, middle, high] = [at(0.15), at(0.5), at(0.97)];
  return values.map((value) => clamp(((value || middle) - low) / (high - low || 1)));
}

export function wordLift(samples: Float32Array, rate: number, words: TimedWord[]): Word[] {
  const slices = words.map(({ start, end }) => samples.subarray(Math.floor(start * rate), Math.ceil(end * rate)));
  const loud = scale(slices.map(loudness));
  const high = scale(
    slices.map((slice) => {
      const middle = slice.length / 2;
      return pitch(slice.subarray(Math.max(0, middle - rate * 0.06), middle + rate * 0.06), rate);
    }),
  );
  return words.map(({ text }, i) => ({ text, lift: clamp(loud[i] * 0.4 + high[i] * 0.6) }));
}

const filler = new Set('a an and at for from her his i in my near next of on that the their to with'.split(' '));
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function liftPhrase(sentence: string, phrase: string): Word[] {
  const key = new Set(phrase.split(/\s+/).map(plain).filter((word) => !filler.has(word)));
  const words = sentence.split(/\s+/).filter(Boolean);
  const lifted = words.filter((word) => key.has(plain(word)));
  const high = plain(sentence) === plain(phrase) ? 0.3 : 0.8;
  return words.map((text) => ({ text, lift: lifted.includes(text) ? high : 0.1 }));
}
