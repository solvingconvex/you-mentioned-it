import type { Interactions } from '@google/genai';
import type { HuntIds, Progress, Wish } from '../../shared/types.ts';
import { gemini, readPrompt } from '../client.ts';
import type { HuntOptions, HuntResult } from '../index.ts';
import { getHunter } from './agent.ts';

const request = readPrompt('./request.md', import.meta.url);
const lookAgain = readPrompt('./look-again.md', import.meta.url);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sites = (urls: string[]) =>
  [...new Set(urls.map((url) => URL.parse(url)?.hostname.replace(/^www\./, '') ?? url))].join(', ');

type Action = Interactions.Step | Interactions.StepDelta['delta'];

function describe(action: Action): Progress | undefined {
  if (action.type === 'google_search_call' && action.arguments?.queries?.length)
    return { type: 'search', text: action.arguments.queries[0].replaceAll('"', '') };
  if (action.type === 'url_context_call' && action.arguments?.urls?.length)
    return { type: 'read', text: sites(action.arguments.urls) };
  if (action.type === 'code_execution_call' && action.arguments?.code)
    return { type: 'code', text: 'Checked the details' };
}

async function readFile(environment: string, path: string) {
  try {
    return Buffer.from(await gemini().environments.files.download({ environment, path })).toString('utf8');
  } catch {
    return '';
  }
}

export async function collect(interactionId: string, environmentId: string): Promise<HuntResult> {
  const [foundJson, notes] = await Promise.all([
    readFile(environmentId, 'workspace/found.json'),
    readFile(environmentId, 'workspace/ruled-out.md'),
  ]);
  const ruledOut = notes.split('\n').filter((line) => /^[-*] /.test(line)).map((line) => line.slice(2).trim());
  return { interactionId, environmentId, foundJson, ruledOut };
}

async function whenFinished(id: string) {
  for (let checks = 0; checks < 60; checks++) {
    const interaction = await gemini().interactions.get(id);
    if (!['queued', 'in_progress'].includes(interaction.status)) return interaction;
    await wait(5000);
  }
  throw new Error('The agent took too long.');
}

export async function hunt(wish: Wish, { area, timeZone, problem, onStep }: HuntOptions): Promise<HuntResult> {
  const { agent, environment } = await getHunter();
  const { who, theirWords, thing, clues, hunt: previous } = wish;
  const details = { who, their_words: theirWords, thing, clues, area, time_zone: timeZone };
  const stream = await gemini().interactions.create(
    {
      agent,
      stream: true,
      input: problem ?? (previous ? lookAgain : `${request}\n${JSON.stringify(details, null, 2)}`),
      ...(previous
        ? { previous_interaction_id: previous.interactionId, environment: previous.environmentId }
        : { environment }),
    },
    { timeout: 300_000 },
  );

  let id = '';
  let last = '';
  const report = (action: Action) => {
    const step = describe(action);
    if (!step || step.text === last) return;
    last = step.text;
    onStep(step);
  };
  try {
    for await (const event of stream) {
      if (event.event_type === 'interaction.created') id = event.interaction.id;
      if (event.event_type === 'step.start') report(event.step);
      if (event.event_type === 'step.delta') report(event.delta);
      if (event.event_type === 'error') throw new Error(event.error?.message);
    }
  } catch (error) {
    if (!id) throw error;
  }

  const done = await whenFinished(id);
  if (!done.environment_id) throw new Error('The agent finished without a sandbox.');
  return collect(id, done.environment_id);
}

export async function forgetHunt({ environmentId }: HuntIds) {
  await gemini().environments.delete(environmentId);
}
