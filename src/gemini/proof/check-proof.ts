import type { Claim, Proof } from '../../shared/types.ts';
import { gemini, parseJson, readPrompt } from '../client.ts';
import { MODELS } from '../models.ts';

const prompt = readPrompt('./prompt.md', import.meta.url);

const page = (url: string) => url.replace(/^https?:\/\/(www\.)?|#.*$/g, '').replace(/\/$/, '');

export function confirm(claims: Claim[], copied: { id: string; sentence: string }[], opened: string[]): Proof[] {
  const pages = new Set(opened.map(page));
  return claims.map((claim) => {
    const sentence = copied.find(({ id }) => id === claim.id)?.sentence?.trim() ?? '';
    return { ...claim, sentence, confirmed: Boolean(sentence) && pages.has(page(claim.url)) };
  });
}

export async function checkProof(claims: Claim[]): Promise<Proof[]> {
  if (!claims.length) return [];
  const check = await gemini().interactions.create({
    model: MODELS.listen,
    tools: [{ type: 'url_context' }],
    input: `${prompt}\n\nToday is ${new Date().toDateString()}.\n\n${JSON.stringify(claims)}`,
    generation_config: { thinking_level: 'low' },
  });
  const opened = check.steps
    .flatMap((step) => (step.type === 'url_context_result' ? step.result : []))
    .flatMap(({ status, url }) => (status === 'success' && url ? [url] : []));
  try {
    return confirm(claims, parseJson(check.output_text), opened);
  } catch {
    return confirm(claims, [], opened);
  }
}
