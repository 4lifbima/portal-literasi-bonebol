export interface Book {
  id: string;
  title: string;
  author: string;
  category: 'fisik' | 'ebook' | 'lokal';
  rating: number;
  pages: number;
  year: number;
  status: 'Tersedia' | 'Dipinjam' | 'Digital';
  description: string;
  location?: string;
  coverGradient: string;
}

export const BOOKS_DATA: Book[] = [
  {
    id: '1',
    title: 'Sejarah & Kebudayaan Suwawa',
    author: 'Tim Peneliti Daerah',
    category: 'lokal',
    rating: 4.9,
    pages: 240,
    year: 2022,
    status: 'Tersedia',
    description: 'Mengkaji rekam jejak peradaban, adat istiadat, serta peninggalan bersejarah di wilayah Bone Bolango.',
    location: 'Rak A3 - Sejarah Lokal',
    coverGradient: 'from-[#0f172a] to-[#1e3a8a]'
  },
  {
    id: '2',
    title: 'Pengembangan Ekonomi Pesisir Gorontalo',
    author: 'Dr. H. Ramlan Mahmud',
    category: 'ebook',
    rating: 4.8,
    pages: 185,
    year: 2023,
    status: 'Digital',
    description: 'Panduan strategis potensi maritim dan perikanan di wilayah pesisir Kabupaten Bone Bolango.',
    coverGradient: 'from-blue-900 to-indigo-700'
  },
  {
    id: '3',
    title: 'Inovasi Pertanian Organik Modern',
    author: 'Ir. Suparno M.Sc',
    category: 'fisik',
    rating: 4.7,
    pages: 310,
    year: 2021,
    status: 'Tersedia',
    description: 'Teknik budidaya tanaman pangan ramah lingkungan untuk meningkatkan hasil panen petani daerah.',
    location: 'Rak B1 - Pertanian',
    coverGradient: 'from-emerald-900 to-teal-800'
  },
  {
    id: '4',
    title: 'Cerita Rakyat & Legenda Bone Bolango',
    author: 'Dinas Kebudayaan Daerah',
    category: 'lokal',
    rating: 5.0,
    pages: 120,
    year: 2020,
    status: 'Digital',
    description: 'Kumpulan dongeng tutur dan legenda rakyat yang diturunkan antar generasi di Gorontalo.',
    coverGradient: 'from-amber-900 to-orange-800'
  },
  {
    id: '5',
    title: 'Dasar-Dasar Pemrograman Web React',
    author: 'Eko Prasetyo',
    category: 'ebook',
    rating: 4.9,
    pages: 280,
    year: 2024,
    status: 'Digital',
    description: 'Panduan praktis membangun aplikasi web modern menggunakan React, TypeScript, dan Tailwind CSS.',
    coverGradient: 'from-slate-900 to-blue-950'
  },
  {
    id: '6',
    title: 'Tata Kelola Arsip Pemerintah Daerah',
    author: 'Dra. Hj. Maryam Poma',
    category: 'fisik',
    rating: 4.6,
    pages: 195,
    year: 2022,
    status: 'Dipinjam',
    description: 'Standar operasional manajemen kearsipan untuk efisiensi administrasi dinas dan instansi.',
    location: 'Rak C2 - Pemerintahan',
    coverGradient: 'from-slate-800 to-slate-950'
  }
];