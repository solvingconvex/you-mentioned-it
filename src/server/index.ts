import { realGemini } from '../gemini/index.ts';
import { createApp } from './app.ts';
import { config } from './config.ts';
import { sampleGemini, seedSamples } from './sample-gemini.ts';
import { openStorage } from './storage.ts';

const storage = await openStorage(config.dataDir);
const gemini = config.sample ? sampleGemini() : realGemini;
if (config.sample) await seedSamples(storage);

const { app, hunts } = createApp({ gemini, storage, settings: config, sample: config.sample });

app.listen(config.port, () => {
  console.log(`You Mentioned It is on http://localhost:${config.port}${config.sample ? ' with sample data' : ''}`);
  for (const wish of storage.list()) if (wish.status === 'hunting') void hunts.runHunt(wish.id);
});
