import type { LiveToken } from '../../../shared/types.ts';
import { gemini } from '../../client.ts';
import { MODELS } from '../../models.ts';
import { liveConfig } from './config.ts';

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

export async function createLiveToken(): Promise<LiveToken> {
  const token = await gemini().authTokens.create({
    config: {
      uses: 1,
      newSessionExpireTime: inMinutes(2),
      expireTime: inMinutes(15),
      liveConnectConstraints: { model: MODELS.live, config: liveConfig },
    },
  });
  return { token: token.name!, model: MODELS.live };
}
