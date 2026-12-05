import { Router } from 'express';
import { createLimit } from '../limit.ts';
import type { Context } from '../app.ts';

export function liveRoutes({ gemini }: Context) {
  const mayTalk = createLimit(40);
  return Router().post('/live/token', async (_req, res) => {
    if (!mayTalk()) return void res.status(429).json({ error: "That's a lot of talking. Try again in an hour." });
    res.json(await gemini.createLiveToken());
  });
}
