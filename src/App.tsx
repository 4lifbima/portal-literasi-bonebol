import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { WebSettingsProvider } from './context/WebSettingsContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortalDataProvider } from './context/PortalDataContext';
import { isSupabaseConfigured } from './supabase';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import Dashboard from './components/Dashboard';

// Halaman Publik
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import BookDetailPage from './pages/BookDetailPage';
import Berita from './components/Berita';
import BeritaDetailPage from './pages/BeritaDetailPage';
import ProfilInstansi from './components/ProfilInstansi';
import TentangKami from './components/TentangKami';
import AuthPage from './pages/AuthPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

// Panel Dashboard Berdasarkan Peran
import PanelAdmin from './components/PanelAdmin';
import PanelPetugas from './components/PanelPetugas';
import PanelPengelolaPerpus from './components/PanelPengelolaPerpus';
import PanelKontributor from './components/PanelKontributor';
import NotificationCenter from './components/NotificationCenter';

import {
  PUBLIC_ROUTES,
  getDefaultDashboardPath,
  getMenuPath,
} from './routes/routeConfig';

function DashboardSmartRedirect() {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to={PUBLIC_ROUTES.LOGIN} replace />;
  }
  return <Navigate to={getDefaultDashboardPath(currentUser.role)} replace />;
}

function AdminPanelRoute({ menu }: { menu: string }) {
  const navigate = useNavigate();
  return (
    <PanelAdmin
      activeMenu={menu}
      onNavigateMenu={(targetMenu) => navigate(getMenuPath('admin', targetMenu))}
    />
  );
}

function PetugasPanelRoute({ menu }: { menu: string }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  return (
    <PanelPetugas
      activeMenu={menu}
      user={currentUser!}
      onNavigateMenu={(targetMenu) => navigate(getMenuPath('petugas', targetMenu))}
    />
  );
}

function PengelolaPanelRoute({ menu }: { menu: string }) {
  const { currentUser } = useAuth();
  return <PanelPengelolaPerpus activeMenu={menu} user={currentUser!} />;
}

function KontributorPanelRoute({ menu }: { menu: string }) {
  const { currentUser, updateUser } = useAuth();
  return (
    <PanelKontributor
      activeMenu={menu}
      user={currentUser!}
      onUpdateUser={updateUser}
    />
  );
}

function NotificationRoute() {
  const { currentUser } = useAuth();
  return (
    <div className="max-w-4xl mx-auto">
      <NotificationCenter
        role={currentUser!.role}
        username={currentUser!.username}
      />
    </div>
  );
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* ============================================================ */}
        {/* 1. PORTAL PUBLIK (BERANDA, KATALOG, BERITA, PROFIL, INFOGRAFIS) */}
        {/* ============================================================ */}
        <Route element={<PublicLayout />}>
          <Route path={PUBLIC_ROUTES.HOME} element={<HomePage />} />
          <Route path="/beranda" element={<Navigate to={PUBLIC_ROUTES.HOME} replace />} />

          {/* Katalog & Detail Koleksi dengan Slug Panjang */}
          <Route path={PUBLIC_ROUTES.CATALOG} element={<CatalogPage />} />
          <Route path={PUBLIC_ROUTES.BOOK_DETAIL} element={<BookDetailPage />} />

          {/* Berita & Detail Berita dengan Slug Panjang */}
          <Route path={PUBLIC_ROUTES.BERITA} element={<Berita />} />
          <Route path={PUBLIC_ROUTES.BERITA_DETAIL} element={<BeritaDetailPage />} />

          {/* Profil Instansi & Infografis */}
          <Route path={PUBLIC_ROUTES.PROFIL} element={<ProfilInstansi />} />
          <Route path="/profil" element={<Navigate to={PUBLIC_ROUTES.PROFIL} replace />} />

          <Route path={PUBLIC_ROUTES.INFOGRAFIS} element={<TentangKami />} />
          <Route path="/tentang-kami" element={<Navigate to={PUBLIC_ROUTES.INFOGRAFIS} replace />} />
        </Route>

        {/* ============================================================ */}
        {/* 2. AUTENTIKASI & PENDAFTARAN (DEDICATED ROUTES)              */}
        {/* ============================================================ */}
        <Route path={PUBLIC_ROUTES.LOGIN} element={<AuthPage initialTab="signin" />} />
        <Route path={PUBLIC_ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path={PUBLIC_ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        <Route
          path={PUBLIC_ROUTES.REGISTER_KONTRIBUTOR}
          element={<AuthPage initialTab="signup_kontributor" />}
        />
        <Route
          path={PUBLIC_ROUTES.REGISTER_PENGELOLA}
          element={<AuthPage initialTab="signup_pengelola" />}
        />

        {/* Redirect otomatis /dashboard ke panel sesuai role yang sedang login */}
        <Route path={PUBLIC_ROUTES.DASHBOARD} element={<DashboardSmartRedirect />} />

        {/* ============================================================ */}
        {/* 3. PANEL MASTER ADMIN (/admin/*)                             */}
        {/* ============================================================ */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/ringkasan" replace />} />
          <Route path="ringkasan" element={<AdminPanelRoute menu="ringkasan-admin" />} />
          <Route path="kelola-berita" element={<AdminPanelRoute menu="berita" />} />
          <Route path="manajemen-akun" element={<AdminPanelRoute menu="akun" />} />
          <Route path="pengaturan-website" element={<AdminPanelRoute menu="pengaturan" />} />
          <Route path="notifikasi" element={<NotificationRoute />} />
        </Route>

        {/* ============================================================ */}
        {/* 4. PANEL PETUGAS BIDANG PERPUSTAKAAN (/petugas/*)            */}
        {/* ============================================================ */}
        <Route
          path="/petugas"
          element={
            <ProtectedRoute allowedRoles={['petugas']}>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/petugas/ringkasan" replace />} />
          <Route path="ringkasan" element={<PetugasPanelRoute menu="overview" />} />
          <Route path="katalog-dan-laporan" element={<PetugasPanelRoute menu="katalog" />} />
          <Route path="sirkulasi-dan-buku-tamu" element={<PetugasPanelRoute menu="sirkulasi" />} />
          <Route path="moderasi-ebook" element={<PetugasPanelRoute menu="ebook" />} />
          <Route path="manajemen-kontributor" element={<PetugasPanelRoute menu="kontributor" />} />
          <Route path="pengelola-perpustakaan" element={<PetugasPanelRoute menu="pengelola" />} />
          <Route path="notifikasi" element={<NotificationRoute />} />
          <Route path="pengaturan-akun" element={<PetugasPanelRoute menu="pengaturan-akun" />} />
        </Route>

        {/* ============================================================ */}
        {/* 5. PANEL PENGELOLA PERPUSTAKAAN (/pengelola/*)               */}
        {/* ============================================================ */}
        <Route
          path="/pengelola"
          element={
            <ProtectedRoute allowedRoles={['pengelola_perpus']}>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/pengelola/ringkasan-unit" replace />} />
          <Route path="ringkasan-unit" element={<PengelolaPanelRoute menu="overview-pengelola" />} />
          <Route path="profil-dan-npp" element={<PengelolaPanelRoute menu="profil-unit" />} />
          <Route path="koleksi-ddc" element={<PengelolaPanelRoute menu="koleksi-unit" />} />
          <Route path="laporan-pemustaka" element={<PengelolaPanelRoute menu="laporan-pemustaka" />} />
          <Route path="usulan-dan-pusling" element={<PengelolaPanelRoute menu="usulan-dinas" />} />
          <Route path="notifikasi" element={<NotificationRoute />} />
          <Route path="pengaturan-akun" element={<PengelolaPanelRoute menu="pengaturan-pengelola" />} />
        </Route>

        {/* ============================================================ */}
        {/* 6. PANEL KONTRIBUTOR KARYA DIGITAL (/kontributor/*)          */}
        {/* ============================================================ */}
        <Route
          path="/kontributor"
          element={
            <ProtectedRoute allowedRoles={['kontributor']}>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/kontributor/ringkasan" replace />} />
          <Route path="ringkasan" element={<KontributorPanelRoute menu="overview-kontributor" />} />
          <Route path="ajukan-ebook" element={<KontributorPanelRoute menu="ajukan" />} />
          <Route path="daftar-karya" element={<KontributorPanelRoute menu="karya" />} />
          <Route path="notifikasi" element={<NotificationRoute />} />
          <Route path="profil-dan-pengaturan" element={<KontributorPanelRoute menu="profil" />} />
        </Route>

        {/* ============================================================ */}
        {/* 7. FALLBACK 404 NOT FOUND                                    */}
        {/* ============================================================ */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {!isSupabaseConfigured && (
        <div className="bg-amber-500 text-slate-950 text-xs font-bold text-center px-4 py-2">
          Konfigurasi Supabase belum aktif — tambahkan <code className="bg-black/10 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> dan{' '}
          <code className="bg-black/10 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> di Vercel Environment Variables lalu Redeploy.
        </div>
      )}
      <WebSettingsProvider>
        <AuthProvider>
          <PortalDataProvider>
            <AppRoutes />
          </PortalDataProvider>
        </AuthProvider>
      </WebSettingsProvider>
    </BrowserRouter>
  );
}
