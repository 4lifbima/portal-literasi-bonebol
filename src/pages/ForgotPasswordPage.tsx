import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail, ArrowLeft, Send, CheckCircle2, Loader2, KeyRound, AlertCircle
} from 'lucide-react';
import { useWebSettings } from '../context/WebSettingsContext';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

export default function ForgotPasswordPage() {
  const { settings } = useWebSettings();
  const [identifier, setIdentifier] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<{
    message: string;
    maskedEmail: string;
    expiresMinutes: number;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!identifier.trim()) {
      setErrorMsg('Mohon masukkan Email atau Username akun Anda.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setErrorMsg(
          data.error ||
            'Gagal memproses permintaan reset kata sandi. Silakan periksa kembali data Anda.'
        );
        return;
      }

      setSuccessData({
        message: data.message,
        maskedEmail: data.maskedEmail || identifier.trim(),
        expiresMinutes: data.expiresMinutes || 30,
      });
    } catch {
      setErrorMsg(
        'Tidak dapat terhubung ke server email. Pastikan koneksi internet aktif lalu coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center justify-between mb-4">
          <Link
            to={PUBLIC_ROUTES.LOGIN}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Halaman Login
          </Link>
          <span className="text-[11px] font-bold text-amber-400">
            {settings.districtName}
          </span>
        </div>

        <div className="bg-white rounded-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100">
          {!successData ? (
            <>
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-extrabold text-[#0f172a]">
                  Lupa Kata Sandi?
                </h1>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Masukkan <strong>Email</strong> atau <strong>Username</strong> yang terdaftar di sistem. Kami akan mengirimkan tautan reset kata sandi langsung ke email Anda.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-4 bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email atau Username Terdaftar
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      autoFocus
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="contoh@email.com atau username"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#0f172a] hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 text-amber-400" />
                  )}
                  <span>
                    {isSubmitting
                      ? 'Mengirim Email Reset...'
                      : 'Kirim Tautan Reset ke Email'}
                  </span>
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500">
                  Sudah ingat kata sandi Anda?{' '}
                  <Link
                    to={PUBLIC_ROUTES.LOGIN}
                    className="font-bold text-emerald-700 hover:underline"
                  >
                    Masuk sekarang
                  </Link>
                </p>
              </div>
            </>
          ) : (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Email Reset Terkirim!
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {successData.message}
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-[11px] text-slate-600 space-y-1 text-left">
                <p>
                  • Tujuan email: <strong className="text-slate-900">{successData.maskedEmail}</strong>
                </p>
                <p>
                  • Masa berlaku tautan: <strong className="text-slate-900">{successData.expiresMinutes} menit</strong>
                </p>
                <p>
                  • Tidak menemukan email? Periksa folder <strong>Spam / Promosi</strong> pada kotak masuk Anda.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <Link
                  to={PUBLIC_ROUTES.LOGIN}
                  className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold text-center"
                >
                  Kembali ke Login
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSuccessData(null);
                    setErrorMsg('');
                  }}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Kirim Ulang
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

