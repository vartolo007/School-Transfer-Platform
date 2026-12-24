import { useParams } from 'react-router';
import { ApplicationSummary } from '../components/ApplicationInfo';
import ErrorMessage from '../components/ErrorMessage';
import History from '../components/History';
import PageLayout from '../components/PageLayout';
import type { ApplicationDetails } from '../lib/types';
import { POLL, useData } from '../lib/useData';

export default function GuardianApplication() {
  const { id } = useParams();
  const { data, error } = useData<ApplicationDetails>(`/applications/${Number(id)}`, POLL);

  return (
    <PageLayout title="متابعة الطلب" back="/guardian">
      <ErrorMessage error={error} />
      {!data && !error && <p className="muted">جارٍ التحميل...</p>}
      {data && (
        <>
          <ApplicationSummary application={data} />
          <History items={data.history} />
        </>
      )}
    </PageLayout>
  );
}
