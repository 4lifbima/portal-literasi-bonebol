import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Search, Newspaper } from 'lucide-react';
import { supabase } from '../supabase';
import { useWebSettings } from '../context/WebSettingsContext';
import { getBeritaSlug } from '../utils/slugHelper';

export interface BeritaRecord {
  id: number;
  judul: string;
  slug?: string;
  kategori?: string;
  ringkasan?: string;
  isi?: string;
  konten?: string;
  cover_url?: string;
  gambar?: string;
  caption_gambar?: string;
  penulis?: string;
  tags?: string;
  is_headline?: boolean;
  status?: string;
  tanggal_terbit?: string;
  tanggal?: string;
  views?: number;
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80';

export default function Berita() {
  const { settings } = useWebSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [beritaList, setBeritaList] = useState<BeritaRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [activeCategory, setActiveCategory] = useState(
    searchParams.get('kategori') || 'Semua'
  );

  useEffect(() => {
    const fetchBerita = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('berita')
        .select('*')
        .order('id', { ascending: false });

      if (!error && data) {
        const published = data.filter(
          (item: BeritaRecord) =>
            !item.status || item.status.toLowerCase() === 'publikasi'
        );
        setBeritaList(published);
      }
      setIsLoading(false);
    };
    fetchBerita();
  }, []);

  const updateUrlFilters = (nextQ: string, nextCat: string) => {
    const params = new URLSearchParams();
    if (nextQ) params.set('q', nextQ);
    if (nextCat && nextCat !== 'Semua') params.set('kategori', nextCat);
    setSearchParams(params, { replace: true });
  };

  const categories = useMemo(() => {
    const unique = new Set(beritaList.map((b) => b.kategori || 'Berita Kegiatan'));
    return ['Semua', ...Array.from(unique)];
  }, [beritaList]);

  const filteredNews = useMemo(() => {
    return beritaList.filter((item) => {
      const cat = item.kategori || 'Berita Kegiatan';
      const matchCat = activeCategory === 'Semua' || cat === activeCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        (item.ringkasan || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [beritaList, activeCategory, searchQuery]);

  const headlineNews =
    filteredNews.find((b) => b.is_headline) || filteredNews[0] || null;
  const gridNews = headlineNews
    ? filteredNews.filter((b) => b.id !== headlineNews.id)
    : [];

  const getCover = (n: BeritaRecord) => n.cover_url || n.gambar || FALLBACK_IMG;
  const getDate = (n: BeritaRecord) => n.tanggal_terbit || n.tanggal || '-';

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block py-1 px-3 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-3 border border-amber-200">
              Kabar & Pengumuman Resmi
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900">
              Berita Literasi Daerah
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Informasi kegiatan dan perkembangan layanan {settings.siteName} {settings.districtName}.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                updateUrlFilters(val, activeCategory);
              }}
              placeholder="Cari berita..."
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* FILTER KATEGORI */}
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  updateUrlFilters(searchQuery, cat);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-slate-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : headlineNews ? (
          <div className="space-y-10">
            {/* HERO HEADLINE */}
            <Link
              to={`/berita/${getBeritaSlug(headlineNews)}`}
              className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all grid lg:grid-cols-2 group"
            >
              <div className="h-64 lg:h-auto overflow-hidden">
                <img
                  src={getCover(headlineNews)}
                  alt={headlineNews.judul}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-8 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                    Berita Utama
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                    {headlineNews.kategori || 'Berita Kegiatan'}
                  </span>
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-3 group-hover:text-blue-700 transition-colors">
                  {headlineNews.judul}
                </h2>
                <p className="text-sm text-slate-600 line-clamp-3 mb-6 leading-relaxed">
                  {headlineNews.ringkasan}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {getDate(headlineNews)}
                  </span>
                  <span className="font-bold text-blue-600">Baca Selengkapnya →</span>
                </div>
              </div>
            </Link>

            {/* GRID BERITA LAINNYA */}
            {gridNews.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridNews.map((news) => (
                  <Link
                    key={news.id}
                    to={`/berita/${getBeritaSlug(news)}`}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all flex flex-col group"
                  >
                    <div className="h-52 overflow-hidden">
                      <img
                        src={getCover(news)}
                        alt={news.judul}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5 flex flex-col flex-grow">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                          {news.kategori || 'Berita Kegiatan'}
                        </span>
                        <span className="text-[11px] text-slate-400">{getDate(news)}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-blue-700">
                        {news.judul}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-3 flex-grow leading-relaxed">
                        {news.ringkasan}
                      </p>
                      <span className="text-xs font-bold text-blue-600 mt-4">
                        Baca Artikel →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
            <Newspaper className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-700">Belum ada berita yang diterbitkan.</p>
            <p className="text-xs text-slate-400 mt-1">
              Berita yang diterbitkan oleh Master Admin akan otomatis tampil di halaman ini.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
