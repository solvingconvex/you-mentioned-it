import { useEffect, useState } from 'react';
import { secondsUntil } from '../format.ts';

const pad = (value: number) => String(value).padStart(2, '0');

export function OpenFor({ closes }: { closes: string }) {
  const [left, setLeft] = useState(() => secondsUntil(closes));
  useEffect(() => {
    const timer = setInterval(() => setLeft(secondsUntil(closes)), 1000);
    return () => clearInterval(timer);
  }, [closes]);
  if (left === undefined) return null;
  if (left <= 0)
    return (
      <p className="open-for closed" role="status">
        <i aria-hidden="true" />
        Closed for today
      </p>
    );
  const [hours, minutes, seconds] = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];
  return (
    <p className={left < 3600 ? 'open-for soon' : 'open-for'}>
      <i aria-hidden="true" />
      <span>Open for another</span>
      <strong>
        {hours > 0 && `${hours}h `}
        {pad(minutes)}m <span className="ticks">{pad(seconds)}s</span>
      </strong>
    </p>
  );
}
