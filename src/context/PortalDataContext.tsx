import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
import type { Book } from '../components/Catalog';
import type { BeritaRecord } from '../components/Berita';

export interface PortalStats {
  totalFisik: number;
  totalEbook: number;
  totalKunjungan: number;
}

interface PortalDataContextValue {
  books: Book[];
  dbNews: BeritaRecord[];
  stats: PortalStats;
  isLoadingBooks: boolean;
  refreshPublicData: () => Promise<void>;
}

const PortalDataContext = createContext<PortalDataContextValue | null>(null);

export function mapFisikToBook(b: any): Book {
  return {
    id: `fisik-${b.id}`,
    title: b.judul || 'Tanpa Judul',
    author: b.penulis || 'Penulis Anonim',
    category: 'fisik',
    subCategory: b.kategori || 'Umum',
    rating: Number(b.rating) || 4.8,
    pages: 200,
    year: new Date().getFullYear(),
    status: (b.stok || 0) > 0 ? `Tersedia (${b.stok} unit)` : 'Sedang Dipinjam',
    description: `Koleksi buku cetak kategori ${b.kategori || 'Umum'} dengan kode barcode ${b.kode_barcode}. Tersedia di ${b.lokasi_rak || 'Rak Utama'}.`,
    location: b.lokasi_rak || 'Rak Utama',
    coverUrl: b.cover_url || '',
    coverGradient: 'from-slate-800 to-blue-950',
    isPaid: false,
    readCount: Number(b.views) || 0,
    downloadCount: 0,
  };
}

export function mapEbookToBook(e: any): Book {
  const isMuatanLokal = ['Lokal', 'Karya Lokal', 'Sejarah Daerah'].includes(e.kategori);
  return {
    id: `ebook-${e.id}`,
    title: e.judul || 'E-Book Digital',
    author: e.penulis || e.pengunggah || 'Kontributor Daerah',
    category: isMuatanLokal ? 'lokal' : 'ebook',
    subCategory: e.kategori || 'E-Book Umum',
    rating: Number(e.rating) || 4.9,
    pages: e.halaman || 120,
    year: new Date().getFullYear(),
    status: 'Digital',
    description:
      e.deskripsi ||
      `Publikasi digital kategori ${e.kategori || 'Umum'} oleh ${e.pengunggah || 'Kontributor Perpustakaan'}.`,
    coverUrl: e.cover_url || '',
    fileUrl: e.file_url || '',
    coverGradient: isMuatanLokal ? 'from-amber-900 to-orange-950' : 'from-emerald-900 to-teal-900',
    isPaid: Boolean(e.is_paid || (e.harga && e.harga > 0)),
    price: e.harga || 0,
    readCount: e.jumlah_baca || 0,
    downloadCount: e.jumlah_unduh || 0,
    contributor: {
      id: `c-${e.id}`,
      name: e.pengunggah || 'Kontributor Daerah',
      avatar: '',
      bio: 'Kontributor aktif Portal Literasi Daerah.',
      institution: 'Perpustakaan Daerah',
      totalWorks: 1,
      phone: e.no_wa || '6281234567890',
      comments: [],
    },
  };
}

export function PortalDataProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [dbNews, setDbNews] = useState<BeritaRecord[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [stats, setStats] = useState<PortalStats>({
    totalFisik: 0,
    totalEbook: 0,
    totalKunjungan: 0,
  });

  const refreshPublicData = useCallback(async () => {
    setIsLoadingBooks(true);
    try {
      const { data: fisikData } = await supabase
        .from('buku_fisik')
        .select('*')
        .order('id', { ascending: false });

      const { data: ebookData } = await supabase
        .from('ebook')
        .select('*')
        .eq('status', 'Disetujui')
        .order('id', { ascending: false });

      const { count: tamuCount } = await supabase
        .from('buku_tamu')
        .select('*', { count: 'exact', head: true });

      const { data: beritaData } = await supabase
        .from('berita')
        .select('*')
        .order('id', { ascending: false });

      if (beritaData) {
        setDbNews(
          beritaData.filter(
            (n: BeritaRecord) => !n.status || n.status.toLowerCase() === 'publikasi'
          )
        );
      }

      const mappedFisik: Book[] = (fisikData || []).map(mapFisikToBook);
      const mappedEbook: Book[] = (ebookData || []).map(mapEbookToBook);

      setBooks([...mappedFisik, ...mappedEbook]);

      const totalStokFisik = (fisikData || []).reduce(
        (sum: number, item: any) => sum + (Number(item.stok) || 0),
        0
      );
      setStats({
        totalFisik: totalStokFisik,
        totalEbook: mappedEbook.length,
        totalKunjungan: tamuCount || 0,
      });
    } catch (err) {
      console.error('Gagal memuat data portal publik:', err);
    } finally {
      setIsLoadingBooks(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  return (
    <PortalDataContext.Provider
      value={{ books, dbNews, stats, isLoadingBooks, refreshPublicData }}
    >
      {children}
    </PortalDataContext.Provider>
  );
}

export function usePortalData() {
  const ctx = useContext(PortalDataContext);
  if (!ctx) {
    throw new Error('usePortalData harus digunakan di dalam PortalDataProvider');
  }
  return ctx;
}

