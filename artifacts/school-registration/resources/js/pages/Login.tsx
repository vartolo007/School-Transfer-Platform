import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import Button from '../components/Button';
import Card from '../components/Card';
import ErrorMessage from '../components/ErrorMessage';
import PageLayout from '../components/PageLayout';
import { ApiError } from '../lib/api';
import { homeFor, useAuth } from '../lib/auth';
import { useData } from '../lib/useData';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const health = useData<{ ok: boolean }>('/health');

  if (user) return <Navigate to={homeFor(user)} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      navigate(homeFor(await login(email, password)), { replace: true });
    } catch (e) {
      setError(e as ApiError);
      setBusy(false);
    }
  };

  return (
    <PageLayout title="تسجيل الدخول">
      <Card>
        <form onSubmit={submit} className="form" noValidate>
          <label>البريد الإلكتروني
            <input type="email" dir="ltr" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>كلمة المرور
            <input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <ErrorMessage error={error} />
          <Button type="submit" disabled={busy}>دخول</Button>
        </form>
      </Card>
      <p className="muted" role="status">
        {health.data?.ok ? 'قاعدة البيانات متصلة' : health.error ? 'تعذر الاتصال بقاعدة البيانات' : ''}
      </p>
    </PageLayout>
  );
}
