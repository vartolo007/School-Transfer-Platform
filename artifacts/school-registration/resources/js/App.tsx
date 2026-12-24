import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, homeFor, useAuth } from './lib/auth';
import type { Role } from './lib/types';
import GuardianApplication from './pages/GuardianApplication';
import GuardianHome from './pages/GuardianHome';
import Login from './pages/Login';
import NewApplication from './pages/NewApplication';
import SchoolApplication from './pages/SchoolApplication';
import SchoolHome from './pages/SchoolHome';

function Only({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/guardian" element={<Only role="guardian"><GuardianHome /></Only>} />
          <Route path="/guardian/new" element={<Only role="guardian"><NewApplication /></Only>} />
          <Route path="/guardian/applications/:id" element={<Only role="guardian"><GuardianApplication /></Only>} />
          <Route path="/school" element={<Only role="school"><SchoolHome /></Only>} />
          <Route path="/school/applications/:id" element={<Only role="school"><SchoolApplication /></Only>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
