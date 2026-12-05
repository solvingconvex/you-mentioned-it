import type { Wish } from '../../shared/types.ts';
import type { Mood } from '../components/Person.tsx';

const moods: Record<Wish['status'], Mood> = { hunting: 'searching', today: 'happy', waiting: 'idle', given: 'loved' };

export const moodOf = (wish: Wish, speaking = false): Mood => (speaking ? 'talking' : moods[wish.status]);
