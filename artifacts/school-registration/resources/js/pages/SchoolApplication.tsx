import { FileText } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { ApplicationSummary } from '../components/ApplicationInfo';
import Button from '../components/Button';
import Card from '../components/Card';
import DocumentLane from '../components/DocumentLane';
import ErrorMessage from '../components/ErrorMessage';
import History from '../components/History';
import PageLayout from '../components/PageLayout';
import { api, ApiError, openDocument } from '../lib/api';
import { useAuth } from '../lib/auth';
import { documentName, fileProblem, formatDate } from '../lib/format';
import type { ApplicationDetails } from '../lib/types';
import { POLL, useData } from '../lib/useData';

export default function SchoolApplication() {
  const { id } = useParams();
  const { data, error, reload } = useData<ApplicationDetails>(`/applications/${Number(id)}`, POLL);
  const [documentError, setDocumentError] = useState<ApiError>();

  return (
    <PageLayout title="تفاصيل الطلب" back="/school" wide>
      <ErrorMessage error={error} />
      {!data && !error && <p className="muted">جارٍ التحميل...</p>}
      {data && (
        <div className="split">
          <div>
          <ApplicationSummary application={data} />
          <DocumentLane application={data} />
          <Card title="بيانات الطالب">
            <dl className="facts">
              <dt>تاريخ الميلاد</dt><dd>{formatDate(data.student.birth_date)}</dd>
              <dt>الجنس</dt><dd>{data.student.gender}</dd>
            </dl>
          </Card>
          <Card title="الوثائق">
            <ErrorMessage error={documentError} />
            {data.documents.length === 0 && <p className="muted">لا توجد وثائق</p>}
            <ul className="rows">
              {data.documents.map((d, i) => (
                <li key={d.id}>
                  <span><FileText size={16} aria-hidden="true" /> {documentName(d.type)} {i + 1}</span>
                  <Button variant="secondary" onClick={() => { setDocumentError(undefined); openDocument(d.url).catch(setDocumentError); }}>فتح</Button>
                </li>
              ))}
            </ul>
          </Card>
          </div>
          <div>
          <Actions key={data.id} application={data} onDone={reload} />
          <History items={data.history} />
          </div>
        </div>
      )}
    </PageLayout>
  );
}

function Actions({ application: a, onDone }: { application: ApplicationDetails; onDone: () => Promise<void> }) {
  const { user } = useAuth();
  const [missing, setMissing] = useState('');
  const [due, setDue] = useState('');
  const [reason, setReason] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<ApiError | string>();
  const [busy, setBusy] = useState(false);

  const receiving = user?.school_id === a.to_school.id;
  const current = user?.school_id === a.from_school?.id;
  const registration = a.type === 'registration';
  const can = {
    accept: receiving && registration && (a.status === 'submitted' || a.status === 'conditional'),
    conditional: receiving && registration && a.status === 'submitted',
    reject: receiving && a.status === 'submitted',
    noObjection: receiving && !registration && a.status === 'submitted',
    sendFile: current && !registration && a.status === 'no_objection',
    receive: receiving && !registration && a.status === 'file_sent',
  };
  if (!Object.values(can).some(Boolean)) return null;

  const run = async (action: string, body?: unknown) => {
    setBusy(true);
    setError(undefined);
    try {
      await api(`/applications/${a.id}/${action}`, { method: 'POST', body });
    } catch (e) {
      setError(e as ApiError);
    }
    await onDone();
    setBusy(false);
  };

  const conditional = () => {
    const list = missing.split('\n').map((line) => line.trim()).filter(Boolean);
    if (list.length === 0 || !due) return setError('أدخل الوثائق الناقصة والموعد النهائي');
    void run('accept-conditionally', { missing_documents: list, due_at: due });
  };
  const reject = () => {
    if (!reason.trim()) return setError('سبب الرفض مطلوب');
    void run('reject', { reason: reason.trim() });
  };
  const sendFile = () => {
    if (files.length === 0) return setError('أرفق ملف النقل');
    const problem = fileProblem(files);
    if (problem) return setError(problem);
    const body = new FormData();
    files.forEach((file) => body.append('documents[]', file));
    void run('send-file', body);
  };

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  return (
    <Card title="القرار">
      <ErrorMessage error={error} />
      <div className="form">
        {can.accept && <Button disabled={busy} onClick={() => void run('accept')}>قبول</Button>}
        {can.noObjection && <Button disabled={busy} onClick={() => void run('no-objection')}>إصدار لا مانع</Button>}
        {can.receive && <Button disabled={busy} onClick={() => void run('accept')}>تأكيد استلام الملف</Button>}
        {can.sendFile && (
          <fieldset>
            <legend>إرسال ملف النقل</legend>
            <label>وثيقة النقل وملف الطالب
              <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            </label>
            <Button disabled={busy} onClick={sendFile}>إرسال الملف</Button>
          </fieldset>
        )}
        {can.conditional && (
          <fieldset>
            <legend>قبول شرطي</legend>
            <label>الوثائق الناقصة (واحدة في كل سطر)
              <textarea rows={3} value={missing} onChange={(e) => setMissing(e.target.value)} />
            </label>
            <label>الموعد النهائي
              <input type="date" min={tomorrow} value={due} onChange={(e) => setDue(e.target.value)} />
            </label>
            <Button variant="secondary" disabled={busy} onClick={conditional}>قبول شرطي</Button>
          </fieldset>
        )}
        {can.reject && (
          <fieldset>
            <legend>رفض الطلب</legend>
            <label>سبب الرفض
              <textarea rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <Button variant="danger" disabled={busy} onClick={reject}>رفض</Button>
          </fieldset>
        )}
      </div>
    </Card>
  );
}
