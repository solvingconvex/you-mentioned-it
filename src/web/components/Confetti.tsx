import { useEffect, useState, type CSSProperties } from 'react';

const colours = ['#ff6b57', '#ff4f8b', '#3a7bfd', '#34c77b', '#ff9f0a', '#af52de', '#30b0c7'];

const scatter = () => {
  const from = document.querySelector('.stage .person')?.getBoundingClientRect();
  const [x, y] = from ? [from.left + from.width / 2, from.top + from.height * 0.3] : [innerWidth / 2, innerHeight / 3];
  return Array.from({ length: 90 }, (_, i) => ({
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--dx': `${(Math.random() - 0.5) * 900}px`,
    '--up': `${-120 - Math.random() * 260}px`,
    '--down': `${innerHeight * 0.7 + Math.random() * 200}px`,
    '--turn': `${(Math.random() - 0.5) * 1440}deg`,
    '--c': colours[i % colours.length],
    '--d': `${Math.random() * 0.12}s`,
  }));
};

export function Confetti() {
  const [pieces, setPieces] = useState<ReturnType<typeof scatter>>([]);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const go = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      setPieces(scatter());
      setRound((before) => before + 1);
    };
    addEventListener('cheer', go);
    return () => removeEventListener('cheer', go);
  }, []);
  useEffect(() => {
    if (!pieces.length) return;
    const timer = setTimeout(() => setPieces([]), 2600);
    return () => clearTimeout(timer);
  }, [pieces]);
  return (
    <div className="confetti" aria-hidden="true" key={round}>
      {pieces.map((style, i) => (
        <b key={i} style={style as CSSProperties}>
          <i />
        </b>
      ))}
    </div>
  );
}
