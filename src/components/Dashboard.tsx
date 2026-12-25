import { useState, useEffect, useCallback } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Users, Newspaper, Settings, LayoutDashboard,
  BookOpen, CheckCircle, Upload, FileText, LogOut, Menu,
  ArrowRightLeft, User, ShieldCheck, Building2, MapPin, BarChart3,
  Bell, Layers, MessageSquarePlus, UserCheck
} from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';
import {
  getMenuKeyFromPath,
  getMenuPath,
  PUBLIC_ROUTES,
} from '../routes/routeConfig';

export default function Dashboard() {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const user = currentUser!;
  const activeMenu = getMenuKeyFromPath(user.role, location.pathname);

  const fetchUnreadCount = useCallback(async () => {
    try {
      let query = supabase
        .from('notifikasi')
        .select('id', { count: 'exact', head: true })
        .eq('target_role', user.role)
        .eq('is_read', false);

      if (user.username) {
        query = query.or(`target_username.is.null,target_username.eq.${user.username}`);
      }

      const { count } = await query;
      setUnreadCount(count || 0);
    } catch {
      setUnreadCount(0);
    }
  }, [user.role, user.username]);

  useEffect(() => {
    fetchUnreadCount();
    const timer = setInterval(fetchUnreadCount, 20000);
    return () => clearInterval(timer);
  }, [fetchUnreadCount, activeMenu]);

  const getHeaderTitle = () => {
    const titles: Record<string, string> = {
      'ringkasan-admin': 'Dashboard Operator Web (Master Admin)',
      akun: 'Manajemen Akun Petugas & Pengelola',
      berita: 'Kelola Berita & Artikel (CMS Supabase)',
      pengaturan: 'Pengaturan Identitas & Pop-up Website',
      overview: 'Ringkasan Operasional Perpustakaan',
      katalog: 'Katalog Buku Fisik & Ekspor Laporan',
      sirkulasi: 'Sirkulasi Peminjaman & Buku Tamu',
      ebook: 'Manajemen & Moderasi E-Book',
      kontributor: 'Manajemen Kontributor Karya Digital',
      pengelola: 'Pengelola Perpustakaan & Log Aktivitas',
      'pengaturan-akun': 'Pengaturan Akun Petugas',
      'overview-kontributor': 'Ringkasan Kontributor',
      ajukan: 'Ajukan E-Book Baru',
      karya: 'Daftar Karya Saya',
      profil: 'Profil & Pengaturan',
      'overview-pengelola': 'Ringkasan Unit Perpustakaan',
      'profil-unit': 'Profil Unit & Status NPP',
      'koleksi-unit': 'Data Koleksi Unit (Kelas DDC)',
      'laporan-pemustaka': 'Laporan Pemustaka Bulanan',
      'usulan-dinas': 'Usulan Bantuan & Jadwal Pusling',
      'pengaturan-pengelola': 'Pengaturan Akun Pengelola',
      notifikasi: 'Pusat Notifikasi',
    };
    return titles[activeMenu] || activeMenu.replace('-', ' ');
  };

  const handleMenuClick = (menu: string) => {
    setIsMobileSidebarOpen(false);
    if (menu === 'notifikasi') {
      setTimeout(fetchUnreadCount, 800);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(PUBLIC_ROUTES.HOME, { replace: true });
  };

  const renderNotifLink = (activeColorClass: string) => (
    <Link
      to={getMenuPath(user.role, 'notifikasi')}
      onClick={() => handleMenuClick('notifikasi')}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
        activeMenu === 'notifikasi' ? activeColorClass : 'text-slate-300 hover:bg-slate-800'
      }`}
    >
      <span className="flex items-center gap-3">
        <Bell className="w-5 h-5" /> Notifikasi
      </span>
      {unreadCount > 0 && (
        <span className="bg-red-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
          {unreadCount}
        </span>
      )}
    </Link>
  );

  const renderSidebarMenu = () => {
    if (user.role === 'admin') {
      const activeClass = 'bg-purple-600 text-white shadow-md shadow-purple-950/40';
      return (
        <>
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-400">
            Admin Portal & Umum
          </div>
          <Link
            to={getMenuPath('admin', 'ringkasan-admin')}
            onClick={() => handleMenuClick('ringkasan-admin')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'ringkasan-admin' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <ShieldCheck className="w-5 h-5" /> Ringkasan Portal
          </Link>
          <Link
            to={getMenuPath('admin', 'berita')}
            onClick={() => handleMenuClick('berita')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'berita' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Newspaper className="w-5 h-5" /> Kelola Berita & Artikel
          </Link>
          <Link
            to={getMenuPath('admin', 'akun')}
            onClick={() => handleMenuClick('akun')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'akun' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Users className="w-5 h-5" /> Manajemen Akun
          </Link>
          <Link
            to={getMenuPath('admin', 'pengaturan')}
            onClick={() => handleMenuClick('pengaturan')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'pengaturan' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Settings className="w-5 h-5" /> Pengaturan Web
          </Link>
          {renderNotifLink(activeClass)}
        </>
      );
    }

    if (user.role === 'petugas') {
      const activeClass = 'bg-amber-500 text-slate-900 shadow-md';
      return (
        <>
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
            Bidang Perpustakaan
          </div>
          <Link
            to={getMenuPath('petugas', 'overview')}
            onClick={() => handleMenuClick('overview')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'overview' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <LayoutDashboard className="w-5 h-5" /> Ringkasan
          </Link>
          <Link
            to={getMenuPath('petugas', 'katalog')}
            onClick={() => handleMenuClick('katalog')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'katalog' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <BookOpen className="w-5 h-5" /> Katalog & Laporan
          </Link>
          <Link
            to={getMenuPath('petugas', 'sirkulasi')}
            onClick={() => handleMenuClick('sirkulasi')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'sirkulasi' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <ArrowRightLeft className="w-5 h-5" /> Sirkulasi & Buku Tamu
          </Link>

          <div className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Moderasi & Binaan
          </div>
          <Link
            to={getMenuPath('petugas', 'ebook')}
            onClick={() => handleMenuClick('ebook')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'ebook' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <CheckCircle className="w-5 h-5" /> Manajemen E-Book
          </Link>
          <Link
            to={getMenuPath('petugas', 'kontributor')}
            onClick={() => handleMenuClick('kontributor')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'kontributor' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <UserCheck className="w-5 h-5" /> Kontributor
          </Link>
          <Link
            to={getMenuPath('petugas', 'pengelola')}
            onClick={() => handleMenuClick('pengelola')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'pengelola' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Building2 className="w-5 h-5" /> Pengelola Perpus
          </Link>
          {renderNotifLink(activeClass)}
          <Link
            to={getMenuPath('petugas', 'pengaturan-akun')}
            onClick={() => handleMenuClick('pengaturan-akun')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'pengaturan-akun' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <User className="w-5 h-5" /> Pengaturan Akun
          </Link>
        </>
      );
    }

    if (user.role === 'pengelola_perpus') {
      const activeClass = 'bg-teal-600 text-white shadow-md';
      return (
        <>
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-400">
            Pengelola Perpustakaan
          </div>
          <Link
            to={getMenuPath('pengelola_perpus', 'overview-pengelola')}
            onClick={() => handleMenuClick('overview-pengelola')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'overview-pengelola' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Building2 className="w-5 h-5" /> Ringkasan Unit
          </Link>
          <Link
            to={getMenuPath('pengelola_perpus', 'profil-unit')}
            onClick={() => handleMenuClick('profil-unit')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'profil-unit' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <MapPin className="w-5 h-5" /> Profil & Status NPP
          </Link>
          <Link
            to={getMenuPath('pengelola_perpus', 'koleksi-unit')}
            onClick={() => handleMenuClick('koleksi-unit')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'koleksi-unit' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Layers className="w-5 h-5" /> Data Koleksi (DDC)
          </Link>
          <Link
            to={getMenuPath('pengelola_perpus', 'laporan-pemustaka')}
            onClick={() => handleMenuClick('laporan-pemustaka')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'laporan-pemustaka' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <BarChart3 className="w-5 h-5" /> Laporan Pemustaka
          </Link>
          <Link
            to={getMenuPath('pengelola_perpus', 'usulan-dinas')}
            onClick={() => handleMenuClick('usulan-dinas')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'usulan-dinas' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <MessageSquarePlus className="w-5 h-5" /> Usulan & Pusling
          </Link>
          {renderNotifLink(activeClass)}
          <Link
            to={getMenuPath('pengelola_perpus', 'pengaturan-pengelola')}
            onClick={() => handleMenuClick('pengaturan-pengelola')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'pengaturan-pengelola' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Settings className="w-5 h-5" /> Pengaturan Akun
          </Link>
        </>
      );
    }

    const activeClass = 'bg-blue-600 text-white';
    return (
      <>
        <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-400">
          Area Kontributor
        </div>
        <Link
          to={getMenuPath('kontributor', 'overview-kontributor')}
          onClick={() => handleMenuClick('overview-kontributor')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'overview-kontributor' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
        >
          <LayoutDashboard className="w-5 h-5" /> Ringkasan
        </Link>
        <Link
          to={getMenuPath('kontributor', 'ajukan')}
          onClick={() => handleMenuClick('ajukan')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'ajukan' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
        >
          <Upload className="w-5 h-5" /> Ajukan E-Book Baru
        </Link>
        <Link
          to={getMenuPath('kontributor', 'karya')}
          onClick={() => handleMenuClick('karya')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'karya' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
        >
          <FileText className="w-5 h-5" /> Daftar Karya Saya
        </Link>
        {renderNotifLink(activeClass)}
        <Link
          to={getMenuPath('kontributor', 'profil')}
          onClick={() => handleMenuClick('profil')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${activeMenu === 'profil' ? activeClass : 'text-slate-300 hover:bg-slate-800'}`}
        >
          <Settings className="w-5 h-5" /> Profil & Pengaturan
        </Link>
      </>
    );
  };

  const roleBadgeClass =
    user.role === 'admin'
      ? 'bg-purple-100 text-purple-800'
      : user.role === 'petugas'
      ? 'bg-amber-100 text-amber-800'
      : user.role === 'pengelola_perpus'
      ? 'bg-teal-100 text-teal-800'
      : 'bg-blue-100 text-blue-800';

  const SidebarContent = () => (
    <>
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-xl font-extrabold text-white">Portal CMS</h2>
        <p className="text-xs text-slate-400 mt-1 capitalize">
          {user.role === 'admin'
            ? 'Master Admin Panel'
            : user.role === 'pengelola_perpus'
            ? 'Pengelola Perpus Panel'
            : `${user.role} Panel`}
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {renderSidebarMenu()}
      </div>
      <div className="p-4 border-t border-slate-800 space-y-2">
        <Link
          to={PUBLIC_ROUTES.HOME}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-700"
        >
          Lihat Publik
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 text-red-500 rounded-lg text-xs font-bold hover:bg-red-500/20 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Keluar Akun
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-300 z-20 shrink-0">
        <SidebarContent />
      </aside>

      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative flex flex-col w-64 h-full bg-slate-900 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button
              className="md:hidden text-slate-600"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Buka sidebar"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-lg font-bold text-slate-900">{getHeaderTitle()}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to={getMenuPath(user.role, 'notifikasi')}
              onClick={() => handleMenuClick('notifikasi')}
              className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              aria-label="Buka notifikasi"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-900">{user.name}</p>
              <span className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${roleBadgeClass}`}>
                {user.role === 'admin'
                  ? 'Master Admin'
                  : user.role === 'pengelola_perpus'
                  ? 'Pengelola Perpus'
                  : user.role}
              </span>
            </div>
            <div className={`w-10 h-10 rounded-full shadow-sm flex items-center justify-center font-bold ${roleBadgeClass}`}>
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 relative">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
