import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Calendar, User, ArrowLeft, Share2, Tag, Newspaper, Home
} from 'lucide-react';
import { supabase } from '../supabase';
import { type BeritaRecord } from '../components/Berita';
import { getBeritaSlug, matchesBeritaSlug } from '../utils/slugHelper';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80';

export default function BeritaDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<BeritaRecord | null>(null);
  const [relatedNews, setRelatedNews] = useState<BeritaRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchDetailBerita = async () => {
      setIsLoading(true);
      try {
        // Ambil daftar berita terpublikasi agar cocok baik dengan kolom `slug` maupun fallback slug-id
        const { data, error } = await supabase
          .from('berita')
          .select('*')
          .order('id', { ascending: false });

        if (!isMounted) return;

        if (!error && data) {
          const published = data.filter(
            (item: BeritaRecord) =>
              !item.status || item.status.toLowerCase() === 'publikasi'
          );

          const matched = published.find((item: BeritaRecord) =>
            matchesBeritaSlug(item, slug)
          );

          setArticle(matched || null);
          setRelatedNews(
            published
              .filter((item: BeritaRecord) => item.id !== matched?.id)
              .slice(0, 3)
          );
        } else {
          setArticle(null);
        }
      } catch (err) {
        console.error('Gagal memuat detail berita:', err);
        if (isMounted) setArticle(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchDetailBerita();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const getCover = (n: BeritaRecord) => n.cover_url || n.gambar || FALLBACK_IMG;
  const getDate = (n: BeritaRecord) => n.tanggal_terbit || n.tanggal || '-';
  const getBody = (n: BeritaRecord) => n.isi || n.konten || '';

  const handleShareWa = (n: BeritaRecord) => {
    const text = `*${n.judul}*\n\n${n.ringkasan || ''}\n\nBaca selengkapnya di ${window.location.href}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-10 w-3/4 bg-slate-200 rounded animate-pulse" />
          <div className="h-80 w-full bg-slate-200 rounded-2xl animate-pulse" />
          <div className="space-y-3">
            <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-4/6 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-3xl border border-slate-200 shadow-sm p-8 text-center">
          <Newspaper className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h1 className="text-xl font-extrabold text-slate-900 mb-2">
            Berita Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed mb-6">
            Artikel yang Anda cari mungkin telah dihapus, masih berstatus draft, atau tautannya tidak valid.
          </p>
          <Link
            to={PUBLIC_ROUTES.BERITA}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Berita
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-10">
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* BREADCRUMB */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-6">
          <Link to={PUBLIC_ROUTES.HOME} className="hover:text-slate-900 flex items-center gap-1 font-semibold">
            <Home className="w-3.5 h-3.5" /> Beranda
          </Link>
          <span>/</span>
          <Link to={PUBLIC_ROUTES.BERITA} className="hover:text-slate-900 font-semibold">
            Berita
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-bold line-clamp-1">{article.judul}</span>
        </nav>

        <Link
          to={PUBLIC_ROUTES.BERITA}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Berita
        </Link>

        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-3">
            {article.kategori || 'Berita Kegiatan'}
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight mb-4">
          {article.judul}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-6 border-b border-slate-200 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <User className="w-3.5 h-3.5" /> {article.penulis || 'Redaksi Perpustakaan'}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {getDate(article)}
            </span>
          </div>
          <button
            onClick={() => handleShareWa(article)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" /> Bagikan WA
          </button>
        </div>

        <figure className="mb-8">
          <img
            src={getCover(article)}
            alt={article.judul}
            className="w-full max-h-[500px] object-cover rounded-2xl shadow-md"
          />
          {article.caption_gambar && (
            <figcaption className="text-xs text-slate-500 italic mt-2 text-center">
              {article.caption_gambar}
            </figcaption>
          )}
        </figure>

        {article.ringkasan && (
          <p className="text-lg font-semibold text-slate-800 leading-relaxed mb-6 border-l-4 border-blue-600 pl-4">
            {article.ringkasan}
          </p>
        )}

        <div className="text-slate-700 text-base leading-relaxed whitespace-pre-line space-y-4">
          {getBody(article)}
        </div>

        {article.tags && (
          <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-2">
            <Tag className="w-4 h-4 text-slate-400" />
            {article.tags.split(',').map((t) => (
              <span
                key={t.trim()}
                className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold"
              >
                #{t.trim()}
              </span>
            ))}
          </div>
        )}

        {/* BERITA LAINNYA */}
        {relatedNews.length > 0 && (
          <section className="mt-14 pt-10 border-t border-slate-200">
            <h2 className="text-lg font-extrabold text-slate-900 mb-5">
              Berita & Informasi Lainnya
            </h2>
            <div className="grid sm:grid-cols-3 gap-5">
              {relatedNews.map((news) => (
                <Link
                  key={news.id}
                  to={`/berita/${getBeritaSlug(news)}`}
                  className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-all flex flex-col group"
                >
                  <div className="h-36 overflow-hidden">
                    <img
                      src={getCover(news)}
                      alt={news.judul}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-[10px] text-slate-400 mb-1">
                      {getDate(news)}
                    </span>
                    <h3 className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-blue-700">
                      {news.judul}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}

