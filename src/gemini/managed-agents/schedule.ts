import type { HuntIds } from '../../shared/types.ts';
import { gemini, readPrompt } from '../client.ts';
import { getHunter } from './agent.ts';
import { collect } from './hunt.ts';

const lookAgain = readPrompt('./look-again.md', import.meta.url);

export async function lookAgainEveryMorning({ interactionId, environmentId }: HuntIds, timeZone: string) {
  const { agent } = await getHunter();
  const trigger = await gemini().triggers.create({
    schedule: '0 6 * * *',
    time_zone: timeZone,
    display_name: 'Look again',
    environment_id: environmentId,
    interaction: {
      agent,
      input: lookAgain,
      environment: environmentId,
      previous_interaction_id: interactionId,
    },
  });
  return trigger.id;
}

export async function morningResult(triggerId: string, since: string) {
  const { trigger_executions: runs = [] } = await gemini().triggers.listExecutions(triggerId);
  const latest = runs
    .filter((run) => run.status === 'completed' && Date.parse(run.start_time ?? '') > Date.parse(since))
    .sort((a, b) => Date.parse(b.start_time!) - Date.parse(a.start_time!))[0];
  if (latest?.interaction_id && latest.environment_id) return collect(latest.interaction_id, latest.environment_id);
}

export async function stopLooking(triggerId: string) {
  await gemini().triggers.delete(triggerId);
}
