import { useEffect, useState } from 'react';
import AdminLogin from '../components/AdminLogin';
import AdminDashboard from '../components/AdminDashboard';
import type { MenuStore } from '../types/menu';
import { api, hasAdminToken } from '../services/api';

type AdminPageProps = Omit<MenuStore, 'loading' | 'error' | 'refresh'>;

export default function AdminPage(props: AdminPageProps) {
  const [authenticated, setAuthenticated] = useState(hasAdminToken());
  const [checking, setChecking] = useState(hasAdminToken());

  useEffect(() => {
    if (!hasAdminToken()) return;
    api.verify().then(() => setAuthenticated(true)).catch(() => setAuthenticated(false)).finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="admin-login"><div className="admin-login-card"><div className="admin-login-sub">Checking admin session…</div></div></div>;
  if (!authenticated) return <AdminLogin onSuccess={() => setAuthenticated(true)} />;

  return <AdminDashboard {...props} onLogout={() => { api.logout(); setAuthenticated(false); }} />;
}
