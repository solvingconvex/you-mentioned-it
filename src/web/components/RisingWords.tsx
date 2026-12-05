import type { CSSProperties } from 'react';
import type { Wish, Word } from '../../shared/types.ts';
import { liftPhrase } from '../audio/word-lift.ts';

const joinsUp = /[぀-ヿ㐀-鿿]$/;

export const wordsOf = ({ words, theirWords, thing }: Wish) => words ?? liftPhrase(theirWords, thing);

type Props = { words: Word[]; speaking?: boolean; saying?: number; now?: number; onWord?: (index: number) => void };

const stateAt = (now: number, at = 0, next = Infinity) => (now >= next ? ' spoken' : now >= at ? ' current' : ' ahead');

export function RisingWords({ words, speaking, saying, now, onWord }: Props) {
  const live = now !== undefined;
  return (
    <span className={live ? 'rising live' : speaking ? 'rising speaking' : 'rising'} key={String(speaking && !live)}>
      {words.map(({ text, lift, at = 0 }, i) => {
        const word = (
          <span
            className={`word${lift > 0.77 ? ' lifted' : ''}${saying === i ? ' saying' : ''}${now !== undefined ? stateAt(now, at, words[i + 1]?.at) : ''}`}
            style={{ '--lift': lift, '--at': `${at}s`, fontWeight: Math.round(420 + lift * 380) } as CSSProperties}
          >
            {text}
          </span>
        );
        return (
          <span key={i}>
            {onWord ? (
              <button type="button" className="say" onClick={() => onWord(i)}>
                {word}
              </button>
            ) : (
              word
            )}
            {joinsUp.test(text) ? '' : ' '}
          </span>
        );
      })}
    </span>
  );
}
