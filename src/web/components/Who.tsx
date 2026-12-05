import type { Wish } from '../../shared/types.ts';

export const Who = ({ wishes, who }: { wishes: Wish[]; who?: string }) => (
  <label>
    Who said it?
    <input name="who" list="people" placeholder="Mum" defaultValue={who} autoComplete="off" maxLength={40} required />
    <datalist id="people">
      {[...new Set(wishes.map(({ who }) => who))].map((who) => (
        <option key={who} value={who} />
      ))}
    </datalist>
  </label>
);
