import { Router } from 'express';
import type { Context } from '../app.ts';
import { isAudioFile } from '../storage.ts';

export const audioRoutes = ({ storage }: Context) =>
  Router().get('/audio/:file', (req, res) => {
    const { file } = req.params;
    if (!isAudioFile(file)) return void res.sendStatus(404);
    res.sendFile(file, { root: storage.audioDir, cacheControl: false }, (error) => {
      if (error && !res.headersSent) res.sendStatus(404);
    });
  });
