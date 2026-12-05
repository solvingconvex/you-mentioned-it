import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Wish } from '../shared/types.ts';
import { api, Refused } from './api.ts';
import { setZone } from './format.ts';
import { Icon } from './components/Icon.tsx';
import { Confetti } from './components/Confetti.tsx';
import { Stage } from './components/Person.tsx';
import { Hunt } from './screens/Hunt.tsx';
import { Reaction } from './screens/Reaction.tsx';
import { Talk } from './screens/Talk.tsx';
import { Today } from './screens/Today.tsx';
import { VoiceNote } from './screens/VoiceNote.tsx';

const readRoute = () => location.hash.slice(1).split('/');

export function App() {
  const [[screen, id], setRoute] = useState(readRoute);
  const [wishes, setWishes] = useState<Wish[]>();
  const [problem, setProblem] = useState<Refused>();

  const load = useCallback(async () => {
    try {
      const data = await api.wishes();
      setZone(data.timeZone);
      setWishes(data.wishes);
      setProblem(undefined);
    } catch (error) {
      setProblem(error as Refused);
    }
  }, []);

  useEffect(() => {
    const move = () => {
      const go = () => {
        flushSync(() => setRoute(readRoute()));
        scrollTo(0, 0);
      };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go);
      else go();
      void load();
    };
    addEventListener('hashchange', move);
    void load();
    return () => removeEventListener('hashchange', move);
  }, [load]);

  useEffect(() => {
    if (!wishes?.some(({ status }) => status === 'hunting')) return;
    const timer = setTimeout(load, 4000);
    return () => clearTimeout(timer);
  }, [wishes, load]);

  const wish = wishes?.find((each) => each.id === id);

  function show() {
    if (problem && !wishes)
      return (
        <main className="split">
          <Stage who="Friend" mood="idle" />
          <section className="lead">
            <h1>We can't get through.</h1>
            <p>{problem.message}</p>
            <button className="button" onClick={load}>
              Try again
            </button>
          </section>
        </main>
      );
    if (!wishes) return <main aria-busy="true" />;
    if (screen === 'talk') return <Talk wishes={wishes} />;
    if (screen === 'voice-note') return <VoiceNote wishes={wishes} start={id} key={id ?? 'pick'} />;
    if (screen === 'hunt' && wish) return <Hunt wish={wish} onChange={load} key={id} />;
    if (screen === 'reaction' && wish) return <Reaction wish={wish} key={id} />;
    return <Today wishes={wishes} onChange={load} />;
  }

  return (
    <>
      <header className="bar">
        <a href="#" className="brand" aria-label="You Mentioned It, home">
          {screen && <Icon name="back" />}
          <span>
            You <span className="lifted">Mentioned</span> It
          </span>
        </a>
        <nav aria-label="Add something they said">
          <a href="#voice-note" aria-current={screen === 'voice-note' ? 'page' : undefined}>
            <Icon name="wave" />
            <span>Voice note</span>
          </a>
          <a href="#talk" aria-current={screen === 'talk' ? 'page' : undefined}>
            <Icon name="mic" />
            <span>Tell us</span>
          </a>
        </nav>
      </header>
      {show()}
      <Confetti />
    </>
  );
}
