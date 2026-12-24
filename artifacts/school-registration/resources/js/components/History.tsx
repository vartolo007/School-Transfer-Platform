import { formatDateTime } from '../lib/format';
import type { ApplicationDetails } from '../lib/types';
import Card from './Card';
import StatusBadge from './StatusBadge';

export default function History({ items }: { items: ApplicationDetails['history'] }) {
  return (
    <Card title="سجل الطلب">
      <ol className="timeline">
        {items.map((h, i) => (
          <li key={i}>
            <StatusBadge status={h.to_status} />
            <p>{h.note}</p>
            <small className="muted">{formatDateTime(h.created_at)}{h.user ? ` · ${h.user}` : ''}</small>
          </li>
        ))}
      </ol>
    </Card>
  );
}
