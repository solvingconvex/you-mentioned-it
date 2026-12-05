import { EventEmitter } from 'node:events';
import type { Response } from 'express';
import type { HuntStep } from '../shared/types.ts';

const isLast = (step: HuntStep) => step.type === 'done' || step.type === 'error';

export function createEvents() {
  const history = new Map<string, HuntStep[]>();
  const live = new EventEmitter().setMaxListeners(0);

  return {
    start: (id: string) => void history.set(id, []),
    publish(id: string, step: HuntStep) {
      history.get(id)?.push(step);
      live.emit(id, step);
    },
    stream(id: string, res: Response, earlier: HuntStep[]) {
      res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
      const send = (step: HuntStep) => {
        res.write(`data: ${JSON.stringify(step)}\n\n`);
        if (isLast(step)) res.end();
      };
      const steps = history.get(id) ?? earlier;
      steps.forEach(send);
      if (steps.some(isLast)) return;
      live.on(id, send);
      res.on('close', () => live.off(id, send));
    },
  };
}

export type Events = ReturnType<typeof createEvents>;
