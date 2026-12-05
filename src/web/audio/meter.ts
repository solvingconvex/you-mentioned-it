export function createMeter(context: AudioContext) {
  const node = new AnalyserNode(context, { fftSize: 512 });
  const samples = new Float32Array(node.fftSize);
  const level = () => {
    node.getFloatTimeDomainData(samples);
    const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
    return Math.min(1, Math.sqrt(power) * 5);
  };
  return { node, level };
}

export function keepAwake(context: AudioContext) {
  const wake = () => context.state === 'suspended' && void context.resume();
  wake();
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
  return () => {
    removeEventListener('pointerdown', wake);
    removeEventListener('keydown', wake);
  };
}
