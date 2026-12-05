import type { Proof as Claim } from '../../shared/types.ts';
import { safeLink, site } from '../format.ts';

export const Proof = ({ claims }: { claims: Claim[] }) => (
  <ul className="proof">
    {claims.map(({ id, claim, sentence, url, confirmed }) => (
      <li key={id} className={confirmed ? 'confirmed' : 'doubtful'}>
        <h3>{claim}</h3>
        {confirmed ? <blockquote>{sentence}</blockquote> : <p>We couldn't confirm this.</p>}
        <a href={safeLink(url)} target="_blank" rel="noopener noreferrer">
          {confirmed ? `Read it on ${site(url)}` : `We checked ${site(url)}`}
        </a>
      </li>
    ))}
  </ul>
);
