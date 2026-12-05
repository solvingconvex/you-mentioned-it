import { useState } from 'react';

type Props = { label: string; warning: string; onForget: () => Promise<void> };

export function Forget({ label, warning, onForget }: Props) {
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState('');
  if (!sure)
    return (
      <button className="text-link" onClick={() => setSure(true)}>
        {label}
      </button>
    );
  return (
    <div className="fields">
      <p>{warning} It can't be undone.</p>
      {problem && <p role="alert">{problem}</p>}
      <div className="actions">
        <button className="button plain" onClick={() => onForget().catch((error: Error) => setProblem(error.message))}>
          Delete
        </button>
        <button className="text-link" onClick={() => setSure(false)}>
          Keep
        </button>
      </div>
    </div>
  );
}
