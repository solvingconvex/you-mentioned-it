import { parseFound, requiredClaims, type Gemini, type HuntResult } from '../gemini/index.ts';
import type { Progress, Wish } from '../shared/types.ts';
import type { Settings } from './config.ts';
import type { Events } from './events.ts';
import type { Storage } from './storage.ts';

const MAX_TRIES = 3;
const details: Record<string, string> = { exists: "that it's still there", open_today: 'the opening hours' };
const doubted = (claims: { id: string }[]) => [...new Set(claims.map(({ id }) => details[id] ?? 'a detail'))].join(' or ');

type Parts = { gemini: Gemini; storage: Storage; events: Events; settings: Settings; mayHunt: () => boolean };

export function createHunts({ gemini, storage, events, settings, mayHunt }: Parts) {
  const { area, timeZone } = settings;
  const day = (date = new Date()) => date.toLocaleDateString('en-CA', { timeZone });

  async function findAnswer(wish: Wish, onStep: (step: Progress) => void, first?: HuntResult) {
    let { hunt, ruledOut, answer } = wish;
    let problem: string | undefined;

    for (let tries = 1; tries <= MAX_TRIES; tries++) {
      const result =
        (tries === 1 && first) || (await gemini.hunt({ ...wish, hunt }, { area, timeZone, problem, onStep }));
      const { interactionId, environmentId } = result;
      hunt = { ...hunt, interactionId, environmentId, tries, lookedAt: new Date().toISOString() };
      ruledOut = result.ruledOut;

      const { found, problems } = parseFound(result.foundJson);
      if (!found) {
        problem = `Fix /workspace/found.json: ${problems.join('; ')}.`;
        if (tries < MAX_TRIES) onStep({ type: 'retry', text: 'That answer had gaps, so we kept looking.' });
        continue;
      }

      onStep({ type: 'check', text: "Checked each page to make sure it's right" });
      const proof = await gemini.checkProof(found.claims);
      const required = requiredClaims(found);
      const unproven = proof.filter((claim) => required.includes(claim.id) && !claim.confirmed);
      answer = { ...found, proof, callFirst: unproven.length > 0 };
      if (!unproven.length) break;

      const doubts = unproven.map(({ claim }) => claim).join('; ');
      problem = `These claims are not proven by their pages: ${doubts}. Find better sources or a different answer, then rewrite /workspace/found.json.`;
      if (tries < MAX_TRIES) onStep({ type: 'retry', text: `We couldn't confirm ${doubted(unproven)}, so we kept looking.` });
    }

    if (!answer) throw new Error('No usable answer after every try.');
    return { hunt, ruledOut, answer };
  }

  async function settle(wish: Wish, trail: Progress[], { hunt, ruledOut, answer }: Awaited<ReturnType<typeof findAnswer>>) {
    if (!storage.get(wish.id)) return void (hunt && (await gemini.forgetHunt(hunt)));
    let triggerId = hunt?.triggerId;
    if (answer.possible_today && triggerId) {
      await gemini.stopLooking(triggerId).catch(console.error);
      triggerId = undefined;
    }
    if (!answer.possible_today && !triggerId && hunt)
      triggerId = await gemini.lookAgainEveryMorning(hunt, timeZone).catch(() => undefined);
    const status = answer.possible_today ? 'today' : 'waiting';
    return storage.update(wish.id, { status, trail, ruledOut, answer, hunt: hunt && { ...hunt, triggerId } });
  }

  async function runHunt(id: string, first?: HuntResult) {
    const trail: Progress[] = [];
    const onStep = (step: Progress) => {
      trail.push(step);
      events.publish(id, step);
    };
    events.start(id);
    const saved = storage.update(id, { status: 'hunting', answer: undefined });
    try {
      const wish = await saved;
      if (!wish) return;
      const done = await settle(wish, trail, await findAnswer(wish, onStep, first));
      if (done) events.publish(id, { type: 'done', wish: done });
    } catch (error) {
      console.error(error);
      const triggerId = storage.get(id)?.hunt?.triggerId;
      if (triggerId) await gemini.stopLooking(triggerId).catch(console.error);
      await storage.update(id, { status: 'waiting', trail, hunt: undefined }).catch(console.error);
      events.publish(id, { type: 'error', text: 'The search stopped before it found an answer. Look again in a minute.' });
    }
  }

  async function catchUp(wish: Wish) {
    const { hunt, status } = wish;
    if (!hunt || !['today', 'waiting'].includes(status) || day(new Date(hunt.lookedAt)) === day()) return;
    if (!hunt.triggerId) return void (mayHunt() && runHunt(wish.id));
    const result = await gemini.morningResult(hunt.triggerId, hunt.lookedAt).catch(() => undefined);
    if (result) void runHunt(wish.id, result);
  }

  return { runHunt, catchUpAll: () => Promise.all(storage.list().map(catchUp)) };
}

export type Hunts = ReturnType<typeof createHunts>;
