import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import Button from '../components/Button';
import ErrorMessage from '../components/ErrorMessage';
import { ApiError } from '../lib/api';
import { homeFor, useAuth } from '../lib/auth';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);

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
    <main className="login">
      <div className="login-brand">
        <img src="/img/logo-login.png" alt="مقعد" />
        <p>سجّل ابنك من بيتك</p>
      </div>
      <div className="login-body">
        <div>
          <h1>تسجيل الدخول</h1>
          <p className="muted">سجّل أبناءك أو انقلهم من البيت، وتابع الرد هنا.</p>
        </div>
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
      </div>
    </main>
  );
}
