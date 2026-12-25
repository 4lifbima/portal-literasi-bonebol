import React, { useState, useEffect } from 'react';
import {
  Upload, FileText, Settings, CheckCircle,
  Clock, XCircle, Eye, Trash2, Send, AlertCircle,
  Sparkles, DollarSign, Phone, Image as ImageIcon, Link as LinkIcon,
  RefreshCw, Edit3, X, BookOpen
} from 'lucide-react';
import { supabase } from '../supabase';

interface PanelKontributorProps {
  activeMenu: string;
  user: { name: string; role: 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus'; username?: string };
  onUpdateUser?: (patch: Partial<{ name: string; username?: string }>) => void;
}

const DEFAULT_DDC = '000 - Karya Umum';

export default function PanelKontributor({ activeMenu, user, onUpdateUser }: PanelKontributorProps) {
  const [karyaList, setKaryaList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('semua');

  // State Profil Kontributor (persisten per akun di localStorage)
  const storageKey = `profil_kontributor_${user.username || user.name}`;
  const [profilForm, setProfilForm] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      nama: user.name,
      instansi: 'Kontributor Literasi Bone Bolango',
      wa: '6281234567890',
      bio: 'Penulis dan pegiat literasi daerah Kabupaten Bone Bolango.'
    };
  });
  const [profilSaved, setProfilSaved] = useState(false);

  // State Form Ajukan / Edit E-Book
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formKarya, setFormKarya] = useState({
    judul: '',
    kategori: DEFAULT_DDC,
    halaman: '60',
    deskripsi: '',
    coverUrl: '',
    fileUrl: '',
    isPaid: false,
    harga: '',
    noWa: profilForm.wa || ''
  });
  const [uploadingField, setUploadingField] = useState<'coverUrl' | 'fileUrl' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // State Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; judul: string } | null>(null);

  const normalizeWa = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (!digits) return '';
    return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  };

  // Helper kirim notifikasi otomatis ke Panel Petugas
  const kirimNotifPetugas = async (
    judul: string,
    pesan: string,
    tipe: 'info' | 'success' | 'warning' = 'info'
  ) => {
    try {
      await supabase.from('notifikasi').insert([
        {
          target_role: 'petugas',
          judul,
          pesan,
          tipe,
          is_read: false,
        },
      ]);
    } catch (err) {
      console.warn('Gagal mengirim notifikasi:', err);
    }
  };

  const fetchMyKarya = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ebook')
        .select('*')
        .eq('pengunggah', user.name)
        .order('id', { ascending: false });

      if (!error && data) {
        setKaryaList(data);
      }
    } catch (err) {
      console.error('Gagal mengambil daftar karya:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyKarya();
  }, [activeMenu, user.name]);

  // Upload file ke Supabase Storage (cukup salah satu: file perangkat ATAU link URL)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'coverUrl' | 'fileUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSubmitMessage(null);
    setUploadingField(field);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
      const folder = field === 'coverUrl' ? 'covers' : 'pdfs';

      const { error: uploadError } = await supabase.storage
        .from('ebooks')
        .upload(`${folder}/${fileName}`, file);

      if (uploadError) {
        setSubmitMessage({
          type: 'error',
          text: 'Gagal mengunggah ke storage bucket — pastikan bucket "ebooks" aktif di Supabase, atau tempelkan tautan Google Drive / URL pada kolom di atas.'
        });
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('ebooks')
        .getPublicUrl(`${folder}/${fileName}`);

      if (publicUrlData?.publicUrl) {
        setFormKarya((prev) => ({ ...prev, [field]: publicUrlData.publicUrl }));
      }
    } finally {
      setUploadingField(null);
    }
  };

  const handleAjukanKarya = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMessage(null);

    if (uploadingField) {
      setSubmitMessage({
        type: 'error',
        text: 'Mohon tunggu hingga proses unggah file selesai sebelum mengajukan karya.'
      });
      return;
    }

    // Validasi: Cukup salah satu (Link URL ATAU file PDF yang sudah diunggah dari perangkat)
    if (!formKarya.fileUrl.trim()) {
      setSubmitMessage({
        type: 'error',
        text: 'Mohon lampirkan naskah PDF — cukup isi tautan/URL ATAU pilih file PDF dari perangkat Anda.'
      });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      judul: formKarya.judul.trim(),
      penulis: profilForm.nama.trim() || user.name,
      pengunggah: user.name,
      kategori: formKarya.kategori,
      halaman: Number(formKarya.halaman) || 50,
      deskripsi: formKarya.deskripsi.trim(),
      cover_url: formKarya.coverUrl.trim() || null,
      file_url: formKarya.fileUrl.trim() || null,
      is_paid: formKarya.isPaid,
      harga: formKarya.isPaid ? Number(formKarya.harga) || 0 : 0,
      no_wa: normalizeWa(formKarya.noWa || profilForm.wa),
      status: 'Pending'
    };

    const { error } = editingId
      ? await supabase.from('ebook').update(payload).eq('id', editingId)
      : await supabase.from('ebook').insert([payload]);

    setIsSubmitting(false);

    if (error) {
      setSubmitMessage({ type: 'error', text: 'Gagal menyimpan karya: ' + error.message });
    } else {
      await kirimNotifPetugas(
        editingId ? 'Revisi E-Book Masuk' : 'Pengajuan E-Book Baru',
        `${user.name} ${editingId ? 'mengirim ulang revisi' : 'mengajukan'} naskah "${formKarya.judul.trim()}" untuk dimoderasi.`,
        'info'
      );

      setSubmitMessage({
        type: 'success',
        text: editingId
          ? 'Revisi karya berhasil dikirim ulang ke antrean Moderasi Petugas!'
          : 'Karya berhasil diajukan! Naskah Anda kini masuk ke antrean Moderasi Petugas Perpustakaan.'
      });
      setEditingId(null);
      setFormKarya({
        judul: '',
        kategori: DEFAULT_DDC,
        halaman: '60',
        deskripsi: '',
        coverUrl: '',
        fileUrl: '',
        isPaid: false,
        harga: '',
        noWa: profilForm.wa || ''
      });
      fetchMyKarya();
    }
  };

  const handleMulaiEdit = (item: any) => {
    setEditingId(item.id);
    setSubmitMessage(null);
    setFormKarya({
      judul: item.judul || '',
      kategori: item.kategori || DEFAULT_DDC,
      halaman: String(item.halaman || 60),
      deskripsi: item.deskripsi || '',
      coverUrl: item.cover_url || '',
      fileUrl: item.file_url || '',
      isPaid: Boolean(item.is_paid),
      harga: item.harga ? String(item.harga) : '',
      noWa: item.no_wa || profilForm.wa || ''
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await supabase.from('ebook').delete().eq('id', deleteTarget.id);
    await kirimNotifPetugas(
      'Pengajuan E-Book Dibatalkan',
      `${user.name} menghapus pengajuan naskah "${deleteTarget.judul}".`,
      'warning'
    );
    setDeleteTarget(null);
    fetchMyKarya();
  };

  const totalDisetujui = karyaList.filter((k) => k.status === 'Disetujui').length;
  const totalPending = karyaList.filter((k) => k.status === 'Pending').length;
  const totalDitolak = karyaList.filter((k) => k.status === 'Ditolak').length;
  const totalPembaca = karyaList.reduce((sum, k) => sum + (Number(k.jumlah_baca) || 0), 0);

  const filteredKarya = karyaList.filter((k) =>
    filterStatus === 'semua' ? true : k.status?.toLowerCase() === filterStatus.toLowerCase()
  );

  const isFormMode = activeMenu === 'ajukan' || editingId !== null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <h3 className="text-base font-extrabold text-slate-900 mb-2">Batalkan & Hapus Pengajuan?</h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              Naskah <strong>"{deleteTarget.judul}"</strong> akan dihapus dari daftar pengajuan Anda. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Ya, Hapus Naskah
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. RINGKASAN (OVERVIEW) */}
      {activeMenu === 'overview-kontributor' && !editingId && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 to-blue-950 rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Portal Kontributor Literasi
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold">Selamat Datang, {profilForm.nama}</h2>
              <p className="text-xs text-slate-300 mt-1">
                {profilForm.instansi} • Publikasikan karya tulis, modul, atau arsip kebudayaan daerah untuk dibaca masyarakat luas.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-3 text-xs shrink-0">
              <p className="text-slate-300">Status Akun</p>
              <p className="font-extrabold text-emerald-400 text-sm mt-0.5">Kontributor Aktif</p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Tayang Publik</p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">{totalDisetujui}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Menunggu Moderasi</p>
                <p className="text-2xl font-extrabold text-amber-600 mt-1">{totalPending}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Perlu Revisi</p>
                <p className="text-2xl font-extrabold text-rose-600 mt-1">{totalDitolak}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Total Pembaca</p>
                <p className="text-2xl font-extrabold text-blue-600 mt-1">{totalPembaca}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-sm font-extrabold text-slate-900 mb-4">Riwayat Pengajuan Terbaru</h3>
            {karyaList.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Belum ada karya yang diajukan. Pilih menu <strong>Ajukan E-Book Baru</strong> di sebelah kiri untuk mulai menerbitkan karya.
              </div>
            ) : (
              <div className="space-y-3">
                {karyaList.slice(0, 4).map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.judul}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Kategori: {item.kategori} • {item.is_paid ? `Berbayar (Rp ${Number(item.harga).toLocaleString('id-ID')})` : 'Gratis untuk Umum'}
                      </p>
                      {item.status === 'Ditolak' && item.catatan_penolakan && (
                        <p className="text-[11px] text-rose-600 font-semibold mt-1">
                          Catatan Petugas: {item.catatan_penolakan}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-center">
                      {item.status === 'Ditolak' && (
                        <button
                          onClick={() => handleMulaiEdit(item)}
                          className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Revisi
                        </button>
                      )}
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                        item.status === 'Disetujui'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'Ditolak'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. AJUKAN / REVISI E-BOOK */}
      {isFormMode && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-600" />
                {editingId ? 'Revisi & Ajukan Ulang Karya' : 'Ajukan E-Book / Karya Baru'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Lengkapi detail naskah di bawah ini. Karya akan diverifikasi oleh Petugas Perpustakaan sebelum tayang di Katalog Publik.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setFormKarya({
                    judul: '',
                    kategori: DEFAULT_DDC,
                    halaman: '60',
                    deskripsi: '',
                    coverUrl: '',
                    fileUrl: '',
                    isPaid: false,
                    harga: '',
                    noWa: profilForm.wa || ''
                  });
                }}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Batal Revisi
              </button>
            )}
          </div>

          {submitMessage && (
            <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              submitMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitMessage.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <form onSubmit={handleAjukanKarya} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Judul Buku / Karya Tulis *</label>
                  <input
                    type="text"
                    required
                    value={formKarya.judul}
                    onChange={(e) => setFormKarya({ ...formKarya, judul: e.target.value })}
                    placeholder="Contoh: Sejarah Perjuangan Masyarakat Suwawa"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kategori / Klasifikasi DDC (INLISLite) *</label>
                    <select
                      value={formKarya.kategori}
                      onChange={(e) => setFormKarya({ ...formKarya, kategori: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-blue-600"
                    >
                      <option value="000 - Karya Umum">000 - Karya Umum, Informasi & Ilmu Komputer</option>
                      <option value="100 - Filsafat">100 - Filsafat & Psikologi</option>
                      <option value="200 - Agama">200 - Agama</option>
                      <option value="300 - Ilmu Sosial">300 - Ilmu Sosial</option>
                      <option value="400 - Bahasa">400 - Bahasa</option>
                      <option value="500 - Ilmu Murni">500 - Ilmu Murni (Sains & Matematika)</option>
                      <option value="600 - Ilmu Terapan">600 - Ilmu Terapan & Teknologi</option>
                      <option value="700 - Kesenian">700 - Kesenian, Hiburan & Olahraga</option>
                      <option value="800 - Kesusastraan">800 - Kesusastraan / Sastra</option>
                      <option value="900 - Sejarah">900 - Sejarah & Geografi</option>
                    </select>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Tidak yakin memilih kelas DDC? Pilih yang paling mendekati—petugas dapat membantu menyesuaikan saat verifikasi.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Jumlah Halaman</label>
                    <input
                      type="number"
                      min={1}
                      value={formKarya.halaman}
                      onChange={(e) => setFormKarya({ ...formKarya, halaman: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sinopsis / Ringkasan Isi Karya *</label>
                  <textarea
                    rows={4}
                    required
                    value={formKarya.deskripsi}
                    onChange={(e) => setFormKarya({ ...formKarya, deskripsi: e.target.value })}
                    placeholder="Tuliskan ringkasan materi, tujuan penulisan, dan manfaat buku bagi pembaca..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-blue-600" /> Sampul / Cover (Link atau File)
                    </label>
                    <input
                      type="url"
                      value={formKarya.coverUrl}
                      onChange={(e) => setFormKarya({ ...formKarya, coverUrl: e.target.value })}
                      placeholder="Tempel link gambar (kosongkan jika unggah file)"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'coverUrl')}
                      className="mt-1.5 text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {uploadingField === 'coverUrl' && (
                      <p className="text-[11px] text-blue-600 font-semibold mt-1">Mengunggah file cover...</p>
                    )}
                    {formKarya.coverUrl && uploadingField !== 'coverUrl' && (
                      <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                        ✓ Cover siap digunakan (cukup salah satu).
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <LinkIcon className="w-3.5 h-3.5 text-blue-600" /> Naskah PDF (Link atau File) *
                    </label>
                    <input
                      type="url"
                      value={formKarya.fileUrl}
                      onChange={(e) => setFormKarya({ ...formKarya, fileUrl: e.target.value })}
                      placeholder="Tempel link PDF (kosongkan jika unggah file)"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => handleFileUpload(e, 'fileUrl')}
                      className="mt-1.5 text-[11px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {uploadingField === 'fileUrl' && (
                      <p className="text-[11px] text-blue-600 font-semibold mt-1">Mengunggah file PDF...</p>
                    )}
                    {formKarya.fileUrl && uploadingField !== 'fileUrl' && (
                      <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                        ✓ File/tautan PDF siap diajukan.
                      </p>
                    )}
                  </div>
                </div>

                {/* OPSI LISENSI: GRATIS ATAU BERBAYAR */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-emerald-600" /> Model Akses Publikasi
                      </p>
                      <p className="text-[11px] text-slate-500">Pilih apakah E-Book dapat dibaca gratis atau berbayar langsung ke penulis.</p>
                    </div>
                    <select
                      value={formKarya.isPaid ? 'berbayar' : 'gratis'}
                      onChange={(e) => setFormKarya({ ...formKarya, isPaid: e.target.value === 'berbayar' })}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800"
                    >
                      <option value="gratis">Gratis (Akses Terbuka)</option>
                      <option value="berbayar">Berbayar (Preview 3 Halaman)</option>
                    </select>
                  </div>

                  {formKarya.isPaid && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Harga Karya (Rp) *</label>
                        <input
                          type="number"
                          required
                          min={1000}
                          value={formKarya.harga}
                          onChange={(e) => setFormKarya({ ...formKarya, harga: e.target.value })}
                          placeholder="Contoh: 35000"
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" /> No. WhatsApp Pemesanan *
                        </label>
                        <input
                          type="text"
                          required
                          value={formKarya.noWa}
                          onChange={(e) => setFormKarya({ ...formKarya, noWa: e.target.value })}
                          placeholder="081234567890"
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || uploadingField !== null}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSubmitting
                        ? 'Mengirim Naskah...'
                        : editingId
                        ? 'Kirim Ulang Revisi ke Moderasi'
                        : 'Kirim Pengajuan ke Moderasi'}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* PRATINJAU KARTU KATALOG */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <p className="text-xs font-extrabold text-slate-800">Pratinjau Tampilan di Katalog Publik</p>
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <div className="h-44 rounded-xl bg-gradient-to-tr from-emerald-900 to-teal-900 p-4 text-white flex flex-col justify-between mb-3 relative overflow-hidden">
                  {formKarya.coverUrl && (
                    <img
                      src={formKarya.coverUrl}
                      alt="Preview Cover"
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/30" />
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-black/50 px-2.5 py-0.5 rounded-full self-start z-10">
                    {formKarya.kategori}
                  </span>
                  <h4 className="font-bold text-sm line-clamp-2 z-10">
                    {formKarya.judul || 'Judul Karya Anda'}
                  </h4>
                </div>
                <p className="text-xs font-bold text-slate-800">{profilForm.nama}</p>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                  {formKarya.deskripsi || 'Ringkasan sinopsis buku akan tampil di bagian ini...'}
                </p>
                <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className={`font-extrabold ${formKarya.isPaid ? 'text-emerald-600' : 'text-blue-600'}`}>
                    {formKarya.isPaid && formKarya.harga ? `Rp ${Number(formKarya.harga).toLocaleString('id-ID')}` : 'Gratis'}
                  </span>
                  <span className="text-[10px] text-slate-400">{formKarya.halaman || 0} Halaman</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. DAFTAR KARYA SAYA */}
      {activeMenu === 'karya' && !editingId && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" /> Daftar Karya Saya
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Pantau status verifikasi dan publikasi seluruh E-Book yang telah Anda ajukan.</p>
            </div>
            <button
              onClick={fetchMyKarya}
              className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 hover:bg-slate-50 w-max cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Segarkan Status
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {['semua', 'Pending', 'Disetujui', 'Ditolak'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                  filterStatus === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st === 'semua' ? `Semua (${karyaList.length})` : st}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-bold">Judul Karya</th>
                    <th className="px-6 py-4 font-bold">Kategori</th>
                    <th className="px-6 py-4 font-bold">Lisensi / Harga</th>
                    <th className="px-6 py-4 font-bold">Status Moderasi</th>
                    <th className="px-6 py-4 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKarya.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                        Belum ada data karya pada kategori status ini.
                      </td>
                    </tr>
                  ) : (
                    filteredKarya.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-900">{item.judul}</p>
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{item.deskripsi || '-'}</p>
                          {item.status === 'Ditolak' && item.catatan_penolakan && (
                            <p className="text-[11px] text-rose-600 font-semibold mt-1">
                              Alasan Penolakan: {item.catatan_penolakan}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 font-medium">{item.kategori}</td>
                        <td className="px-6 py-4 font-bold text-slate-700">
                          {item.is_paid ? `Rp ${Number(item.harga).toLocaleString('id-ID')}` : 'Gratis'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            item.status === 'Disetujui'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.status === 'Ditolak'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 flex items-center justify-center gap-2">
                          {item.file_url && (
                            <a
                              href={item.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="Lihat File PDF"
                            >
                              <Eye className="w-4 h-4" />
                            </a>
                          )}
                          {item.status !== 'Disetujui' && (
                            <button
                              onClick={() => handleMulaiEdit(item)}
                              className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                              title="Edit / Revisi Karya"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {item.status !== 'Disetujui' && (
                            <button
                              onClick={() => setDeleteTarget({ id: item.id, judul: item.judul })}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Hapus Pengajuan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. PROFIL & PENGATURAN */}
      {activeMenu === 'profil' && !editingId && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" /> Profil & Pengaturan Penulis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Informasi profil ini ditampilkan pada detail karya E-Book Anda di katalog publik.</p>
          </div>

          {profilSaved && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold max-w-2xl">
              Profil kontributor berhasil disimpan dan diterapkan pada pengajuan karya berikutnya!
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const namaBaru = profilForm.nama.trim();
                const namaLama = user.name;
                const updatedProfil = { ...profilForm, nama: namaBaru || namaLama };

                setProfilForm(updatedProfil);
                try {
                  localStorage.setItem(storageKey, JSON.stringify(updatedProfil));
                } catch {}

                if (namaBaru && namaBaru !== namaLama) {
                  onUpdateUser?.({ name: namaBaru });
                  await supabase.from('ebook').update({ pengunggah: namaBaru }).eq('pengunggah', namaLama);
                  await kirimNotifPetugas(
                    'Perubahan Profil Kontributor',
                    `Kontributor "${namaLama}" mengubah nama profilnya menjadi "${namaBaru}".`,
                    'info'
                  );
                }

                setFormKarya((prev) => ({ ...prev, noWa: updatedProfil.wa }));
                setProfilSaved(true);
                setTimeout(() => setProfilSaved(false), 3000);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pena / Nama Lengkap & Gelar</label>
                <input
                  type="text"
                  value={profilForm.nama}
                  onChange={(e) => setProfilForm({ ...profilForm, nama: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Instansi / Afiliasi</label>
                  <input
                    type="text"
                    value={profilForm.instansi}
                    onChange={(e) => setProfilForm({ ...profilForm, instansi: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. WhatsApp Default</label>
                  <input
                    type="text"
                    value={profilForm.wa}
                    onChange={(e) => setProfilForm({ ...profilForm, wa: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Biografi Singkat Penulis</label>
                <textarea
                  rows={3}
                  value={profilForm.bio}
                  onChange={(e) => setProfilForm({ ...profilForm, bio: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Simpan Profil
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}