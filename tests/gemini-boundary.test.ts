import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { test } from 'node:test';

test('only src/gemini imports @google/genai', () => {
  const outside = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith(`gemini${sep}`))
    .filter((file) => readFileSync(join('src', file), 'utf8').includes('@google/genai'));
  assert.deepEqual(outside, []);
});
