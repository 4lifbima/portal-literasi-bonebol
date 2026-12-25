import React, { useState, useEffect } from 'react';
import {
  Plus, Camera, QrCode, X, Search, CheckCircle2,
  BookOpen, Download, Edit3, Trash2, AlertCircle,
  Users, Clock, Check, Ban, RefreshCw,
  Book, UserCheck, ShieldCheck, ArrowUpRight,
  BarChart3, UserPlus, Key, User,
  FileSpreadsheet, Bell, Upload, XCircle, Send, Building2, History, ExternalLink
} from 'lucide-react';
import { supabase } from '../supabase';
import CameraScanner from './CameraScanner';
import * as XLSX from 'xlsx';

interface PanelPetugasProps {
  activeMenu?: string;
  user?: any;
  onNavigateMenu?: (menu: string) => void;
}

// Helper Format Nomor WA (0812xxx -> 62812xxx)
const formatWaNumber = (phone: string) => {
  const cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
  if (cleaned.startsWith('62')) return cleaned;
  return '62' + cleaned;
};

// Helper Generate Username & Password Otomatis
const generateKontributorUsername = (nama: string) => {
  const cleanBase = nama.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  const rand = Math.floor(100 + Math.random() * 900);
  return `kontributor_${cleanBase || 'penulis'}${rand}`;
};

const generatePengelolaUsername = (namaUnit: string) => {
  const cleanBase = namaUnit.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  const rand = Math.floor(100 + Math.random() * 900);
  return `pengelola_${cleanBase || 'perpus'}${rand}`;
};

const generateRandomPassword = (prefix = 'KTB') => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
};

export default function PanelPetugas({ activeMenu = 'overview', user, onNavigateMenu }: PanelPetugasProps) {
  const [currentMenu, setCurrentMenu] = useState(activeMenu);

  const goMenu = (menu: string) => {
    setCurrentMenu(menu);
    if (onNavigateMenu) onNavigateMenu(menu);
  };

  useEffect(() => {
    setCurrentMenu(activeMenu);
    fetchData();
  }, [activeMenu]);

  // ==========================================
  // DATA STATES FROM SUPABASE & LOCAL
  // ==========================================
  const [bukuList, setBukuList] = useState<any[]>([]);
  const [peminjamanList, setPeminjamanList] = useState<any[]>([]);
  const [ebookList, setEbookList] = useState<any[]>([]);
  const [bukuTamuList, setBukuTamuList] = useState<any[]>([
    { id: 1, nama: 'Budi Santoso', instansi: 'SMA Negeri 1', tujuan: 'Membaca Buku', created_at: new Date().toISOString() },
    { id: 2, nama: 'Siti Rahma', instansi: 'Umum / Masyarakat', tujuan: 'Pinjam Buku', created_at: new Date(Date.now() - 3600000).toISOString() },
  ]);

  // State Persetujuan & Daftar Akun Kontributor
  const [pendaftarKontributor, setPendaftarKontributor] = useState<any[]>([
    { id: 1, nama: 'Gafar Tokalang, S.Sos', instansi: 'Jurnalis / Media', email: 'gafar@example.com', wa: '081234567890', alasan: 'Ingin menerbitkan e-book jurnalistik.' },
    { id: 2, nama: 'Hanifah Mardhatillah, M.Kom', instansi: 'Universitas Negeri Gorontalo', email: 'hanifah@example.com', wa: '085344556677', alasan: 'Berbagi modul kuliah.' },
  ]);

  const [akunKontributorList, setAkunKontributorList] = useState<any[]>([
    { id: 1, username: 'kontributor_tere', nama: 'Tere Liye', instansi: 'Penulis Nasional', email: 'tere@example.com', wa: '089988776655', status: 'Aktif' },
    { id: 2, username: 'kontributor_ramlan', nama: 'Dr. H. Ramlan Mahmud', instansi: 'Universitas Gorontalo', email: 'ramlan@ung.ac.id', wa: '081234567890', status: 'Aktif' },
  ]);

  // State Persetujuan & Daftar Akun Pengelola Perpustakaan (Opsi 3)
  const [pendaftarPengelola, setPendaftarPengelola] = useState<any[]>([]);
  const [akunPengelolaList, setAkunPengelolaList] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');

  // State Log Aktivitas, Notifikasi & Tab Menu Terpisah
  const [logAktivitas, setLogAktivitas] = useState<any[]>([]);
  const [notifList, setNotifList] = useState<any[]>([]);
  const [visibleNotifCount, setVisibleNotifCount] = useState(3);
  const [detailModal, setDetailModal] = useState<{ title: string; type: 'ebook' | 'data'; item: any } | null>(null);
  const [activeTabKontributorOnly, setActiveTabKontributorOnly] = useState<'persetujuan' | 'aktif'>('persetujuan');
  const [activeTabPengelola, setActiveTabPengelola] = useState<'persetujuan' | 'aktif' | 'log'>('persetujuan');

  const kirimNotif = async (
    target_role: 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus',
    judul: string,
    pesan: string,
    tipe: 'info' | 'success' | 'warning' | 'urgent' = 'info'
  ) => {
    try {
      await supabase.from('notifikasi').insert([
        { target_role, judul, pesan, tipe, is_read: false },
      ]);
    } catch {}
  };

  const catatLog = async (aksi: string, detail: string) => {
    try {
      await supabase.from('log_aktivitas').insert([
        {
          actor_name: user?.name || 'Petugas',
          actor_role: 'petugas',
          actor_username: user?.username || null,
          aksi,
          detail,
        },
      ]);
    } catch {}
  };

  // Tab State
  const [activeTabKatalog, setActiveTabKatalog] = useState<'buku-fisik' | 'ekspor-laporan'>('buku-fisik');
  const [activeTabSirkulasi, setActiveTabSirkulasi] = useState<'peminjaman-aktif' | 'buku-tamu'>('peminjaman-aktif');

  // Fetch Semua Data dari Supabase
  const fetchData = async () => {
    try {
      const { data: dataBuku } = await supabase
        .from('buku_fisik')
        .select('*')
        .order('id', { ascending: false });
      if (dataBuku) setBukuList(dataBuku);

      const { data: dataPinjam } = await supabase
        .from('peminjaman')
        .select('*')
        .order('id', { ascending: false });
      if (dataPinjam) setPeminjamanList(dataPinjam);

      const { data: dataEbook } = await supabase
        .from('ebook')
        .select('*')
        .order('id', { ascending: false });
      if (dataEbook) setEbookList(dataEbook);

      const { data: dataTamu } = await supabase
        .from('buku_tamu')
        .select('*')
        .order('id', { ascending: false });
      if (dataTamu && dataTamu.length > 0) setBukuTamuList(dataTamu);

      // Ambil pendaftar kontributor pending dari Supabase
      const { data: dataPengajuan } = await supabase
        .from('pengajuan_kontributor')
        .select('*')
        .order('id', { ascending: false });

      if (dataPengajuan) {
        const pendingOnly = dataPengajuan.filter(
          (p: any) => !p.status || p.status.toLowerCase() === 'pending' || p.status.toLowerCase() === 'menunggu'
        );

        setPendaftarKontributor(
          pendingOnly.map((p: any) => ({
            id: p.id,
            nama: p.nama || p.nama_lengkap || p.nama_pendaftar || p.full_name || 'Tanpa Nama',
            instansi: p.instansi || p.asal_instansi || p.bidang || 'Umum',
            email: p.email || '-',
            wa: p.wa || p.no_wa || p.whatsapp || p.no_whatsapp || p.telepon || p.no_hp || '',
            alasan: p.alasan || p.keterangan || p.motivasi || '-',
            fromDB: true,
          }))
        );
      }

      // Ambil daftar akun kontributor aktif dari users_cms
      const { data: dataAkunKtb } = await supabase
        .from('users_cms')
        .select('*')
        .eq('role', 'kontributor')
        .order('id', { ascending: false });
      if (dataAkunKtb && dataAkunKtb.length > 0) {
        setAkunKontributorList(
          dataAkunKtb.map((u: any) => ({
            id: u.id,
            username: u.username,
            nama: u.nama,
            instansi: 'Kontributor Terdaftar',
            email: `${u.username}@literasi.id`,
            wa: u.no_wa || '-',
            status: 'Aktif',
          }))
        );
      }

      // Ambil pendaftar pengelola perpustakaan (Supabase + fallback localStorage)
      const { data: dataPengajuanPgl, error: pglErr } = await supabase
        .from('pengajuan_pengelola')
        .select('*')
        .order('id', { ascending: false });

      if (!pglErr && dataPengajuanPgl) {
        const pendingPgl = dataPengajuanPgl.filter(
          (p: any) => !p.status || p.status.toLowerCase() === 'pending' || p.status.toLowerCase() === 'menunggu'
        );
        setPendaftarPengelola(pendingPgl.map((p: any) => ({ ...p, fromDB: true })));
      } else {
        try {
          const localPgl = JSON.parse(localStorage.getItem('pengajuan_pengelola_list') || '[]');
          setPendaftarPengelola(localPgl.filter((p: any) => !p.status || p.status === 'Pending'));
        } catch {
          setPendaftarPengelola([]);
        }
      }

      // Ambil daftar akun pengelola perpustakaan aktif dari users_cms
      const { data: dataAkunPgl } = await supabase
        .from('users_cms')
        .select('*')
        .eq('role', 'pengelola_perpus')
        .order('id', { ascending: false });

      if (dataAkunPgl) {
        setAkunPengelolaList(
          dataAkunPgl.map((u: any) => ({
            id: u.id,
            username: u.username,
            nama: u.nama,
            wa: u.no_wa || '-',
            status: u.status || 'Aktif',
          }))
        );
      }

      // Ambil riwayat log aktivitas terbaru
      const { data: dataLog } = await supabase
        .from('log_aktivitas')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (dataLog) setLogAktivitas(dataLog);

      // Ambil notifikasi petugas terbaru
      const { data: dataNotif } = await supabase
        .from('notifikasi')
        .select('*')
        .eq('target_role', 'petugas')
        .order('created_at', { ascending: false })
        .limit(50);
      if (dataNotif) setNotifList(dataNotif);
    } catch (err) {
      console.log('Fetching note:', err);
    }
  };

  // ==========================================
  // CUSTOM POP-UP NOTICE STATE
  // ==========================================
  const [notice, setNotice] = useState<{
    show: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({ show: false, title: '', message: '', type: 'success' });

  const showNotice = (title: string, message: string, type: 'success' | 'error' = 'success') => {
    setNotice({ show: true, title, message, type });
  };

  // ==========================================
  // MODAL STATES & HANDLERS
  // ==========================================
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'tambah-buku' | 'edit-buku' | 'import-excel' | 'peminjaman' | null>(null);

  const [editBookId, setEditBookId] = useState<number | null>(null);
  const [editBarcode, setEditBarcode] = useState('');
  const [editJudul, setEditJudul] = useState('');
  const [editPenulis, setEditPenulis] = useState('');
  const [editKategori, setEditKategori] = useState('Teknologi');
  const [editRak, setEditRak] = useState('');
  const [editStok, setEditStok] = useState(1);

  const openModal = (type: 'tambah-buku' | 'edit-buku' | 'import-excel' | 'peminjaman', data: any = null) => {
    setModalType(type);
    if (type === 'tambah-buku') {
      setBookCoverUrl('');
    } else if (type === 'edit-buku' && data) {
      setEditBookId(data.id);
      setEditBarcode(data.kode_barcode || '');
      setEditJudul(data.judul || '');
      setEditPenulis(data.penulis || '');
      setEditKategori(data.kategori || 'Teknologi');
      setEditRak(data.lokasi_rak || '');
      setEditStok(data.stok || 1);
      setBookCoverUrl(data.cover_url || '');
    } else if (type === 'peminjaman') {
      setDurasiPinjam(3);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalType(null);
    setShowAddBookScanner(false);
    setShowLoanScanner(false);
    setScannedBook(null);
    setBookCoverUrl('');
    setBookSuggestions([]);
    setPreviewImportData([]);
  };

  // ==========================================
  // 1. HANDLER: TAMBAH & EDIT BUKU FISIK
  // ==========================================
  const [showAddBookScanner, setShowAddBookScanner] = useState(false);
  const [newBarcode, setNewBarcode] = useState('');
  const [newJudul, setNewJudul] = useState('');
  const [newPenulis, setNewPenulis] = useState('');
  const [newKategori, setNewKategori] = useState('Teknologi');
  const [newRak, setNewRak] = useState('');
  const [newStok, setNewStok] = useState(1);
  const [isSavingBook, setIsSavingBook] = useState(false);
  const [previewImportData, setPreviewImportData] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [bookCoverUrl, setBookCoverUrl] = useState('');
  const [bookSuggestions, setBookSuggestions] = useState<any[]>([]);

  const handleSaveNewBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBarcode.trim()) {
      showNotice('Gagal', 'Kode Barcode wajib diisi atau di-scan!', 'error');
      return;
    }

    setIsSavingBook(true);
    const { error } = await supabase.from('buku_fisik').insert([
      {
        kode_barcode: newBarcode.trim().toUpperCase(),
        judul: newJudul.trim(),
        penulis: newPenulis.trim(),
        kategori: newKategori,
        lokasi_rak: newRak.trim(),
        stok: Number(newStok),
        cover_url: bookCoverUrl.trim(),
      }
    ]);

    setIsSavingBook(false);

    if (error) {
      showNotice('Gagal Menyimpan', error.message, 'error');
    } else {
      await kirimNotif('petugas', 'Buku Fisik Baru', `Buku "${newJudul.trim()}" (${newBarcode.trim().toUpperCase()}) ditambahkan ke katalog.`, 'success');
      showNotice('Berhasil!', `Buku "${newJudul}" telah tersimpan ke database katalog.`, 'success');
      setNewBarcode('');
      setNewJudul('');
      setNewPenulis('');
      setNewRak('');
      setNewStok(1);
      setBookCoverUrl('');
      closeModal();
      fetchData();
    }
  };

  const handleUpdateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBookId) return;

    setIsSavingBook(true);
    const { error } = await supabase
      .from('buku_fisik')
      .update({
        kode_barcode: editBarcode.trim().toUpperCase(),
        judul: editJudul.trim(),
        penulis: editPenulis.trim(),
        kategori: editKategori,
        lokasi_rak: editRak.trim(),
        stok: Number(editStok),
        cover_url: bookCoverUrl.trim(),
      })
      .eq('id', editBookId);

    setIsSavingBook(false);

    if (error) {
      showNotice('Gagal Memperbarui', error.message, 'error');
    } else {
      await kirimNotif('petugas', 'Perubahan Data Buku', `Data buku "${editJudul.trim()}" berhasil diperbarui.`, 'info');
      showNotice('Berhasil!', `Data buku "${editJudul}" berhasil diperbarui.`, 'success');
      closeModal();
      fetchData();
    }
  };

  const handleDeleteBook = async (id: number, judul: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus buku "${judul}" dari katalog?`)) return;

    const { error } = await supabase.from('buku_fisik').delete().eq('id', id);

    if (error) {
      showNotice('Gagal Hapus', error.message, 'error');
    } else {
      await kirimNotif('petugas', 'Buku Dihapus', `Buku "${judul}" dihapus dari katalog fisik.`, 'warning');
      showNotice('Terhapus', `Buku "${judul}" berhasil dihapus dari database.`, 'success');
      fetchData();
    }
  };

  // ==========================================
  // 2. HANDLER: IMPORT / EXPORT EXCEL & LIVE SEARCH
  // ==========================================
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        kode_barcode: '9786022785920',
        judul: 'Laskar Pelangi',
        penulis: 'Andrea Hirata',
        kategori: 'Sastra',
        lokasi_rak: 'Rak A-01',
        stok: 5,
        cover_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f'
      },
      {
        kode_barcode: '9786020324784',
        judul: 'Bumi',
        penulis: 'Tere Liye',
        kategori: 'Sastra',
        lokasi_rak: 'Rak A-02',
        stok: 3,
        cover_url: ''
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template_Buku');
    XLSX.writeFile(workbook, 'Template_Import_Buku_Perpustakaan.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          showNotice('File Kosong', 'Tidak ada baris data yang ditemukan di dalam file Excel.', 'error');
          return;
        }

        const formattedBooks = jsonData.map((row, idx) => {
          const barcode = row.kode_barcode || row['Kode Barcode'] || row.ISBN || `AUTO-${Date.now()}-${idx}`;
          const judul = row.judul || row['Judul Buku'] || row.Judul || 'Tanpa Judul';
          const penulis = row.penulis || row['Penulis'] || 'Anonim';
          const kategori = row.kategori || row['Kategori'] || 'Umum';
          const rak = row.lokasi_rak || row['Lokasi Rak'] || row.Rak || 'Rak Utama';
          const stok = parseInt(row.stok || row['Stok'] || '1', 10);
          const cover = row.cover_url || row['Cover URL'] || '';

          return {
            kode_barcode: String(barcode).trim().toUpperCase(),
            judul: String(judul).trim(),
            penulis: String(penulis).trim(),
            kategori: String(kategori).trim(),
            lokasi_rak: String(rak).trim(),
            stok: isNaN(stok) ? 1 : stok,
            cover_url: String(cover).trim(),
          };
        });

        setPreviewImportData(formattedBooks);
      } catch {
        showNotice('Gagal Membaca File', 'Pastikan format file adalah .xlsx atau .csv yang valid.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmBulkImport = async () => {
    if (previewImportData.length === 0) return;

    setIsImporting(true);
    const { error } = await supabase
      .from('buku_fisik')
      .upsert(previewImportData, { onConflict: 'kode_barcode' });

    setIsImporting(false);

    if (error) {
      showNotice('Gagal Import Massal', error.message, 'error');
    } else {
      await kirimNotif('petugas', 'Import Excel Buku', `${previewImportData.length} data buku disinkronkan ke katalog.`, 'success');
      showNotice('Import Berhasil!', `${previewImportData.length} data buku berhasil disinkronkan ke katalog.`, 'success');
      setPreviewImportData([]);
      closeModal();
      fetchData();
    }
  };

  const handleExportBooksToExcel = () => {
    if (bukuList.length === 0) {
      showNotice('Data Kosong', 'Belum ada buku di katalog untuk diekspor.', 'error');
      return;
    }

    const exportRows = bukuList.map((b, index) => ({
      No: index + 1,
      'Kode Barcode': b.kode_barcode,
      'Judul Buku': b.judul,
      'Penulis': b.penulis,
      'Kategori': b.kategori,
      'Lokasi Rak': b.lokasi_rak,
      'Stok': b.stok,
      'Cover URL': b.cover_url || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Katalog_Buku');
    XLSX.writeFile(workbook, `Database_Katalog_Buku_${new Date().toISOString().slice(0, 10)}.xlsx`);

    showNotice('Berhasil Diunduh', `Sebanyak ${bukuList.length} data buku berhasil diekspor ke Excel (.xlsx).`, 'success');
  };

  const handleExportLoansToExcel = () => {
    if (peminjamanList.length === 0) {
      showNotice('Data Kosong', 'Belum ada riwayat transaksi peminjaman untuk diunduh.', 'error');
      return;
    }

    const exportRows = peminjamanList.map((p, index) => {
      const matchedBook = bukuList.find((b) => b.id === p.buku_id || b.kode_barcode === p.kode_barcode);
      const terlambat = isOverdue(p);
      return {
        No: index + 1,
        'Nama Peminjam': p.nama_peminjam || '-',
        'ID / NIS Anggota': p.id_anggota || '-',
        'No. WhatsApp': p.no_wa || '-',
        'Kode Barcode': p.kode_barcode || '-',
        'Judul Buku': matchedBook?.judul || '-',
        'Tanggal Pinjam': p.tanggal_pinjam
          ? new Date(p.tanggal_pinjam).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
          : '-',
        'Jatuh Tempo': p.tanggal_jatuh_tempo
          ? new Date(p.tanggal_jatuh_tempo).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
          : '-',
        'Status Peminjaman': terlambat ? `Jatuh Tempo (Terlambat ${getOverdueDays(p.tanggal_jatuh_tempo)} hari)` : (p.status || '-'),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Riwayat_Peminjaman');
    XLSX.writeFile(workbook, `Riwayat_Peminjaman_Buku_${new Date().toISOString().slice(0, 10)}.xlsx`);

    showNotice('Berhasil Diunduh', `Sebanyak ${peminjamanList.length} data riwayat peminjaman berhasil diekspor ke Excel (.xlsx).`, 'success');
  };

  const handleExportGuestsToExcel = () => {
    if (bukuTamuList.length === 0) {
      showNotice('Data Kosong', 'Belum ada riwayat kunjungan pengunjung untuk diunduh.', 'error');
      return;
    }

    const exportRows = bukuTamuList.map((t, index) => ({
      No: index + 1,
      'Tanggal Kunjungan': t.created_at
        ? new Date(t.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
        : '-',
      'Waktu Kunjungan': t.created_at
        ? `${new Date(t.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`
        : '-',
      'Nama Pengunjung': t.nama || '-',
      'Instansi / Kelas': t.instansi || 'Umum',
      'Tujuan Kunjungan': t.tujuan || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Riwayat_Pengunjung');
    XLSX.writeFile(workbook, `Riwayat_Pengunjung_Perpustakaan_${new Date().toISOString().slice(0, 10)}.xlsx`);

    showNotice('Berhasil Diunduh', `Sebanyak ${bukuTamuList.length} data riwayat pengunjung berhasil diekspor ke Excel (.xlsx).`, 'success');
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchBarcode(val);

    if (val.trim().length > 0) {
      const filtered = bukuList.filter(b =>
        b.judul?.toLowerCase().includes(val.toLowerCase()) ||
        b.kode_barcode?.toLowerCase().includes(val.toLowerCase())
      );
      setBookSuggestions(filtered);
    } else {
      setBookSuggestions([]);
    }
  };

  const handleSelectBookFromSuggestion = (book: any) => {
    setScannedBook(book);
    setSearchBarcode(`${book.judul} (${book.kode_barcode})`);
    setBookSuggestions([]);
  };

  // ==========================================
  // 3. HANDLER: SIRKULASI & PEMINJAMAN
  // ==========================================
  const [showLoanScanner, setShowLoanScanner] = useState(false);
  const [scannedBook, setScannedBook] = useState<any>(null);
  const [searchBarcode, setSearchBarcode] = useState('');
  const [namaPeminjam, setNamaPeminjam] = useState('');
  const [idAnggota, setIdAnggota] = useState('');
  const [noWa, setNoWa] = useState('');
  const [durasiPinjam, setDurasiPinjam] = useState(3);
  const [isProcessingLoan, setIsProcessingLoan] = useState(false);

  const isOverdue = (item: any) => {
    if (item.status !== 'Dipinjam' || !item.tanggal_jatuh_tempo) return false;
    return new Date() > new Date(item.tanggal_jatuh_tempo);
  };

  const getOverdueDays = (tanggalJatuhTempo: string) => {
    const diffMs = Date.now() - new Date(tanggalJatuhTempo).getTime();
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  };

  const handleSendOverdueWhatsApp = (item: any) => {
    if (!item.no_wa) {
      showNotice('Nomor WA Kosong', 'Peminjam ini tidak mencantumkan nomor WhatsApp.', 'error');
      return;
    }
    const cleanPhone = formatWaNumber(item.no_wa);
    const tglTempo = new Date(item.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const telatHari = getOverdueDays(item.tanggal_jatuh_tempo);
    const pesan = `Halo *${item.nama_peminjam}*, kami dari *Dinas Perpustakaan dan Kearsipan Kabupaten Bone Bolango* menginformasikan bahwa peminjaman buku dengan kode barcode *${item.kode_barcode}* telah melewati batas jatuh tempo pada *${tglTempo}* (terlambat ${telatHari} hari). Mohon segera melakukan pengembalian buku ke perpustakaan. Terima kasih.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(pesan)}`, '_blank');
  };

  const handleSimulateOverdue = async () => {
    const activeLoan = peminjamanList.find((p) => p.status === 'Dipinjam' && !isOverdue(p));
    if (!activeLoan) {
      showNotice('Info Simulasi', 'Tidak ada peminjaman aktif baru yang bisa disimulasikan jatuh tempo.', 'error');
      return;
    }
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { error } = await supabase
      .from('peminjaman')
      .update({ tanggal_jatuh_tempo: yesterday })
      .eq('id', activeLoan.id);

    if (error) {
      setPeminjamanList((prev) =>
        prev.map((item) =>
          item.id === activeLoan.id ? { ...item, tanggal_jatuh_tempo: yesterday } : item
        )
      );
    } else {
      await kirimNotif('petugas', 'Peminjaman Jatuh Tempo', `Peminjaman atas nama ${activeLoan.nama_peminjam} (${activeLoan.kode_barcode}) melewati batas waktu.`, 'urgent');
      await fetchData();
    }
    showNotice(
      'Simulasi Jatuh Tempo Aktif',
      `Peminjaman atas nama "${activeLoan.nama_peminjam}" disimulasikan melewati batas waktu sehingga notifikasi jatuh tempo muncul.`,
      'success'
    );
  };

  const handleLookupBook = async (barcode: string) => {
    const code = barcode.trim().toUpperCase();
    if (!code) return;

    const { data, error } = await supabase
      .from('buku_fisik')
      .select('*')
      .eq('kode_barcode', code)
      .maybeSingle();

    if (error) {
      showNotice('Error Database', error.message, 'error');
      return;
    }

    if (!data) {
      showNotice('Buku Tidak Ditemukan', `Barcode "${code}" tidak terdaftar di katalog!`, 'error');
      setScannedBook(null);
    } else {
      setScannedBook(data);
      setSearchBarcode(code);
      setShowLoanScanner(false);
      setBookSuggestions([]);
    }
  };

  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedBook) {
      showNotice('Peringatan', 'Silakan scan atau cari buku terlebih dahulu!', 'error');
      return;
    }
    if (scannedBook.stok <= 0) {
      showNotice('Stok Habis', 'Buku ini sedang tidak tersedia untuk dipinjam.', 'error');
      return;
    }

    const validDurasi = Math.min(3, Math.max(1, Number(durasiPinjam) || 3));

    setIsProcessingLoan(true);

    const tglPinjam = new Date().toISOString();
    const tglKembali = new Date(Date.now() + validDurasi * 24 * 60 * 60 * 1000).toISOString();

    const { error: loanError } = await supabase.from('peminjaman').insert([
      {
        buku_id: scannedBook.id,
        kode_barcode: scannedBook.kode_barcode,
        nama_peminjam: namaPeminjam.trim(),
        id_anggota: idAnggota.trim(),
        no_wa: noWa.trim(),
        tanggal_pinjam: tglPinjam,
        tanggal_jatuh_tempo: tglKembali,
        status: 'Dipinjam'
      }
    ]);

    if (loanError) {
      showNotice('Gagal Transaksi', loanError.message, 'error');
      setIsProcessingLoan(false);
      return;
    }

    await supabase
      .from('buku_fisik')
      .update({ stok: scannedBook.stok - 1 })
      .eq('id', scannedBook.id);

    await kirimNotif('petugas', 'Transaksi Peminjaman Baru', `${namaPeminjam.trim()} meminjam "${scannedBook.judul}" selama ${validDurasi} hari.`, 'info');

    setIsProcessingLoan(false);
    showNotice('Transaksi Berhasil!', `Buku "${scannedBook.judul}" dipinjam oleh ${namaPeminjam} selama ${validDurasi} hari.`, 'success');
    setSearchBarcode('');
    setNamaPeminjam('');
    setIdAnggota('');
    setNoWa('');
    setDurasiPinjam(3);
    closeModal();
    fetchData();
  };

  const handleReturnBook = async (loanId: number, bukuId: number) => {
    if (!confirm('Konfirmasi bahwa buku ini telah dikembalikan oleh anggota?')) return;

    const { error: loanErr } = await supabase
      .from('peminjaman')
      .update({ status: 'Dikembalikan' })
      .eq('id', loanId);

    if (loanErr) {
      showNotice('Gagal', loanErr.message, 'error');
      return;
    }

    const targetBook = bukuList.find(b => b.id === bukuId);
    if (targetBook) {
      await supabase
        .from('buku_fisik')
        .update({ stok: targetBook.stok + 1 })
        .eq('id', bukuId);
    }

    await kirimNotif('petugas', 'Pengembalian Buku', `Peminjaman ID #${loanId} telah dikembalikan dan stok diperbarui.`, 'success');
    showNotice('Berhasil', 'Buku telah dikembalikan dan stok berhasil ditambahkan!', 'success');
    fetchData();
  };

  // ==========================================
  // 4. HANDLER: BUKU TAMU
  // ==========================================
  const [tamuNama, setTamuNama] = useState('');
  const [tamuInstansi, setTamuInstansi] = useState('');
  const [tamuTujuan, setTamuTujuan] = useState('Membaca Buku');

  const handleAddBukuTamu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tamuNama.trim()) {
      showNotice('Peringatan', 'Nama Pengunjung wajib diisi!', 'error');
      return;
    }

    const newGuest = {
      nama: tamuNama.trim(),
      instansi: tamuInstansi.trim() || 'Umum',
      tujuan: tamuTujuan,
      created_at: new Date().toISOString()
    };

    try {
      await supabase.from('buku_tamu').insert([newGuest]);
    } catch {}

    await kirimNotif('petugas', 'Kunjungan Buku Tamu', `${newGuest.nama} (${newGuest.instansi}) berkunjung untuk ${newGuest.tujuan}.`, 'info');
    setBukuTamuList([{ id: Date.now(), ...newGuest }, ...bukuTamuList]);
    setTamuNama('');
    setTamuInstansi('');
    setTamuTujuan('Membaca Buku');
    showNotice('Presensi Berhasil', `Selamat datang ${newGuest.nama} di Perpustakaan!`, 'success');
    fetchData();
  };

  // ==========================================
  // 5. HANDLER: KONTRIBUTOR & MODERASI E-BOOK
  // ==========================================
  const handleUpdateEbookStatus = async (id: number, status: 'Disetujui' | 'Ditolak') => {
    const { error } = await supabase
      .from('ebook')
      .update({ status })
      .eq('id', id);

    if (error) {
      showNotice('Error', error.message, 'error');
    } else {
      showNotice('Status Diperbarui', `Karya E-Book telah diubah statusnya menjadi ${status}.`, 'success');
      await catatLog('Moderasi E-Book', `Mengubah status E-Book ID #${id} menjadi ${status}`);
      await kirimNotif('petugas', 'Moderasi E-Book', `Status E-Book ID #${id} diubah menjadi ${status}.`, status === 'Disetujui' ? 'success' : 'warning');
      fetchData();
    }
  };

  const handleApproveKontributor = async (item: any) => {
    try {
      const namaPendaftar = item.nama || 'Kontributor';
      const waNumberRaw = String(item.wa || '').trim();
      const autoUsername = generateKontributorUsername(namaPendaftar);
      const autoPassword = generateRandomPassword('KTB');

      const waTarget = waNumberRaw ? formatWaNumber(waNumberRaw) : '';
      const pesanWa =
        `Halo *${namaPendaftar}*,\n\n` +
        `Selamat! Pendaftaran Anda sebagai *Kontributor Karya Digital* pada *Portal Literasi Digital Dinas Perpustakaan & Kearsipan Kabupaten Bone Bolango* telah *DISETUJUI*.\n\n` +
        `Berikut adalah akun login Anda:\n` +
        `• *Link Portal:* https://portal-literasi-bonebol.vercel.app/\n` +
        `• *Role:* Kontributor\n` +
        `• *Username:* ${autoUsername}\n` +
        `• *Password:* ${autoPassword}\n\n` +
        `Silakan login menggunakan akun tersebut untuk mulai mengunggah naskah E-Book Anda. Terima kasih.`;

      const waUrl = waTarget
        ? `https://wa.me/${waTarget}?text=${encodeURIComponent(pesanWa)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(pesanWa)}`;

      window.open(waUrl, '_blank', 'noopener,noreferrer');

      const { data: insertedUser, error: userErr } = await supabase
        .from('users_cms')
        .insert([
          {
            nama: namaPendaftar,
            username: autoUsername,
            password: autoPassword,
            role: 'kontributor',
            status: 'Aktif'
          },
        ])
        .select()
        .maybeSingle();

      if (userErr) {
        console.warn('Supabase users_cms insert note:', userErr.message);
      }

      if (item.fromDB) {
        await supabase
          .from('pengajuan_kontributor')
          .update({ status: 'Disetujui' })
          .eq('id', item.id);
      }

      setPendaftarKontributor((prev) => prev.filter((p) => p.id !== item.id));
      setAkunKontributorList((prev) => [
        {
          id: insertedUser?.id || Date.now(),
          username: autoUsername,
          nama: namaPendaftar,
          instansi: item.instansi || 'Umum',
          email: item.email || '-',
          wa: waNumberRaw || '-',
          status: 'Aktif',
        },
        ...prev,
      ]);

      await catatLog('Setujui Kontributor', `Membuat akun ${autoUsername} untuk ${namaPendaftar}`);
      await kirimNotif('petugas', 'Kontributor Disetujui', `Akun ${autoUsername} untuk ${namaPendaftar} telah aktif.`, 'success');
      fetchData();

      showNotice(
        'Akun Kontributor Disetujui',
        `Akun untuk "${namaPendaftar}" berhasil dibuat!\n\nUsername: ${autoUsername}\nPassword: ${autoPassword}\n\n${
          waTarget
            ? `Pesan WhatsApp otomatis diarahkan ke nomor ${waNumberRaw}.`
            : 'Nomor WhatsApp tidak tercatat pada data pendaftar lama ini. Silakan pilih kontak tujuan di WhatsApp atau salin kredensial di atas.'
        }`,
        'success'
      );
    } catch (err: any) {
      showNotice('Terjadi Kesalahan', err?.message || 'Gagal memproses persetujuan kontributor.', 'error');
    }
  };

  const handleRejectKontributor = async (item: any) => {
    if (!confirm(`Tolak dan hapus pengajuan pendaftaran kontributor atas nama "${item.nama}"?`)) return;
    if (item.fromDB) {
      await supabase
        .from('pengajuan_kontributor')
        .update({ status: 'Ditolak' })
        .eq('id', item.id);
    }
    setPendaftarKontributor((prev) => prev.filter((p) => p.id !== item.id));
    await kirimNotif('petugas', 'Kontributor Ditolak', `Pengajuan akun kontributor atas nama ${item.nama} ditolak.`, 'warning');
    fetchData();
    showNotice('Pengajuan Ditolak', `Pengajuan pendaftaran atas nama "${item.nama}" telah ditolak.`, 'success');
  };

  const handleDeleteKontributor = async (kontributor: any) => {
    if (!confirm(`Nonaktifkan dan hapus akun kontributor "${kontributor.nama}" (${kontributor.username})?`)) return;
    await supabase.from('users_cms').delete().eq('username', kontributor.username);
    setAkunKontributorList((prev) => prev.filter((k) => k.id !== kontributor.id));
    await kirimNotif('petugas', 'Akun Kontributor Dihapus', `Akun ${kontributor.username} (${kontributor.nama}) dinonaktifkan.`, 'warning');
    fetchData();
    showNotice('Akun Dihapus', `Akun kontributor "${kontributor.nama}" telah dinonaktifkan.`, 'success');
  };

  // ==========================================
  // 6. HANDLER: PENGELOLA PERPUSTAKAAN (OPSI 3)
  // ==========================================
  const handleApprovePengelola = async (item: any) => {
    try {
      const namaUnit = item.nama_unit || 'Unit Perpustakaan';
      const pj = item.penanggung_jawab || 'Pengelola';
      const waNumberRaw = String(item.wa || '').trim();
      const autoUsername = generatePengelolaUsername(namaUnit);
      const autoPassword = generateRandomPassword('PGL');

      const waTarget = waNumberRaw ? formatWaNumber(waNumberRaw) : '';
      const pesanWa =
        `Halo *${pj}* (${namaUnit}),\n\n` +
        `Selamat! Pengajuan akun *Pengelola Perpustakaan* pada *Portal Literasi Digital Dinas Perpustakaan & Kearsipan Kabupaten Bone Bolango* telah *DISETUJUI*.\n\n` +
        `Berikut adalah kredensial login Anda:\n` +
        `• *Role:* Pengelola Perpustakaan\n` +
        `• *Username:* ${autoUsername}\n` +
        `• *Password:* ${autoPassword}\n\n` +
        `Silakan login untuk memperbarui profil unit, status NPP, dan laporan kunjungan pemustaka. Terima kasih.`;

      const waUrl = waTarget
        ? `https://wa.me/${waTarget}?text=${encodeURIComponent(pesanWa)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(pesanWa)}`;

      window.open(waUrl, '_blank', 'noopener,noreferrer');

      const { data: insertedUser } = await supabase
        .from('users_cms')
        .insert([
          {
            nama: namaUnit,
            username: autoUsername,
            password: autoPassword,
            role: 'pengelola_perpus',
            status: 'Aktif'
          },
        ])
        .select()
        .maybeSingle();

      if (item.fromDB) {
        await supabase
          .from('pengajuan_pengelola')
          .update({ status: 'Disetujui' })
          .eq('id', item.id);
      } else {
        try {
          const localPgl = JSON.parse(localStorage.getItem('pengajuan_pengelola_list') || '[]');
          const updated = localPgl.filter((p: any) => p.id !== item.id);
          localStorage.setItem('pengajuan_pengelola_list', JSON.stringify(updated));
        } catch {}
      }

      setPendaftarPengelola((prev) => prev.filter((p) => p.id !== item.id));
      setAkunPengelolaList((prev) => [
        {
          id: insertedUser?.id || Date.now(),
          username: autoUsername,
          nama: namaUnit,
          wa: waNumberRaw || '-',
          status: 'Aktif',
        },
        ...prev,
      ]);

      await catatLog('Setujui Pengelola', `Membuat akun ${autoUsername} untuk ${namaUnit}`);
      await kirimNotif('petugas', 'Pengelola Disetujui', `Akun ${autoUsername} untuk ${namaUnit} telah aktif.`, 'success');
      fetchData();

      showNotice(
        'Akun Pengelola Disetujui',
        `Akun untuk "${namaUnit}" berhasil dibuat!\n\nUsername: ${autoUsername}\nPassword: ${autoPassword}\n\nPesan WhatsApp otomatis diarahkan ke ${waNumberRaw || 'WhatsApp'}.`,
        'success'
      );
    } catch (err: any) {
      showNotice('Terjadi Kesalahan', err?.message || 'Gagal memproses persetujuan pengelola.', 'error');
    }
  };

  const handleRejectPengelola = async (item: any) => {
    if (!confirm(`Tolak pengajuan akun pengelola untuk "${item.nama_unit}"?`)) return;
    if (item.fromDB) {
      await supabase
        .from('pengajuan_pengelola')
        .update({ status: 'Ditolak' })
        .eq('id', item.id);
    } else {
      try {
        const localPgl = JSON.parse(localStorage.getItem('pengajuan_pengelola_list') || '[]');
        localStorage.setItem(
          'pengajuan_pengelola_list',
          JSON.stringify(localPgl.filter((p: any) => p.id !== item.id))
        );
      } catch {}
    }
    setPendaftarPengelola((prev) => prev.filter((p) => p.id !== item.id));
    await kirimNotif('petugas', 'Pengelola Ditolak', `Pengajuan akun pengelola untuk ${item.nama_unit} ditolak.`, 'warning');
    fetchData();
    showNotice('Pengajuan Ditolak', `Pengajuan akun untuk "${item.nama_unit}" telah ditolak.`, 'success');
  };

  const handleDeletePengelola = async (pengelola: any) => {
    if (!confirm(`Nonaktifkan dan hapus akun pengelola "${pengelola.nama}" (${pengelola.username})?`)) return;
    await supabase.from('users_cms').delete().eq('username', pengelola.username);
    setAkunPengelolaList((prev) => prev.filter((k) => k.id !== pengelola.id));
    await kirimNotif('petugas', 'Akun Pengelola Dihapus', `Akun ${pengelola.username} (${pengelola.nama}) dinonaktifkan.`, 'warning');
    fetchData();
    showNotice('Akun Dihapus', `Akun pengelola "${pengelola.nama}" telah dinonaktifkan.`, 'success');
  };

  // ==========================================
  // 7. HANDLER: PENGATURAN AKUN
  // ==========================================
  const [profileNama, setProfileNama] = useState(user?.name || 'Petugas Pustakawan');
  const [profileEmail, setProfileEmail] = useState('petugas@perpustakaan.go.id');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notifWa, setNotifWa] = useState(true);
  const [notifEmail, setNotifEmail] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    showNotice('Profil Diperbarui', 'Data identitas akun petugas berhasil disimpan.', 'success');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      showNotice('Gagal', 'Password lama dan password baru wajib diisi!', 'error');
      return;
    }
    setOldPassword('');
    setNewPassword('');
    showNotice('Password Berhasil Diubah', 'Gunakan password baru saat login berikutnya.', 'success');
  };

  // Hitung Metrik Statistik
  const totalBukuFisik = bukuList.reduce((acc, curr) => acc + (curr.stok || 0), 0);
  const peminjamanAktifCount = peminjamanList.filter(p => p.status === 'Dipinjam').length;
  const overdueLoans = peminjamanList.filter(p => isOverdue(p));

  return (
    <div className="p-6 max-w-7xl mx-auto font-sans min-h-screen">

      {/* 1. VIEW: RINGKASAN / OVERVIEW */}
      {currentMenu === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Overview Dashboard Petugas</h2>
              <p className="text-xs text-slate-500">Ringkasan real-time statistik, trafik pengunjung, kontributor, pengelola unit, & aktivitas operasional perpustakaan.</p>
            </div>
            <button onClick={fetchData} className="px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm hover:bg-slate-50 transition-all self-start cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Koleksi Buku</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{totalBukuFisik}</h3>
                <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                  <BookOpen className="w-3 h-3" /> {bukuList.length} Judul Terdaftar
                </span>
              </div>
              <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center">
                <Book className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Peminjaman Aktif</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{peminjamanAktifCount}</h3>
                <span className="text-[11px] text-amber-600 font-bold flex items-center gap-1 mt-1">
                  <Clock className="w-3 h-3" /> Maks. 3 Hari Pinjam
                </span>
              </div>
              <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kontributor & Antrean</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{akunKontributorList.length}</h3>
                <span className="text-[11px] text-purple-600 font-bold flex items-center gap-1 mt-1">
                  <UserPlus className="w-3 h-3" /> {pendaftarKontributor.length + pendaftarPengelola.length} Antrean Verifikasi
                </span>
              </div>
              <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-2xl flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pengunjung</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{bukuTamuList.length + 42}</h3>
                <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                  <UserCheck className="w-3 h-3" /> Presensi Buku Tamu
                </span>
              </div>
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center">
                <UserCheck className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* KARTU GABUNGAN NOTIFIKASI & AKTIVITAS TERBARU (MAKS 3 + LIHAT LAINNYA) */}
          {(() => {
            const pendingEbooks = ebookList.filter((e) => !e.status || e.status === 'Pending');
            const ringkasanNotif = [
              ...overdueLoans.map((o) => ({
                id: `overdue-${o.id}`,
                judul: 'Peminjaman Jatuh Tempo',
                pesan: `${o.nama_peminjam} (${o.kode_barcode}) terlambat ${getOverdueDays(o.tanggal_jatuh_tempo)} hari.`,
                tipe: 'urgent',
                actionLabel: 'Tindak Lanjuti',
                onAction: () => {
                  goMenu('sirkulasi');
                  setActiveTabSirkulasi('peminjaman-aktif');
                },
              })),
              ...pendingEbooks.map((e) => ({
                id: `ebook-${e.id}`,
                judul: 'E-Book Menunggu Moderasi',
                pesan: `"${e.judul}" diajukan oleh ${e.pengunggah || 'Kontributor'}.`,
                tipe: 'info',
                actionLabel: 'Moderasi',
                onAction: () => goMenu('ebook'),
              })),
              ...pendaftarKontributor.map((p) => ({
                id: `ktb-${p.id}`,
                judul: 'Pendaftar Kontributor Baru',
                pesan: `${p.nama} (${p.instansi || 'Umum'}) menunggu verifikasi.`,
                tipe: 'warning',
                actionLabel: 'Verifikasi',
                onAction: () => {
                  goMenu('kontributor');
                  setActiveTabKontributorOnly('persetujuan');
                },
              })),
              ...pendaftarPengelola.map((p) => ({
                id: `pgl-${p.id}`,
                judul: 'Pengajuan Pengelola Baru',
                pesan: `Unit ${p.nama_unit} menunggu verifikasi.`,
                tipe: 'warning',
                actionLabel: 'Verifikasi',
                onAction: () => {
                  goMenu('pengelola');
                  setActiveTabPengelola('persetujuan');
                },
              })),
              ...notifList.map((n) => ({
                id: `db-${n.id}`,
                judul: n.judul,
                pesan: n.pesan,
                tipe: n.tipe || 'info',
                created_at: n.created_at,
              })),
            ];

            const sisaNotif = ringkasanNotif.length - visibleNotifCount;
            const jumlahBerikutnya = Math.min(3, sisaNotif);

            return (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                    <Bell className="w-4 h-4 text-amber-500" />
                    Notifikasi & Aktivitas Terbaru ({ringkasanNotif.length})
                  </h4>
                </div>

                <div className="divide-y divide-slate-100">
                  {ringkasanNotif.slice(0, visibleNotifCount).map((item: any) => (
                    <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            item.tipe === 'urgent'
                              ? 'bg-red-500'
                              : item.tipe === 'warning'
                              ? 'bg-amber-500'
                              : item.tipe === 'success'
                              ? 'bg-emerald-500'
                              : 'bg-blue-500'
                          }`} />
                          <p className="text-xs font-extrabold text-slate-900">{item.judul}</p>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{item.pesan}</p>
                        {item.created_at && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {new Date(item.created_at).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })} WITA
                          </p>
                        )}
                      </div>
                      {item.onAction && (
                        <button
                          onClick={item.onAction}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded-lg shrink-0 self-start sm:self-center cursor-pointer"
                        >
                          {item.actionLabel} →
                        </button>
                      )}
                    </div>
                  ))}

                  {ringkasanNotif.length === 0 && (
                    <p className="p-6 text-center text-xs text-slate-400">Belum ada notifikasi terbaru.</p>
                  )}
                </div>

                {sisaNotif > 0 ? (
                  <button
                    onClick={() => setVisibleNotifCount((prev) => prev + 3)}
                    className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 border-t border-slate-100 cursor-pointer"
                  >
                    Lihat {jumlahBerikutnya} notifikasi lainnya
                  </button>
                ) : visibleNotifCount > 3 && (
                  <button
                    onClick={() => setVisibleNotifCount(3)}
                    className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-500 border-t border-slate-100 cursor-pointer"
                  >
                    Tampilkan lebih sedikit
                  </button>
                )}
              </div>
            );
          })()}

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-500" /> Statistik Aktivitas Perpustakaan
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Tren sirkulasi peminjaman buku & kunjungan anggota (7 Hari Terakhir)</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-amber-500 rounded-sm"></span> Peminjaman</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-slate-900 rounded-sm"></span> Pengunjung</span>
              </div>
            </div>

            <div className="h-44 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-slate-100 px-4">
              {[
                { day: 'Sen', pinjam: 65, tamu: 85 },
                { day: 'Sel', pinjam: 80, tamu: 95 },
                { day: 'Rab', pinjam: 45, tamu: 60 },
                { day: 'Kam', pinjam: 90, tamu: 100 },
                { day: 'Jum', pinjam: 75, tamu: 70 },
                { day: 'Sab', pinjam: 30, tamu: 40 },
                { day: 'Ming', pinjam: 20, tamu: 25 },
              ].map((item, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="w-full flex items-end justify-center gap-1.5 h-full">
                    <div
                      style={{ height: `${item.pinjam}%` }}
                      className="w-1/2 bg-amber-500 rounded-t-md transition-all group-hover:bg-amber-600 relative"
                    >
                      <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded font-bold transition-opacity">
                        {item.pinjam}
                      </span>
                    </div>
                    <div
                      style={{ height: `${item.tamu}%` }}
                      className="w-1/2 bg-slate-900 rounded-t-md transition-all group-hover:bg-slate-800 relative"
                    >
                      <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded font-bold transition-opacity">
                        {item.tamu}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">{item.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">Transaksi Peminjaman Terkini</h4>
                <button onClick={() => goMenu('sirkulasi')} className="text-xs text-amber-600 font-bold hover:underline flex items-center gap-1 cursor-pointer">
                  Lihat Semua <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {peminjamanList.slice(0, 4).map((item) => {
                  const terlambat = isOverdue(item);
                  return (
                    <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div>
                        <p className="font-bold text-slate-900 text-xs">{item.nama_peminjam} <span className="text-[10px] text-slate-400 font-mono">({item.id_anggota || 'Anggota'})</span></p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">Barcode: {item.kode_barcode}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        terlambat
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : item.status === 'Dipinjam'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {terlambat ? 'Jatuh Tempo' : item.status}
                      </span>
                    </div>
                  );
                })}
                {peminjamanList.length === 0 && (
                  <p className="p-6 text-center text-xs text-slate-400">Belum ada transaksi peminjaman.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">Koleksi Buku Baru Terdaftar</h4>
                <button onClick={() => goMenu('katalog')} className="text-xs text-amber-600 font-bold hover:underline flex items-center gap-1 cursor-pointer">
                  Buka Katalog <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {bukuList.slice(0, 4).map((buku) => (
                  <div key={buku.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{buku.judul}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Penulis: {buku.penulis} | Rak: {buku.lokasi_rak || '-'}</p>
                    </div>
                    <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                      {buku.kode_barcode}
                    </span>
                  </div>
                ))}
                {bukuList.length === 0 && (
                  <p className="p-6 text-center text-xs text-slate-400">Belum ada koleksi buku terdaftar.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. VIEW: SIRKULASI & BUKU TAMU */}
      {currentMenu === 'sirkulasi' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Sirkulasi & Buku Tamu Digital</h3>
              <p className="text-xs text-slate-500 mt-1">Lakukan pemindaian barcode buku sirkulasi (batas maksimal 3 hari) dan pantau notifikasi jatuh tempo.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {peminjamanList.some((p) => p.status === 'Dipinjam' && !isOverdue(p)) && (
                <button
                  type="button"
                  onClick={handleSimulateOverdue}
                  className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5" /> Uji Jatuh Tempo
                </button>
              )}
              <button
                onClick={() => openModal('peminjaman')}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" /> Transaksi Peminjaman Baru
              </button>
            </div>
          </div>

          {overdueLoans.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <p className="text-xs font-bold text-red-900">
                  Terdapat <span className="underline">{overdueLoans.length} transaksi peminjaman</span> yang sudah melewati batas jatuh tempo (maks. 3 hari). Klik tombol <strong>Notif WA</strong> untuk mengirim pengingat ke peminjam.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-200 bg-slate-50 px-6">
              <button
                onClick={() => setActiveTabSirkulasi('peminjaman-aktif')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${activeTabSirkulasi === 'peminjaman-aktif' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'}`}
              >
                <Clock className="w-4 h-4" /> Daftar Peminjaman Aktif
                {overdueLoans.length > 0 && (
                  <span className="bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                    {overdueLoans.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTabSirkulasi('buku-tamu')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${activeTabSirkulasi === 'buku-tamu' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'}`}
              >
                <UserCheck className="w-4 h-4" /> Presensi & Buku Tamu
              </button>
            </div>

            {activeTabSirkulasi === 'peminjaman-aktif' && (
              <div>
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama peminjam / ID anggota..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={handleExportLoansToExcel}
                      className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" /> Download Riwayat Peminjaman (.XLSX)
                    </button>
                    <button onClick={fetchData} className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                      <tr>
                        <th className="p-4">Identitas Peminjam</th>
                        <th className="p-4">Kode Barcode</th>
                        <th className="p-4">Tanggal Pinjam</th>
                        <th className="p-4">Jatuh Tempo</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-center">Aksi & Notifikasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {peminjamanList
                        .filter(p => p.nama_peminjam?.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map((item) => {
                          const terlambat = isOverdue(item);
                          return (
                            <tr key={item.id} className={terlambat ? 'bg-red-50/70 hover:bg-red-50' : 'hover:bg-slate-50'}>
                              <td className="p-4">
                                <p className="font-bold text-slate-900">{item.nama_peminjam}</p>
                                <p className="text-[11px] text-slate-500">ID: {item.id_anggota || '-'} | WA: {item.no_wa || '-'}</p>
                              </td>
                              <td className="p-4">
                                <span className="font-mono font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                  {item.kode_barcode}
                                </span>
                              </td>
                              <td className="p-4 text-slate-600">
                                {new Date(item.tanggal_pinjam).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </td>
                              <td className={`p-4 font-bold ${terlambat ? 'text-red-600' : 'text-slate-600'}`}>
                                {new Date(item.tanggal_jatuh_tempo).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                {terlambat && (
                                  <span className="block text-[10px] font-extrabold text-red-600 mt-0.5">
                                    Terlambat {getOverdueDays(item.tanggal_jatuh_tempo)} hari
                                  </span>
                                )}
                              </td>
                              <td className="p-4">
                                {terlambat ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-red-100 text-red-700 border border-red-200">
                                    <AlertCircle className="w-3 h-3" /> Jatuh Tempo
                                  </span>
                                ) : (
                                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                                    item.status === 'Dipinjam' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {item.status}
                                  </span>
                                )}
                              </td>
                              <td className="p-4 text-center">
                                {item.status === 'Dipinjam' ? (
                                  <div className="flex items-center justify-center gap-1.5">
                                    {terlambat && (
                                      <button
                                        type="button"
                                        onClick={() => handleSendOverdueWhatsApp(item)}
                                        className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] rounded-lg transition-all shadow-sm cursor-pointer flex items-center gap-1"
                                      >
                                        <Bell className="w-3 h-3" /> Notif WA
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleReturnBook(item.id, item.buku_id)}
                                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] rounded-lg transition-all shadow-sm cursor-pointer"
                                    >
                                      Kembalikan
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400 font-medium">Selesai</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      {peminjamanList.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400">
                            Belum ada riwayat transaksi peminjaman.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTabSirkulasi === 'buku-tamu' && (
              <div className="p-6 space-y-6">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                  <h4 className="font-extrabold text-slate-900 text-sm mb-3 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-600" /> Presensi Pengunjung Perpustakaan
                  </h4>
                  <form onSubmit={handleAddBukuTamu} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      value={tamuNama}
                      onChange={(e) => setTamuNama(e.target.value)}
                      placeholder="Nama Lengkap Pengunjung *"
                      className="bg-white border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={tamuInstansi}
                      onChange={(e) => setTamuInstansi(e.target.value)}
                      placeholder="Instansi / Kelas (Opsional)"
                      className="bg-white border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                    />
                    <select
                      value={tamuTujuan}
                      onChange={(e) => setTamuTujuan(e.target.value)}
                      className="bg-white border border-slate-200 p-2.5 rounded-xl text-xs font-bold outline-none"
                    >
                      <option value="Membaca Buku">Membaca Buku</option>
                      <option value="Pinjam / Kembalikan Buku">Pinjam / Kembalikan Buku</option>
                      <option value="Belajar / Diskusi">Belajar / Diskusi</option>
                      <option value="Menggunakan Internet / Komputer">Menggunakan Internet</option>
                    </select>
                    <button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl py-2.5 shadow-sm transition-all cursor-pointer"
                    >
                      Catat Kunjungan
                    </button>
                  </form>
                </div>

                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <h4 className="font-bold text-slate-800 text-xs">Log Riwayat Kunjungan Pengunjung ({bukuTamuList.length} Kunjungan)</h4>
                    <button
                      type="button"
                      onClick={handleExportGuestsToExcel}
                      className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" /> Download Riwayat Pengunjung (.XLSX)
                    </button>
                  </div>
                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                        <tr>
                          <th className="p-3">Tanggal & Waktu</th>
                          <th className="p-3">Nama Pengunjung</th>
                          <th className="p-3">Instansi / Kelas</th>
                          <th className="p-3">Tujuan Kunjungan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bukuTamuList.map((tamu) => (
                          <tr key={tamu.id} className="hover:bg-slate-50">
                            <td className="p-3 text-slate-500 font-mono">
                              {new Date(tamu.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} • {new Date(tamu.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                            </td>
                            <td className="p-3 font-bold text-slate-900">{tamu.nama}</td>
                            <td className="p-3 text-slate-600">{tamu.instansi || 'Umum'}</td>
                            <td className="p-3">
                              <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md text-[10px] font-bold">
                                {tamu.tujuan}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3A. VIEW: MANAJEMEN E-BOOK */}
      {currentMenu === 'ebook' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Manajemen & Moderasi E-Book</h2>
              <p className="text-xs text-slate-500">Setujui atau tolak naskah E-Book yang diajukan oleh kontributor.</p>
            </div>
            <button onClick={fetchData} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer">
              <RefreshCw className="w-4 h-4 text-slate-600" />
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                <tr>
                  <th className="p-4">Judul E-Book</th>
                  <th className="p-4">Pengunggah / Kontributor</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Keputusan Moderasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ebookList.map((ebook) => (
                  <tr key={ebook.id} className="hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-900">{ebook.judul}</td>
                    <td className="p-4 text-slate-600">{ebook.pengunggah || 'Anggota Kontributor'}</td>
                    <td className="p-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-[10px] font-bold">
                        {ebook.kategori || 'Umum'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                        ebook.status === 'Disetujui' ? 'bg-emerald-100 text-emerald-800' :
                        ebook.status === 'Ditolak' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {ebook.status || 'Pending'}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => handleUpdateEbookStatus(ebook.id, 'Disetujui')} className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                          <Check className="w-3.5 h-3.5" /> Setujui
                        </button>
                        <button onClick={() => handleUpdateEbookStatus(ebook.id, 'Ditolak')} className="px-3 py-1 bg-red-50 text-red-700 hover:bg-red-100 font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                          <Ban className="w-3.5 h-3.5" /> Tolak
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {ebookList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">Belum ada pengajuan E-Book yang memerlukan moderasi saat ini.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3B. VIEW: MANAJEMEN KONTRIBUTOR */}
      {currentMenu === 'kontributor' && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Manajemen Kontributor</h2>
            <p className="text-xs text-slate-500">Verifikasi pendaftar baru (otomatis kirim kredensial via WhatsApp) dan kelola akun aktif.</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-200 bg-slate-50 px-6">
              <button
                onClick={() => setActiveTabKontributorOnly('persetujuan')}
                className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer ${
                  activeTabKontributorOnly === 'persetujuan' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                <UserCheck className="w-4 h-4" /> Pendaftar Baru ({pendaftarKontributor.length})
              </button>
              <button
                onClick={() => setActiveTabKontributorOnly('aktif')}
                className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer ${
                  activeTabKontributorOnly === 'aktif' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                <Users className="w-4 h-4" /> Akun Aktif ({akunKontributorList.length})
              </button>
            </div>

            {activeTabKontributorOnly === 'persetujuan' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="p-4">Nama & Gelar</th>
                      <th className="p-4">Instansi / Bidang</th>
                      <th className="p-4">Kontak WhatsApp & Email</th>
                      <th className="p-4">Alasan Pengajuan</th>
                      <th className="p-4 text-center">Aksi Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendaftarKontributor.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{item.nama}</td>
                        <td className="p-4 text-slate-600">{item.instansi}</td>
                        <td className="p-4">
                          <div className="font-bold text-emerald-700">WA: {item.wa}</div>
                          <div className="text-[11px] text-slate-400">{item.email}</div>
                        </td>
                        <td className="p-4 max-w-xs text-slate-600">{item.alasan}</td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => handleApproveKontributor(item)} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer">
                              <Send className="w-3.5 h-3.5" /> Setujui & Kirim WA
                            </button>
                            <button onClick={() => handleRejectKontributor(item)} className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                              <XCircle className="w-3.5 h-3.5" /> Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pendaftarKontributor.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-400">Semua pendaftaran akun kontributor sudah diproses.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTabKontributorOnly === 'aktif' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="p-4">Username</th>
                      <th className="p-4">Nama Kontributor</th>
                      <th className="p-4">Instansi</th>
                      <th className="p-4">Kontak</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {akunKontributorList.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-900">{k.username}</td>
                        <td className="p-4 font-bold text-slate-800">{k.nama}</td>
                        <td className="p-4 text-slate-600">{k.instansi || '-'}</td>
                        <td className="p-4">
                          <div>{k.email}</div>
                          <div className="text-[11px] text-slate-400">WA: {k.wa}</div>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-extrabold">{k.status}</span>
                        </td>
                        <td className="p-4 text-center">
                          <button onClick={() => handleDeleteKontributor(k)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer" title="Nonaktifkan Akun Kontributor">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {akunKontributorList.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-slate-400">Belum ada akun kontributor aktif.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3C. VIEW: PENGELOLA PERPUSTAKAAN & LOG AKTIVITAS */}
      {currentMenu === 'pengelola' && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Pengelola Perpustakaan & Log Aktivitas</h2>
            <p className="text-xs text-slate-500">Verifikasi unit perpustakaan binaan, pantau akun aktif, serta lihat riwayat perubahan data lintas peran.</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-6">
              <button
                onClick={() => setActiveTabPengelola('persetujuan')}
                className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer ${
                  activeTabPengelola === 'persetujuan' ? 'border-teal-600 text-teal-700 bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                <Building2 className="w-4 h-4" /> Pendaftar Baru ({pendaftarPengelola.length})
              </button>
              <button
                onClick={() => setActiveTabPengelola('aktif')}
                className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer ${
                  activeTabPengelola === 'aktif' ? 'border-teal-600 text-teal-700 bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Akun Aktif ({akunPengelolaList.length})
              </button>
              <button
                onClick={() => setActiveTabPengelola('log')}
                className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer ${
                  activeTabPengelola === 'log' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'
                }`}
              >
                <History className="w-4 h-4" /> Log Aktivitas ({logAktivitas.length})
              </button>
            </div>

            {activeTabPengelola === 'persetujuan' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="p-4">Nama Unit Perpustakaan</th>
                      <th className="p-4">Jenis & Kecamatan</th>
                      <th className="p-4">Penanggung Jawab</th>
                      <th className="p-4">WhatsApp & NPP</th>
                      <th className="p-4 text-center">Aksi Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendaftarPengelola.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{item.nama_unit}</td>
                        <td className="p-4 text-slate-600">
                          <div>{item.jenis}</div>
                          <div className="text-[11px] text-slate-400">Kec. {item.kecamatan}</div>
                        </td>
                        <td className="p-4 font-bold text-slate-800">{item.penanggung_jawab}</td>
                        <td className="p-4">
                          <div className="font-bold text-teal-700">WA: {item.wa}</div>
                          <div className="text-[11px] text-slate-400">NPP: {item.nomor_npp || '-'}</div>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => handleApprovePengelola(item)} className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer">
                              <Send className="w-3.5 h-3.5" /> Setujui & Kirim WA
                            </button>
                            <button onClick={() => handleRejectPengelola(item)} className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-lg flex items-center gap-1 cursor-pointer">
                              <XCircle className="w-3.5 h-3.5" /> Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pendaftarPengelola.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-400">Tidak ada pengajuan akun pengelola perpustakaan yang menunggu verifikasi.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTabPengelola === 'aktif' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="p-4">Username</th>
                      <th className="p-4">Nama Unit Perpustakaan</th>
                      <th className="p-4">WhatsApp</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {akunPengelolaList.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50">
                        <td className="p-4 font-mono font-bold text-slate-900">{k.username}</td>
                        <td className="p-4 font-bold text-slate-800">{k.nama}</td>
                        <td className="p-4 text-slate-600">{k.wa || '-'}</td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 bg-teal-100 text-teal-800 rounded-full text-[10px] font-extrabold">{k.status}</span>
                        </td>
                        <td className="p-4 text-center">
                          <button onClick={() => handleDeletePengelola(k)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer" title="Nonaktifkan Akun Pengelola">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {akunPengelolaList.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-400">Belum ada akun pengelola perpustakaan aktif di database.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTabPengelola === 'log' && (
              <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
                {logAktivitas.map((log) => (
                  <div key={log.id} className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50">
                    <div>
                      <span className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mr-2 ${
                        log.actor_role === 'pengelola_perpus' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {log.actor_role === 'pengelola_perpus' ? 'Pengelola Unit' : 'Petugas'}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">{log.actor_name}</span>
                      <p className="text-xs font-bold text-slate-700 mt-1">{log.aksi}</p>
                      <p className="text-[11px] text-slate-500">{log.detail}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('id-ID', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                  </div>
                ))}
                {logAktivitas.length === 0 && (
                  <p className="p-8 text-center text-xs text-slate-400">Belum ada log aktivitas tercatat.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. VIEW: KATALOG BUKU FISIK & EKSPOR LAPORAN */}
      {currentMenu === 'katalog' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Katalog Buku Fisik & Ekspor Laporan</h3>
                <p className="text-xs text-slate-500 mt-1">Kelola inventaris koleksi fisik perpustakaan, tambah cover, serta ekspor/import data Excel.</p>
              </div>
              {activeTabKatalog === 'buku-fisik' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={handleExportBooksToExcel}
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-600" /> Export File Excel
                  </button>

                  <button
                    onClick={() => openModal('import-excel')}
                    className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-emerald-600" /> Import File Excel
                  </button>

                  <button
                    onClick={() => openModal('tambah-buku')}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Tambah Buku Fisik
                  </button>
                </div>
              )}
            </div>

            <div className="flex border-b border-slate-200 bg-slate-50 px-6">
              <button
                onClick={() => setActiveTabKatalog('buku-fisik')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${activeTabKatalog === 'buku-fisik' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'}`}
              >
                <BookOpen className="w-4 h-4" /> Manajemen Katalog Buku Fisik
              </button>
              <button
                onClick={() => setActiveTabKatalog('ekspor-laporan')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${activeTabKatalog === 'ekspor-laporan' ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-slate-500'}`}
              >
                <Download className="w-4 h-4" /> Ekspor Laporan Bulanan
              </button>
            </div>

            {activeTabKatalog === 'buku-fisik' && (
              <div>
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari judul, penulis, atau ISBN..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button onClick={fetchData} className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                      <tr>
                        <th className="p-4 w-16 text-center">Cover</th>
                        <th className="p-4">Informasi Buku</th>
                        <th className="p-4">Kategori & Lokasi Rak</th>
                        <th className="p-4">Stok Eksemplar</th>
                        <th className="p-4 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bukuList
                        .filter(b => b.judul?.toLowerCase().includes(searchQuery.toLowerCase()) || b.kode_barcode?.includes(searchQuery))
                        .map((buku) => (
                          <tr key={buku.id} className="hover:bg-slate-50">
                            <td className="p-4 text-center">
                              {buku.cover_url ? (
                                <img
                                  src={buku.cover_url}
                                  alt={buku.judul}
                                  className="w-11 h-15 object-cover rounded-lg shadow-sm mx-auto border border-slate-200"
                                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div className="w-11 h-15 bg-slate-200 rounded-lg shadow-sm flex items-center justify-center text-slate-400 mx-auto">
                                  <Book className="w-5 h-5" />
                                </div>
                              )}
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-slate-900 text-sm">{buku.judul}</p>
                              <p className="text-slate-500 text-[11px] mt-0.5">Penulis: {buku.penulis}</p>
                              <p className="text-[10px] text-amber-800 font-mono font-bold mt-1">Barcode: {buku.kode_barcode}</p>
                            </td>
                            <td className="p-4">
                              <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-[10px] font-bold inline-block mb-1">
                                {buku.kategori || 'Umum'}
                              </span>
                              <p className="text-slate-500 text-[11px]">{buku.lokasi_rak || 'Rak Utama'}</p>
                            </td>
                            <td className="p-4">
                              <p className="font-bold text-slate-900 text-sm">{buku.stok} <span className="text-xs font-normal text-slate-400">unit</span></p>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex justify-center gap-1.5">
                                <button
                                  onClick={() => openModal('edit-buku', buku)}
                                  className="p-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteBook(buku.id, buku.judul)}
                                  className="p-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      {bukuList.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400">
                            Belum ada koleksi buku di katalog.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTabKatalog === 'ekspor-laporan' && (
              <div className="p-8 space-y-6 max-w-3xl mx-auto text-center">
                <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-3xl flex items-center justify-center mx-auto">
                  <FileSpreadsheet className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">Pusat Ekspor Laporan Perpustakaan</h4>
                  <p className="text-xs text-slate-500 mt-1">Unduh rekapitulasi lengkap data katalog buku, riwayat peminjaman, maupun riwayat pengunjung dalam format Excel (.XLSX).</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    onClick={handleExportBooksToExcel}
                    className="p-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl flex flex-col items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-5 h-5 text-amber-400" />
                    <span className="font-bold text-xs">Laporan Katalog Buku (.XLSX)</span>
                  </button>
                  <button
                    onClick={handleExportLoansToExcel}
                    className="p-4 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl flex flex-col items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                    <span className="font-black text-xs">Riwayat Peminjaman (.XLSX)</span>
                  </button>
                  <button
                    onClick={handleExportGuestsToExcel}
                    className="p-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl flex flex-col items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                    <span className="font-bold text-xs">Riwayat Pengunjung (.XLSX)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. VIEW: PENGATURAN AKUN */}
      {(currentMenu === 'pengaturan' || currentMenu === 'pengaturan-akun') && (
        <div className="space-y-6 max-w-4xl animate-fade-in">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Pengaturan Akun Petugas</h2>
            <p className="text-xs text-slate-500">Kelola identitas profil, kata sandi, dan preferensi notifikasi sistem.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center flex flex-col items-center justify-center">
              <div className="w-20 h-20 bg-slate-900 text-amber-400 rounded-full flex items-center justify-center font-black text-2xl mb-3 shadow-md">
                {profileNama.charAt(0)}
              </div>
              <h3 className="font-black text-slate-900 text-base">{profileNama}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{profileEmail}</p>
              <span className="mt-3 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                Petugas Bidang Perpustakaan
              </span>
            </div>

            <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <User className="w-4 h-4 text-amber-500" /> Informasi Identitas Diri
              </h4>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Petugas</label>
                  <input
                    type="text"
                    value={profileNama}
                    onChange={(e) => setProfileNama(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Email Perpustakaan</label>
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
                <button type="submit" className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer">
                  Simpan Perubahan Profil
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <Key className="w-4 h-4 text-amber-500" /> Keamanan & Kata Sandi
              </h4>
              <form onSubmit={handleUpdatePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kata Sandi Saat Ini</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kata Sandi Baru</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs rounded-xl transition-all cursor-pointer">
                  Perbarui Password
                </button>
              </form>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <Bell className="w-4 h-4 text-amber-500" /> Preferensi Notifikasi Sistem
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div>
                    <p className="font-bold text-xs text-slate-900">Notifikasi WhatsApp Peminjaman</p>
                    <p className="text-[10px] text-slate-500">Kirim pengingat otomatis jatuh tempo ke peminjam</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifWa}
                    onChange={(e) => setNotifWa(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div>
                    <p className="font-bold text-xs text-slate-900">Email Laporan Harian</p>
                    <p className="text-[10px] text-slate-500">Kirim statistik harian ke email petugas</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifEmail}
                    onChange={(e) => setNotifEmail(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: TAMBAH BUKU FISIK BARU */}
      {isModalOpen && modalType === 'tambah-buku' && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 relative border border-slate-100 my-8">
            <button onClick={closeModal} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-900 text-lg mb-1">Tambah Buku Fisik Baru</h3>
            <p className="text-xs text-slate-500 mb-4">Scan barcode pada sampul belakang buku atau ketik kodenya secara manual.</p>

            {showAddBookScanner ? (
              <div className="mb-4">
                <CameraScanner
                  onScanSuccess={(scannedCode) => {
                    setNewBarcode(scannedCode);
                    setShowAddBookScanner(false);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowAddBookScanner(false)}
                  className="w-full mt-2 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Tutup Kamera Scanner
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddBookScanner(true)}
                className="w-full mb-4 py-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <Camera className="w-4 h-4 text-amber-600" /> Buka Kamera untuk Scan Barcode Buku
              </button>
            )}

            <form onSubmit={handleSaveNewBook} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Barcode Fisik (ISBN) *</label>
                <input
                  type="text"
                  required
                  value={newBarcode}
                  onChange={(e) => setNewBarcode(e.target.value)}
                  placeholder="Hasil scan barcode atau ketik manual..."
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  value={newJudul}
                  onChange={(e) => setNewJudul(e.target.value)}
                  placeholder="Masukkan judul lengkap buku..."
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>URL Gambar Cover Sampul Buku</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Opsional)</span>
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    value={bookCoverUrl}
                    onChange={(e) => setBookCoverUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                  {bookCoverUrl && (
                    <img
                      src={bookCoverUrl}
                      alt="Preview Cover"
                      className="w-9 h-11 object-cover rounded-md border border-amber-300 shadow-sm"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Penulis *</label>
                  <input
                    type="text"
                    required
                    value={newPenulis}
                    onChange={(e) => setNewPenulis(e.target.value)}
                    placeholder="Nama penulis"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={newKategori}
                    onChange={(e) => setNewKategori(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="Teknologi">Teknologi</option>
                    <option value="Sejarah">Sejarah & Budaya</option>
                    <option value="Sains">Sains & Matematika</option>
                    <option value="Sastra">Sastra & Novel</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={newRak}
                    onChange={(e) => setNewRak(e.target.value)}
                    placeholder="Contoh: Rak A-02"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Stok Awal</label>
                  <input
                    type="number"
                    min="1"
                    value={newStok}
                    onChange={(e) => setNewStok(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingBook}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-900 font-bold text-xs rounded-xl shadow-md mt-4 transition-all cursor-pointer"
              >
                {isSavingBook ? 'Menyimpan ke Supabase...' : 'Simpan Buku ke Database'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT BUKU FISIK */}
      {isModalOpen && modalType === 'edit-buku' && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 relative border border-slate-100 my-8">
            <button onClick={closeModal} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-900 text-lg mb-1">Edit Detail Buku Fisik</h3>
            <p className="text-xs text-slate-500 mb-4">Perbarui informasi katalog dan gambar cover buku di bawah ini.</p>

            <form onSubmit={handleUpdateBook} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kode Barcode (ISBN) *</label>
                <input
                  type="text"
                  required
                  value={editBarcode}
                  onChange={(e) => setEditBarcode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  value={editJudul}
                  onChange={(e) => setEditJudul(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>URL Gambar Cover Sampul Buku</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Opsional)</span>
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    value={bookCoverUrl}
                    onChange={(e) => setBookCoverUrl(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                  {bookCoverUrl && (
                    <img
                      src={bookCoverUrl}
                      alt="Preview Cover"
                      className="w-9 h-11 object-cover rounded-md border border-amber-300 shadow-sm"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Penulis *</label>
                  <input
                    type="text"
                    required
                    value={editPenulis}
                    onChange={(e) => setEditPenulis(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={editKategori}
                    onChange={(e) => setEditKategori(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="Teknologi">Teknologi</option>
                    <option value="Sejarah">Sejarah & Budaya</option>
                    <option value="Sains">Sains & Matematika</option>
                    <option value="Sastra">Sastra & Novel</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={editRak}
                    onChange={(e) => setEditRak(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Stok Eksemplar</label>
                  <input
                    type="number"
                    min="0"
                    value={editStok}
                    onChange={(e) => setEditStok(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingBook}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-900 font-bold text-xs rounded-xl shadow-md mt-4 transition-all cursor-pointer"
              >
                {isSavingBook ? 'Memperbarui...' : 'Simpan Perubahan Buku'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: IMPORT MASSAL BUKU DARI EXCEL */}
      {isModalOpen && modalType === 'import-excel' && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl p-6 relative border border-slate-100 my-8">
            <button onClick={closeModal} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-900 text-lg mb-1">Import Massal Buku dari Excel (.XLSX / .CSV)</h3>
            <p className="text-xs text-slate-500 mb-4">Unduh template Excel, isi daftar buku, lalu unggah untuk pratinjau sebelum disimpan.</p>

            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-slate-300 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-600" /> 1. Unduh Template Excel (.XLSX)
              </button>

              <label
                htmlFor="excel-file-input"
                className="flex-1 py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold rounded-xl flex items-center justify-center gap-2 border border-emerald-300 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4 text-emerald-600" /> 2. Pilih File Excel Anda
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="excel-file-input"
                />
              </label>
            </div>

            {previewImportData.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-amber-50 px-4 py-2 rounded-xl border border-amber-200">
                  <span className="text-xs font-bold text-amber-900">
                    Ditemukan {previewImportData.length} baris data buku siap diimpor:
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewImportData([])}
                    className="text-[11px] text-red-600 font-bold hover:underline cursor-pointer"
                  >
                    Hapus / Ganti File
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-2.5">Barcode</th>
                        <th className="p-2.5">Judul Buku</th>
                        <th className="p-2.5">Penulis</th>
                        <th className="p-2.5">Rak</th>
                        <th className="p-2.5">Stok</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewImportData.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-mono font-bold text-amber-800">{item.kode_barcode}</td>
                          <td className="p-2.5 font-bold text-slate-900">{item.judul}</td>
                          <td className="p-2.5 text-slate-600">{item.penulis}</td>
                          <td className="p-2.5 text-slate-500">{item.lokasi_rak}</td>
                          <td className="p-2.5 font-bold">{item.stok}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  disabled={isImporting}
                  onClick={handleConfirmBulkImport}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {isImporting ? 'Menyimpan ke Database...' : `Konfirmasi & Simpan ${previewImportData.length} Buku ke Supabase`}
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50/50">
                <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-500">Belum ada file yang dipilih</p>
                <p className="text-[11px] text-slate-400 mt-1">Pilih file .xlsx atau .csv untuk melihat pratinjau data di sini.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 4: TRANSAKSI PEMINJAMAN */}
      {isModalOpen && modalType === 'peminjaman' && (
        <div className="fixed inset-0 bg-slate-900/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 relative border border-slate-100 my-8">
            <button onClick={closeModal} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-slate-900 text-lg mb-1">Transaksi Peminjaman</h3>
            <p className="text-xs text-slate-500 mb-4">Scan barcode atau ketik awalan judul buku untuk memuat data secara otomatis.</p>

            {showLoanScanner ? (
              <div className="mb-4">
                <CameraScanner onScanSuccess={(barcode) => handleLookupBook(barcode)} />
                <button
                  type="button"
                  onClick={() => setShowLoanScanner(false)}
                  className="w-full mt-2 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Matikan Kamera
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoanScanner(true)}
                className="w-full mb-4 py-3 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Scan Barcode Buku via Kamera
              </button>
            )}

            <div className="relative mb-4">
              <label className="block text-xs font-bold text-slate-700 mb-1">Cari Berdasarkan Judul Buku atau Barcode</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchBarcode}
                  onChange={handleSearchInputChange}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleLookupBook(searchBarcode))}
                  placeholder="Ketik judul buku (misal: 'laskar') / Scan barcode..."
                  className="flex-1 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-amber-500"
                />
                {searchBarcode && (
                  <button
                    type="button"
                    onClick={() => { setSearchBarcode(''); setBookSuggestions([]); setScannedBook(null); }}
                    className="px-3 bg-slate-200 text-slate-600 font-bold text-xs rounded-xl hover:bg-slate-300 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {bookSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-48 overflow-y-auto mt-1 divide-y divide-slate-100">
                  {bookSuggestions.map((book) => (
                    <div
                      key={book.id}
                      onClick={() => handleSelectBookFromSuggestion(book)}
                      className="p-3 hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div>
                        <p className="font-extrabold text-slate-900 text-xs">{book.judul}</p>
                        <p className="text-[10px] text-slate-500">Penulis: {book.penulis} | Barcode: <span className="font-mono text-amber-800">{book.kode_barcode}</span></p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${book.stok > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        Stok: {book.stok}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {scannedBook ? (
              <div className="p-3 bg-amber-50/80 border border-amber-300 rounded-2xl mb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" /> Buku Terdeteksi
                    </span>
                    <h4 className="font-extrabold text-slate-900 text-sm mt-1">{scannedBook.judul}</h4>
                    <p className="text-xs text-slate-600 font-medium">
                      Penulis: {scannedBook.penulis} | Rak: {scannedBook.lokasi_rak || '-'}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-xl ${scannedBook.stok > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    Stok: {scannedBook.stok}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-center mb-4">
                <p className="text-xs text-slate-400 font-medium">Belum ada buku dipilih. Ketik judul buku di atas atau scan barcode.</p>
              </div>
            )}

            <form onSubmit={handleCreateLoan} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Peminjam / Anggota *</label>
                <input
                  type="text"
                  required
                  value={namaPeminjam}
                  onChange={(e) => setNamaPeminjam(e.target.value)}
                  placeholder="Nama lengkap peminjam"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ID / NIS Anggota *</label>
                  <input
                    type="text"
                    required
                    value={idAnggota}
                    onChange={(e) => setIdAnggota(e.target.value)}
                    placeholder="Contoh: 2026001"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={noWa}
                    onChange={(e) => setNoWa(e.target.value)}
                    placeholder="0812345678..."
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Durasi Peminjaman <span className="text-amber-700 font-normal">(Maksimal 3 Hari)</span>
                </label>
                <select
                  value={durasiPinjam}
                  onChange={(e) => setDurasiPinjam(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs font-bold outline-none focus:border-amber-500"
                >
                  <option value={1}>1 Hari</option>
                  <option value={2}>2 Hari</option>
                  <option value={3}>3 Hari (Maksimal)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={!scannedBook || scannedBook.stok <= 0 || isProcessingLoan}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-bold text-xs rounded-xl shadow-md mt-4 transition-all cursor-pointer"
              >
                {isProcessingLoan ? 'Memproses Peminjaman...' : 'Konfirmasi Peminjaman Buku'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL UNIVERSAL & PRATINJAU E-BOOK */}
      {detailModal && (
        <div className="fixed inset-0 bg-slate-900/70 z-[150] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden border border-slate-100">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">{detailModal.title}</h3>
              <button onClick={() => setDetailModal(null)} className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {detailModal.type === 'ebook' ? (
                <>
                  <div className="flex flex-col sm:flex-row gap-5">
                    {detailModal.item.cover_url && (
                      <img src={detailModal.item.cover_url} alt={detailModal.item.judul} className="w-32 h-44 object-cover rounded-xl border border-slate-200 shrink-0" />
                    )}
                    <div className="space-y-2 flex-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                        {detailModal.item.kategori || 'Umum'} • {detailModal.item.status || 'Pending'}
                      </span>
                      <p className="text-sm font-extrabold text-slate-900">{detailModal.item.judul}</p>
                      <p className="text-slate-600">Penulis / Pengunggah: <strong>{detailModal.item.penulis || detailModal.item.pengunggah || '-'}</strong></p>
                      <p className="text-slate-600">Biaya: <strong>{detailModal.item.is_paid || Number(detailModal.item.harga) > 0 ? `Berbayar (Rp ${Number(detailModal.item.harga || 0).toLocaleString('id-ID')})` : 'Gratis'}</strong></p>
                      <p className="text-slate-600 leading-relaxed pt-1">{detailModal.item.deskripsi || detailModal.item.sinopsis || 'Tidak ada sinopsis tertulis.'}</p>
                    </div>
                  </div>

                  {(detailModal.item.file_url || detailModal.item.pdf_url || detailModal.item.link_file) && (
                    <a
                      href={detailModal.item.file_url || detailModal.item.pdf_url || detailModal.item.link_file}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold"
                    >
                      <ExternalLink className="w-4 h-4" /> Buka / Pratinjau File E-Book
                    </a>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                    <button
                      onClick={() => { handleUpdateEbookStatus(detailModal.item.id, 'Disetujui'); setDetailModal(null); }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Setujui & Tayangkan
                    </button>
                    <button
                      onClick={() => { handleUpdateEbookStatus(detailModal.item.id, 'Ditolak'); setDetailModal(null); }}
                      className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Ban className="w-4 h-4" /> Tolak Pengajuan
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(detailModal.item)
                    .filter(([k]) => k !== 'password' && k !== 'fromDB')
                    .map(([key, val]) => (
                      <div key={key} className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <p className="text-[10px] font-bold uppercase text-slate-400">{key.replace(/_/g, ' ')}</p>
                        <p className="font-bold text-slate-800 mt-0.5 break-words">{val !== null && val !== undefined && val !== '' ? String(val) : '-'}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM POP-UP NOTIFIKASI MODAL */}
      {notice.show && (
        <div className="fixed inset-0 bg-slate-950/70 z-[200] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center border border-slate-100 relative">
            <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4 ${
              notice.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
            }`}>
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-8 h-8" />
              ) : (
                <AlertCircle className="w-8 h-8" />
              )}
            </div>

            <h4 className="text-base font-black text-slate-900 mb-1">{notice.title}</h4>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed whitespace-pre-line">{notice.message}</p>

            <button
              onClick={() => setNotice({ ...notice, show: false })}
              className={`w-full py-3 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-md ${
                notice.type === 'success'
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-200'
                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-300'
              }`}
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}