import { useState } from 'react';
import type { Wish, Word } from '../../shared/types.ts';
import { api } from '../api.ts';
import { usePlayer, type Player } from '../audio/player.ts';
import { formatDay } from '../format.ts';
import { PlayButton } from './PlayButton.tsx';
import { RisingWords, wordsOf } from './RisingWords.tsx';

export function useWords(player: Player, words: Word[], start = 0, end = Infinity) {
  const [saying, setSaying] = useState<number>();
  const timed = words.length > 1 && words.some(({ at }) => at);
  const say = (index: number) => {
    const from = start + (words[index].at ?? 0);
    const next = words[index + 1]?.at;
    setSaying(index);
    void player.play(Math.max(start, from - 0.04), next === undefined ? end : start + next + 0.06);
  };
  return {
    say: timed ? say : undefined,
    saying: player.playing && !player.whole ? saying : undefined,
    tap: (index?: number) => (index !== undefined && timed ? say(index) : player.toggle()),
    time: () => (player.time === undefined ? undefined : player.time - start),
  };
}

export function useVoice(wish?: Wish) {
  const clip = wish?.clip;
  const player = usePlayer(clip && api.audio(clip.file), clip?.start, clip?.end);
  return { ...player, ...useWords(player, wish ? wordsOf(wish) : [], clip?.start, clip?.end) };
}

export type Voice = ReturnType<typeof useVoice>;

export function Said({ wish, voice }: { wish: Wish; voice: Voice }) {
  const { who, createdAt, clip } = wish;
  return (
    <>
      <div className="said">
        <p>
          {who} said, {formatDay(createdAt)}
        </p>
        {clip && (
          <PlayButton playing={voice.whole} onClick={voice.whole ? voice.toggle : () => void voice.play()}>
            Hear it
          </PlayButton>
        )}
      </div>
      <h1 key={wish.id}>
        <RisingWords
          words={wordsOf(wish)}
          speaking={voice.whole}
          now={voice.whole && voice.say ? voice.time() : undefined}
          saying={voice.saying}
          onWord={clip && voice.say}
        />
      </h1>
    </>
  );
}
