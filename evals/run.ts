import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeVoiceNote } from '../scripts/make-test-voice-notes.ts';
import { realGemini } from '../src/gemini/index.ts';
import { hearMoments } from '../src/gemini/voice/listen/find-bright-moment.ts';
import { config } from '../src/server/config.ts';
import { createEvents } from '../src/server/events.ts';
import { createHunts } from '../src/server/run-hunt.ts';
import { openStorage } from '../src/server/storage.ts';
import type { NewWish, Wish } from '../src/shared/types.ts';

type VoiceCase = { bright: number; sentences: string[] };
type ProofCase = { url: string; true: string; false: string };

const read = async <T>(name: string): Promise<T[]> =>
  JSON.parse(await readFile(new URL(`./${name}/cases.json`, import.meta.url), 'utf8'));
const count = (results: boolean[]) => `${results.filter(Boolean).length} of ${results.length}`;
const wordsIn = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu));

function sentenceOf(quote = '', sentences: string[]) {
  const shared = sentences.map((sentence) => wordsIn(quote).intersection(wordsIn(sentence)).size);
  return Math.max(...shared) ? shared.indexOf(Math.max(...shared)) : -1;
}

async function brightMoment() {
  const cases = await read<VoiceCase>('bright-moment');
  const results = await Promise.all(
    cases.map(async ({ bright, sentences }, i) => {
      const note = await makeVoiceNote(`note-${i + 1}`, sentences, bright);
      const [heard, seen] = await Promise.all([
        hearMoments({ type: 'audio', data: note.toString('base64'), mime_type: 'audio/wav' }),
        hearMoments({ type: 'text', text: `Transcript: ${sentences.join(' ')}` }),
      ]);
      return [heard, seen].map(([first]) => sentenceOf(first?.quote, sentences) === bright);
    }),
  );
  return `## Finds what mattered

Each voice note has one sentence spoken brightly and three spoken flat.

| Gemini was given | Found the bright sentence |
|---|---|
| The audio | ${count(results.map(([heard]) => heard))} |
| Only the transcript | ${count(results.map(([, seen]) => seen))} |`;
}

async function proofCheck() {
  const cases = await read<ProofCase>('proof');
  const check = async (kind: 'true' | 'false') => {
    const claims = cases.map((each, i) => ({ id: `claim-${i + 1}`, claim: each[kind], url: each.url }));
    const proof = await realGemini.checkProof(claims);
    return proof.map(({ confirmed }) => confirmed);
  };
  const [truths, lies] = await Promise.all([check('true'), check('false')]);
  return `## Checks the proof

| | True claims accepted | False claims rejected |
|---|---|---|
| With the proof check | ${count(truths)} | ${count(lies.map((accepted) => !accepted))} |
| Taking the agent's word | ${cases.length} of ${cases.length} | 0 of ${cases.length} |`;
}

async function realHunts() {
  const cases = await read<NewWish>('hunts');
  const dir = await mkdtemp(join(tmpdir(), 'mentioned-eval-'));
  const storage = await openStorage(dir);
  const hunts = createHunts({
    storage,
    gemini: { ...realGemini, lookAgainEveryMorning: async () => '' },
    events: createEvents(),
    settings: config,
    mayHunt: () => true,
  });
  const rows = await Promise.all(
    cases.map(async (details, i) => {
      const wish: Wish = { ...details, id: `${i}`, status: 'hunting', createdAt: new Date().toISOString() };
      await storage.save(wish);
      const began = performance.now();
      await hunts.runHunt(wish.id);
      const seconds = Math.round((performance.now() - began) / 1000);
      const { answer, trail = [] } = storage.get(wish.id)!;
      const outcome = !answer ? 'No answer' : answer.callFirst ? 'Call first' : answer.possible_today ? 'Today' : 'Not today';
      return `| ${wish.thing} | ${outcome} | ${seconds} s | ${trail.filter(({ type }) => type === 'retry').length} |`;
    }),
  );
  await rm(dir, { recursive: true, force: true });
  return `## Real hunts in ${config.area}

| Wish | Outcome | Time | Answers rejected on the way |
|---|---|---|---|
${rows.join('\n')}`;
}

if (config.sample) {
  console.error('Add GEMINI_API_KEY to .env first. These measure the real Gemini.');
  process.exit(1);
}

const sections = [];
for (const measure of [brightMoment, proofCheck, realHunts]) {
  console.log(`Measuring ${measure.name}`);
  sections.push(await measure().catch((error) => `## ${measure.name}\n\nDid not finish: ${error.message}`));
}
const when = new Date().toISOString().slice(0, 10);
await writeFile('docs/results.md', `# Results\n\nWritten by \`npm run eval\` on ${when}.\n\n${sections.join('\n\n')}\n`);
console.log('Wrote docs/results.md');
