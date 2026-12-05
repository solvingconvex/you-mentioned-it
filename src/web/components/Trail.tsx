import type { Progress } from '../../shared/types.ts';
import { Icon } from './Icon.tsx';

const labels: Partial<Record<Progress['type'], string>> = {
  search: 'Searched',
  read: 'Read',
};

export const workingOn = (trail: Progress[]) =>
  trail.at(-1)?.type === 'check' ? "Making sure it's right" : 'Searching the web';

export const Trail = ({ steps }: { steps: Progress[] }) => (
  <ol className="trail">
    {steps.map(({ type, text }, i) => (
      <li key={i} className={type}>
        <Icon name={type} />
        <p>
          <strong>{labels[type]}</strong> {text}
        </p>
      </li>
    ))}
  </ol>
);
