declare const registerProcessor: (name: string, processor: unknown) => void;
declare class AudioWorkletProcessor {
  port: MessagePort;
}

const SIZE = 2048;

class Pcm extends AudioWorkletProcessor {
  chunk = new Int16Array(SIZE);
  filled = 0;

  process([[samples]]: Float32Array[][]) {
    for (const sample of samples ?? []) {
      this.chunk[this.filled++] = Math.max(-1, Math.min(1, sample)) * 0x7fff;
      if (this.filled < SIZE) continue;
      this.port.postMessage(this.chunk.slice());
      this.filled = 0;
    }
    return true;
  }
}

registerProcessor('pcm', Pcm);
