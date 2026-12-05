import express, { Router } from 'express';
import { createLimit } from '../limit.ts';
import type { Context } from '../app.ts';
import { audioMime, audioType } from '../storage.ts';

export function voiceNoteRoutes({ gemini, storage }: Context) {
  const mayListen = createLimit(60);
  return Router().post('/voice-notes', express.raw({ type: () => true, limit: '20mb' }), async (req, res) => {
    const extension = audioType(req.headers['content-type']);
    if (!extension || !req.body?.length)
      return void res.status(415).json({ error: "That file isn't a recording we can play. Try an ogg, mp3 or m4a file." });
    if (!mayListen()) return void res.status(429).json({ error: "That's a lot of voice notes. Try again in an hour." });
    const [file, heard] = await Promise.all([
      storage.saveAudio(req.body, extension),
      gemini.findBrightMoments(req.body, audioMime(extension)),
    ]);
    res.json({ file, ...heard });
  });
}
