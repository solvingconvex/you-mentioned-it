import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { Gemini } from '../src/gemini/index.ts';
import { createApp } from '../src/server/app.ts';
import { sampleGemini } from '../src/server/sample-gemini.ts';
import { openStorage } from '../src/server/storage.ts';
import type { HuntStep, Wish } from '../src/shared/types.ts';

async function start(t: TestContext, changes: Partial<Gemini> = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'mentioned-'));
  const storage = await openStorage(dir);
  const settings = { timeZone: 'Asia/Singapore', area: 'Singapore' };
  const { app } = createApp({ gemini: { ...sampleGemini(0), ...changes }, storage, settings, sample: true });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  const url = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  const post = (path: string, body: unknown, headers = {}) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  return { url, post, storage };
}

async function hunt({ url, post }: Awaited<ReturnType<typeof start>>) {
  const response = await post('/wishes', { who: 'Mum', theirWords: 'I miss the egg tarts', thing: 'egg tarts' });
  const { id } = (await response.json()) as Wish;
  const stream = await (await fetch(`${url}/wishes/${id}/events`)).text();
  const steps = stream.split('\n\n').filter(Boolean).map((line): HuntStep => JSON.parse(line.slice(6)));
  const last = steps.at(-1);
  return { steps, wish: last?.type === 'done' ? last.wish : undefined, last };
}

test('a wish goes from new to today through the API', async (t) => {
  const { steps, wish } = await hunt(await start(t));
  assert.equal(wish?.status, 'today');
  assert.equal(wish?.answer?.callFirst, false);
  assert.equal(steps.filter(({ type }) => type === 'retry').length, 1);
});

test('the hunt retries with the reason and stops after 3 tries', async (t) => {
  const problems: (string | undefined)[] = [];
  const sample = sampleGemini(0);
  const { wish } = await hunt(
    await start(t, {
      hunt: (wish, options) => {
        problems.push(options.problem);
        return sample.hunt(wish, options);
      },
      checkProof: async (claims) => claims.map((claim) => ({ ...claim, sentence: '', confirmed: false })),
    }),
  );
  assert.equal(problems.length, 3);
  assert.equal(problems[0], undefined);
  assert.match(problems[1]!, /not proven.*open today/);
  assert.equal(wish?.answer?.callFirst, true);
});

test('a hunt that never writes an answer ends with an error, not a guess', async (t) => {
  const server = await start(t, {
    hunt: async () => ({ interactionId: 'a', environmentId: 'b', foundJson: '{}', ruledOut: [] }),
  });
  t.mock.method(console, 'error', () => {});
  assert.equal((await hunt(server)).last?.type, 'error');
  assert.equal(server.storage.list()[0].status, 'waiting');
});

test('a wish that has to wait is looked at again every morning', async (t) => {
  const waiting = { possible_today: false, match: 'exact', kind: 'go', headline: 'Wait.', if_not_today: 'Saturday', claims: [] };
  let runs = 0;
  const server = await start(t, {
    hunt: async () => {
      runs++;
      return { interactionId: 'a', environmentId: 'b', foundJson: JSON.stringify(waiting), ruledOut: [] };
    },
    lookAgainEveryMorning: async () => 'trigger',
    morningResult: async () => sampleGemini(0).hunt({ thing: '' } as Wish, { area: '', timeZone: '', problem: 'x', onStep() {} }),
  });
  const { wish } = await hunt(server);
  assert.equal(wish?.status, 'waiting');
  assert.equal(wish?.hunt?.triggerId, 'trigger');

  await server.storage.update(wish!.id, { hunt: { ...wish!.hunt!, lookedAt: '2026-01-01T00:00:00Z' } });
  await fetch(`${server.url}/wishes`);
  await (await fetch(`${server.url}/wishes/${wish!.id}/events`)).text();
  assert.equal(server.storage.get(wish!.id)?.status, 'today');
  assert.equal(server.storage.get(wish!.id)?.hunt?.triggerId, undefined);
  assert.equal(runs, 1);
});

test('stored file names cannot escape the data folder', async (t) => {
  const { url, post, storage } = await start(t);
  for (const name of ['..%2Fwishes%2Fa.json', '..%5C..%5Cpackage.json', '%2Fetc%2Fpasswd', 'a.json', '..%2Fa.wav'])
    assert.equal((await fetch(`${url}/audio/${name}`)).status, 404, name);
  await post('/wishes', { theirWords: 'a', thing: 'b', clip: { file: '../secret.wav', start: 0, end: 1 } });
  const [wish] = storage.list();
  assert.equal(wish.clip, undefined);
  await (await fetch(`${url}/wishes/${wish.id}/events`)).text();
});

test('a voice note is kept and its moments come back', async (t) => {
  const { url } = await start(t);
  const send = (type: string) =>
    fetch(`${url}/voice-notes`, { method: 'POST', headers: { 'Content-Type': type }, body: Buffer.from('sound') });
  const { file, moments } = (await (await send('audio/ogg; codecs=opus')).json()) as any;
  assert.equal(moments.length, 2);
  assert.equal(await (await fetch(`${url}/audio/${file}`)).text(), 'sound');
  assert.equal((await send('text/html')).status, 415);
});

test('a reaction is kept, and everything can be forgotten', async (t) => {
  const server = await start(t);
  const { wish } = await hunt(server);
  const response = await fetch(`${server.url}/wishes/${wish!.id}/reaction?seconds=99`, {
    method: 'POST',
    headers: { 'Content-Type': 'audio/webm;codecs=opus' },
    body: Buffer.from('oh!'),
  });
  const given = (await response.json()) as Wish;
  assert.equal(given.status, 'given');
  assert.equal(given.reaction?.seconds, 20);
  assert.equal((await fetch(`${server.url}/everything`, { method: 'DELETE' })).status, 204);
  assert.deepEqual(server.storage.list(), []);
  assert.equal((await fetch(`${server.url}/audio/${given.reaction!.file}`)).status, 404);
});

test('forgetting one wish keeps the others and the recording they share', async (t) => {
  const { url, storage } = await start(t);
  const file = await storage.saveAudio(Buffer.from('note'), 'wav');
  const details = { who: 'Mum', theirWords: 'egg tarts', thing: 'egg tarts', clues: [], createdAt: '' };
  for (const id of ['a', 'b'])
    await storage.save({ ...details, id, status: 'today', clip: { file, start: 0, end: 1 } });
  const forget = (id: string) => fetch(`${url}/wishes/${id}`, { method: 'DELETE' });

  assert.equal((await forget('a')).status, 204);
  assert.deepEqual(storage.list().map(({ id }) => id), ['b']);
  assert.ok(existsSync(join(storage.audioDir, file)));
  assert.equal((await forget('b')).status, 204);
  assert.ok(!existsSync(join(storage.audioDir, file)));
  assert.equal((await forget('b')).status, 204);
});
