import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { homeFor, useAuth } from '../lib/auth';
import Button from './Button';

export default function PageLayout({ title, back, wide, children }: { title: string; back?: string; wide?: boolean; children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      {user && (
        <header className="topbar">
          <Link to={homeFor(user)} className="brand">التسجيل والنقل المدرسي</Link>
          <span className="topbar-user">{user.name}</span>
          <Button variant="secondary" onClick={() => void logout().catch(() => {}).then(() => navigate('/login'))}>تسجيل الخروج</Button>
        </header>
      )}
      <main className={`page ${wide ? 'page-wide' : ''}`}>
        {back && <Link to={back} className="back">→ رجوع</Link>}
        <h1>{title}</h1>
        {children}
      </main>
    </>
  );
}
