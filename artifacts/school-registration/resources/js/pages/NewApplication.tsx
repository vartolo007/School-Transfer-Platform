import { CheckCircle2, CircleSlash } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import Button from '../components/Button';
import Card from '../components/Card';
import ErrorMessage from '../components/ErrorMessage';
import PageLayout from '../components/PageLayout';
import SchoolMap from '../components/SchoolMap';
import { Badge } from '../components/StatusBadge';
import { api, ApiError } from '../lib/api';
import { distanceKm, fileProblem, gradeName, GRADES } from '../lib/format';
import type { ApplicationDetails, School, Student, Suggestions } from '../lib/types';
import { useData } from '../lib/useData';

const AREAS = [{ name: 'المزة', lat: 33.5, lng: 36.25 }];

export default function NewApplication() {
  const [params] = useSearchParams();
  const students = useData<Student[]>('/students');
  const student = students.data?.find((s) => s.id === Number(params.get('student')));

  if (students.data && !student) return <Navigate to="/guardian" replace />;

  return (
    <PageLayout title={student?.enrollment ? 'طلب نقل' : 'تسجيل في مدرسة'} back="/guardian">
      <ErrorMessage error={students.error} />
      {student ? <NewForm key={student.id} student={student} /> : <p className="muted">جارٍ التحميل...</p>}
    </PageLayout>
  );
}

function NewForm({ student }: { student: Student }) {
  const navigate = useNavigate();
  const transfer = student.enrollment !== null;
  const [grade, setGrade] = useState(student.enrollment?.grade ?? 1);
  const [area, setArea] = useState(AREAS[0]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<ApiError | string>();
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestions>();
  const schools = useData<School[]>(`/schools?grade=${grade}`);

  useEffect(() => {
    let stale = false;
    setSuggestions(undefined);
    setChosen(null);
    api<Suggestions>('/schools/suggestions', { method: 'POST', body: { grade, lat: area.lat, lng: area.lng, student_id: student.id } })
      .then((result) => { if (!stale) setSuggestions(result); })
      .catch((e: ApiError) => { if (!stale) setError(e); });
    return () => { stale = true; };
  }, [grade, area, student.id]);

  const sorted = (schools.data ?? [])
    .map((s) => ({ ...s, distance: Math.round(distanceKm(area.lat, area.lng, s.lat, s.lng) * 10) / 10 }))
    .sort((a, b) => a.distance - b.distance || b.available_seats - a.available_seats);
  const suggested = sorted.find((s) => s.id === suggestions?.suggestion?.school_id);
  const selected = sorted.find((s) => s.id === chosen && s.available_seats > 0 && s.id !== student.enrollment?.school_id);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return setError('اختر مدرسة من القائمة');
    if (!transfer && files.length === 0) return setError('أرفق وثيقة واحدة على الأقل');
    const problem = fileProblem(files);
    if (problem) return setError(problem);

    const body = new FormData();
    body.append('type', transfer ? 'transfer' : 'registration');
    body.append('student_id', String(student.id));
    body.append('to_school_id', String(selected.id));
    body.append('grade', String(grade));
    files.forEach((file) => body.append('documents[]', file));

    setBusy(true);
    setError(undefined);
    try {
      const created = await api<ApplicationDetails>('/applications', { method: 'POST', body });
      navigate(`/guardian/applications/${created.id}`, { replace: true });
    } catch (e) {
      setError(e as ApiError);
      setBusy(false);
      void schools.reload();
    }
  };

  return (
    <form onSubmit={submit} className="form">
      <Card title={student.full_name}>
        <label>الصف
          <select value={grade} disabled={transfer} onChange={(e) => setGrade(Number(e.target.value))}>
            {GRADES.map((_, i) => <option key={i} value={i + 1}>{gradeName(i + 1)}</option>)}
          </select>
        </label>
        {transfer && <p className="muted">النقل يكون إلى صف الطالب الحالي.</p>}
        <label>منطقة السكن
          <select value={area.name} onChange={(e) => setArea(AREAS.find((a) => a.name === e.target.value) ?? area)}>
            {AREAS.map((a) => <option key={a.name}>{a.name}</option>)}
            {!AREAS.includes(area) && <option>{area.name}</option>}
          </select>
        </label>
      </Card>

      {suggested && suggestions?.suggestion && (
        <Card title={`المدرسة المقترحة: ${suggested.name}`} className="card-highlight">
          <p>{suggestions.suggestion.reason}</p>
          <Button variant="secondary" onClick={() => setChosen(suggested.id)}>
            {chosen === suggested.id ? 'تم اختيارها' : 'اختيار المدرسة المقترحة'}
          </Button>
        </Card>
      )}
      {suggestions?.message && <Card><p>{suggestions.message}</p></Card>}

      <SchoolMap home={area} schools={schools.data ?? []} selectedId={chosen} onPick={(p) => setArea({ name: 'موقع على الخريطة', ...p })} />
      <p className="muted">اضغط على الخريطة لتحديد موقع السكن.</p>

      <Card title="المدارس حسب القرب">
        <ErrorMessage error={schools.error} />
        {!schools.data && !schools.error && <p className="muted">جارٍ التحميل...</p>}
        <ul className="school-list">
          {sorted.map((school) => {
            const full = school.available_seats === 0;
            const current = school.id === student.enrollment?.school_id;
            return (
              <li key={school.id}>
                <label className={`school-option ${full || current ? 'is-disabled' : ''}`}>
                  <input type="radio" name="school" checked={chosen === school.id} disabled={full || current} onChange={() => setChosen(school.id)} />
                  <span>
                    <strong>{school.name}</strong>
                    <small className="muted">{school.distance.toFixed(1)} كم تقريباً · الشواغر: {school.available_seats}</small>
                  </span>
                  {current ? <Badge tone="neutral" icon={CircleSlash}>مدرستك الحالية</Badge>
                    : full ? <Badge tone="danger" icon={CircleSlash}>ممتلئة</Badge>
                      : <Badge tone="success" icon={CheckCircle2}>متاحة</Badge>}
                </label>
              </li>
            );
          })}
        </ul>
      </Card>

      {!transfer && (
        <Card title="الوثائق">
          <label>أرفق الوثائق (JPG أو PNG أو PDF، حتى 5 ميغابايت للملف)
            <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
          </label>
        </Card>
      )}

      <ErrorMessage error={error} />
      <Button type="submit" disabled={busy || !selected}>{busy ? 'جارٍ الإرسال...' : 'إرسال الطلب'}</Button>
    </form>
  );
}
