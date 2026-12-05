import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Wish } from '../shared/types.ts';

const AUDIO_TYPES: Record<string, string[]> = {
  ogg: ['audio/ogg', 'audio/opus', 'application/ogg'],
  mp3: ['audio/mpeg', 'audio/mp3'],
  m4a: ['audio/m4a', 'audio/mp4', 'audio/x-m4a', 'video/mp4'],
  wav: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
  webm: ['audio/webm', 'video/webm'],
  aac: ['audio/aac'],
  flac: ['audio/flac', 'audio/x-flac'],
};

export function audioType(contentType = '') {
  const mime = contentType.split(';')[0].trim().toLowerCase();
  return Object.keys(AUDIO_TYPES).find((extension) => AUDIO_TYPES[extension].includes(mime));
}

export const audioMime = (extension: string) => AUDIO_TYPES[extension][0];
export const isAudioFile = (name: unknown): name is string =>
  typeof name === 'string' && /^[\w-]+\.(ogg|mp3|m4a|wav|webm|aac|flac)$/.test(name);

export async function openStorage(dir: string) {
  const wishDir = join(dir, 'wishes');
  const audioDir = join(dir, 'audio');
  const wishes = new Map<string, Wish>();

  const prepare = () => Promise.all([wishDir, audioDir].map((path) => mkdir(path, { recursive: true })));
  await prepare();
  for (const file of await readdir(wishDir)) {
    const wish: Wish = JSON.parse(await readFile(join(wishDir, file), 'utf8'));
    wishes.set(wish.id, wish);
  }

  async function save(wish: Wish) {
    wishes.set(wish.id, wish);
    await writeFile(join(wishDir, `${wish.id}.json`), JSON.stringify(wish, null, 2));
    return wish;
  }

  return {
    audioDir,
    save,
    get: (id: string) => wishes.get(id),
    list: () => [...wishes.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    async update(id: string, changes: Partial<Wish>) {
      const wish = wishes.get(id);
      return wish && save({ ...wish, ...changes });
    },
    async saveAudio(audio: Buffer, extension: string) {
      const file = `${randomUUID()}.${extension}`;
      await writeFile(join(audioDir, file), audio);
      return file;
    },
    async remove({ id, clip, reaction }: Wish) {
      wishes.delete(id);
      const used = [...wishes.values()].map((wish) => wish.clip?.file);
      const audio = [clip?.file, reaction?.file].filter((file) => file && !used.includes(file));
      await Promise.all(
        [join(wishDir, `${id}.json`), ...audio.map((file) => join(audioDir, file!))].map((path) => rm(path, { force: true })),
      );
    },
    async clear() {
      wishes.clear();
      await Promise.all([wishDir, audioDir].map((path) => rm(path, { recursive: true, force: true })));
      await prepare();
    },
  };
}

export type Storage = Awaited<ReturnType<typeof openStorage>>;
