import { useEffect, useState } from 'react';
import type { HuntStep, LiveToken, NewWish, Progress, VoiceNote, Wish } from '../shared/types.ts';

export class Refused extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, options).catch(() => {
    throw new Refused(0, "You're offline. Connect, then try again.");
  });
  const text = await response.text();
  if (!response.ok) {
    const message = text.startsWith('{') ? JSON.parse(text).error : 'Something went wrong. Try again in a minute.';
    throw new Refused(response.status, message);
  }
  return (text.startsWith('{') ? JSON.parse(text) : undefined) as T;
}

const send = <T>(path: string, body?: unknown) =>
  call<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });

const upload = <T>(path: string, audio: Blob, type = audio.type) =>
  call<T>(path, { method: 'POST', headers: { 'Content-Type': type }, body: audio });

export const api = {
  liveToken: () => send<LiveToken>('/live/token'),
  wishes: () => call<{ sample: boolean; timeZone: string; wishes: Wish[] }>('/wishes'),
  addWish: (wish: NewWish) => send<Wish>('/wishes', wish),
  huntAgain: (id: string) => send<Wish>(`/wishes/${id}/hunt`),
  addVoiceNote: (file: File) => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    return upload<VoiceNote>('/voice-notes', file, file.type || `audio/${extension}`);
  },
  give: (id: string, recording?: Blob, seconds = 0) =>
    recording
      ? upload<Wish>(`/wishes/${id}/reaction?seconds=${seconds}`, recording)
      : call<Wish>(`/wishes/${id}/reaction`, { method: 'POST' }),
  forget: (id: string) => call<void>(`/wishes/${id}`, { method: 'DELETE' }),
  forgetEverything: () => call<void>('/everything', { method: 'DELETE' }),
  audio: (file: string) => `/api/audio/${file}`,
};

export function followHunt(id: string, onStep: (step: HuntStep) => void) {
  const stream = new EventSource(`/api/wishes/${id}/events`);
  let seen = 0;
  let received = 0;
  stream.onopen = () => (received = 0);
  stream.onmessage = ({ data }) => {
    if (++received <= seen) return;
    seen = received;
    const step: HuntStep = JSON.parse(data);
    if (step.type === 'done' || step.type === 'error') stream.close();
    onStep(step);
  };
  return () => stream.close();
}

export function useHunt(id: string | undefined, round = 0) {
  const [hunt, setHunt] = useState<{ trail: Progress[]; wish?: Wish; error?: string }>({ trail: [] });
  useEffect(() => {
    setHunt({ trail: [] });
    if (!id) return;
    return followHunt(id, (step) =>
      setHunt((before) => {
        if (step.type === 'done') return { ...before, wish: step.wish };
        if (step.type === 'error') return { ...before, error: step.text };
        return { trail: [...before.trail, step] };
      }),
    );
  }, [id, round]);
  return hunt;
}
