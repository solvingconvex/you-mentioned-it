import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { Progress } from '../../shared/types.ts';
import { clock } from '../format.ts';
import { lookOf, type Look } from '../people/look.ts';

export type Mood = 'idle' | 'talking' | 'listening' | 'searching' | 'happy' | 'loved' | 'cheering';

const pointer = { x: -1, y: -1 };
addEventListener('pointermove', ({ clientX, clientY }) => Object.assign(pointer, { x: clientX, y: clientY }), { passive: true });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const fringe = 'M-38 0C-40-32-20-48 2-47 26-46 40-30 38 0 34-12 28-20 18-22 8-14-10-16-20-24-28-18-34-10-38 0Z';
const hairFront: Record<Look['style'], string> = {
  short: 'M-36-2C-40-30-22-46 0-46S40-30 36-2C30-16 20-24 6-24-8-20-26-22-36-2Z',
  bob: fringe,
  long: fringe,
  pony: fringe,
  bun: 'M-37 0C-40-30-22-44 0-44S40-30 37 0C32-16 18-26 0-26S-32-16-37 0Z',
  side: 'M-37 4C-40-14-36-24-28-28-30-16-31-6-32 6ZM37 4C40-14 36-24 28-28 30-16 31-6 32 6Z',
  spiky: 'M-36-4-38-28-26-34-24-46-10-40 0-52 10-40 24-46 26-34 38-28 36-4C26-20-26-20-36-4Z',
};
const hairBack: Partial<Record<Look['style'], string>> = {
  bob: 'M-42-4C-46-36-24-50 0-50S46-36 42-4L44 30C30 36-30 36-44 30Z',
  long: 'M-42-4C-46-38-24-50 0-50S46-38 42-4L46 56C30 62-30 62-46 56Z',
  pony: 'M24-36C56-40 64-2 50 30 48 8 40-8 22-16Z',
};
const torso = 'M-28 4-30-44Q-30-62-12-62H12Q30-62 30-44L28 4Q28 10 22 10H-22Q-28 10-28 4Z';
const smiles: Record<Mood, number> = { idle: 0.45, talking: 0.35, listening: 0.5, searching: 0.1, happy: 1, loved: 1, cheering: 1 };

type Props = {
  who: string;
  mood?: Mood;
  level?: () => number;
  roam?: boolean;
  spot?: number;
  reach?: number;
  name?: string;
  label?: string;
  onClick?: () => void;
};

const Leg = ({ part, look }: { part: RefObject<SVGGElement | null>; look: Look }) => (
  <g ref={part}>
    <rect x="-8" width="16" height="64" rx="8" fill={look.pants} />
    <ellipse cx="3" cy="66" rx="11" ry="6" fill="#26262e" />
  </g>
);

export function Person({ who, mood = 'idle', level, roam, spot = Math.random(), reach = 0.45, name, label, onClick }: Props) {
  const look = lookOf(who);
  const root = useRef<HTMLElement>(null);
  const parts = {
    whole: useRef<SVGGElement>(null),
    shadow: useRef<SVGEllipseElement>(null),
    legL: useRef<SVGGElement>(null),
    legR: useRef<SVGGElement>(null),
    body: useRef<SVGGElement>(null),
    armL: useRef<SVGGElement>(null),
    armR: useRef<SVGGElement>(null),
    head: useRef<SVGGElement>(null),
    eyes: useRef<SVGGElement>(null),
    brows: useRef<SVGGElement>(null),
    mouth: useRef<SVGPathElement>(null),
  };
  const live = useRef({ mood, level, roam, spot, reach, waved: -1e4, held: false });
  live.current = { ...live.current, mood, level, roam };

  useEffect(() => {
    const seed = Math.random() * 100;
    const s = { x: NaN, target: 0, rest: 0, dir: 1, phase: 0, mouth: 0, gx: 0, gy: 0, tilt: 0, armL: 8, armR: -8 };
    let [blink, hop, nextHop, frame, count] = [performance.now() + 1500, -1e4, performance.now() + 2500, 0, 0];
    let last = performance.now();
    let rect: DOMRect | undefined;
    const set = (part: RefObject<SVGElement | null>, value: string) => part.current?.setAttribute('transform', value);
    const ease = (from: number, to: number, rate: number) => from + (to - from) * Math.min(1, rate);

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const el = root.current;
      if (!el) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000 + seed;
      const { mood, level, roam, spot, reach, waved, held } = live.current;
      const still = calm.matches;
      if (count++ % 12 === 0) rect = el.getBoundingClientRect();
      const waving = now - waved < 1400;

      let walking = false;
      if (roam) {
        const room = Math.max(0, (el.parentElement?.clientWidth ?? 0) - el.offsetWidth);
        const home = spot * room;
        const offstage = spot < 0.5 ? -el.offsetWidth - Math.random() * 80 : room + el.offsetWidth + Math.random() * 80;
        if (Number.isNaN(s.x)) [s.x, s.target] = [still ? home : offstage, home];
        s.target = Math.min(s.target, room);
        const gap = s.target - s.x;
        if (still) s.x = home;
        else if (Math.abs(gap) > 1 && !waving && !held) {
          const pace = Math.max(46, Math.min(240, Math.abs(gap) * 1.4));
          const step = Math.sign(gap) * Math.min(Math.abs(gap), pace * dt);
          s.x += step;
          s.dir = Math.sign(step);
          s.phase += dt * 9 * Math.max(1, pace / 90);
          walking = true;
          s.rest = now + 1200 + Math.random() * 3800;
        } else if (now > s.rest && !held) s.target = Math.max(0, Math.min(room, home + (Math.random() - 0.5) * room * reach));
        el.style.translate = `${s.x}px 0`;
      }

      if (!still && mood === 'cheering' && now > nextHop) [hop, nextHop] = [now, now + 750];
      if (!still && mood === 'happy' && now > nextHop) [hop, nextHop] = [now, now + 2600 + Math.random() * 3200];
      if (waving && hop < waved) hop = waved;
      const jump = (now - hop) / 460;
      const lift = jump >= 0 && jump < 1 && !still ? Math.sin(Math.PI * jump) * 16 : 0;

      const swing = walking ? Math.sin(s.phase) : 0;
      const bob = walking ? -Math.abs(Math.cos(s.phase)) * 3 : 0;
      const breath = still ? 0 : Math.sin(t * 2.2) * 0.012;

      let [armL, armR] = [8 - swing * 20, -8 + swing * 20];
      if (mood === 'talking') armR = -22 + Math.sin(t * 3) * 12;
      if (mood === 'searching') armR = -64 + Math.sin(t * 1.6) * 12;
      if (mood === 'listening') armL = 165;
      if (mood === 'loved') [armL, armR] = [34 + Math.sin(t * 2) * 4, -34 - Math.sin(t * 2) * 4];
      if (mood === 'cheering') [armL, armR] = [150 + Math.sin(t * 11) * 14, -150 - Math.sin(t * 11) * 14];
      if (waving) armR = -150 + Math.sin(t * 13) * 22;
      s.armL = ease(s.armL, armL, dt * 12);
      s.armR = ease(s.armR, armR, dt * 12);

      let [gx, gy, tilt] = [Math.sin(t * 0.7) * 1.5, 0, Math.sin(t * 0.9) * 1.5];
      if (rect && pointer.x >= 0) {
        const dx = (pointer.x - (rect.left + rect.width / 2)) / 160;
        const dy = (pointer.y - (rect.top + rect.height * 0.27)) / 160;
        gx = Math.max(-1, Math.min(1, dx)) * 3.4 * s.dir;
        gy = Math.max(-1, Math.min(1, dy)) * 2.6;
        tilt = gx * 1.6;
      }
      if (mood === 'searching') [gx, gy, tilt] = [Math.sin(t * 1.6) * 3.4, 1.5, Math.sin(t * 1.6) * 6];
      if (mood === 'listening') tilt = -7 + Math.sin(t * 1.4) * 2;
      if (walking) [gx, gy, tilt] = [2.6, 0.6, 2];
      s.gx = ease(s.gx, gx, dt * 10);
      s.gy = ease(s.gy, gy, dt * 10);
      s.tilt = ease(s.tilt, tilt, dt * 6);

      if (now > blink + 150) blink = now + 2000 + Math.random() * 3400;
      const lid = now >= blink && !still ? 1 - Math.sin((Math.PI * (now - blink)) / 150) * 0.9 : 1;

      let open = level ? Math.min(1, level() * 1.6) : 0;
      if (mood === 'talking' && !level) open = Math.max(0, 0.3 + 0.4 * Math.sin(t * 13) * Math.sin(t * 2.3));
      if (mood === 'cheering' || waving) open = Math.max(open, 0.45);
      s.mouth = ease(s.mouth, open, dt * 22);
      const smile = smiles[mood];
      const width = 8 + smile * 2 + s.mouth * 1.5;
      const upper = (2.5 + smile - s.mouth * 1.5) * 2;
      const lower = (2.5 + smile * 6 + s.mouth * 11) * 2;

      set(parts.whole, `translate(0 ${-lift}) scale(${s.dir} 1)`);
      set(parts.shadow, `scale(${1 - lift / 45})`);
      set(parts.legL, `translate(-11 -72) rotate(${swing * 24})`);
      set(parts.legR, `translate(11 -72) rotate(${-swing * 24})`);
      set(parts.body, `translate(0 ${-72 + bob}) scale(1 ${1 + breath})`);
      set(parts.armL, `translate(-27 -56) rotate(${s.armL})`);
      set(parts.armR, `translate(27 -56) rotate(${s.armR})`);
      set(parts.head, `translate(0 -101) rotate(${s.tilt})`);
      set(parts.eyes, `translate(${s.gx} ${s.gy - 2}) scale(1 ${lid}) translate(0 2)`);
      set(parts.brows, `translate(${s.gx * 0.5} ${-smile * 1.5 - (waving ? 2 : 0)})`);
      parts.mouth.current?.setAttribute('d', `M${-width} 0Q0 ${upper} ${width} 0Q0 ${lower} ${-width} 0Z`);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const brow = look.hair === '#d3d3da' ? '#8e8e96' : look.hair;
  const figure = (
    <>
      <svg viewBox="-80 -240 160 250" aria-hidden="true">
        <ellipse ref={parts.shadow} className="shadow" rx="34" ry="6" />
        <g ref={parts.whole}>
          <Leg part={parts.legL} look={look} />
          <Leg part={parts.legR} look={look} />
          <g ref={parts.body}>
            <g ref={parts.armL}>
              <rect x="-6" width="12" height="48" rx="6" fill={look.shirt} />
              <circle cy="50" r="7.5" fill={look.skin} />
            </g>
            <path d={torso} fill={look.shirt} />
            <path d="M-9-62 0-50 9-62Z" fill={look.skin} />
            <g ref={parts.armR}>
              <rect x="-6" width="12" height="48" rx="6" fill={look.shirt} />
              <circle cy="50" r="7.5" fill={look.skin} />
              {mood === 'searching' && (
                <g className="lens">
                  <rect x="-2.5" y="52" width="5" height="12" rx="2" fill="#1d1d1f" />
                  <circle cy="76" r="12" fill="rgba(170, 215, 255, 0.55)" stroke="#1d1d1f" strokeWidth="3.5" />
                </g>
              )}
            </g>
            <g ref={parts.head}>
              {look.style === 'bun' && <circle cy="-46" r="14" fill={look.hair} />}
              {hairBack[look.style] && <path d={hairBack[look.style]} fill={look.hair} />}
              <circle cx="-35" cy="3" r="7" fill={look.skin} />
              <circle cx="35" cy="3" r="7" fill={look.skin} />
              <circle r="36" fill={look.skin} />
              {look.style === 'side' && <ellipse cx="-10" cy="-25" rx="9" ry="4" fill="#fff" opacity="0.3" />}
              <path d={hairFront[look.style]} fill={look.hair} />
              <g ref={parts.brows} stroke={brow} strokeWidth="3" strokeLinecap="round" fill="none">
                <path d="M-18-14Q-12-18-6-14" />
                <path d="M6-14Q12-18 18-14" />
              </g>
              <g ref={parts.eyes}>
                <ellipse cx="-12" cy="-2" rx="4.2" ry="5.4" fill="#1d1d1f" />
                <ellipse cx="12" cy="-2" rx="4.2" ry="5.4" fill="#1d1d1f" />
                <circle cx="-10.6" cy="-4" r="1.4" fill="#fff" />
                <circle cx="13.4" cy="-4" r="1.4" fill="#fff" />
              </g>
              <circle cx="-21" cy="9" r="6" fill="#ff7a70" opacity="0.32" />
              <circle cx="21" cy="9" r="6" fill="#ff7a70" opacity="0.32" />
              <ellipse cy="5" rx="2.6" ry="1.8" fill="#000" opacity="0.12" />
              {look.mustache && <path d="M-12 12Q-6 8 0 11 6 8 12 12 6 15 0 13-6 15-12 12Z" fill={look.hair} />}
              <g transform="translate(0 16)">
                <path ref={parts.mouth} fill="#5b2323" stroke="#5b2323" strokeWidth="2.5" strokeLinejoin="round" />
              </g>
              {look.glasses && (
                <g fill="rgba(255,255,255,0.18)" stroke="#3a3a3c" strokeWidth="2.2">
                  <circle cx="-12" cy="-2" r="9.5" />
                  <circle cx="12" cy="-2" r="9.5" />
                  <path d="M-2.5-3Q0-5 2.5-3" fill="none" />
                </g>
              )}
            </g>
          </g>
        </g>
      </svg>
      {mood === 'loved' && (
        <span className="hearts" aria-hidden="true">
          {[22, 50, 74].map((x, i) => (
            <i key={x} style={{ '--x': `${x}%`, '--d': `${i * 0.9}s` } as CSSProperties} />
          ))}
        </span>
      )}
      {name && <span className="tag">{name}</span>}
    </>
  );

  const className = `person ${mood}`;
  if (!onClick)
    return (
      <div className={className} ref={root as RefObject<HTMLDivElement>}>
        {figure}
      </div>
    );
  return (
    <button
      type="button"
      className={className}
      ref={root as RefObject<HTMLButtonElement>}
      aria-label={label}
      onPointerEnter={() => (live.current.held = true)}
      onPointerLeave={() => (live.current.held = false)}
      onClick={() => {
        live.current.waved = performance.now();
        onClick();
      }}
    >
      {figure}
    </button>
  );
}

export type Member = { id: string; who: string; mood?: Mood; label: string };

export const Family = ({ members, onPick }: { members: Member[]; onPick: (id: string) => void }) => (
  <div className="crowd" style={{ '--n': members.length } as CSSProperties}>
    {members.map(({ id, who, mood, label }, i) => (
      <Person
        key={id}
        who={who}
        mood={mood}
        roam
        spot={members.length > 1 ? i / (members.length - 1) : 0.5}
        reach={0.7 / members.length}
        name={who}
        label={label}
        onClick={() => onPick(id)}
      />
    ))}
  </div>
);

export type Chip = { key: string; text: string; kind: 'search' | 'read' };

const stars = Array.from({ length: 14 }, (_, i) => ({ '--x': `${(i * 37) % 100}%`, '--y': `${(i * 23) % 45}%`, '--d': `${(i % 5) * 0.7}s` }));

export function skyNow() {
  const hour = clock() / 3600;
  if (hour < 6 || hour >= 19.5) return 'night';
  if (hour < 8.5) return 'dawn';
  if (hour >= 17) return 'dusk';
  return 'day';
}

type StageProps = Omit<Props, 'roam' | 'name'> & { caption?: string; chips?: Chip[] };

export function Stage({ caption, chips = [], ...person }: StageProps) {
  const sky = skyNow();
  return (
    <figure className="stage" data-sky={sky}>
      <span className="sky" aria-hidden="true">
        <i className="orb" />
        {sky === 'night' && stars.map((style, i) => <b key={i} style={style as CSSProperties} />)}
      </span>
      {chips.length > 0 && (
        <span className="chips" aria-hidden="true">
          {chips.slice(-7).map(({ key, text, kind }, i) => (
            <span key={key} className={kind} style={{ '--lane': `${((i * 41) % 70) + 15}%` } as CSSProperties}>
              {text}
            </span>
          ))}
        </span>
      )}
      <Person {...person} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export const chipsOf = (trail: Progress[]): Chip[] =>
  trail.flatMap(({ type, text }, i): Chip[] =>
    type === 'read'
      ? text.split(', ').map((site, j) => ({ key: `${i}-${j}`, text: site, kind: 'read' as const }))
      : type === 'search'
        ? [{ key: `${i}`, text, kind: 'search' as const }]
        : [],
  );

export const cheer = () => dispatchEvent(new Event('cheer'));
