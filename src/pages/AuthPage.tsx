import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck, Lock, User, Send, CheckCircle2,
  UserPlus, Loader2, Eye, EyeOff, Building2, ArrowLeft
} from 'lucide-react';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';
import { useWebSettings } from '../context/WebSettingsContext';
import {
  getDefaultDashboardPath,
  PUBLIC_ROUTES,
  ROLE_BASE_PATH,
  type UserRole,
} from '../routes/routeConfig';

interface AuthPageProps {
  initialTab?: 'signin' | 'signup_kontributor' | 'signup_pengelola';
}

export default function AuthPage({ initialTab = 'signin' }: AuthPageProps) {
  const { currentUser, login } = useAuth();
  const { settings } = useWebSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [activeTab, setActiveTab] = useState<'signin' | 'signup_kontributor' | 'signup_pengelola'>(initialTab);
  const [role, setRole] = useState<UserRole>('petugas');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [contributorForm, setContributorForm] = useState({
    fullName: '',
    email: '',
    whatsapp: '',
    institution: '',
    reason: ''
  });

  const [pengelolaForm, setPengelolaForm] = useState({
    namaUnit: '',
    jenis: 'Sekolah',
    kecamatan: 'Suwawa',
    penanggungJawab: '',
    whatsapp: '',
    nomorNpp: ''
  });

  const [signupSuccess, setSignupSuccess] = useState<'kontributor' | 'pengelola' | null>(null);
  const [signupError, setSignupError] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
    setSignupSuccess(null);
    setLoginError('');
    setSignupError('');
  }, [initialTab]);

  // Jika user sudah login dan membuka halaman /login, langsung arahkan ke dashboard perannya
  if (currentUser && activeTab === 'signin') {
    const rolePrefix = ROLE_BASE_PATH[currentUser.role];
    const isAllowedRedirect =
      redirectParam &&
      redirectParam.startsWith('/') &&
      redirectParam !== PUBLIC_ROUTES.LOGIN &&
      (!['/admin', '/petugas', '/pengelola', '/kontributor'].some((p) =>
        redirectParam.startsWith(p)
      ) ||
        redirectParam.startsWith(rolePrefix));

    const safeRedirect = isAllowedRedirect
      ? redirectParam
      : getDefaultDashboardPath(currentUser.role);
    return <Navigate to={safeRedirect} replace />;
  }

  const completeLogin = (user: { name: string; role: UserRole; username?: string }) => {
    login(user);
    const defaultPath = getDefaultDashboardPath(user.role);
    const rolePrefix = ROLE_BASE_PATH[user.role];
    const isAllowedRedirect =
      redirectParam &&
      redirectParam.startsWith('/') &&
      redirectParam !== PUBLIC_ROUTES.LOGIN &&
      (!['/admin', '/petugas', '/pengelola', '/kontributor'].some((p) =>
        redirectParam.startsWith(p)
      ) ||
        redirectParam.startsWith(rolePrefix));

    const targetPath = isAllowedRedirect ? redirectParam : defaultPath;
    navigate(targetPath, { replace: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsSubmitting(true);

    try {
      // 1. Cek terlebih dahulu ke database Supabase (users_cms)
      const { data: dbUser } = await supabase
        .from('users_cms')
        .select('*')
        .eq('username', username.trim())
        .eq('password', password)
        .eq('role', role)
        .eq('status', 'Aktif')
        .maybeSingle();

      if (dbUser) {
        completeLogin({ name: dbUser.nama, role: dbUser.role, username: dbUser.username });
        return;
      }

      // 2. Fallback akun demo bawaan
      if (role === 'admin' && username === 'admin' && password === 'admin123') {
        completeLogin({ name: 'Master Admin / Dev', role: 'admin', username: 'admin' });
      } else if (role === 'petugas' && username === 'petugas' && password === 'petugas123') {
        completeLogin({ name: 'Petugas Pustakawan', role: 'petugas', username: 'petugas' });
      } else if (role === 'kontributor' && username === 'kontributor' && password === 'kontributor123') {
        completeLogin({ name: 'Dr. Ramlan (Kontributor)', role: 'kontributor', username: 'kontributor' });
      } else if (role === 'pengelola_perpus' && username === 'pengelola' && password === 'pengelola123') {
        completeLogin({ name: 'Perpustakaan Desa Suwawa', role: 'pengelola_perpus', username: 'pengelola' });
      } else {
        setLoginError(`Username / Password salah atau akun belum aktif untuk peran ${role.replace('_', ' ').toUpperCase()}!`);
      }
    } catch {
      setLoginError('Terjadi gangguan koneksi saat memverifikasi akun.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContributorSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setIsSubmitting(true);

    const { error } = await supabase.from('pengajuan_kontributor').insert([
      {
        nama: contributorForm.fullName.trim(),
        email: contributorForm.email.trim(),
        wa: contributorForm.whatsapp.trim(),
        instansi: contributorForm.institution.trim(),
        alasan: contributorForm.reason.trim(),
        status: 'Pending'
      }
    ]);

    setIsSubmitting(false);

    if (error) {
      setSignupError('Gagal mengirim permohonan: ' + error.message);
    } else {
      setSignupSuccess('kontributor');
      setContributorForm({ fullName: '', email: '', whatsapp: '', institution: '', reason: '' });
    }
  };

  const handlePengelolaSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setIsSubmitting(true);

    const payload = {
      nama_unit: pengelolaForm.namaUnit.trim(),
      jenis: pengelolaForm.jenis,
      kecamatan: pengelolaForm.kecamatan.trim(),
      penanggung_jawab: pengelolaForm.penanggungJawab.trim(),
      wa: pengelolaForm.whatsapp.trim(),
      nomor_npp: pengelolaForm.nomorNpp.trim(),
      status: 'Pending'
    };

    try {
      const { error } = await supabase.from('pengajuan_pengelola').insert([payload]);

      if (error) {
        const existing = JSON.parse(localStorage.getItem('pengajuan_pengelola_list') || '[]');
        localStorage.setItem(
          'pengajuan_pengelola_list',
          JSON.stringify([{ id: Date.now(), ...payload, fromDB: false }, ...existing])
        );
      }

      setSignupSuccess('pengelola');
      setPengelolaForm({
        namaUnit: '',
        jenis: 'Sekolah',
        kecamatan: 'Suwawa',
        penanggungJawab: '',
        whatsapp: '',
        nomorNpp: ''
      });
    } catch (err: any) {
      setSignupError('Gagal mengirim permohonan: ' + (err?.message || 'Coba lagi.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchTab = (tab: 'signin' | 'signup_kontributor' | 'signup_pengelola') => {
    setActiveTab(tab);
    setSignupSuccess(null);
    setLoginError('');
    setSignupError('');
    if (tab === 'signin') navigate(PUBLIC_ROUTES.LOGIN, { replace: true });
    if (tab === 'signup_kontributor') navigate(PUBLIC_ROUTES.REGISTER_KONTRIBUTOR, { replace: true });
    if (tab === 'signup_pengelola') navigate(PUBLIC_ROUTES.REGISTER_PENGELOLA, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center justify-between mb-4">
          <Link
            to={PUBLIC_ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Portal Publik
          </Link>
          <span className="text-[11px] font-bold text-amber-400">
            {settings.districtName}
          </span>
        </div>

        <div className="bg-white rounded-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100">
          <div className="flex border-b border-slate-200 mb-6 overflow-x-auto">
            <button
              onClick={() => switchTab('signin')}
              className={`flex-1 pb-3 px-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'signin'
                  ? 'border-[#1e3a8a] text-[#1e3a8a]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => switchTab('signup_kontributor')}
              className={`flex-1 pb-3 px-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'signup_kontributor'
                  ? 'border-[#1e3a8a] text-[#1e3a8a]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Daftar Kontributor
            </button>
            <button
              onClick={() => switchTab('signup_pengelola')}
              className={`flex-1 pb-3 px-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'signup_pengelola'
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Daftar Pengelola
            </button>
          </div>

          {/* TAB 1: SIGN IN */}
          {activeTab === 'signin' && (
            <div>
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-[#0f172a] text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-extrabold text-[#0f172a]">Akses Masuk Pengelola</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Silakan pilih peran dan masukkan kredensial resmi Anda
                </p>
              </div>

              {loginError && (
                <div className="mb-4 bg-red-50 text-red-600 border border-red-200 p-3 rounded-xl text-xs font-medium">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Login Sebagai</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#1e3a8a] cursor-pointer"
                  >
                    <option value="petugas">Petugas Perpustakaan / Pustakawan</option>
                    <option value="pengelola_perpus">Pengelola Perpustakaan (Sekolah/Desa/Khusus)</option>
                    <option value="kontributor">Kontributor Karya / Penulis Daerah</option>
                    <option value="admin">Master Admin / Developer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Username / ID</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Masukkan username"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#0f172a] hover:bg-[#1e3a8a] disabled:opacity-50 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md mt-2 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmitting ? 'Memverifikasi...' : 'Sign In ke Dashboard'}</span>
                </button>
              </form>

              <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">Kredensial Demo Bawaan:</p>
                <p>• Admin: <strong className="text-slate-800">admin</strong> / <strong className="text-slate-800">admin123</strong></p>
                <p>• Petugas: <strong className="text-slate-800">petugas</strong> / <strong className="text-slate-800">petugas123</strong></p>
                <p>• Pengelola Perpus: <strong className="text-slate-800">pengelola</strong> / <strong className="text-slate-800">pengelola123</strong></p>
                <p>• Kontributor: <strong className="text-slate-800">kontributor</strong> / <strong className="text-slate-800">kontributor123</strong></p>
              </div>
            </div>
          )}

          {/* TAB 2: DAFTAR KONTRIBUTOR */}
          {activeTab === 'signup_kontributor' && (
            <div>
              {signupSuccess !== 'kontributor' ? (
                <>
                  <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-blue-50 text-[#1e3a8a] rounded-2xl flex items-center justify-center mx-auto mb-3 border border-blue-200">
                      <UserPlus className="w-6 h-6" />
                    </div>
                    <h1 className="text-xl font-extrabold text-[#0f172a]">Daftar Sebagai Kontributor</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Ajukan permohonan akun untuk menerbitkan karya, buku, atau arsip daerah.
                    </p>
                  </div>

                  {signupError && (
                    <div className="mb-3 bg-red-50 text-red-600 border border-red-200 p-2.5 rounded-xl text-xs">
                      {signupError}
                    </div>
                  )}

                  <form onSubmit={handleContributorSignup} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap & Gelar</label>
                      <input
                        type="text"
                        required
                        value={contributorForm.fullName}
                        onChange={(e) => setContributorForm({ ...contributorForm, fullName: e.target.value })}
                        placeholder="Contoh: Dr. H. Ramlan Mahmud"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                        <input
                          type="email"
                          required
                          value={contributorForm.email}
                          onChange={(e) => setContributorForm({ ...contributorForm, email: e.target.value })}
                          placeholder="email@domain.com"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">No. WhatsApp</label>
                        <input
                          type="tel"
                          required
                          value={contributorForm.whatsapp}
                          onChange={(e) => setContributorForm({ ...contributorForm, whatsapp: e.target.value })}
                          placeholder="081234567890"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Instansi / Bidang Keahlian</label>
                      <input
                        type="text"
                        required
                        value={contributorForm.institution}
                        onChange={(e) => setContributorForm({ ...contributorForm, institution: e.target.value })}
                        placeholder="Contoh: Peneliti Kebudayaan / Universitas"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Alasan Pengajuan Karya</label>
                      <textarea
                        rows={2}
                        required
                        value={contributorForm.reason}
                        onChange={(e) => setContributorForm({ ...contributorForm, reason: e.target.value })}
                        placeholder="Tuliskan ringkasan karya/dokumen yang ingin dipublikasikan..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1e3a8a]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-[#0f172a] hover:bg-[#1e3a8a] disabled:opacity-50 text-white py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 mt-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-amber-400" />
                      <span>{isSubmitting ? 'Mengirim...' : 'Kirim Permohonan Akun'}</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6 space-y-4">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-bold text-[#0f172a]">Permohonan Terkirim!</h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Data Anda telah tersimpan dan masuk ke antrean <strong>Petugas Bidang</strong>. Username & Password akun Kontributor akan dikirimkan via WhatsApp setelah diverifikasi.
                  </p>
                  <button
                    onClick={() => switchTab('signin')}
                    className="bg-slate-100 hover:bg-slate-200 text-[#0f172a] px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Kembali ke Sign In
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DAFTAR PENGELOLA PERPUSTAKAAN */}
          {activeTab === 'signup_pengelola' && (
            <div>
              {signupSuccess !== 'pengelola' ? (
                <>
                  <div className="text-center mb-5">
                    <div className="w-12 h-12 bg-teal-50 text-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-teal-200">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <h1 className="text-xl font-extrabold text-[#0f172a]">Daftar Pengelola Perpustakaan</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Khusus pengelola unit perpustakaan sekolah, desa, atau instansi di Bone Bolango.
                    </p>
                  </div>

                  {signupError && (
                    <div className="mb-3 bg-red-50 text-red-600 border border-red-200 p-2.5 rounded-xl text-xs">
                      {signupError}
                    </div>
                  )}

                  <form onSubmit={handlePengelolaSignup} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nama Unit Perpustakaan *</label>
                      <input
                        type="text"
                        required
                        value={pengelolaForm.namaUnit}
                        onChange={(e) => setPengelolaForm({ ...pengelolaForm, namaUnit: e.target.value })}
                        placeholder="Contoh: Perpustakaan SDN 1 Suwawa"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Perpustakaan</label>
                        <select
                          value={pengelolaForm.jenis}
                          onChange={(e) => setPengelolaForm({ ...pengelolaForm, jenis: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-600"
                        >
                          <option value="Sekolah">Sekolah</option>
                          <option value="Perpustakaan Umum">Umum / Desa</option>
                          <option value="Perpustakaan Khusus">Khusus</option>
                          <option value="Perguruan Tinggi">Perguruan Tinggi</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Kecamatan *</label>
                        <input
                          type="text"
                          required
                          value={pengelolaForm.kecamatan}
                          onChange={(e) => setPengelolaForm({ ...pengelolaForm, kecamatan: e.target.value })}
                          placeholder="Suwawa"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nama Penanggung Jawab *</label>
                      <input
                        type="text"
                        required
                        value={pengelolaForm.penanggungJawab}
                        onChange={(e) => setPengelolaForm({ ...pengelolaForm, penanggungJawab: e.target.value })}
                        placeholder="Nama lengkap kepala / pengelola perpustakaan"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">No. WhatsApp Aktif *</label>
                        <input
                          type="tel"
                          required
                          value={pengelolaForm.whatsapp}
                          onChange={(e) => setPengelolaForm({ ...pengelolaForm, whatsapp: e.target.value })}
                          placeholder="081234567890"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">NPP / NPSN (Opsional)</label>
                        <input
                          type="text"
                          value={pengelolaForm.nomorNpp}
                          onChange={(e) => setPengelolaForm({ ...pengelolaForm, nomorNpp: e.target.value })}
                          placeholder="Jika sudah ada"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 mt-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Mengirim...' : 'Ajukan Akun Pengelola Perpus'}</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6 space-y-4">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-bold text-[#0f172a]">Pengajuan Unit Terkirim!</h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Data unit perpustakaan Anda telah masuk ke antrean verifikasi <strong>Petugas Bidang</strong>. Username & Password akan dikirimkan via WhatsApp setelah disetujui.
                  </p>
                  <button
                    onClick={() => switchTab('signin')}
                    className="bg-slate-100 hover:bg-slate-200 text-[#0f172a] px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Kembali ke Sign In
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
