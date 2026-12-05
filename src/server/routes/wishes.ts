import { randomUUID } from 'node:crypto';
import express, { Router } from 'express';
import type { HuntStep, NewWish, Wish } from '../../shared/types.ts';
import type { Context } from '../app.ts';
import { audioType, isAudioFile } from '../storage.ts';

const text = (value: unknown, max = 300) => String(value ?? '').trim().slice(0, max);
const list = (value: unknown): any[] => (Array.isArray(value) ? value.slice(0, 80) : []);
const between = (value: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(value) || 0));

function readWish(body: Partial<NewWish> = {}): NewWish {
  const { clip } = body;
  const words = list(body.words).map((word) => ({
    text: text(word?.text, 60),
    lift: between(word?.lift, 0, 1),
    at: between(word?.at, 0, 600),
  }));
  return {
    who: text(body.who, 40) || 'Someone you love',
    theirWords: text(body.theirWords),
    thing: text(body.thing),
    clues: list(body.clues).map((clue) => text(clue)),
    ...(words.length > 0 && { words }),
    ...(isAudioFile(clip?.file) && {
      clip: { file: clip.file, start: between(clip.start, 0, 7200), end: between(clip.end, 0, 7200) },
    }),
  };
}

export function wishRoutes({ gemini, storage, events, hunts, mayHunt, sample, timeZone }: Context) {
  const busy = { error: "That's 20 searches this hour. Try again in a little while." };

  const forgetHunts = (wishes: Wish[]) =>
    Promise.allSettled(
      wishes
        .flatMap(({ hunt }) => hunt ?? [])
        .flatMap((hunt) => [gemini.forgetHunt(hunt), hunt.triggerId && gemini.stopLooking(hunt.triggerId)]),
    );

  return Router()
    .get('/wishes', async (_req, res) => {
      await hunts.catchUpAll();
      res.json({ sample, timeZone, wishes: storage.list().filter((wish) => sample || !wish.sample) });
    })
    .post('/wishes', async (req, res) => {
      const details = readWish(req.body);
      if (!details.theirWords || !details.thing)
        return void res.status(400).json({ error: 'Say what they mentioned, and what the thing is.' });
      if (!mayHunt()) return void res.status(429).json(busy);
      const wish: Wish = {
        ...details,
        id: randomUUID(),
        status: 'hunting',
        createdAt: new Date().toISOString(),
        ...(sample && { sample }),
      };
      await storage.save(wish);
      void hunts.runHunt(wish.id);
      res.status(201).json(wish);
    })
    .get('/wishes/:id/events', (req, res) => {
      const wish = storage.get(req.params.id);
      if (!wish) return void res.sendStatus(404);
      const earlier: HuntStep[] = [...(wish.trail ?? []), { type: 'done', wish }];
      events.stream(wish.id, res, earlier);
    })
    .post('/wishes/:id/hunt', (req, res) => {
      const wish = storage.get(req.params.id);
      if (!wish) return void res.sendStatus(404);
      if (wish.status !== 'hunting') {
        if (!mayHunt()) return void res.status(429).json(busy);
        void hunts.runHunt(wish.id);
      }
      res.status(202).json(storage.get(wish.id));
    })
    .post('/wishes/:id/reaction', express.raw({ type: (req) => Boolean(audioType(req.headers['content-type'])), limit: '4mb' }), async (req, res) => {
      const wish = storage.get(req.params.id);
      if (!wish) return void res.sendStatus(404);
      const extension = audioType(req.headers['content-type']);
      const reaction = extension && {
        file: await storage.saveAudio(req.body, extension),
        seconds: between(req.query.seconds, 0, 20),
        at: new Date().toISOString(),
      };
      res.json(await storage.update(wish.id, { status: 'given', ...(reaction && { reaction }) }));
    })
    .delete('/wishes/:id', async (req, res) => {
      const wish = storage.get(req.params.id);
      if (wish) {
        await storage.remove(wish);
        await forgetHunts([wish]);
      }
      res.sendStatus(204);
    })
    .delete('/everything', async (_req, res) => {
      const wishes = storage.list();
      await storage.clear();
      await forgetHunts(wishes);
      res.sendStatus(204);
    });
}
