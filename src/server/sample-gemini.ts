import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Gemini } from '../gemini/index.ts';
import type { Claim, Found, Progress, Proof, Wish } from '../shared/types.ts';
import { sampleNote } from './sample-note.ts';
import type { Storage } from './storage.ts';

const oldShop: Claim[] = [
  { id: 'exists', claim: 'The shop next to the school is still there', url: 'https://example.com/old-shop' },
  { id: 'open_today', claim: 'The old shop is open today', url: 'https://example.com/old-shop/hours' },
];
const newStall: Claim[] = [
  { id: 'exists', claim: "Leng's daughter runs a stall at Kenanga Market", url: 'https://example.com/kenanga-market' },
  { id: 'open_today', claim: 'The stall is open today until 7pm', url: 'https://example.com/lengs/hours' },
  { id: 'same_recipe', claim: 'She still uses her father\'s recipe', url: 'https://example.com/lengs/story' },
];
const sentences: Record<string, string> = {
  [oldShop[0].url]: "Leng's opened beside the school gate in 1974.",
  [newStall[0].url]: "Stall 12 is now run by Leng's daughter, who moved here when the old shop closed.",
  [newStall[1].url]: 'We bake every day and close at 7pm, or when the trays are empty.',
  [newStall[2].url]: 'Nothing has changed since Dad wrote it on the back of a calendar.',
};

const closedShop: Found = {
  possible_today: true,
  match: 'exact',
  kind: 'go',
  headline: "Go to Leng's, next to the school.",
  where: { name: "Leng's", address: 'Beside the school gate', maps_query: "Leng's" },
  claims: oldShop,
};
const answer: Found = {
  possible_today: true,
  match: 'exact',
  kind: 'go',
  headline: 'The same family still makes them. They moved to Kenanga Market.',
  where: {
    name: "Leng's, stall 12",
    address: 'Kenanga Market, ground floor',
    maps_query: 'market in Singapore',
    phone: '+65 0000 0000',
  },
  closes_at: '19:00',
  price: 'S$2.40 each',
  claims: newStall,
};
const ruledOut = [
  "Leng's beside the school: the shutters came down in 2019",
  'Golden Crust Bakery: same name on a forum, different family',
];

const firstTrail = (thing: string): Progress[] => [
  { type: 'search', text: `${thing} shop next to the old school` },
  { type: 'search', text: '学校旁边 老饼店 蛋挞' },
  { type: 'read', text: 'example.com/old-shop' },
  { type: 'code', text: "Checked today's opening hours" },
];
const secondTrail: Progress[] = [
  { type: 'search', text: "where did the baker from Leng's go" },
  { type: 'read', text: 'example.com/kenanga-market' },
  { type: 'read', text: 'example.com/lengs/hours' },
];

const toProof = (claim: Claim): Proof => {
  const sentence = sentences[claim.url] ?? '';
  return { ...claim, sentence, confirmed: Boolean(sentence) };
};

export function sampleGemini(pace = 1100): Gemini {
  const wait = (beats = 1) => new Promise((resolve) => setTimeout(resolve, pace * beats));
  return {
    createLiveToken: async () => ({ token: '', model: 'sample', sample: true }),
    findBrightMoments: async () => {
      await wait(2);
      return sampleNote;
    },
    hunt: async (wish, { problem, onStep }) => {
      for (const step of problem ? secondTrail : firstTrail(wish.thing)) {
        await wait();
        onStep(step);
      }
      await wait();
      return {
        interactionId: 'sample',
        environmentId: 'sample',
        foundJson: JSON.stringify(problem ? answer : closedShop),
        ruledOut: problem ? ruledOut : [],
      };
    },
    checkProof: async (claims) => {
      await wait(1.5);
      return claims.map(toProof);
    },
    lookAgainEveryMorning: async () => 'sample',
    morningResult: async () => undefined,
    stopLooking: async () => {},
    forgetHunt: async () => {},
  };
}

const lifts = [0.75, 1, 0.95, 0.67, 0.94, 0.78, 0.48, 0.49, 0.68, 0.55, 0.55, 0.15];
const starts = [0, 0.12, 0.43, 0.67, 0.84, 1.08, 1.44, 1.65, 1.75, 1.99, 2.36, 2.69];

export async function seedSamples(storage: Storage) {
  if (storage.list().length) return;
  const addAudio = (name: string) =>
    storage.saveAudio(readFileSync(new URL(`../web/public/${name}.wav`, import.meta.url)), 'wav');
  const [note, reaction] = await Promise.all([addAudio('sample-note'), addAudio('sample-reaction')]);
  const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const hunt = { interactionId: 'sample', environmentId: 'sample', tries: 2, lookedAt: daysAgo(0) };
  const [moment] = sampleNote.moments;

  const samples: Omit<Wish, 'id'>[] = [
    {
      who: 'Mum',
      theirWords: moment.quote,
      thing: moment.thing,
      clues: moment.clues,
      words: moment.quote.split(' ').map((text, i) => ({ text, lift: lifts[i], at: starts[i] })),
      clip: { file: note, start: moment.start, end: moment.end },
      status: 'today',
      hunt,
      trail: [
        ...firstTrail(moment.thing),
        { type: 'retry', text: "We couldn't confirm the opening hours, so we kept looking." },
        ...secondTrail,
        { type: 'check', text: "Checked each page to make sure it's right" },
      ],
      ruledOut,
      answer: { ...answer, proof: newStall.map(toProof), callFirst: false },
      createdAt: daysAgo(2),
    },
    {
      who: 'Dad',
      theirWords: 'They used to show films outdoors, you know. With the projector humming.',
      thing: 'films outdoors',
      clues: [],
      status: 'waiting',
      hunt: { ...hunt, triggerId: 'sample' },
      answer: {
        possible_today: false,
        match: 'closest',
        kind: 'go',
        headline: 'A film society still runs a reel projector on the field.',
        if_not_today: 'The next screening is on Saturday at dusk.',
        claims: [],
        proof: [],
        callFirst: false,
      },
      createdAt: daysAgo(5),
    },
    {
      who: 'Ah Ma',
      theirWords: 'Nobody sells rose syrup in the glass bottle any more.',
      thing: 'rose syrup',
      clues: [],
      status: 'given',
      reaction: { file: reaction, seconds: 6, at: daysAgo(6) },
      createdAt: daysAgo(9),
    },
  ];
  await Promise.all(samples.map((wish) => storage.save({ ...wish, id: randomUUID(), sample: true })));
}
