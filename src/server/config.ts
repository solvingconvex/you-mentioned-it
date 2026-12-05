import { resolve } from 'node:path';

const { env } = process;

export type Settings = { timeZone: string; area: string };

export const config = {
  timeZone: env.TIME_ZONE || 'Asia/Singapore',
  area: env.HOME_AREA || 'Singapore',
  dataDir: resolve(env.DATA_DIR || './data'),
  port: Number(env.PORT) || 8080,
  sample: !env.GEMINI_API_KEY,
};
