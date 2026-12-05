import type { Claim, Found } from '../../shared/types.ts';
import { parseJson } from '../client.ts';

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isOptionalText = (value: unknown) => value == null || typeof value === 'string';
const isWebLink = (value: unknown) => isText(value) && /^https?:\/\//.test(value);
const isClaim = (claim?: Claim) => isText(claim?.id) && isText(claim.claim) && isWebLink(claim.url);

export const requiredClaims = (found: Found) =>
  found.kind === 'go' && found.possible_today ? ['exists', 'open_today'] : [];

export function parseFound(json: string): { found: Found; problems?: never } | { found?: never; problems: string[] } {
  let found: Found;
  try {
    found = parseJson(json);
  } catch {
    return { problems: ['found.json is missing or is not valid JSON'] };
  }
  if (!found || typeof found !== 'object') return { problems: ['found.json must be an object'] };

  const { where, claims, possible_today: today } = found;
  const isList = Array.isArray(claims);
  const checks: [boolean, string][] = [
    [typeof today === 'boolean', 'possible_today must be true or false'],
    [['exact', 'closest'].includes(found.match), 'match must be "exact" or "closest"'],
    [['go', 'send', 'book', 'make'].includes(found.kind), 'kind must be "go", "send", "book" or "make"'],
    [isText(found.headline), 'headline must be a sentence'],
    [isList && claims.every(isClaim), 'every claim needs an id, a claim and a web address'],
    [!where || [where.name, where.address, where.maps_query].every(isText), 'where needs name, address and maps_query'],
    [[found.closes_at, found.price, found.if_not_today, where?.phone].every(isOptionalText), 'optional fields must be text'],
    [!today || found.kind !== 'go' || Boolean(where), 'where is required when kind is "go"'],
    [today || isText(found.if_not_today), 'if_not_today must say what has to change'],
    ...requiredClaims(found).map((id): [boolean, string] => [
      isList && claims.some((claim) => claim?.id === id),
      `claims must include "${id}"`,
    ]),
  ];
  const problems = checks.filter(([ok]) => !ok).map(([, problem]) => problem);
  return problems.length ? { problems } : { found };
}
