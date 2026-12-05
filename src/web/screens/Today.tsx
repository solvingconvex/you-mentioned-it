import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Wish } from '../../shared/types.ts';
import { api } from '../api.ts';
import { usePlayer } from '../audio/player.ts';
import { Answer } from '../components/Answer.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { CountUp } from '../components/CountUp.tsx';
import { Forget } from '../components/Forget.tsx';
import { Icon } from '../components/Icon.tsx';
import { Family, Stage, type Member } from '../components/Person.tsx';
import { PlayButton } from '../components/PlayButton.tsx';
import { Said, useVoice } from '../components/Said.tsx';
import { voiceNotes } from '../people/family.ts';
import { moodOf } from '../people/mood.ts';

const order = ['today', 'hunting', 'waiting', 'given'];

const steps = [
  { icon: 'wave', title: 'They mention it', text: 'Share their voice note, or tell us what they said.', tint: '#fff1ec' },
  { icon: 'search', title: 'We find it', text: 'We search, read every page, and check it is open today.', tint: '#eef3ff' },
  { icon: 'check', title: 'You bring it', text: 'We tell you where to go, when, and what it costs.', tint: '#eaf8f0' },
] as const;

function note({ status, who, answer }: Wish) {
  if (status === 'given') return `${who} noticed.`;
  if (status === 'today') return answer?.callFirst ? 'Today, if you call first.' : 'Today you can.';
  if (status === 'hunting') return 'Looking for it now.';
  return answer?.if_not_today ?? 'The search stopped early. Look again.';
}

function Noticed({ wish }: { wish: Wish }) {
  const { reaction, who } = wish;
  const player = usePlayer(reaction && api.audio(reaction.file));
  return (
    <section className="answer">
      <h2>{who} noticed.</h2>
      {reaction && (
        <PlayButton playing={player.playing} onClick={player.toggle}>
          {`Hear ${who}`}
        </PlayButton>
      )}
    </section>
  );
}

export function Today({ wishes, onChange }: { wishes: Wish[]; onChange: () => void }) {
  const all = [...wishes].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const [chosen, setChosen] = useState<string>();
  const wish = all.find(({ id }) => id === chosen) ?? all[0];
  const voice = useVoice(wish);
  const feature = useRef<HTMLElement>(null);

  const people = new Map<string, Member>();
  for (const { file, who } of voiceNotes) people.set(who.toLowerCase(), { id: `note:${file}`, who, label: `Hear ${who}'s voice note` });
  for (const each of [...all].reverse())
    people.set(each.who.toLowerCase(), { id: each.id, who: each.who, mood: moodOf(each), label: `See what ${each.who} mentioned` });

  const stats = [
    { label: 'things they mentioned', count: all.length },
    { label: 'you can get today', count: all.filter(({ status }) => status === 'today').length },
    { label: 'already noticed', count: all.filter(({ status }) => status === 'given').length },
  ];

  const pick = (id: string) => {
    if (id.startsWith('note:')) return void (location.hash = `voice-note/${id.slice(5)}`);
    setChosen(id);
    feature.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const step = (event: KeyboardEvent) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!move || !wish || (event.target as HTMLElement).closest('input, textarea')) return;
      setChosen(all[(all.indexOf(wish) + move + all.length) % all.length].id);
    };
    addEventListener('keydown', step);
    return () => removeEventListener('keydown', step);
  });

  return (
    <main className="home">
      <section className="hero">
        <h1 className="title" aria-label="You Mentioned It.">
          {['You', 'Mentioned', 'It.'].map((word, i) => (
            <span key={word} className={i === 1 ? 'lifted' : undefined} style={{ '--i': i } as CSSProperties} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <div className="hero-copy">
          <p className="tagline">Someone you love mentions a small thing once. We find it, and tell you when you can get it.</p>
          <div className="actions">
            <a className="button" href="#voice-note/mum">
              <Icon name="play" />
              Try it with Mum's voice note
            </a>
            <a className="button plain" href="#talk">
              <Icon name="mic" />
              Tell us what they said
            </a>
          </div>
          {all.length > 0 && (
            <dl className="stats">
              {stats.map(({ label, count }, i) => (
                <div key={label}>
                  <dd>
                    <CountUp to={count} delay={500 + i * 150} />
                  </dd>
                  <dt>{label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
        <Family members={[...people.values()]} onPick={pick} />
      </section>

      <ol className="steps" aria-label="How it works">
        {steps.map(({ icon, title, text, tint }, i) => (
          <li key={title} style={{ '--tint': tint } as CSSProperties}>
            <Icon name={icon} />
            <small>Step {i + 1}</small>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>

      {wish && (
        <section className="feature" ref={feature} aria-label={`What ${wish.who} mentioned`}>
          <Stage
            key={wish.id}
            who={wish.who}
            mood={moodOf(wish, voice.playing)}
            level={voice.playing ? voice.level : undefined}
            onClick={wish.clip ? () => voice.tap() : undefined}
            label={`Hear ${wish.who} say it`}
            caption={wish.clip ? `Tap ${wish.who} to hear it` : wish.who}
          />
          <div className="lead" key={`${wish.id}-words`}>
            <Said wish={wish} voice={voice} />
            {wish.status === 'given' ? <Noticed wish={wish} /> : <Answer wish={wish} />}
          </div>
        </section>
      )}

      {all.length > 1 && (
        <section className="rest">
          <h2 className="section-title">Everything they've mentioned</h2>
          <ul className="mentions">
            {all.map((each) => (
              <li key={each.id}>
                <button className={each === wish ? 'chosen' : ''} onClick={() => pick(each.id)}>
                  <Avatar who={each.who} />
                  <span>
                    <span className="quote">{each.theirWords}</span>
                    <span className="soft">
                      {each.who} · {note(each)}
                    </span>
                  </span>
                  <Icon name="next" />
                </button>
              </li>
            ))}
          </ul>
          <Forget
            label="Forget everything"
            warning="This deletes every recording, quote and search."
            onForget={() => api.forgetEverything().then(onChange)}
          />
        </section>
      )}
    </main>
  );
}
