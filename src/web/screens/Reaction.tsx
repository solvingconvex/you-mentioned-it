import { useEffect, useState, type CSSProperties } from 'react';
import type { Wish } from '../../shared/types.ts';
import { api } from '../api.ts';
import { usePlayer } from '../audio/player.ts';
import { useRecorder } from '../audio/recorder.ts';
import { Icon } from '../components/Icon.tsx';
import { PlayButton } from '../components/PlayButton.tsx';
import { RisingWords } from '../components/RisingWords.tsx';
import { cheer, Stage } from '../components/Person.tsx';

const ASKED = 'asked-before-recording';
const ending = [
  { text: 'You', lift: 0.2, at: 0.5 },
  { text: 'mentioned', lift: 1, at: 0.75 },
  { text: 'it.', lift: 0.3, at: 1.2 },
];

export function Reaction({ wish }: { wish: Wish }) {
  const [asked, setAsked] = useState(() => localStorage.getItem(ASKED) === 'yes');
  const [kept, setKept] = useState(false);
  const [problem, setProblem] = useState('');
  const [source, setSource] = useState<string>();
  const { start, stop, active, seconds, recording, share } = useRecorder();
  const player = usePlayer(source);

  useEffect(() => {
    if (!recording) return setSource(undefined);
    const url = URL.createObjectURL(recording);
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [recording]);

  async function record() {
    setProblem('');
    try {
      await start();
    } catch {
      setProblem("We can't hear them. Allow the microphone, then try again.");
    }
  }

  async function keep(audio?: Blob) {
    try {
      await api.give(wish.id, audio, Math.round(seconds));
      setKept(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  useEffect(() => {
    if (kept) cheer();
  }, [kept]);

  if (kept)
    return (
      <main className="split">
        <Stage who={wish.who} mood="cheering" onClick={cheer} label="Celebrate again" caption={`Tap ${wish.who} to celebrate`} />
        <section className="lead ending">
          <h2>If they ask how you knew:</h2>
          <h1>
            <RisingWords words={ending} speaking />
          </h1>
          <a className="button" href="#">
            Back to today
          </a>
        </section>
      </main>
    );

  return (
    <main className="split">
      <Stage who={wish.who} mood={active ? 'listening' : 'loved'} caption={active ? 'Recording' : wish.who} />
      <section className="lead">
        <h1>{asked ? `How did ${wish.who} take it?` : 'Ask them first.'}</h1>
        <p className="quote">{wish.theirWords}</p>
        {problem && <p role="alert">{problem}</p>}
        <div className="panel">
          {!asked && (
            <>
              <p>Tell them you'd like to keep a few seconds of this.</p>
              <button
                className="button"
                onClick={() => {
                  localStorage.setItem(ASKED, 'yes');
                  setAsked(true);
                }}
              >
                They said yes
              </button>
            </>
          )}
          {asked && !recording && (
            <>
              <button
                className={active ? 'record active' : 'record'}
                style={{ '--share': share } as CSSProperties}
                onClick={active ? stop : record}
              >
                <Icon name={active ? 'pause' : 'mic'} />
                <span className="hidden">{active ? 'Stop recording' : 'Record their reaction'}</span>
              </button>
              <p className="centred">{active ? `${Math.floor(seconds)} of 20 seconds` : 'Tap to record up to 20 seconds.'}</p>
            </>
          )}
          {recording && (
            <>
              <h2>Keep this one?</h2>
              <PlayButton playing={player.playing} onClick={player.toggle}>
                Listen back
              </PlayButton>
              <div className="actions">
                <button className="button" onClick={() => keep(recording)}>
                  Keep it
                </button>
                <button className="button plain" onClick={record}>
                  Record again
                </button>
              </div>
            </>
          )}
          {!active && !recording && (
            <button className={asked ? 'text-link centred' : 'text-link'} onClick={() => keep()}>
              Skip the recording
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
