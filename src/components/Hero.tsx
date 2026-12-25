import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ChevronDown, Search, ArrowRight, Star, FileText, CheckCircle, Eye, RotateCw, MapPin, Megaphone } from 'lucide-react';
import { type Book } from './Catalog';
import { useWebSettings } from '../context/WebSettingsContext';
import { getBookSlug } from '../utils/slugHelper';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

interface HeroProps {
  onNavigate: (page: string, search?: string, category?: string) => void;
  stats?: {
    totalFisik: number;
    totalEbook: number;
    totalKunjungan: number;
  };
  featuredBook?: Book;
}

export default function Hero({ onNavigate, stats, featuredBook }: HeroProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('semua');
  const { settings } = useWebSettings();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('katalog', searchQuery, category);
  };

  return (
    <section className="hero-gradient overflow-hidden relative border-b border-slate-200/60 font-sans">
      {/* BAR PENGUMUMAN BERJALAN (RUNNING TEXT DARI MASTER ADMIN) */}
      {settings.showRunningText && settings.runningText && (
        <div
          className="text-white py-2 px-4 text-xs font-semibold border-b border-white/10"
          style={{ backgroundColor: settings.themeColor }}
        >
          <style>{`
            @keyframes jalanTerus {
              0% { transform: translateX(0%); }
              100% { transform: translateX(-100%); }
            }
            .teks-berjalan {
              display: inline-block;
              white-space: nowrap;
              padding-left: 100%;
              animation: jalanTerus 22s linear infinite;
            }
            .teks-berjalan:hover {
              animation-play-state: paused;
            }
          `}</style>
          <div className="max-w-7xl mx-auto flex items-center gap-3 overflow-hidden">
            <span className="inline-flex items-center gap-1 bg-black/25 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 z-10">
              <Megaphone className="w-3 h-3 text-amber-300" /> Info
            </span>
            <div className="flex-1 overflow-hidden whitespace-nowrap">
              <p className="teks-berjalan">{settings.runningText}</p>
            </div>
          </div>
        </div>
      )}

      {/* BACKGROUND BANNER HALUS */}
      {settings.heroBannerUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-[0.06] pointer-events-none"
          style={{ backgroundImage: `url(${settings.heroBannerUrl})` }}
        />
      )}

      <div className="pt-8 pb-16 md:pt-14 md:pb-24 relative">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-blue-400/10 blur-3xl rounded-full pointer-events-none"></div>
        <div className="absolute bottom-0 right-10 w-80 h-80 bg-amber-400/10 blur-2xl rounded-full pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Kolom Kiri Header */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-800 shadow-sm">
                <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Akses Literasi Gratis & Terbuka untuk Umum</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0f172a] tracking-tight leading-[1.18]">
                Jendela Pengetahuan & Literasi Digital{' '}
                <span style={{ color: settings.themeColor }}>{settings.districtName}</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
                {settings.tagline}
              </p>

              <div className="pt-2">
                <form onSubmit={handleSearch} className="bg-white p-2 sm:p-2.5 rounded-2xl shadow-xl shadow-slate-200/80 border border-slate-200 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto lg:mx-0">
                  <div className="relative sm:w-48 border-b sm:border-b-0 sm:border-r border-slate-200 pb-2 sm:pb-0 sm:pr-2">
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-full bg-transparent pl-3 pr-8 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer appearance-none"
                    >
                      <option value="semua">Semua Kategori</option>
                      <option value="fisik">Buku Fisik</option>
                      <option value="ebook">E-Book Digital</option>
                      <option value="lokal">Karya Lokal</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <div className="flex-1 flex items-center px-2">
                    <Search className="w-5 h-5 text-slate-400 mr-2 flex-shrink-0" />
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul buku, penulis, atau topik..." 
                      className="w-full text-sm text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none py-2"
                    />
                  </div>

                  <button
                    type="submit"
                    className="text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-95 cursor-pointer"
                    style={{ backgroundColor: settings.themeColor }}
                  >
                    <span>Cari</span>
                    <ArrowRight className="w-4 h-4 text-amber-300" />
                  </button>
                </form>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mt-3 text-xs text-slate-500">
                  <span className="font-medium text-slate-400">Kategori cepat:</span>
                  <button onClick={() => onNavigate('katalog', '', 'fisik')} className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer">Buku Fisik</button>
                  <button onClick={() => onNavigate('katalog', '', 'ebook')} className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer">E-Book Digital</button>
                  <button onClick={() => onNavigate('katalog', '', 'lokal')} className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 rounded-md border border-slate-200 transition-colors cursor-pointer">Karya Lokal</button>
                </div>
              </div>

              {/* Angka Statistik Aktual dari Database */}
              <div className="pt-6 grid grid-cols-3 gap-3 sm:gap-4 border-t border-slate-200/80 max-w-xl mx-auto lg:mx-0">
                <div className="bg-white/60 backdrop-blur p-3.5 rounded-xl border border-slate-200/60 text-center lg:text-left">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0f172a]">{stats?.totalFisik ?? 0}</div>
                  <div className="text-xs font-medium text-slate-500">Eksemplar Fisik</div>
                </div>
                <div className="bg-white/60 backdrop-blur p-3.5 rounded-xl border border-slate-200/60 text-center lg:text-left">
                  <div className="text-xl sm:text-2xl font-extrabold" style={{ color: settings.themeColor }}>{stats?.totalEbook ?? 0}</div>
                  <div className="text-xs font-medium text-slate-500">E-Book Digital</div>
                </div>
                <div className="bg-white/60 backdrop-blur p-3.5 rounded-xl border border-slate-200/60 text-center lg:text-left">
                  <div className="text-xl sm:text-2xl font-extrabold text-amber-700">{stats?.totalKunjungan ?? 0}</div>
                  <div className="text-xs font-medium text-slate-500">Kunjungan Tercatat</div>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Koleksi Unggulan Aktual dari Database */}
            <div className="lg:col-span-5 relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-[#1e3a8a] to-amber-500 rounded-3xl blur-xl opacity-20 transform rotate-1"></div>

              <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                    <span className="text-xs font-bold text-slate-400 ml-2">Koleksi Terbaru Perpustakaan</span>
                  </div>
                  <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    Terbaru
                  </span>
                </div>

                {featuredBook ? (
                  <>
                    <div className="flex gap-4 items-start">
                      <div className="w-28 h-36 bg-gradient-to-tr from-[#0f172a] to-[#1e3a8a] rounded-xl shadow-md p-3 flex flex-col justify-between text-white flex-shrink-0 relative overflow-hidden">
                        {featuredBook.coverUrl && (
                          <img 
                            src={featuredBook.coverUrl} 
                            alt={featuredBook.title} 
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/40" />
                        <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 z-10">{settings.districtName}</span>
                        <div className="z-10">
                          <p className="text-xs font-bold leading-snug line-clamp-3">{featuredBook.title}</p>
                          <p className="text-[9px] text-slate-300 mt-1 line-clamp-1">{featuredBook.author}</p>
                        </div>
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-1 text-amber-500 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span className="text-slate-600 text-xs ml-1">({featuredBook.rating})</span>
                        </div>
                        <h3 className="text-base font-bold text-[#0f172a] leading-snug line-clamp-2">
                          {featuredBook.title}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                          {featuredBook.description}
                        </p>
                        <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                          <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {featuredBook.author}</span>
                          <span className="flex items-center gap-1 font-semibold text-emerald-600"><CheckCircle className="w-3.5 h-3.5" /> {featuredBook.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <Link
                        to={`/katalog/koleksi/${getBookSlug(featuredBook)}`}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-[#0f172a] py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-4 h-4" />
                        Lihat Detail Koleksi
                      </Link>
                      <Link
                        to={PUBLIC_ROUTES.CATALOG}
                        className="p-2.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-xl transition-colors"
                        title="Lihat Semua Koleksi"
                      >
                        <RotateCw className="w-4 h-4" />
                      </Link>
                    </div>

                    <div className="bg-blue-50/70 rounded-xl p-3 flex items-center gap-3 border border-blue-100">
                      <div className="p-2 bg-blue-100 text-[#1e3a8a] rounded-lg">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="text-xs">
                        <p className="font-bold text-slate-700">{settings.siteName}</p>
                        <p className="text-slate-500">Lokasi: {featuredBook.location || 'Koleksi Digital'}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Belum ada koleksi buku yang ditambahkan.
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}