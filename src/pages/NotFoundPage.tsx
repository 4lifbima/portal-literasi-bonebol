import { Link } from 'react-router-dom';
import { FileQuestion, Home, BookOpen, Newspaper, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDefaultDashboardPath, PUBLIC_ROUTES } from '../routes/routeConfig';

export default function NotFoundPage() {
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="bg-white max-w-lg w-full rounded-3xl border border-slate-200 shadow-xl p-8 sm:p-10 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-5">
          <FileQuestion className="w-8 h-8" />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-3">
          Error 404
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-7">
          Endpoint atau alamat URL yang Anda tuju tidak tersedia di Portal Literasi Bone Bolango. Silakan pilih halaman tujuan di bawah ini.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Link
            to={PUBLIC_ROUTES.HOME}
            className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" /> Kembali ke Beranda
          </Link>
          {currentUser ? (
            <Link
              to={getDefaultDashboardPath(currentUser.role)}
              className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" /> Buka Dashboard Saya
            </Link>
          ) : (
            <Link
              to={PUBLIC_ROUTES.CATALOG}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4" /> Jelajahi Katalog
            </Link>
          )}
          <Link
            to={PUBLIC_ROUTES.BERITA}
            className="sm:col-span-2 py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Newspaper className="w-4 h-4" /> Baca Berita Literasi Daerah
          </Link>
        </div>
      </div>
    </div>
  );
}

