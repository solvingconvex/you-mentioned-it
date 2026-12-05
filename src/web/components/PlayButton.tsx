import { Icon } from './Icon.tsx';

type Props = { playing: boolean; onClick: () => void; children: string };

export const PlayButton = ({ playing, onClick, children }: Props) => (
  <button type="button" className={playing ? 'play playing' : 'play'} onClick={onClick}>
    <span className="disc">
      <Icon name={playing ? 'pause' : 'play'} />
    </span>
    {playing ? 'Stop' : children}
  </button>
);
