import type { Interactions } from '@google/genai';
import { gemini, readPrompt } from '../client.ts';
import { HUNTER_ID, MODELS } from '../models.ts';

const files = ['AGENTS.md', 'skills/confirm-a-place/SKILL.md'];

const sandbox: Interactions.Environment = {
  type: 'remote',
  sources: files.map((file) => ({
    type: 'inline',
    target: `.agents/${file}`,
    content: readPrompt(`./sandbox/.agents/${file}`, import.meta.url),
  })),
};

const definition = {
  base_agent: MODELS.hunterBase,
  description: 'Finds the small thing someone mentioned once.',
  base_environment: sandbox,
};

type Hunter = { agent: string; environment: Interactions.Environment | 'remote' };
let hunter: Promise<Hunter> | undefined;

async function saveHunter(): Promise<Hunter> {
  try {
    await gemini()
      .agents.update(HUNTER_ID, definition)
      .catch(() => gemini().agents.create({ id: HUNTER_ID, ...definition }));
    return { agent: HUNTER_ID, environment: 'remote' };
  } catch {
    return { agent: MODELS.hunterBase, environment: sandbox };
  }
}

export const getHunter = () => (hunter ??= saveHunter());
