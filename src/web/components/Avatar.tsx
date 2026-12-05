import type { CSSProperties } from 'react';
import { lookOf } from '../people/look.ts';

export const Avatar = ({ who }: { who: string }) => (
  <span className="avatar" style={{ '--c': lookOf(who).shirt } as CSSProperties} aria-hidden="true">
    {who.charAt(0).toUpperCase()}
  </span>
);
