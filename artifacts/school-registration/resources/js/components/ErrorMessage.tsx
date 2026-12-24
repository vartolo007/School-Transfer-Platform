import { CircleAlert } from 'lucide-react';
import type { ApiError } from '../lib/api';

export default function ErrorMessage({ error }: { error?: ApiError | string | null }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'string' ? [] : error.details;
  return (
    <div className="alert" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <div>
        <strong>{message}</strong>
        {details.length > 0 && <ul>{details.map((d, i) => <li key={i}>{d}</li>)}</ul>}
      </div>
    </div>
  );
}
