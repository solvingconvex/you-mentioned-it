import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liftPhrase, wordLift } from '../src/web/audio/word-lift.ts';

const RATE = 16_000;

function tone(hertz: number, volume: number) {
  return Float32Array.from({ length: RATE / 2 }, (_, i) => volume * Math.sin((2 * Math.PI * hertz * i) / RATE));
}

test('louder, higher words lift more, and lift stays between 0 and 1', () => {
  const tones = [tone(140, 0.1), tone(150, 0.12), tone(280, 0.6), tone(145, 0.1), tone(0, 0)];
  const samples = Float32Array.from(tones.flatMap((part) => [...part]));
  const words = tones.map((_, i) => ({ text: `${i}`, start: i / 2, end: (i + 1) / 2 }));
  const lifts = wordLift(samples, RATE, words).map(({ lift }) => lift);
  assert.ok(lifts.every((lift) => lift >= 0 && lift <= 1));
  assert.equal(Math.max(...lifts), lifts[2]);
});

test('lift stays between 0 and 1 for silence, missing audio and no words', () => {
  const words = [{ text: 'hello', start: 0, end: 1 }, { text: 'there', start: 9, end: 10 }];
  for (const { lift } of wordLift(new Float32Array(RATE), RATE, words)) assert.ok(lift >= 0 && lift <= 1);
  assert.deepEqual(wordLift(new Float32Array(0), RATE, []), []);
});

test('without audio, the key phrase lifts evenly', () => {
  const lifted = liftPhrase('I miss the egg tarts.', 'egg tarts').filter(({ lift }) => lift > 0.5);
  assert.deepEqual(lifted.map(({ text }) => text), ['egg', 'tarts.']);
});
