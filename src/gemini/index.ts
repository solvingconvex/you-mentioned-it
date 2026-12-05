import type { Claim, HuntIds, LiveToken, Progress, Proof, VoiceNote, Wish } from '../shared/types.ts';
import { forgetHunt, hunt } from './managed-agents/hunt.ts';
import { lookAgainEveryMorning, morningResult, stopLooking } from './managed-agents/schedule.ts';
import { findBrightMoments } from './voice/listen/find-bright-moment.ts';
import { createLiveToken } from './voice/live/token.ts';
import { checkProof } from './proof/check-proof.ts';

export { parseFound, requiredClaims } from './managed-agents/found.ts';

export type HuntOptions = { area: string; timeZone: string; problem?: string; onStep: (step: Progress) => void };
export type HuntResult = HuntIds & { foundJson: string; ruledOut: string[] };

export type Gemini = {
  createLiveToken(): Promise<LiveToken>;
  findBrightMoments(audio: Buffer, mime: string): Promise<Omit<VoiceNote, 'file'>>;
  hunt(wish: Wish, options: HuntOptions): Promise<HuntResult>;
  checkProof(claims: Claim[]): Promise<Proof[]>;
  lookAgainEveryMorning(ids: HuntIds, timeZone: string): Promise<string>;
  morningResult(triggerId: string, since: string): Promise<HuntResult | undefined>;
  stopLooking(triggerId: string): Promise<void>;
  forgetHunt(ids: HuntIds): Promise<void>;
};

export const realGemini: Gemini = {
  createLiveToken,
  findBrightMoments,
  hunt,
  checkProof,
  lookAgainEveryMorning,
  morningResult,
  stopLooking,
  forgetHunt,
};
