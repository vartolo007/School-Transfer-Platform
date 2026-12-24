import { Link } from 'react-router';
import { ButtonLink } from '../components/Button';
import Card from '../components/Card';
import ErrorMessage from '../components/ErrorMessage';
import PageLayout from '../components/PageLayout';
import StatusBadge from '../components/StatusBadge';
import { gradeName, typeName } from '../lib/format';
import type { Application, Student } from '../lib/types';
import { POLL, useData } from '../lib/useData';

const OPEN = ['submitted', 'no_objection', 'file_sent'];

export default function GuardianHome() {
  const students = useData<Student[]>('/students', POLL);
  const applications = useData<Application[]>('/applications', POLL);
  const loading = !students.data || !applications.data;

  return (
    <PageLayout title="أبنائي وطلباتي">
      <ErrorMessage error={students.error ?? applications.error} />
      {loading && !students.error && <p className="muted">جارٍ التحميل...</p>}
      {!loading && <div className="grid-cards">{students.data!.map((student) => {
        const own = applications.data!.filter((a) => a.student.id === student.id);
        const open = own.some((a) => OPEN.includes(a.status));
        return (
          <Card key={student.id} title={student.full_name} className="folder">
            <p>
              {student.enrollment
                ? `المدرسة الحالية: ${student.enrollment.school_name}، ${gradeName(student.enrollment.grade)}`
                : 'غير مقيد في مدرسة'}
            </p>
            {own.length > 0 && (
              <ul className="rows">
                {own.map((a) => (
                  <li key={a.id}>
                    <Link to={`/guardian/applications/${a.id}`}>{typeName[a.type]} إلى {a.to_school.name}</Link>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
            {open
              ? <p className="muted">يوجد طلب مفتوح لهذا الطالب.</p>
              : <ButtonLink to={`/guardian/new?student=${student.id}`}>{student.enrollment ? 'طلب نقل' : 'تسجيل في مدرسة'}</ButtonLink>}
          </Card>
        );
      })}</div>}
    </PageLayout>
  );
}
