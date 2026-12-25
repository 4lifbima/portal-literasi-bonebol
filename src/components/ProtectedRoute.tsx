import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getDefaultDashboardPath,
  PUBLIC_ROUTES,
  type UserRole,
} from '../routes/routeConfig';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Master Admin',
  petugas: 'Petugas Bidang Perpustakaan',
  pengelola_perpus: 'Pengelola Perpustakaan',
  kontributor: 'Kontributor Karya Digital',
};

export default function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    const redirectTarget = encodeURIComponent(location.pathname + location.search);
    return (
      <Navigate
        to={`${PUBLIC_ROUTES.LOGIN}?redirect=${redirectTarget}`}
        replace
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const myDashboard = getDefaultDashboardPath(currentUser.role);
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="bg-white max-w-md w-full rounded-3xl border border-slate-200 shadow-xl p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider mb-3">
            403 • Akses Terbatas
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mb-2">
            Anda Tidak Memiliki Akses ke Halaman Ini
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed mb-6">
            Anda sedang login sebagai{' '}
            <strong className="text-slate-800">{currentUser.name}</strong> (
            <strong className="text-slate-800">{ROLE_LABELS[currentUser.role]}</strong>).
            Halaman ini khusus untuk peran:{' '}
            <strong className="text-slate-800">
              {allowedRoles.map((r) => ROLE_LABELS[r]).join(', ')}
            </strong>.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              to={myDashboard}
              className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              Ke Dashboard Saya <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={PUBLIC_ROUTES.HOME}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" /> Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

