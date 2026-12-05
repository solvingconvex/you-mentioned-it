import express, { type ErrorRequestHandler } from 'express';
import type { Gemini } from '../gemini/index.ts';
import { createLimit } from './limit.ts';
import type { Settings } from './config.ts';
import { createEvents, type Events } from './events.ts';
import { audioRoutes } from './routes/audio.ts';
import { liveRoutes } from './routes/live.ts';
import { voiceNoteRoutes } from './routes/voice-notes.ts';
import { wishRoutes } from './routes/wishes.ts';
import { createHunts, type Hunts } from './run-hunt.ts';
import type { Storage } from './storage.ts';

export type Context = {
  gemini: Gemini;
  storage: Storage;
  events: Events;
  hunts: Hunts;
  mayHunt: () => boolean;
  sample: boolean;
  timeZone: string;
};

type Options = { gemini: Gemini; storage: Storage; settings: Settings; sample: boolean };

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  const text = status === 413 ? 'That recording is too big. Try one under 20 MB.' : 'Something went wrong. Try again in a minute.';
  res.status(status).json({ error: text });
};

export function createApp({ gemini, storage, settings, sample }: Options) {
  const events = createEvents();
  const mayHunt = createLimit(20);
  const hunts = createHunts({ gemini, storage, events, settings, mayHunt });
  const context: Context = { gemini, storage, events, hunts, mayHunt, sample, timeZone: settings.timeZone };

  const app = express()
    .disable('x-powered-by')
    .set('trust proxy', 1)
    .use(express.json({ limit: '200kb' }))
    .use('/api', liveRoutes(context), wishRoutes(context), voiceNoteRoutes(context), audioRoutes(context))
    .use(express.static('dist'))
    .use(onError);

  return { app, hunts };
}
