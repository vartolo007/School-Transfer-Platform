import { useParams } from 'react-router';
import { ApplicationSummary } from '../components/ApplicationInfo';
import DocumentLane from '../components/DocumentLane';
import ErrorMessage from '../components/ErrorMessage';
import History from '../components/History';
import PageLayout from '../components/PageLayout';
import type { ApplicationDetails } from '../lib/types';
import { POLL, useData } from '../lib/useData';

export default function GuardianApplication() {
  const { id } = useParams();
  const { data, error } = useData<ApplicationDetails>(`/applications/${Number(id)}`, POLL);

  return (
    <PageLayout title="متابعة الطلب" back="/guardian" wide>
      <ErrorMessage error={error} />
      {!data && !error && <p className="muted">جارٍ التحميل...</p>}
      {data && (
        <div className="split">
          <div>
            <ApplicationSummary application={data} />
            <DocumentLane application={data} />
          </div>
          <div><History items={data.history} /></div>
        </div>
      )}
    </PageLayout>
  );
}
