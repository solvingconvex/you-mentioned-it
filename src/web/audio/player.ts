import { useCallback, useEffect, useRef, useState } from 'react';
import { createMeter } from './meter.ts';

let context: AudioContext | undefined;

export function usePlayer(source: string | undefined, start = 0, end = Infinity) {
  const [time, setTime] = useState<number>();
  const [whole, setWhole] = useState(true);
  const stop = useRef(() => {});
  const loud = useRef<() => number>(() => 0);
  const level = useCallback(() => loud.current(), []);
  useEffect(() => () => stop.current(), [source, start, end]);

  async function play(from = start, to = end) {
    stop.current();
    if (!source) return;
    const audio = new Audio(source);
    context ??= new AudioContext();
    void context.resume();
    const meter = createMeter(context);
    const node = context.createMediaElementSource(audio);
    node.connect(meter.node).connect(context.destination);
    loud.current = meter.level;
    let frame = 0;
    stop.current = () => {
      audio.pause();
      cancelAnimationFrame(frame);
      node.disconnect();
      loud.current = () => 0;
      setTime(undefined);
    };
    audio.onended = stop.current;
    audio.currentTime = from;
    setWhole(from === start && to === end);
    try {
      await audio.play();
    } catch {
      return stop.current();
    }
    const follow = () => {
      if (audio.currentTime >= to) return stop.current();
      setTime(audio.currentTime);
      frame = requestAnimationFrame(follow);
    };
    follow();
  }

  const playing = time !== undefined;
  return { time, playing, level, whole: playing && whole, play, toggle: () => (playing ? stop.current() : void play()) };
}

export type Player = ReturnType<typeof usePlayer>;
