import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFound } from '../src/gemini/managed-agents/found.ts';
import { locate } from '../src/gemini/voice/listen/word-times.ts';
import { confirm } from '../src/gemini/proof/check-proof.ts';

const claims = [{ id: 'exists', claim: 'It exists', url: 'https://www.shop.example/about/' }];
const copied = [{ id: 'exists', sentence: 'We are here.' }];

test('a claim is confirmed only when its page was opened and a sentence was copied', () => {
  assert.equal(confirm(claims, copied, ['http://shop.example/about'])[0].confirmed, true);
  assert.equal(confirm(claims, copied, [])[0].confirmed, false);
  assert.equal(confirm(claims, copied, ['https://shop.example/other'])[0].confirmed, false);
  assert.equal(confirm(claims, [{ id: 'exists', sentence: ' ' }], ['https://shop.example/about'])[0].confirmed, false);
});

test('a bad found.json is rejected with reasons', () => {
  const good = {
    possible_today: true,
    match: 'exact',
    kind: 'go',
    headline: 'Go there.',
    where: { name: 'Shop', address: '1 Road', maps_query: 'Shop' },
    claims: ['exists', 'open_today'].map((id) => ({ id, claim: id, url: 'https://shop.example' })),
  };
  const problems = (changes: object) => parseFound(JSON.stringify({ ...good, ...changes })).problems;
  assert.equal(problems({}), undefined);
  assert.deepEqual(problems({ claims: good.claims.slice(0, 1) }), ['claims must include "open_today"']);
  for (const changes of [
    { possible_today: 'yes' },
    { possible_today: false },
    { kind: 'teleport' },
    { headline: '' },
    { where: undefined },
    { claims: undefined },
    { claims: [null] },
    { claims: [{ id: 'exists', claim: 'x', url: 'javascript:alert(1)' }] },
  ])
    assert.ok(problems(changes)?.length, JSON.stringify(changes));
  for (const text of ['', 'null', '[]', 'not json']) assert.ok(parseFound(text).problems?.length, text);
});

test('a quote is matched to the moment it was spoken', () => {
  const words = ['Oh,', 'the', 'egg', 'tarts!', 'Bye'].map((text, i) => ({ text, start: i, end: i + 0.5 }));
  assert.deepEqual(locate(words, 'The egg tarts'), { start: 1, end: 3.5 });
  assert.equal(locate(words, 'the cake'), undefined);
  assert.equal(locate(words, ''), undefined);
});
