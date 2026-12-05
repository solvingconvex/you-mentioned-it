import type { PointerEvent } from 'react';
import type { Sound } from '../audio/decode.ts';

const BARS = 90;

type Props = { sound: Sound; start: number; end: number; time?: number; onSeek?: (at: number) => void };

export function Waveform({ sound: { samples, rate }, start, end, time = 0, onSeek }: Props) {
  const size = Math.max(1, Math.floor(samples.length / BARS));
  const length = samples.length / rate;
  const bars = Array.from({ length: BARS }, (_, i) => {
    const slice = samples.subarray(i * size, (i + 1) * size);
    return Math.sqrt(slice.reduce((sum, sample) => sum + sample * sample, 0) / (slice.length || 1));
  });
  const loudest = Math.max(...bars, 0.001);
  const seek = (event: PointerEvent<SVGSVGElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onSeek?.(Math.max(0, Math.min(1, (event.clientX - left) / width)) * length);
  };
  return (
    <svg
      className={onSeek ? 'waveform seekable' : 'waveform'}
      viewBox={`0 0 ${BARS * 4} 80`}
      preserveAspectRatio="none"
      role="img"
      aria-label="The voice note, with the moment marked. Tap anywhere to hear from there."
      onPointerDown={onSeek && seek}
    >
      {bars.map((bar, i) => {
        const at = (i * size) / rate;
        const height = 4 + (bar / loudest) * 74;
        const state = at < start || at > end ? (at <= time && time > 0 ? 'heard' : '') : at <= time ? 'marked heard' : 'marked';
        return <rect key={i} className={state} x={i * 4} y={40 - height / 2} width="2.4" height={height} rx="1.2" />;
      })}
    </svg>
  );
}
