import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Eye, Star } from 'lucide-react';
import { getBookSlug } from '../utils/slugHelper';

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  subCategory?: string;
  rating: number;
  pages: number;
  year: number;
  status: string;
  description: string;
  location?: string;
  coverGradient?: string;
  coverUrl?: string;
  fileUrl?: string;
  isPaid: boolean;
  price?: number;
  readCount: number;
  downloadCount: number;
  sellsCount?: number;
  maxPreviewPages?: number;
  contributor?: {
    id: string;
    name: string;
    avatar: string;
    bio: string;
    institution: string;
    totalWorks: number;
    phone?: string;
    comments: { id: string; user: string; text: string; date: string }[];
  };
}

interface CatalogProps {
  filterCategory?: string;
  initialSearch?: string;
  customBooks: Book[];
}

export default function Catalog({
  filterCategory = 'semua',
  initialSearch = '',
  customBooks,
}: CatalogProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') ?? initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('kategori') ?? filterCategory
  );
  const [selectedSubCategory, setSelectedSubCategory] = useState(
    searchParams.get('genre') ?? 'semua'
  );

  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('kategori');
    const genreParam = searchParams.get('genre');
    setSearchTerm(qParam !== null ? qParam : initialSearch);
    setSelectedCategory(catParam !== null ? catParam : filterCategory);
    setSelectedSubCategory(genreParam !== null ? genreParam : 'semua');
  }, [initialSearch, filterCategory, searchParams]);

  const updateUrlParams = (nextQ: string, nextCat: string, nextGenre: string) => {
    const params = new URLSearchParams();
    if (nextQ) params.set('q', nextQ);
    if (nextCat && nextCat !== 'semua') params.set('kategori', nextCat);
    if (nextGenre && nextGenre !== 'semua') params.set('genre', nextGenre);
    setSearchParams(params, { replace: true });
  };

  const getDisplayViews = (book: Book) => book.readCount ?? 0;
  const getDisplayRating = (book: Book) => book.rating ?? 0;

  const availableSubCategories = Array.from(
    new Set(customBooks.map((b) => b.subCategory).filter(Boolean))
  ) as string[];

  // Filter Buku berdasarkan Search, Kategori Utama, & Genre/Sub-Kategori
  const filteredBooks = customBooks.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'semua' || book.category === selectedCategory;
    const matchesSub = selectedSubCategory === 'semua' || book.subCategory === selectedSubCategory;
    return matchesSearch && matchesCategory && matchesSub;
  });

  const handleOpenBook = (book: Book) => {
    navigate(`/katalog/koleksi/${getBookSlug(book)}`);
  };

  return (
    <section className="py-12 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* HEADER & PENCARIAN */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a]">
              Katalog Perpustakaan & E-Book
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Temukan buku fisik, karya lokal, dan e-book digital Kabupaten Bone Bolango.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari judul buku atau penulis..."
                value={searchTerm}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchTerm(val);
                  updateUrlParams(val, selectedCategory, selectedSubCategory);
                }}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600 shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* TAB KATEGORI UTAMA */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {['semua', 'ebook', 'lokal', 'fisik'].map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedSubCategory('semua');
                updateUrlParams(searchTerm, cat, 'semua');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cat === 'semua'
                ? `Semua Koleksi (${customBooks.length})`
                : cat === 'fisik'
                ? 'Buku Fisik'
                : cat === 'lokal'
                ? 'Karya Lokal'
                : 'E-Book'}
            </button>
          ))}
        </div>

        {/* FILTER GENRE / SUB-KATEGORI DINAMIS */}
        {availableSubCategories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-4 no-scrollbar">
            <span className="text-[11px] font-bold text-slate-400 mr-1 shrink-0">Genre:</span>
            <button
              onClick={() => {
                setSelectedSubCategory('semua');
                updateUrlParams(searchTerm, selectedCategory, 'semua');
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedSubCategory === 'semua'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Semua Genre
            </button>
            {availableSubCategories.map((sub) => (
              <button
                key={sub}
                onClick={() => {
                  setSelectedSubCategory(sub);
                  updateUrlParams(searchTerm, selectedCategory, sub);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedSubCategory === sub
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* GRID DAFTAR BUKU */}
        {filteredBooks.length > 0 ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredBooks.map((b) => (
              <div
                key={b.id}
                onClick={() => handleOpenBook(b)}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:shadow-lg transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div
                    className={`h-52 rounded-xl ${
                      b.coverUrl
                        ? 'bg-slate-900'
                        : b.coverGradient
                        ? `bg-gradient-to-tr ${b.coverGradient}`
                        : 'bg-slate-800'
                    } p-4 text-white flex flex-col justify-between mb-4 relative overflow-hidden shadow-inner`}
                  >
                    {b.coverUrl && (
                      <img
                        src={b.coverUrl}
                        alt={b.title}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/30" />

                    <div className="flex justify-between items-center z-10 gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-black/50 backdrop-blur-sm px-2.5 py-0.5 rounded-full truncate">
                        {b.subCategory || (b.category === 'fisik' ? 'Fisik' : b.category)}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] font-bold bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full shrink-0">
                        <Star className="w-3 h-3 fill-slate-900" /> {getDisplayRating(b)}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm line-clamp-2 z-10 drop-shadow">{b.title}</h3>
                  </div>

                  <p className="text-xs font-semibold text-slate-800">{b.author}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {b.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <span
                      className={`text-xs font-extrabold ${
                        b.isPaid ? 'text-emerald-600' : 'text-blue-600'
                      }`}
                    >
                      {b.isPaid ? `Rp ${b.price?.toLocaleString('id-ID')}` : 'Gratis'}
                    </span>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <Eye className="w-3 h-3" /> {getDisplayViews(b)} dilihat
                    </p>
                  </div>

                  <span className="px-3 py-1.5 bg-slate-900 group-hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0">
                    Lihat Detail
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-sm font-bold text-slate-700">
              Tidak ada buku yang cocok dengan pencarian Anda.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Coba kata kunci lain atau pilih kategori "Semua Koleksi".
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
