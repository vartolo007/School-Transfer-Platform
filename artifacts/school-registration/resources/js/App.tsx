import { useEffect, useState } from 'react';

function App() {
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void fetch('/api/health', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Database health request failed.');
        }

        const health = (await response.json()) as {
          ok?: boolean;
          database?: string;
        };

        if (health.ok !== true || health.database !== 'pgsql') {
          throw new Error('Database health response was unexpected.');
        }

        setStatus('قاعدة البيانات متصلة');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus('تعذر الاتصال بقاعدة البيانات');
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="status-page" dir="rtl" lang="ar">
      <p className="status-message" role="status" aria-live="polite">
        {status}
      </p>
    </main>
  );
}

export default App;
