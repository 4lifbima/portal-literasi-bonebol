import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Lock, Eye, ChevronLeft, ChevronRight,
  Star, MessageCircle, MapPin, FileText, Download, CheckCircle2,
  Share2, ExternalLink, Home
} from 'lucide-react';
import { supabase } from '../supabase';
import { type Book } from '../components/Catalog';
import {
  usePortalData,
  mapFisikToBook,
  mapEbookToBook,
} from '../context/PortalDataContext';
import { extractBookIdFromSlug, getBookSlug } from '../utils/slugHelper';
import { PUBLIC_ROUTES } from '../routes/routeConfig';

const extractNumericId = (rawId: string): number | null => {
  const match = String(rawId).match(/\d+/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) && num > 0 ? num : null;
};

export default function BookDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { books, isLoadingBooks } = usePortalData();

  const [book, setBook] = useState<Book | null>(null);
  const [isLoadingDirect, setIsLoadingDirect] = useState(true);
  const [isReading, setIsReading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [viewCount, setViewCount] = useState<number>(0);
  const [userRating, setUserRating] = useState<number>(0);
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingMessage, setRatingMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    const bookId = extractBookIdFromSlug(slug);

    const resolveBook = async () => {
      setIsLoadingDirect(true);
      setIsReading(false);
      setCurrentPage(1);
      setHoverStar(0);

      // 1. Cari dulu di cache PortalDataContext
      const fromCache = books.find(
        (b) => b.id === bookId || getBookSlug(b) === slug
      );

      if (fromCache) {
        if (isMounted) {
          setBook(fromCache);
          setViewCount(fromCache.readCount ?? 0);
          setIsLoadingDirect(false);
        }
        return;
      }

      // 2. Jika user melakukan refresh langsung di URL /katalog/koleksi/:slug, fetch langsung ke Supabase
      if (bookId && bookId.startsWith('ebook-')) {
        const rawId = bookId.replace(/^ebook-/, '');
        const { data } = await supabase
          .from('ebook')
          .select('*')
          .eq('id', rawId)
          .eq('status', 'Disetujui')
          .maybeSingle();

        if (isMounted) {
          if (data) {
            const mapped = mapEbookToBook(data);
            setBook(mapped);
            setViewCount(mapped.readCount ?? 0);
          } else if (!isLoadingBooks) {
            setBook(null);
          }
          setIsLoadingDirect(false);
        }
        return;
      }

      if (bookId && bookId.startsWith('fisik-')) {
        const rawId = bookId.replace(/^fisik-/, '');
        const { data } = await supabase
          .from('buku_fisik')
          .select('*')
          .eq('id', rawId)
          .maybeSingle();

        if (isMounted) {
          if (data) {
            const mapped = mapFisikToBook(data);
            setBook(mapped);
            setViewCount(mapped.readCount ?? 0);
          } else if (!isLoadingBooks) {
            setBook(null);
          }
          setIsLoadingDirect(false);
        }
        return;
      }

      if (isMounted && !isLoadingBooks) {
        setBook(null);
        setIsLoadingDirect(false);
      }
    };

    resolveBook();
    return () => {
      isMounted = false;
    };
  }, [slug, books, isLoadingBooks]);

  // Catat view & muat rating tersimpan saat buku siap (sama persis dengan logic Catalog.tsx)
  useEffect(() => {
    if (!book) return;

    try {
      const savedRating = localStorage.getItem(`rated_${book.id}`);
      if (savedRating) {
        setUserRating(Number(savedRating));
        setRatingMessage(`Anda memberi rating ${savedRating}/5 bintang`);
      } else {
        setUserRating(0);
        setRatingMessage('');
      }
    } catch {
      setUserRating(0);
      setRatingMessage('');
    }

    const viewKey = `viewed_${book.id}`;
    const alreadyViewed = (() => {
      try {
        return sessionStorage.getItem(viewKey) === '1';
      } catch {
        return false;
      }
    })();

    if (!alreadyViewed) {
      setViewCount((prev) => Math.max(prev, book.readCount ?? 0) + 1);
      try {
        sessionStorage.setItem(viewKey, '1');
      } catch {}

      const numericId = extractNumericId(book.id);
      if (numericId) {
        const tableName = book.category === 'fisik' ? 'buku_fisik' : 'ebook';
        supabase
          .rpc('increment_book_view', {
            table_name: tableName,
            row_id: numericId,
          })
          .then(({ error }) => {
            if (error) console.warn('increment_book_view note:', error.message);
          });
      }
    }
  }, [book]);

  const handleRateBook = async (stars: number) => {
    if (!book || isSubmittingRating) return;
    const ratingKey = `rated_${book.id}`;
    try {
      if (localStorage.getItem(ratingKey)) {
        setRatingMessage('Anda sudah memberikan rating untuk koleksi ini.');
        return;
      }
    } catch {}

    setIsSubmittingRating(true);
    setUserRating(stars);
    try {
      localStorage.setItem(ratingKey, String(stars));
    } catch {}

    const numericId = extractNumericId(book.id);
    if (numericId) {
      const tableName = book.category === 'fisik' ? 'buku_fisik' : 'ebook';
      const { error } = await supabase.rpc('submit_book_rating', {
        table_name: tableName,
        row_id: numericId,
        stars,
      });
      if (error) {
        console.warn('submit_book_rating note:', error.message);
      }
    }

    setRatingMessage(`Terima kasih! Rating ${stars}/5 bintang tersimpan.`);
    setIsSubmittingRating(false);
  };

  const handleBeliWhatsApp = (target: Book) => {
    const namaKontributor = target.contributor?.name || 'Penulis';
    const judulBuku = target.title;
    const pesan = `Hei ${namaKontributor}, aku ingin membeli file lengkap karya dengan judul *${judulBuku}*.`;
    const nomorWA = target.contributor?.phone || '6281234567890';
    const waUrl = `https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = (target: Book) => {
    const text = `*${target.title}* — ${target.author}\n\nLihat koleksi lengkap di Portal Literasi Bone Bolango:\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (isLoadingDirect && !book) {
    return (
      <div className="min-h-screen bg-slate-50 py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="bg-white rounded-3xl p-8 border border-slate-200 grid md:grid-cols-3 gap-8">
            <div className="h-80 bg-slate-200 rounded-2xl animate-pulse" />
            <div className="md:col-span-2 space-y-4">
              <div className="h-8 w-3/4 bg-slate-200 rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-slate-200 rounded animate-pulse" />
              <div className="h-24 w-full bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-32 w-full bg-slate-100 rounded-xl animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-3xl border border-slate-200 shadow-sm p-8 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h1 className="text-xl font-extrabold text-slate-900 mb-2">
            Koleksi Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed mb-6">
            Maaf, koleksi buku atau e-book yang Anda cari tidak tersedia atau tautannya sudah berubah.
          </p>
          <Link
            to={PUBLIC_ROUTES.CATALOG}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog Koleksi
          </Link>
        </div>
      </div>
    );
  }

  const limitPages = book.maxPreviewPages || 3;
  const isLockedPage = book.isPaid && currentPage > limitPages;
  const isBukuFisik = book.category === 'fisik';
  const hasUserRated = Boolean(userRating);
  const displayRating = userRating && (!book.rating || book.rating === 0) ? userRating : book.rating ?? 0;

  const relatedBooks = books
    .filter((b) => b.id !== book.id && (b.category === book.category || b.subCategory === book.subCategory))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* BREADCRUMB */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link to={PUBLIC_ROUTES.HOME} className="hover:text-slate-900 flex items-center gap-1 font-semibold">
            <Home className="w-3.5 h-3.5" /> Beranda
          </Link>
          <span>/</span>
          <Link to={PUBLIC_ROUTES.CATALOG} className="hover:text-slate-900 font-semibold">
            Katalog Koleksi
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-bold line-clamp-1">{book.title}</span>
        </nav>

        {/* TOMBOL KEMBALI & BAGIKAN */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={PUBLIC_ROUTES.CATALOG}
            className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Katalog
          </Link>
          <button
            type="button"
            onClick={() => handleShareWhatsApp(book)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" /> Bagikan Tautan WA
          </button>
        </div>

        {/* KARTU UTAMA DETAIL ATAU READER */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {isReading ? (
            <div className="flex flex-col bg-[#525659] min-h-[75vh]">
              <div className="bg-[#323639] h-12 w-full flex justify-between items-center px-4 shadow-md z-10 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => setIsReading(false)}
                    className="text-white/90 hover:bg-white/15 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Detail
                  </button>
                  <span className="text-white text-xs truncate max-w-[240px]">
                    {book.title}.pdf
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="text-white hover:bg-white/20 p-1 rounded disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-white text-xs">
                    <input
                      type="text"
                      value={currentPage}
                      readOnly
                      className="w-8 text-center bg-black/30 border border-black/50 rounded-sm outline-none mr-1"
                    />
                    / {book.pages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => p + 1)}
                    disabled={currentPage === book.pages || isLockedPage}
                    className="text-white hover:bg-white/20 p-1 rounded disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  {!book.isPaid && book.fileUrl && (
                    <a
                      href={book.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:bg-white/20 p-1.5 rounded flex items-center gap-1 text-xs"
                      title="Buka / Unduh PDF Asli"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 flex justify-center items-start">
                {isLockedPage ? (
                  <div className="w-full max-w-2xl bg-white shadow-2xl rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center justify-center my-8">
                    <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-6">
                      <Lock className="w-8 h-8" />
                    </div>
                    <h4 className="text-xl font-extrabold text-slate-900 mb-2">
                      Pratinjau Dokumen Berakhir
                    </h4>
                    <p className="text-slate-600 mb-8 text-sm max-w-md leading-relaxed">
                      Anda telah membaca {limitPages} halaman pratinjau gratis. Silakan hubungi kontributor untuk melakukan pembelian dan mendapatkan akses file PDF seutuhnya.
                    </p>
                    <button
                      onClick={() => handleBeliWhatsApp(book)}
                      className="bg-emerald-500 text-white font-extrabold px-8 py-3.5 rounded-xl text-sm flex items-center gap-2 hover:bg-emerald-600 shadow-lg transition-all cursor-pointer"
                    >
                      <MessageCircle className="w-5 h-5" /> Hubungi Penulis via WhatsApp
                    </button>
                  </div>
                ) : (
                  <div className="w-full max-w-2xl bg-white shadow-2xl min-h-[650px] p-10 sm:p-12 relative rounded-md">
                    <div className="text-slate-800 text-sm leading-loose text-justify font-serif">
                      <h2 className="text-2xl font-bold text-center mb-10">{book.title}</h2>
                      <p className="font-bold text-lg mb-4">Bab {currentPage}: Ringkasan Isi</p>
                      <p className="mb-4">{book.description}</p>
                      <p className="text-slate-400 mt-10">
                        (Pratinjau dokumen digital {book.title} oleh {book.author}.)
                      </p>
                    </div>
                    <div className="absolute bottom-8 left-0 right-0 text-center text-xs text-slate-400 font-sans">
                      - {currentPage} -
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 md:p-10">
              <div className="flex flex-col md:flex-row gap-8">
                {/* SAMPUL BUKU */}
                <div
                  className={`w-full md:w-64 h-80 sm:h-96 rounded-2xl ${
                    book.coverUrl
                      ? 'bg-slate-900'
                      : book.coverGradient
                      ? `bg-gradient-to-tr ${book.coverGradient}`
                      : 'bg-slate-800'
                  } p-5 text-white flex flex-col justify-between shrink-0 shadow-xl relative overflow-hidden`}
                >
                  {book.coverUrl && (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/30" />
                  <span className="text-xs font-extrabold uppercase tracking-wider bg-black/50 px-3 py-1 rounded-full self-start z-10 backdrop-blur-sm">
                    {book.subCategory || book.category}
                  </span>
                  <h4 className="font-bold text-lg z-10">{book.title}</h4>
                </div>

                {/* INFORMASI LENGKAP */}
                <div className="flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <span
                      className={`px-3 py-1 text-xs font-bold uppercase rounded-lg ${
                        isBukuFisik
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isBukuFisik ? 'Buku Cetak Fisik' : 'E-Book Digital'}
                    </span>
                    {book.isPaid && (
                      <span className="text-sm font-extrabold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">
                        Rp {book.price?.toLocaleString('id-ID')}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                      <Eye className="w-3.5 h-3.5 text-slate-500" /> {viewCount} kali dilihat
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2 leading-tight">
                    {book.title}
                  </h1>
                  <p className="text-sm font-bold text-slate-500 mb-5">
                    Penulis: <span className="text-slate-800">{book.author}</span>
                  </p>

                  {isBukuFisik && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-5 flex items-start gap-3">
                      <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600 shrink-0">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="font-bold text-indigo-900 text-sm">
                          Lokasi Tersedia di Perpustakaan
                        </h5>
                        <p className="text-indigo-700 text-xs mt-1">
                          Buku cetak ini dapat dibaca dan dipinjam langsung. Lokasi:{' '}
                          <strong className="text-indigo-900">
                            {book.location || 'Rak Umum'}
                          </strong>{' '}
                          ({book.status}).
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 text-center mb-5">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Kategori</p>
                      <p className="font-extrabold text-slate-800 mt-1 text-xs">
                        {book.subCategory || book.category}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Terbit</p>
                      <p className="font-extrabold text-slate-800 mt-1 text-xs">{book.year}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Rating</p>
                      <p className="font-extrabold text-slate-800 mt-1 text-xs flex items-center justify-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {displayRating}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Dilihat</p>
                      <p className="font-extrabold text-blue-700 mt-1 text-xs">{viewCount}</p>
                    </div>
                  </div>

                  {/* WIDGET RATING INTERAKTIF */}
                  <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-slate-800">
                        Beri Rating Koleksi Ini
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        {hasUserRated ? (
                          <span className="text-emerald-700 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {ratingMessage}
                          </span>
                        ) : (
                          ratingMessage || 'Klik bintang (1–5) untuk memberi penilaian Anda'
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = (hoverStar || userRating || 0) >= star;
                        return (
                          <button
                            key={star}
                            type="button"
                            disabled={hasUserRated || isSubmittingRating}
                            onMouseEnter={() => !hasUserRated && setHoverStar(star)}
                            onMouseLeave={() => setHoverStar(0)}
                            onClick={() => handleRateBook(star)}
                            className={`p-1 transition-transform ${
                              hasUserRated ? 'cursor-default' : 'cursor-pointer hover:scale-110'
                            }`}
                            aria-label={`Beri ${star} bintang`}
                          >
                            <Star
                              className={`w-5 h-5 transition-colors ${
                                active ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mb-2">
                    Sinopsis & Informasi Koleksi
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed mb-8">
                    {book.description}
                  </p>

                  <div className="flex flex-wrap gap-3 mt-auto">
                    {!isBukuFisik ? (
                      <>
                        <button
                          onClick={() => setIsReading(true)}
                          className="bg-slate-900 text-white px-6 py-3.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-md cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                          {book.isPaid ? 'Baca File Preview (Gratis)' : 'Buka PDF E-Book'}
                        </button>

                        {!book.isPaid && book.fileUrl && (
                          <a
                            href={book.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-blue-600 text-white px-6 py-3.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-md"
                          >
                            <ExternalLink className="w-4 h-4" /> Buka Dokumen Asli
                          </a>
                        )}

                        {book.isPaid && (
                          <button
                            onClick={() => handleBeliWhatsApp(book)}
                            className="bg-emerald-500 text-white px-6 py-3.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-emerald-600 transition-all shadow-md cursor-pointer"
                          >
                            <MessageCircle className="w-5 h-5" /> Beli via WhatsApp
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => setIsReading(true)}
                        className="bg-slate-100 text-slate-700 border border-slate-200 px-6 py-3.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-200 transition-all cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" /> Lihat Ringkasan Buku
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* KOLEKSI TERKAIT */}
        {relatedBooks.length > 0 && (
          <section className="pt-4">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">
              Koleksi Terkait Lainnya
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedBooks.map((item) => (
                <Link
                  key={item.id}
                  to={`/katalog/koleksi/${getBookSlug(item)}`}
                  className="bg-white rounded-2xl p-4 border border-slate-200 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 mb-2">
                      {item.subCategory || item.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-blue-700">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{item.author}</p>
                  </div>
                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-bold text-blue-600">
                      {item.isPaid ? `Rp ${item.price?.toLocaleString('id-ID')}` : 'Gratis'}
                    </span>
                    <span className="font-bold text-slate-700 group-hover:underline">
                      Lihat →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

