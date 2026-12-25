import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Lock, Eye, EyeOff, CheckCircle2, AlertTriangle,
  Loader2, ArrowLeft, ShieldCheck, KeyRound
} from 'lucide-react';
import { useWebSettings } from '../context/WebSettingsContext';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

interface VerifiedAccount {
  nama: string;
  username: string;
  role: string;
}

export default function ResetPasswordPage() {
  const { settings } = useWebSettings();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [isVerifying, setIsVerifying] = useState(true);
  const [verifiedUser, setVerifiedUser] = useState<VerifiedAccount | null>(null);
  const [invalidReason, setInvalidReason] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyToken = async () => {
      if (!token) {
        setInvalidReason('Token reset kata sandi tidak ditemukan pada tautan.');
        setIsVerifying(false);
        return;
      }

      setIsVerifying(true);
      try {
        const res = await fetch(
          `/api/auth/reset-password?token=${encodeURIComponent(token)}`
        );
        const data = await res.json().catch(() => ({}));

        if (!isMounted) return;

        if (!res.ok || !data.ok) {
          setInvalidReason(
            data.error || 'Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.'
          );
          setVerifiedUser(null);
        } else {
          setVerifiedUser(data.user);
          setInvalidReason('');
        }
      } catch {
        if (isMounted) {
          setInvalidReason('Gagal memverifikasi tautan reset. Coba muat ulang halaman.');
        }
      } finally {
        if (isMounted) setIsVerifying(false);
      }
    };

    verifyToken();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (newPassword.length < 6) {
      setSubmitError('Kata sandi baru minimal harus terdiri dari 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSubmitError('Konfirmasi kata sandi tidak cocok dengan kata sandi baru.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || 'Gagal menyimpan kata sandi baru.');
        return;
      }

      setResetSuccess(true);
    } catch {
      setSubmitError('Terjadi gangguan jaringan saat menyimpan kata sandi baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center justify-between mb-4">
          <Link
            to={PUBLIC_ROUTES.LOGIN}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Login
          </Link>
          <span className="text-[11px] font-bold text-amber-400">
            {settings.districtName}
          </span>
        </div>

        <div className="bg-white rounded-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100">
          {isVerifying ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                Memverifikasi tautan reset kata sandi...
              </p>
            </div>
          ) : resetSuccess ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Kata Sandi Berhasil Diubah!
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kata sandi untuk akun <strong>{verifiedUser?.username}</strong> telah diperbarui di database. Anda sekarang dapat login menggunakan kata sandi baru tersebut.
              </p>
              <Link
                to={PUBLIC_ROUTES.LOGIN}
                className="block w-full py-3 px-4 bg-[#0f172a] hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-md"
              >
                Masuk ke Dashboard Sekarang
              </Link>
            </div>
          ) : !verifiedUser ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h1 className="text-lg font-extrabold text-slate-900">
                Tautan Tidak Berlaku
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                {invalidReason}
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <Link
                  to={PUBLIC_ROUTES.FORGOT_PASSWORD}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold text-center shadow-sm"
                >
                  Minta Tautan Reset Baru
                </Link>
                <Link
                  to={PUBLIC_ROUTES.LOGIN}
                  className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold text-center"
                >
                  Kembali ke Halaman Login
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center mb-5">
                <div className="w-12 h-12 bg-[#0f172a] text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-extrabold text-[#0f172a]">
                  Buat Kata Sandi Baru
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Masukkan kata sandi baru yang kuat untuk akun Anda.
                </p>
              </div>

              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="text-xs min-w-0">
                  <p className="font-extrabold text-slate-900 truncate">
                    {verifiedUser.nama}
                  </p>
                  <p className="text-[11px] text-emerald-800 font-mono">
                    {verifiedUser.username} • {verifiedUser.role.replace('_', ' ')}
                  </p>
                </div>
              </div>

              {submitError && (
                <div className="mb-4 bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-xs font-medium">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kata Sandi Baru (Minimal 6 karakter)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Masukkan kata sandi baru"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#0f172a] hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

