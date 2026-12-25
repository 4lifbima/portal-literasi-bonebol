import { Outlet, useNavigate } from 'react-router-dom';
import { Wrench, Lock } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import { useWebSettings } from '../context/WebSettingsContext';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { getDefaultDashboardPath, getPublicTabPath } from '../routes/routeConfig';

export default function PublicLayout() {
  const { settings } = useWebSettings();
  const {
    currentUser,
    login,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
  } = useAuth();
  const navigate = useNavigate();

  const handleLoginSuccess = (user: AuthUser) => {
    login(user);
    closeAuthModal();
    navigate(getDefaultDashboardPath(user.role));
  };

  // TAMPILAN JIKA MODE PEMELIHARAAN AKTIF (UNTUK PENGUNJUNG UMUM)
  if (settings.isMaintenanceMode && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mb-6">
          <Wrench className="w-8 h-8 text-amber-400" />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">
          {settings.districtName}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold max-w-xl mb-3">
          {settings.siteName} Sedang Dalam Pemeliharaan
        </h1>
        <p className="text-sm text-slate-400 max-w-md leading-relaxed mb-8">
          Kami sedang melakukan pembaruan sistem dan peningkatan kualitas layanan portal literasi. Silakan kunjungi kembali beberapa saat lagi.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors"
          >
            Hubungi Layanan CS ({settings.whatsapp})
          </a>
          <button
            onClick={openAuthModal}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> Login Petugas / Admin
          </button>
        </div>

        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar
        onOpenAuth={openAuthModal}
        currentUser={currentUser}
        onGoToDashboard={() => {
          if (currentUser) {
            navigate(getDefaultDashboardPath(currentUser.role));
          }
        }}
      />

      <main className="flex-grow">
        <Outlet />
      </main>

      <Footer
        onNavigate={(page) => {
          navigate(getPublicTabPath(page));
        }}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}

