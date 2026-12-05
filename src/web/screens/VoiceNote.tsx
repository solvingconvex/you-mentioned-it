import { useEffect, useState, type SubmitEvent } from 'react';
import type { VoiceNote as Heard, Wish, Word } from '../../shared/types.ts';
import { api } from '../api.ts';
import { decode, type Sound } from '../audio/decode.ts';
import { usePlayer } from '../audio/player.ts';
import { liftPhrase, wordLift } from '../audio/word-lift.ts';
import { Avatar } from '../components/Avatar.tsx';
import { Icon } from '../components/Icon.tsx';
import { Family, Stage } from '../components/Person.tsx';
import { PlayButton } from '../components/PlayButton.tsx';
import { RisingWords } from '../components/RisingWords.tsx';
import { useWords } from '../components/Said.tsx';
import { Waveform } from '../components/Waveform.tsx';
import { Who } from '../components/Who.tsx';
import { Working } from '../components/Working.tsx';
import { voiceNotes } from '../people/family.ts';

type Listened = Heard & { lifts?: Word[]; sound?: Sound };

const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1).replace(/\.?$/, '.')}`;
const join = (words: { text: string }[]) => words.map(({ text }) => text).join(' ');

type FoundProps = { note: Listened; wishes: Wish[]; who?: string; onNone: () => void };

function Found({ note, wishes, who: from, onNone }: FoundProps) {
  const [index, setIndex] = useState(0);
  const [problem, setProblem] = useState('');
  const moment = note.moments[index];
  const { start, end } = moment;
  const player = usePlayer(api.audio(note.file), start, end);

  const said = note.words.flatMap((word, i) =>
    note.lifts && word.start >= start && word.end <= end + 0.05 ? [{ ...note.lifts[i], at: word.start - start }] : [],
  );
  const words = said.length ? said : liftPhrase(moment.quote, moment.thing);
  const voice = useWords(player, words, start, end);
  const who = from ?? 'Someone';

  async function find(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const who = String(new FormData(event.currentTarget).get('who'));
    const { quote: theirWords, thing, clues } = moment;
    try {
      const wish = await api.addWish({ who, theirWords, thing, clues, words, clip: { file: note.file, start, end } });
      location.hash = `hunt/${wish.id}`;
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  return (
    <main className="split">
      <Stage
        who={who}
        mood={player.playing ? 'talking' : 'happy'}
        level={player.playing ? player.level : undefined}
        onClick={() => voice.tap()}
        label="Hear that moment"
        caption={`Tap ${who} to hear that moment`}
      />
      <div className="lead" key={index}>
        <p className="eyebrow">What mattered</p>
        <p className="around">{join(note.words.filter((word) => word.end <= start + 0.05))}</p>
        <h1>
          <RisingWords
            words={words}
            speaking={player.whole}
            now={player.whole && voice.say ? voice.time() : undefined}
            saying={voice.saying}
            onWord={voice.say}
          />
        </h1>
        <p className="around">{join(note.words.filter((word) => word.start >= end))}</p>
        <div className="panel">
          {note.sound && (
            <Waveform
              sound={note.sound}
              start={start}
              end={end}
              time={player.time}
              onSeek={(at) => void player.play(at, Math.max(end, at + 4))}
            />
          )}
          <PlayButton playing={player.whole} onClick={player.whole ? player.toggle : () => void player.play()}>
            Hear that moment
          </PlayButton>
          <h2>Is this what mattered?</h2>
          <p className="soft">{sentence(moment.voice)}</p>
          <form className="fields" onSubmit={find}>
            <Who wishes={wishes} who={from} />
            {problem && <p role="alert">{problem}</p>}
            <div className="actions">
              <button className="button">Find this</button>
              <button
                type="button"
                className="button plain"
                onClick={() => (index + 1 < note.moments.length ? setIndex(index + 1) : onNone())}
              >
                Not that one
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

export function VoiceNote({ wishes, start }: { wishes: Wish[]; start?: string }) {
  const [note, setNote] = useState<Listened>();
  const [from, setFrom] = useState<string>();
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');

  async function listen(file?: File, who?: string) {
    if (!file || listening) return;
    setFrom(who);
    setProblem('');
    setListening(true);
    try {
      const [heard, sound] = await Promise.all([api.addVoiceNote(file), decode(file)]);
      const lifts = sound && heard.words.length ? wordLift(sound.samples, sound.rate, heard.words) : undefined;
      if (heard.moments.length) setNote({ ...heard, lifts, sound });
      else setProblem("They didn't mention anything to find in that one. Try another voice note.");
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setListening(false);
    }
  }

  async function open(file: string) {
    const known = voiceNotes.find((each) => each.file === file);
    if (!known) return;
    const audio = await (await fetch(`/voice-notes/${file}.wav`)).blob();
    await listen(new File([audio], `${file}.wav`, { type: 'audio/wav' }), known.who);
  }

  useEffect(() => {
    if (start) void open(start);
  }, []);

  useEffect(() => {
    const stop = (event: DragEvent) => event.preventDefault();
    const drop = (event: DragEvent) => {
      event.preventDefault();
      void listen(event.dataTransfer?.files[0]);
    };
    addEventListener('dragover', stop);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragover', stop);
      removeEventListener('drop', drop);
    };
  });

  if (note)
    return (
      <Found
        note={note}
        wishes={wishes}
        who={from}
        onNone={() => {
          setNote(undefined);
          setProblem('That was everything we heard. Try another voice note.');
        }}
      />
    );

  if (listening)
    return (
      <main className="split">
        <Stage who={from ?? 'Someone'} mood="talking" caption={from ? `${from}'s voice note` : 'Your voice note'} />
        <div className="lead">
          <h1>Listening to how they said it.</h1>
          <Working>Finding the moment that mattered</Working>
          <p className="soft">We listen for the small thing they really care about, not just the words.</p>
        </div>
      </main>
    );

  return (
    <main className="split">
      <Family
        members={voiceNotes.map(({ file, who }) => ({ id: file, who, label: `Hear ${who}'s voice note` }))}
        onPick={(file) => void open(file)}
      />
      <div className="lead">
        <h1>Which voice note?</h1>
        <p className="soft">Pick one from someone you love. We'll listen for the small thing they really cared about.</p>
        {problem && <p role="alert">{problem}</p>}
        <ul className="notes" aria-label="Recent voice notes">
          {voiceNotes.map(({ file, who, length }) => (
            <li key={file}>
              <button className="note" onClick={() => open(file)}>
                <Avatar who={who} />
                <strong>{who}</strong>
                <span className="soft">{length} voice note</span>
                <Icon name="play" />
              </button>
            </li>
          ))}
        </ul>
        <label className="drop">
          <input type="file" accept="audio/*,.opus,.ogg,.m4a" onChange={(event) => listen(event.target.files?.[0])} />
          <Icon name="wave" />
          <strong>Choose your own voice note</strong>
          <span className="soft">or drop it here</span>
        </label>
      </div>
    </main>
  );
}
