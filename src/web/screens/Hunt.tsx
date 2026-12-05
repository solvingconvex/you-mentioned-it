import { useEffect, useRef, useState } from 'react';
import type { Wish } from '../../shared/types.ts';
import { api, useHunt } from '../api.ts';
import { Answer } from '../components/Answer.tsx';
import { Forget } from '../components/Forget.tsx';
import { cheer, chipsOf, Stage } from '../components/Person.tsx';
import { Proof } from '../components/Proof.tsx';
import { Said, useVoice } from '../components/Said.tsx';
import { Trail, workingOn } from '../components/Trail.tsx';
import { moodOf } from '../people/mood.ts';

export function Hunt({ wish: saved, onChange }: { wish: Wish; onChange: () => void }) {
  const [round, setRound] = useState(0);
  const [refused, setRefused] = useState('');
  const { trail, wish: found, error } = useHunt(saved.id, round);
  const wish = found ?? saved;
  const looking = !found && !error;
  const voice = useVoice(wish);
  const wasLooking = useRef(looking);

  useEffect(() => {
    if (wasLooking.current && found?.answer?.possible_today) cheer();
    wasLooking.current = looking;
  }, [looking, found]);

  async function lookAgain() {
    setRefused('');
    try {
      await api.huntAgain(saved.id);
      setRound(round + 1);
      onChange();
    } catch (problem) {
      setRefused((problem as Error).message);
    }
  }

  return (
    <main className="split">
      <Stage
        who={wish.who}
        mood={voice.playing ? 'talking' : looking ? 'searching' : moodOf(wish)}
        level={voice.playing ? voice.level : undefined}
        onClick={wish.clip ? () => voice.tap() : undefined}
        label={`Hear ${wish.who} say it`}
        caption={looking ? (trail.at(-1)?.text ?? 'Starting the search') : wish.clip ? `Tap ${wish.who} to hear it` : wish.who}
        chips={looking ? chipsOf(trail) : undefined}
      />
      <div className="lead">
        <Said wish={wish} voice={voice} />
        <Answer wish={looking ? { ...saved, status: 'hunting', answer: undefined } : wish} working={workingOn(trail)} inHunt />
        {error && <p role="alert">{error}</p>}
        {looking && (
          <section>
            <h2>What we've tried so far</h2>
            <Trail steps={trail} />
          </section>
        )}
        {found?.answer && found.answer.proof.length > 0 && (
          <section>
            <h2>How we know</h2>
            <Proof claims={found.answer.proof} />
          </section>
        )}
        {found?.ruledOut && found.ruledOut.length > 0 && (
          <section>
            <h2>What we ruled out</h2>
            <ul className="ruled-out">
              {found.ruledOut.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </section>
        )}
        {!looking && trail.length > 0 && (
          <details>
            <summary>Every step we took</summary>
            <Trail steps={trail} />
          </details>
        )}
        {refused && <p role="alert">{refused}</p>}
        <div className="actions">
          {!looking && wish.status !== 'given' && (
            <button className="button plain" onClick={lookAgain}>
              Look again now
            </button>
          )}
          <Forget
            label="Forget this"
            warning="This deletes what they said and everything we found."
            onForget={() => api.forget(saved.id).then(() => void (location.hash = ''))}
          />
        </div>
      </div>
    </main>
  );
}
