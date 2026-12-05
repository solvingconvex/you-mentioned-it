import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import type { Conversation, Listener } from '../../gemini/voice/live/browser.ts';
import type { Wish } from '../../shared/types.ts';
import { api, useHunt } from '../api.ts';
import { openMicrophone } from '../audio/microphone.ts';
import { startSampleTalk } from '../audio/sample-talk.ts';
import { openSpeaker } from '../audio/speaker.ts';
import { Answer } from '../components/Answer.tsx';
import { RisingWords, wordsOf } from '../components/RisingWords.tsx';
import { chipsOf, Stage } from '../components/Person.tsx';
import { moodOf } from '../people/mood.ts';
import { Trail, workingOn } from '../components/Trail.tsx';
import { Who } from '../components/Who.tsx';
import { Working } from '../components/Working.tsx';

type Line = { speaker: 'you' | 'gemini'; text: string };

function TypeIt({ wishes }: { wishes: Wish[] }) {
  const [problem, setProblem] = useState('');
  async function find(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const theirWords = String(form.get('words'));
    try {
      const wish = await api.addWish({ who: String(form.get('who')), theirWords, thing: theirWords, clues: [] });
      location.hash = `hunt/${wish.id}`;
    } catch (error) {
      setProblem((error as Error).message);
    }
  }
  return (
    <form className="fields" onSubmit={find}>
      <Who wishes={wishes} />
      <label>
        What did they say?
        <textarea name="words" rows={3} maxLength={300} placeholder="I miss the egg tarts near my old school" required />
      </label>
      {problem && <p role="alert">{problem}</p>}
      <button className="button">Find it</button>
    </form>
  );
}

export function Talk({ wishes }: { wishes: Wish[] }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [state, setState] = useState<'connecting' | 'talking' | 'over' | 'typing'>('connecting');
  const [problem, setProblem] = useState('');
  const [wish, setWish] = useState<Wish>();
  const hunt = useHunt(wish?.id);
  const talk = useRef<Conversation>(undefined);
  const replies = useRef<() => number>(() => 0);
  const end = useRef(() => {});
  const replying = useCallback(() => replies.current(), []);

  useEffect(() => {
    let left = false;
    const closers: (() => void)[] = [];
    end.current = () => {
      left = true;
      replies.current = () => 0;
      closers.splice(0).forEach((close) => close());
    };

    const listener: Omit<Listener, 'onVoice' | 'onInterrupted'> = {
      onCaption: (speaker, text) =>
        setLines((before) => {
          const last = before.at(-1);
          return last?.speaker === speaker
            ? [...before.slice(0, -1), { speaker, text: `${last.text}${/[.?!]$/.test(last.text) && !/^\s/.test(text) ? ' ' : ''}${text}` }]
            : [...before, { speaker, text }];
        }),
      onHunt: (details) =>
        void api.addWish(details).then(
          (wish) => {
            talk.current?.started();
            setWish(wish);
          },
          (error) => {
            talk.current?.answer(error.message);
            setProblem(error.message);
          },
        ),
      onClose: (reason = '') => {
        if (left) return;
        end.current();
        setProblem(reason);
        setState('over');
      },
    };

    async function connect() {
      const pass = await api.liveToken();
      if (left) return;
      if (pass.sample) {
        const sample = startSampleTalk({ ...listener, onVoice() {}, onInterrupted() {} });
        talk.current = sample.conversation;
        replies.current = sample.level;
        closers.push(sample.conversation.close);
        return setState('talking');
      }
      const speaker = openSpeaker();
      closers.push(speaker.close);
      const microphone = await openMicrophone((pcm, rate) => talk.current?.hear(pcm, rate));
      if (left) return microphone.close();
      closers.push(microphone.close);
      const { startConversation } = await import('../../gemini/voice/live/browser.ts');
      const conversation = await startConversation(pass, {
        ...listener,
        onVoice: speaker.play,
        onInterrupted: speaker.stop,
      });
      if (left) return conversation.close();
      closers.push(conversation.close);
      talk.current = conversation;
      replies.current = speaker.level;
      setState('talking');
    }

    connect().catch((error: Error) => {
      if (left) return;
      end.current();
      setProblem(
        error.name === 'NotAllowedError' || error.name === 'NotFoundError'
          ? "We can't hear you. Allow the microphone and try again, or type it."
          : error.message,
      );
      setState('typing');
    });
    return () => end.current();
  }, []);

  useEffect(() => {
    const step = hunt.trail.at(-1);
    if (step) talk.current?.progress(step.text);
  }, [hunt.trail]);

  useEffect(() => {
    const { answer } = hunt.wish ?? {};
    if (answer) {
      const { headline, where, closes_at, possible_today, if_not_today, callFirst } = answer;
      talk.current?.answer(JSON.stringify({ headline, where, closes_at, possible_today, if_not_today, call_first: callFirst }));
    }
    if (hunt.error) talk.current?.answer(hunt.error);
    if (answer) document.querySelector('.answer')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [hunt.wish, hunt.error]);

  const typing = state === 'typing';
  const finish = (next: 'typing' | 'over') => {
    end.current();
    setLines([]);
    setState(next);
    if (next === 'over') location.hash = wish ? `hunt/${wish.id}` : '';
  };

  return (
    <>
      <main className="split talk">
        <Stage
          who={wish?.who ?? 'Friend'}
          mood={hunt.wish ? moodOf(hunt.wish) : wish ? 'searching' : typing ? 'idle' : 'listening'}
          level={typing ? undefined : replying}
          chips={wish && !hunt.wish ? chipsOf(hunt.trail) : undefined}
          caption={wish ? (hunt.trail.at(-1)?.text ?? 'Starting the search') : typing ? undefined : state === 'talking' ? 'Listening' : 'Getting ready'}
        />
        <section className="lead">
          {wish ? (
            <h1>
              <RisingWords words={wordsOf(wish)} />
            </h1>
          ) : (
            !lines.length && <h1>{typing ? 'Type what they said.' : 'What did they say?'}</h1>
          )}
          <div className="captions" aria-live="polite">
            {lines.slice(wish ? -1 : -2).map(({ speaker, text }, i, shown) => (
              <p key={lines.length - shown.length + i} className={speaker}>
                {text}
              </p>
            ))}
          </div>
          {problem && <p role="alert">{problem}</p>}
          {typing && !wish && <TypeIt wishes={wishes} />}
          {hunt.wish && <Answer wish={hunt.wish} />}

          {wish && !hunt.wish && (
            <>
              <Trail steps={hunt.trail.slice(-4)} />
              {!hunt.error && <Working>{workingOn(hunt.trail)}</Working>}
              {hunt.error && <p role="alert">{hunt.error}</p>}
            </>
          )}
        </section>
      </main>

      {!typing && (
        <nav className="tell" aria-label="Conversation">
          <Working>{state === 'talking' ? "We're listening" : 'Connecting'}</Working>
          <div className="actions">
            {!wish && (
              <button className="button plain" onClick={() => finish('typing')}>
                Type it
              </button>
            )}
            <button className="button" onClick={() => finish('over')}>
              End
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
