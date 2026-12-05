import { useEffect, useRef, useState } from 'react';

const LONGEST = 20;

export function useRecorder() {
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState<Blob>();
  const [active, setActive] = useState(false);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const began = performance.now();
    const timer = setInterval(() => {
      const passed = (performance.now() - began) / 1000;
      setSeconds(Math.min(LONGEST, passed));
      if (passed >= LONGEST) stop.current();
    }, 100);
    stop.current = () => {
      clearInterval(timer);
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
      setActive(false);
    };
    recorder.ondataavailable = ({ data }) => setRecording(data);
    recorder.start();
    setRecording(undefined);
    setSeconds(0);
    setActive(true);
  }

  return { start, stop: () => stop.current(), active, seconds, recording, share: seconds / LONGEST };
}
