import { Link } from 'react-router-dom';
import { BookOpenCheck, MapPin, Mail, Phone, MessageCircle, Code } from 'lucide-react';
import { useWebSettings } from '../context/WebSettingsContext';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

interface FooterProps {
  onNavigate?: (page: string) => void;
}

export default function Footer(_props: FooterProps) {
  const { settings } = useWebSettings();

  return (
    <footer className="bg-[#0f172a] text-white border-t border-slate-800 pt-16 pb-8 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">

          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white border border-slate-700"
                style={{ backgroundColor: settings.themeColor }}
              >
                <BookOpenCheck className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <span className="font-bold text-base text-white block leading-tight">{settings.siteName}</span>
                <span className="text-[11px] text-amber-400 font-semibold">{settings.districtName}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {settings.tagline}
            </p>
            <div className="space-y-2 pt-2 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>{settings.email}</span>
              </div>
              {settings.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>{settings.phone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">Tautan Cepat</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link to={PUBLIC_ROUTES.HOME} className="hover:text-white transition-colors">
                  Beranda Utama
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.CATALOG} className="hover:text-white transition-colors">
                  Katalog Koleksi
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.BERITA} className="hover:text-white transition-colors">
                  Berita & Kegiatan
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.PROFIL} className="hover:text-white transition-colors">
                  Profil Perpustakaan
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.INFOGRAFIS} className="hover:text-white transition-colors">
                  Infografis Data
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">Jam Operasional Layanan</h4>
            <div className="bg-[#1e293b] p-3.5 rounded-xl border border-slate-700/80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Senin - Kamis:</span>
                <span className="font-semibold text-white">{settings.jamSeninKamis}</span>
              </div>
              <div className="flex justify-between text-slate-300 border-t border-slate-700/60 pt-2">
                <span>Jumat:</span>
                <span className="font-semibold text-white">{settings.jamJumat}</span>
              </div>
              <div className="flex justify-between text-amber-400 border-t border-slate-700/60 pt-2 font-medium">
                <span>Sabtu - Minggu:</span>
                <span>{settings.jamSabtuMinggu}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">Layanan Bantuan & WhatsApp</h4>
            <p className="text-xs text-slate-400">Butuh bantuan pencarian buku atau informasi pendaftaran anggota?</p>
            <a
              href={`https://wa.me/081543272065?text=${encodeURIComponent(`Halo Admin ${settings.siteName}`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-4 rounded-xl text-xs font-bold transition-all shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi Petugas ({settings.whatsapp})</span>
            </a>
          </div>

        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 Pemerintah {settings.districtName}. Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-2 bg-[#1e293b] border border-slate-700 px-3 py-1.5 rounded-lg text-slate-300">
            <Code className="w-3.5 h-3.5 text-amber-400" />
            <span>Dikembangkan oleh mahasiswa Program Magang Berdampak UNG 2026 di Dinas Perpustakaan dan Kearsipan Bone</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
