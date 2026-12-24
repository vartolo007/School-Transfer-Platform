import { formatDate, gradeName, typeName } from '../lib/format';
import type { ApplicationDetails } from '../lib/types';
import Card from './Card';
import StatusBadge from './StatusBadge';

export function ApplicationSummary({ application: a }: { application: ApplicationDetails }) {
  return (
    <Card title={a.student.full_name} actions={<StatusBadge status={a.status} />}>
      <dl className="facts">
        <dt>نوع الطلب</dt><dd>{typeName[a.type]}</dd>
        <dt>الصف</dt><dd>{gradeName(a.grade)}</dd>
        <dt>المدرسة المطلوبة</dt><dd>{a.to_school.name}</dd>
        {a.from_school && <><dt>المدرسة الحالية</dt><dd>{a.from_school.name}</dd></>}
        {a.reason && <><dt>السبب</dt><dd>{a.reason}</dd></>}
        {a.hold_expires_at && a.status === 'no_objection' && <><dt>المقعد محجوز حتى</dt><dd>{formatDate(a.hold_expires_at)}</dd></>}
        {a.status === 'conditional' && a.due_at && <><dt>موعد إكمال النواقص</dt><dd>{formatDate(a.due_at)}</dd></>}
      </dl>
      {a.status === 'conditional' && a.missing_documents && (
        <>
          <h3>الوثائق الناقصة</h3>
          <ul>{a.missing_documents.map((d, i) => <li key={i}>{d}</li>)}</ul>
        </>
      )}
    </Card>
  );
}
