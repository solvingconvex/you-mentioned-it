import { createMeter, keepAwake } from './meter.ts';
import workletUrl from './pcm-worklet.ts?worker&url';

export async function openMicrophone(onSound: (pcm: string, sampleRate: number) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const context = new AudioContext();
  const sleep = keepAwake(context);
  await context.audioWorklet.addModule(workletUrl);
  const meter = createMeter(context);
  const worklet = new AudioWorkletNode(context, 'pcm');
  worklet.port.onmessage = ({ data }: MessageEvent<Int16Array>) =>
    onSound(btoa(String.fromCharCode(...new Uint8Array(data.buffer))), context.sampleRate);
  const source = context.createMediaStreamSource(stream);
  source.connect(meter.node);
  source.connect(worklet).connect(context.destination);

  return {
    level: meter.level,
    close() {
      stream.getTracks().forEach((track) => track.stop());
      sleep();
      void context.close();
    },
  };
}
