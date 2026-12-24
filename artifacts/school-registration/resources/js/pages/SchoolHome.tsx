import { useState } from 'react';
import { Link } from 'react-router';
import Card from '../components/Card';
import ErrorMessage from '../components/ErrorMessage';
import PageLayout from '../components/PageLayout';
import StatusBadge from '../components/StatusBadge';
import Table from '../components/Table';
import { gradeName, typeName } from '../lib/format';
import type { Application, User } from '../lib/types';
import { POLL, useData } from '../lib/useData';

export default function SchoolHome() {
  const me = useData<User>('/me', POLL);
  const applications = useData<Application[]>('/applications', POLL);
  const [type, setType] = useState<'all' | Application['type']>('all');
  const rows = (applications.data ?? []).filter((a) => type === 'all' || a.type === type);

  return (
    <PageLayout title={me.data?.school ? `مدرسة ${me.data.school.name}` : 'المدرسة'} wide>
      <ErrorMessage error={me.error ?? applications.error} />
      <div className="split">
      <div>
      <Card
        title="الطلبات"
        actions={
          <label className="inline">نوع الطلب
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="all">الكل</option>
              <option value="registration">{typeName.registration}</option>
              <option value="transfer">{typeName.transfer}</option>
            </select>
          </label>
        }
      >
        {applications.data ? (
          <Table
            columns={['الطالب', 'النوع', 'الصف', 'من', 'إلى', 'الحالة', '']}
            empty="لا توجد طلبات"
            rows={rows.map((a) => ({
              key: a.id,
              cells: [
                a.student.full_name, typeName[a.type], gradeName(a.grade), a.from_school?.name ?? '—', a.to_school.name,
                <StatusBadge status={a.status} />,
                <Link to={`/school/applications/${a.id}`}>عرض التفاصيل</Link>,
              ],
            }))}
          />
        ) : <p className="muted">جارٍ التحميل...</p>}
      </Card>
      </div>
      <div>
      <Card title="المقاعد">
        {me.data ? (
          <Table
            columns={['الصف', 'السعة', 'المقيدون', 'المحجوزة', 'الشواغر']}
            rows={(me.data.seats ?? []).map((s) => ({ key: s.grade, cells: [gradeName(s.grade), s.capacity, s.enrolled, s.reserved, s.free] }))}
          />
        ) : <p className="muted">جارٍ التحميل...</p>}
      </Card>
      </div>
      </div>
    </PageLayout>
  );
}
