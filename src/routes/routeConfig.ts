export type UserRole = 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus';

export const PUBLIC_ROUTES = {
  HOME: '/',
  CATALOG: '/katalog',
  BOOK_DETAIL: '/katalog/koleksi/:slug',
  BERITA: '/berita',
  BERITA_DETAIL: '/berita/:slug',
  PROFIL: '/profil-instansi',
  INFOGRAFIS: '/infografis',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/lupa-password',
  RESET_PASSWORD: '/reset-password',
  REGISTER_KONTRIBUTOR: '/daftar/kontributor',
  REGISTER_PENGELOLA: '/daftar/pengelola-perpustakaan',
  DASHBOARD: '/dashboard',
} as const;

export const ROLE_BASE_PATH: Record<UserRole, string> = {
  admin: '/admin',
  petugas: '/petugas',
  pengelola_perpus: '/pengelola',
  kontributor: '/kontributor',
};

export const ROLE_MENU_PATHS: Record<UserRole, Record<string, string>> = {
  admin: {
    'ringkasan-admin': '/admin/ringkasan',
    berita: '/admin/kelola-berita',
    akun: '/admin/manajemen-akun',
    pengaturan: '/admin/pengaturan-website',
    notifikasi: '/admin/notifikasi',
  },
  petugas: {
    overview: '/petugas/ringkasan',
    katalog: '/petugas/katalog-dan-laporan',
    sirkulasi: '/petugas/sirkulasi-dan-buku-tamu',
    ebook: '/petugas/moderasi-ebook',
    kontributor: '/petugas/manajemen-kontributor',
    pengelola: '/petugas/pengelola-perpustakaan',
    notifikasi: '/petugas/notifikasi',
    'pengaturan-akun': '/petugas/pengaturan-akun',
  },
  pengelola_perpus: {
    'overview-pengelola': '/pengelola/ringkasan-unit',
    'profil-unit': '/pengelola/profil-dan-npp',
    'koleksi-unit': '/pengelola/koleksi-ddc',
    'laporan-pemustaka': '/pengelola/laporan-pemustaka',
    'usulan-dinas': '/pengelola/usulan-dan-pusling',
    notifikasi: '/pengelola/notifikasi',
    'pengaturan-pengelola': '/pengelola/pengaturan-akun',
  },
  kontributor: {
    'overview-kontributor': '/kontributor/ringkasan',
    ajukan: '/kontributor/ajukan-ebook',
    karya: '/kontributor/daftar-karya',
    notifikasi: '/kontributor/notifikasi',
    profil: '/kontributor/profil-dan-pengaturan',
  },
};

export const ROLE_DEFAULT_MENU: Record<UserRole, string> = {
  admin: 'ringkasan-admin',
  petugas: 'overview',
  pengelola_perpus: 'overview-pengelola',
  kontributor: 'overview-kontributor',
};

export function getDefaultDashboardPath(role: UserRole): string {
  const defaultMenu = ROLE_DEFAULT_MENU[role];
  return ROLE_MENU_PATHS[role][defaultMenu];
}

export function getMenuPath(role: UserRole, menuKey: string): string {
  return ROLE_MENU_PATHS[role]?.[menuKey] || getDefaultDashboardPath(role);
}

export function getMenuKeyFromPath(role: UserRole, pathname: string): string {
  const cleanPath = pathname.replace(/\/+$/, '');
  const entries = Object.entries(ROLE_MENU_PATHS[role] || {});
  const matched = entries.find(([, path]) => path === cleanPath);
  return matched ? matched[0] : ROLE_DEFAULT_MENU[role];
}

export function getPublicTabPath(page: string): string {
  switch (page) {
    case 'beranda':
    case 'home':
      return PUBLIC_ROUTES.HOME;
    case 'katalog':
      return PUBLIC_ROUTES.CATALOG;
    case 'berita':
      return PUBLIC_ROUTES.BERITA;
    case 'profil':
      return PUBLIC_ROUTES.PROFIL;
    case 'tentang':
    case 'infografis':
      return PUBLIC_ROUTES.INFOGRAFIS;
    default:
      return PUBLIC_ROUTES.HOME;
  }
}

