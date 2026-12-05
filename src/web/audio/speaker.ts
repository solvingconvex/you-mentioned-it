import { createMeter, keepAwake } from './meter.ts';

const RATE = 24_000;

export function openSpeaker() {
  const context = new AudioContext();
  const sleep = keepAwake(context);
  const meter = createMeter(context);
  meter.node.connect(context.destination);
  const playing = new Set<AudioBufferSourceNode>();
  let next = 0;

  return {
    level: meter.level,
    play(pcm: string) {
      const bytes = Uint8Array.from(atob(pcm), (character) => character.charCodeAt(0));
      const samples = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 0x8000);
      const buffer = context.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      const source = new AudioBufferSourceNode(context, { buffer });
      source.connect(meter.node);
      source.onended = () => playing.delete(source);
      next = Math.max(next, context.currentTime + 0.05);
      source.start(next);
      next += buffer.duration;
      playing.add(source);
    },
    stop() {
      playing.forEach((source) => source.stop());
      next = 0;
    },
    close: () => {
      sleep();
      void context.close();
    },
  };
}
