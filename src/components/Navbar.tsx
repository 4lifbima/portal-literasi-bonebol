import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, BookOpen, LayoutDashboard, User } from 'lucide-react';
import { useWebSettings } from '../context/WebSettingsContext';
import {
  PUBLIC_ROUTES,
  getDefaultDashboardPath,
  type UserRole,
} from '../routes/routeConfig';

interface UserData {
  name: string;
  role: UserRole;
  username?: string;
}

interface NavbarProps {
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
  onOpenAuth: () => void;
  currentUser: UserData | null;
  onGoToDashboard?: () => void;
}

export default function Navbar({
  onOpenAuth,
  currentUser,
  onGoToDashboard,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { settings } = useWebSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: PUBLIC_ROUTES.HOME, label: 'Beranda', matchExact: true },
    { path: PUBLIC_ROUTES.CATALOG, label: 'Katalog Koleksi', matchExact: false },
    { path: PUBLIC_ROUTES.BERITA, label: 'Berita', matchExact: false },
    { path: PUBLIC_ROUTES.PROFIL, label: 'Profil', matchExact: false },
    { path: PUBLIC_ROUTES.INFOGRAFIS, label: 'Infografis', matchExact: false },
  ];

  const isNavActive = (path: string, matchExact: boolean) => {
    if (matchExact) return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const getRoleLabel = (role: UserData['role']) => {
    if (role === 'pengelola_perpus') return 'Pengelola Perpus';
    return role;
  };

  const handleDashboardClick = () => {
    if (onGoToDashboard) {
      onGoToDashboard();
    } else if (currentUser) {
      navigate(getDefaultDashboardPath(currentUser.role));
    }
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo Section */}
          <Link to={PUBLIC_ROUTES.HOME} className="flex items-center gap-3 cursor-pointer">
            <div className="p-2 rounded-xl" style={{ backgroundColor: settings.themeColor }}>
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-slate-900 text-sm tracking-tight leading-tight">
                {settings.siteName}
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                {settings.districtName}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-7">
            {navItems.map((item) => {
              const active = isNavActive(item.path, item.matchExact);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`text-xs font-bold transition-colors ${
                    active ? '' : 'text-slate-500 hover:text-slate-900'
                  }`}
                  style={active ? { color: settings.themeColor } : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Desktop Right Side (Auth / Profile Action) */}
          <div className="hidden md:flex items-center">
            {currentUser ? (
              <button
                onClick={handleDashboardClick}
                className="flex items-center gap-2 pl-3 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              >
                <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-700">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-left flex flex-col">
                  <span className="text-[11px] font-extrabold text-slate-800 leading-none">
                    {currentUser.name}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase mt-0.5 leading-none">
                    {getRoleLabel(currentUser.role)}
                  </span>
                </div>
                <LayoutDashboard className="w-4 h-4 text-slate-400 ml-2" />
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: settings.themeColor }}
              >
                masuk
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-slate-600 hover:text-slate-900 p-2"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 pt-2 pb-4 space-y-1 shadow-lg absolute w-full">
          {navItems.map((item) => {
            const active = isNavActive(item.path, item.matchExact);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block w-full text-left px-3 py-3 rounded-xl text-sm font-bold ${
                  active ? 'bg-slate-100' : 'text-slate-600 hover:bg-slate-50'
                }`}
                style={active ? { color: settings.themeColor } : undefined}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="pt-4 mt-2 border-t border-slate-100">
            {currentUser ? (
              <button
                onClick={() => {
                  handleDashboardClick();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="text-left flex flex-col">
                    <span className="text-xs font-extrabold text-slate-800">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">
                      {getRoleLabel(currentUser.role)}
                    </span>
                  </div>
                </div>
                <LayoutDashboard className="w-4 h-4 text-slate-400" />
              </button>
            ) : (
              <button
                onClick={() => {
                  onOpenAuth();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-white px-4 py-3 rounded-xl text-sm font-bold"
                style={{ backgroundColor: settings.themeColor }}
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
