import type { Wish } from '../../shared/types.ts';
import { checkedToday, formatTime, safeLink } from '../format.ts';
import { OpenFor } from './OpenFor.tsx';
import { Working } from './Working.tsx';

const linkLabels = { go: 'Take me there', send: 'Open it', book: 'Book it', make: 'See how' };

function heading({ status, answer }: Wish) {
  if (status === 'hunting') return 'Looking for it now.';
  if (!answer) return 'The search stopped early.';
  if (!answer.possible_today) return 'Not today.';
  return answer.callFirst ? 'Today, if you call first.' : 'Today you can.';
}

type Props = { wish: Wish; inHunt?: boolean; working?: string };

export function Answer({ wish, inHunt, working = 'Searching the web' }: Props) {
  const { id, answer, status, hunt } = wish;
  const where = answer?.where;
  const link =
    answer?.kind === 'go'
      ? where && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where.maps_query)}`
      : safeLink(answer?.claims[0]?.url);

  return (
    <section className="answer" aria-label="The answer">
      <h2>{heading(wish)}</h2>
      {answer && <p className="headline">{answer.headline}</p>}
      {answer?.callFirst && <p>We couldn't confirm it's open today.</p>}
      {answer?.if_not_today && !answer.possible_today && <p>{answer.if_not_today}</p>}
      {status === 'hunting' && (
        <>
          <Working>{working}</Working>
          <p>This can take a few minutes. You can close the app, and we'll keep looking.</p>
        </>
      )}
      {status === 'waiting' && hunt?.triggerId && <p className="soft">We'll look again at 6 in the morning.</p>}

      {answer?.possible_today && answer.closes_at && !answer.callFirst && status === 'today' && checkedToday(hunt?.lookedAt) && <OpenFor closes={answer.closes_at} />}

      {answer?.possible_today && (
        <div className="facts">
          {where && (
            <p>
              <strong>{where.name}</strong>
              <span className="soft">{where.address}</span>
            </p>
          )}
          <p>
            {answer.closes_at && !answer.callFirst && <strong>Open until {formatTime(answer.closes_at)}</strong>}
            {answer.price && <span>{answer.price}</span>}
          </p>
        </div>
      )}

      <div className="actions">
        {answer?.possible_today && answer.callFirst && where?.phone && (
          <a className="button" href={`tel:${where.phone.replace(/[^+\d]/g, '')}`}>
            Call first
          </a>
        )}
        {answer?.possible_today && link && (
          <a className={answer.callFirst && where?.phone ? 'button plain' : 'button'} href={link} target="_blank" rel="noopener noreferrer">
            {linkLabels[answer.kind]}
          </a>
        )}
        {answer?.possible_today && (
          <a className="button plain" href={`#reaction/${id}`}>
            I brought it
          </a>
        )}
        {!inHunt && (
          <a className="text-link" href={`#hunt/${id}`}>
            {status === 'hunting' ? 'Watch the search' : answer?.proof.length ? 'How we know' : 'See what we tried'}
          </a>
        )}
      </div>
    </section>
  );
}
