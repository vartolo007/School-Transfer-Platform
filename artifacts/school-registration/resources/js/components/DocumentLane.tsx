import { School } from 'lucide-react';
import type { Application } from '../lib/types';
import Card from './Card';

/** Where a transfer's paperwork is, derived only from the real status. */
export default function DocumentLane({ application: a }: { application: Application }) {
  if (!a.from_school || !['no_objection', 'file_sent', 'accepted'].includes(a.status)) return null;
  // Start side is the current school, end side is the new one.
  const [position, label] = a.status === 'no_objection'
    ? ['4px', 'لا مانع']
    : a.status === 'file_sent' ? ['calc(50% - 48px)', 'ملف الطالب'] : ['calc(100% - 100px)', 'وصل الملف'];

  return (
    <Card title="أين الوثائق الآن؟">
      <div className="lane">
        <div className="lane-road" />
        <div className="lane-node lane-from"><School aria-hidden="true" /><span>مدرسة {a.from_school.name}</span></div>
        <div className="lane-node lane-to"><School aria-hidden="true" /><span>مدرسة {a.to_school.name}</span></div>
        <div className="lane-paper" style={{ insetInlineStart: position }}>{label}</div>
      </div>
    </Card>
  );
}
