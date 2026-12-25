import React, { useState } from 'react';
import { X, BookOpen, ShoppingCart, Lock, ChevronLeft, ChevronRight } from 'lucide-react';

interface Book {
  id: number;
  title: string;
  author: string;
  type: 'fisik' | 'ebook-gratis' | 'ebook-berbayar';
  coverUrl: string;
  synopsis: string;
  price?: number;
  totalPages: number;
  maxPreviewPages?: number; // Hanya untuk e-book berbayar
}

interface DetailBukuModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function DetailBukuModal({ book, isOpen, onClose }: DetailBukuModalProps) {
  const [isReading, setIsReading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  if (!isOpen || !book) return null;

  const handleClose = () => {
    setIsReading(false);
    setCurrentPage(1);
    onClose();
  };

  const isLocked = book.type === 'ebook-berbayar' && book.maxPreviewPages && currentPage > book.maxPreviewPages;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Overlay Background */}
      <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm" onClick={handleClose}></div>
      
      {/* Modal Content */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-extrabold text-slate-900 text-sm">
            {isReading ? `Membaca: ${book.title}` : 'Detail Koleksi'}
          </h3>
          <button onClick={handleClose} className="p-1.5 bg-slate-200 text-slate-600 hover:bg-slate-300 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ---------------- TAMPILAN PEMBACA (READER) ---------------- */}
        {isReading ? (
          <div className="flex-1 flex flex-col p-6 overflow-y-auto bg-slate-100">
            {isLocked ? (
              // Tampilan Terkunci (Paywall)
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white rounded-xl border border-rose-100 shadow-sm">
                <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4">
                  <Lock className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-extrabold text-slate-900 mb-2">Halaman Terkunci</h4>
                <p className="text-slate-500 mb-6 text-sm max-w-md">
                  Anda telah mencapai batas halaman pratinjau gratis. Beli e-book ini untuk membaca keseluruhan naskah hingga halaman {book.totalPages}.
                </p>
                <button className="bg-amber-500 text-slate-900 font-extrabold px-8 py-3 rounded-xl flex items-center gap-2 hover:bg-amber-600">
                  <ShoppingCart className="w-5 h-5" /> Beli E-Book (Rp {book.price?.toLocaleString('id-ID')})
                </button>
              </div>
            ) : (
              // Tampilan Baca Naskah
              <div className="flex-1 bg-white p-8 rounded-xl shadow-sm border border-slate-200 min-h-[400px]">
                <p className="text-slate-400 text-xs mb-4 text-center">-- Halaman {currentPage} --</p>
                <div className="text-slate-800 text-sm leading-relaxed text-justify">
                  {/* Di sini integrasi dengan PDF Viewer / Teks naskah Anda nantinya */}
                  <p>Ini adalah simulasi teks naskah untuk halaman {currentPage} dari buku <strong>{book.title}</strong>. Jika ini adalah aplikasi nyata, bagian ini akan merender file PDF dokumen atau teks e-book menggunakan library seperti react-pdf.</p>
                </div>
              </div>
            )}

            {/* Navigasi Pagination Pembaca */}
            <div className="flex justify-between items-center mt-4">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold disabled:opacity-50 flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Sebelumnya
              </button>
              <span className="text-xs font-bold text-slate-500">
                {currentPage} / {book.totalPages}
              </span>
              <button 
                onClick={() => setCurrentPage(p => p + 1)}
                disabled={Boolean (currentPage === book.totalPages || isLocked)}
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold disabled:opacity-50 flex items-center gap-1"
              >
                Selanjutnya <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          
        /* ---------------- TAMPILAN DETAIL BUKU ---------------- */
          <div className="flex-1 overflow-y-auto p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <img src={book.coverUrl} alt={book.title} className="w-40 h-56 object-cover rounded-xl shadow-md border border-slate-200" />
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-md ${
                    book.type === 'fisik' ? 'bg-blue-100 text-blue-700' : 
                    book.type === 'ebook-gratis' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {book.type.replace('-', ' ')}
                  </span>
                  {book.type === 'ebook-berbayar' && (
                    <span className="text-xs font-extrabold text-amber-600">Rp {book.price?.toLocaleString('id-ID')}</span>
                  )}
                </div>
                
                <h2 className="text-2xl font-extrabold text-slate-900 mb-1">{book.title}</h2>
                <p className="text-sm font-bold text-slate-500 mb-4">Karya: {book.author}</p>
                
                <h4 className="text-xs font-bold text-slate-900 mb-1 border-b border-slate-100 pb-1">Sinopsis</h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-6">
                  {book.synopsis}
                </p>

                {/* Tombol Aksi Sesuai Tipe Buku */}
                <div className="flex flex-wrap gap-3">
                  {book.type === 'fisik' && (
                    <button onClick={() => setIsReading(true)} className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-slate-800">
                      <BookOpen className="w-4 h-4" /> Preview Buku (Daftar Isi)
                    </button>
                  )}
                  
                  {book.type === 'ebook-gratis' && (
                    <button onClick={() => setIsReading(true)} className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-emerald-700">
                      <BookOpen className="w-4 h-4" /> Baca E-Book Sekarang
                    </button>
                  )}

                  {book.type === 'ebook-berbayar' && (
                    <>
                      <button onClick={() => setIsReading(true)} className="bg-slate-100 text-slate-700 border border-slate-200 px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-slate-200">
                        <BookOpen className="w-4 h-4" /> Baca Preview Gratis
                      </button>
                      <button className="bg-amber-500 text-slate-900 px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-amber-600 shadow-sm">
                        <ShoppingCart className="w-4 h-4" /> Beli Full (Rp {book.price?.toLocaleString('id-ID')})
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}