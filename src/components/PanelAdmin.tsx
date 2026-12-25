import React, { useState, useEffect } from 'react';
import {
  Users, X, Plus, Edit, Trash2, Key, AlertTriangle, Info,
  ShieldCheck, ArrowUpRight, Newspaper, Globe, Palette,
  Image as ImageIcon, PhoneCall, Clock, RotateCcw, Eye, CheckCircle2, Send
} from 'lucide-react';
import { useWebSettings } from '../context/WebSettingsContext';
import { supabase } from '../supabase';

interface PanelAdminProps {
  activeMenu?: string;
  onNavigateMenu?: (menu: string) => void;
}

type ModalConfig = {
  isOpen: boolean;
  type: 'alert' | 'confirm';
  title: string;
  message: string;
  onConfirm?: () => void;
};

// Helper Format Nomor WA (0812xxx -> 62812xxx)
const formatWaNumber = (phone: string) => {
  const cleaned = (phone || '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
  if (cleaned.startsWith('62')) return cleaned;
  return '62' + cleaned;
};

// Helper Generate Username & Password Otomatis
const generatePetugasUsername = (nama: string) => {
  const cleanBase = nama.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  const rand = Math.floor(100 + Math.random() * 900);
  return `petugas_${cleanBase || 'staf'}${rand}`;
};

const generateRandomPassword = (prefix = 'PTG') => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
};

export default function PanelAdmin({ activeMenu = 'ringkasan-admin', onNavigateMenu }: PanelAdminProps) {
  const { settings, updateSettings } = useWebSettings();

  // --- STATE UNTUK MODAL CUSTOM ---
  const [modal, setModal] = useState<ModalConfig>({
    isOpen: false,
    type: 'alert',
    title: '',
    message: ''
  });

  // --- STATE AKUN PETUGAS (OPERATOR BIDANG PERPUSTAKAAN) ---
  const [dataPetugas, setDataPetugas] = useState<any[]>([
    { id: 1, username: 'petugas_aviva', nama: 'Aviva', email: 'aviva@perpustakaan.go.id', wa: '085211223344', status: 'Aktif' },
    { id: 2, username: 'petugas_akbar', nama: 'Akbar', email: 'akbar@perpustakaan.go.id', wa: '081122334455', status: 'Aktif' },
  ]);

  // --- STATE MODAL TAMBAH AKUN PETUGAS BARU (DENGAN WA & AUTO CREDENTIALS) ---
  const [isAddPetugasModalOpen, setIsAddPetugasModalOpen] = useState(false);
  const [petugasNamaBaru, setPetugasNamaBaru] = useState('');
  const [petugasWaBaru, setPetugasWaBaru] = useState('');
  const [petugasEmailBaru, setPetugasEmailBaru] = useState('');
  const [isSavingPetugas, setIsSavingPetugas] = useState(false);

  // --- STATE BERITA & ARTIKEL PUBLIK (SINKRON SUPABASE, TANPA DUMMY) ---
  const [dataBerita, setDataBerita] = useState<any[]>([]);
  const [isBeritaModalOpen, setIsBeritaModalOpen] = useState(false);
  const [editingBeritaId, setEditingBeritaId] = useState<number | null>(null);
  const [beritaJudul, setBeritaJudul] = useState('');
  const [beritaSlug, setBeritaSlug] = useState('');
  const [beritaKategori, setBeritaKategori] = useState('Berita Kegiatan');
  const [beritaRingkasan, setBeritaRingkasan] = useState('');
  const [beritaIsi, setBeritaIsi] = useState('');
  const [beritaCoverUrl, setBeritaCoverUrl] = useState('');
  const [beritaCaption, setBeritaCaption] = useState('');
  const [beritaPenulis, setBeritaPenulis] = useState('Redaksi Perpustakaan');
  const [beritaTags, setBeritaTags] = useState('');
  const [beritaIsHeadline, setBeritaIsHeadline] = useState(false);
  const [beritaTanggalTerbit, setBeritaTanggalTerbit] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [beritaStatus, setBeritaStatus] = useState<'Publikasi' | 'Draft'>('Publikasi');

  // --- STATE PENGATURAN POP-UP INFORMASI BERANDA ---
  const [popupAktif, setPopupAktif] = useState<boolean>(() => {
    try {
      const s = JSON.parse(localStorage.getItem('portal_popup_info') || '{}');
      return s.aktif !== undefined ? s.aktif : true;
    } catch {
      return true;
    }
  });
  const [popupJudul, setPopupJudul] = useState<string>(() => {
    try {
      const s = JSON.parse(localStorage.getItem('portal_popup_info') || '{}');
      return s.judul || 'Informasi Potret Perpustakaan Bone Bolango 2025–2026';
    } catch {
      return 'Informasi Potret Perpustakaan Bone Bolango 2025–2026';
    }
  });
  const [popupIsi, setPopupIsi] = useState<string>(() => {
    try {
      const s = JSON.parse(localStorage.getItem('portal_popup_info') || '{}');
      return (
        s.isi ||
        'Tercatat 390 unit perpustakaan (205 ber-NPP, 185 belum ber-NPP) dengan 7.235 judul dan 20.496 eksemplar koleksi. Cek infografis lengkap pada menu Tentang Kami.'
      );
    } catch {
      return '';
    }
  });

  // --- STATE PENGATURAN WEB LENGKAP ---
  const [activeSettingsTab, setActiveSettingsTab] = useState<'identitas' | 'tampilan' | 'kontak' | 'operasional'>('identitas');

  const [webSiteName, setWebSiteName] = useState(settings?.siteName || 'Portal Literasi Bone Bolango');
  const [webDistrictName, setWebDistrictName] = useState(settings?.districtName || 'Kabupaten Bone Bolango');
  const [webDescription, setWebDescription] = useState(settings?.tagline || 'Platform literasi digital dan layanan informasi Dinas Perpustakaan & Kearsipan Kabupaten Bone Bolango.');
  const [webThemeColor, setWebThemeColor] = useState(settings?.themeColor || '#1e3a8a');
  const [webHeroBannerUrl, setWebHeroBannerUrl] = useState(settings?.heroBannerUrl || 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80');
  const [webRunningText, setWebRunningText] = useState(settings?.runningText || 'Selamat datang di Portal Literasi Digital Kabupaten Bone Bolango — Layanan Perpustakaan Buka Senin–Jumat Pukul 08.00–16.00 WITA.');
  const [webAddress, setWebAddress] = useState(settings?.address || 'Jl. Prof. Dr. Ing. B.J. Habibie, Suwawa, Kab. Bone Bolango, Gorontalo');
  const [webEmail, setWebEmail] = useState(settings?.email || 'admin@perpustakaan-bonebolango.go.id');
  const [webPhone, setWebPhone] = useState(settings?.phone || '(0435) 821xxx');
  const [webWa, setWebWa] = useState(settings?.whatsapp || '081234567890');

  const [jamSeninKamis, setJamSeninKamis] = useState('08.00 – 16.00 WITA');
  const [jamJumat, setJamJumat] = useState('08.00 – 16.30 WITA');
  const [jamSabtuMinggu, setJamSabtuMinggu] = useState('Tutup / Layanan Digital 24 Jam');
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [allowKontributorReg, setAllowKontributorReg] = useState(true);
  const [showRunningText, setShowRunningText] = useState(true);

  const presetColors = [
    { name: 'Biru Pemerintahan', hex: '#1e3a8a' },
    { name: 'Amber Emas', hex: '#d97706' },
    { name: 'Hijau Zamrud', hex: '#047857' },
    { name: 'Ungu Royal', hex: '#7e22ce' },
    { name: 'Merah Marun', hex: '#b91c1c' },
    { name: 'Slate Gelap', hex: '#0f172a' },
  ];

  // Sinkronisasi daftar petugas dari Supabase users_cms
  const fetchPetugasFromDB = async () => {
    try {
      const { data } = await supabase
        .from('users_cms')
        .select('*')
        .eq('role', 'petugas')
        .order('id', { ascending: false });

      if (data && data.length > 0) {
        setDataPetugas(
          data.map((u: any) => ({
            id: u.id,
            username: u.username,
            nama: u.nama,
            email: `${u.username}@perpustakaan.go.id`,
            wa: u.no_wa || '-',
            status: 'Aktif',
          }))
        );
      }
    } catch (err) {
      console.error('Gagal mengambil daftar petugas:', err);
    }
  };

  // Sinkronisasi daftar berita dari Supabase
  const fetchBeritaFromDB = async () => {
    try {
      const { data } = await supabase
        .from('berita')
        .select('*')
        .order('id', { ascending: false });

      if (data) {
        setDataBerita(data);
      }
    } catch (err) {
      console.error('Gagal mengambil daftar berita:', err);
    }
  };

  useEffect(() => {
    fetchPetugasFromDB();
    fetchBeritaFromDB();
  }, []);

  const showModal = (config: Omit<ModalConfig, 'isOpen'>) => {
    setModal({ ...config, isOpen: true });
  };
  const closeModal = () => setModal(prev => ({ ...prev, isOpen: false }));

  // --- AKSI MANAJEMEN AKUN PETUGAS (AUTO USERNAME & PASSWORD + KIRIM WA) ---
  const aksiBukaModalTambahPetugas = () => {
    setPetugasNamaBaru('');
    setPetugasWaBaru('');
    setPetugasEmailBaru('');
    setIsAddPetugasModalOpen(true);
  };

  const handleCreatePetugasSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petugasNamaBaru.trim() || !petugasWaBaru.trim()) return;

    setIsSavingPetugas(true);
    const namaClean = petugasNamaBaru.trim();
    const waClean = petugasWaBaru.trim();
    const autoUsername = generatePetugasUsername(namaClean);
    const autoPassword = generateRandomPassword('PTG');
    const cleanBase = namaClean.toLowerCase().replace(/[^a-z0-9]/g, '');

    try {
      const { data: inserted, error } = await supabase
        .from('users_cms')
        .insert([
          {
            nama: namaClean,
            username: autoUsername,
            password: autoPassword,
            role: 'petugas',
          },
        ])
        .select()
        .single();

      if (error) {
        console.warn('Supabase insert note:', error.message);
      }

      const newPetugasItem = {
        id: inserted?.id || Date.now(),
        username: autoUsername,
        nama: namaClean,
        email: petugasEmailBaru.trim() || `${cleanBase}@perpustakaan.go.id`,
        wa: waClean,
        status: 'Aktif',
      };

      setDataPetugas((prev) => [newPetugasItem, ...prev]);
      setIsAddPetugasModalOpen(false);

      const waTarget = formatWaNumber(waClean);
      const pesanWa =
        `Halo *${namaClean}*,\n\n` +
        `Akun *Petugas Bidang Perpustakaan* Anda pada *Portal Literasi Digital Dinas Perpustakaan & Kearsipan Kabupaten Bone Bolango* telah berhasil dibuat.\n\n` +
        `Berikut adalah kredensial login Anda:\n` +
        `• *Link Portal:* https://portal-literasi-bonebol.vercel.app/\n` +
        `• *Role:* Petugas\n` +
        `• *Username:* ${autoUsername}\n` +
        `• *Password:* ${autoPassword}\n\n` +
        `Silakan simpan informasi akun ini dengan baik untuk mengakses dashboard operasional perpustakaan. Terima kasih.`;

      window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(pesanWa)}`, '_blank', 'noopener,noreferrer');

      showModal({
        type: 'alert',
        title: 'Akun Petugas Dibuat & Dikirim ke WA',
        message: `Akun untuk "${namaClean}" berhasil dibuat.\n\nUsername: ${autoUsername}\nPassword: ${autoPassword}\n\nJendela WhatsApp otomatis dibuka untuk mengirim kredensial ke ${waClean}.`,
      });
    } finally {
      setIsSavingPetugas(false);
    }
  };

  const aksiResetPassword = (petugas: any) => {
    showModal({
      type: 'confirm',
      title: 'Reset Password Petugas',
      message: `Buat password baru secara otomatis untuk akun "${petugas.username}" dan kirimkan melalui WhatsApp?`,
      onConfirm: async () => {
        const newPassword = generateRandomPassword('PTG');

        await supabase
          .from('users_cms')
          .update({ password: newPassword })
          .eq('username', petugas.username);

        if (petugas.wa && petugas.wa !== '-') {
          const waTarget = formatWaNumber(petugas.wa);
          const pesanReset =
            `Halo *${petugas.nama}*,\n\n` +
            `Kata sandi akun *Petugas Perpustakaan* Anda telah di-reset oleh Master Admin:\n` +
            `• *Link Portal:* https://portal-literasi-bonebol.vercel.app/\n` +
            `• *Username:* ${petugas.username}\n` +
            `• *Password Baru:* ${newPassword}\n\n` +
            `Silakan login menggunakan kata sandi baru tersebut.`;
          window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(pesanReset)}`, '_blank', 'noopener,noreferrer');
        }

        setTimeout(() => {
          showModal({
            type: 'alert',
            title: 'Password Baru Dibuat',
            message: `Password baru untuk "${petugas.username}" adalah: ${newPassword}${
              petugas.wa && petugas.wa !== '-' ? `\n\nPesan WhatsApp telah disiapkan ke nomor ${petugas.wa}.` : ''
            }`,
          });
        }, 250);
      }
    });
  };

  const aksiHapusAkunPetugas = (petugas: any) => {
    showModal({
      type: 'confirm',
      title: 'Hapus Akun Petugas',
      message: `Yakin ingin menonaktifkan dan menghapus akun petugas "${petugas.nama}" (${petugas.username})?`,
      onConfirm: async () => {
        await supabase.from('users_cms').delete().eq('username', petugas.username);
        setDataPetugas(prev => prev.filter(item => item.id !== petugas.id));
      }
    });
  };

  // --- AKSI BERITA (SINKRON SUPABASE) ---
  const openBeritaModal = (item: any = null) => {
    if (item) {
      setEditingBeritaId(item.id);
      setBeritaJudul(item.judul || '');
      setBeritaSlug(item.slug || '');
      setBeritaKategori(item.kategori || 'Berita Kegiatan');
      setBeritaRingkasan(item.ringkasan || '');
      setBeritaIsi(item.isi || item.konten || '');
      setBeritaCoverUrl(item.cover_url || item.gambar || '');
      setBeritaCaption(item.caption_gambar || '');
      setBeritaPenulis(item.penulis || 'Redaksi Perpustakaan');
      setBeritaTags(item.tags || '');
      setBeritaIsHeadline(Boolean(item.is_headline));
      setBeritaTanggalTerbit(item.tanggal_terbit || new Date().toISOString().split('T')[0]);
      setBeritaStatus(item.status === 'Draft' ? 'Draft' : 'Publikasi');
    } else {
      setEditingBeritaId(null);
      setBeritaJudul('');
      setBeritaSlug('');
      setBeritaKategori('Berita Kegiatan');
      setBeritaRingkasan('');
      setBeritaIsi('');
      setBeritaCoverUrl('');
      setBeritaCaption('');
      setBeritaPenulis('Redaksi Perpustakaan');
      setBeritaTags('');
      setBeritaIsHeadline(false);
      setBeritaTanggalTerbit(new Date().toISOString().split('T')[0]);
      setBeritaStatus('Publikasi');
    }
    setIsBeritaModalOpen(true);
  };

  const handleSaveBerita = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beritaJudul.trim()) return;

    const autoSlug =
      beritaSlug.trim() ||
      beritaJudul
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);

    const payload = {
      judul: beritaJudul.trim(),
      slug: autoSlug,
      kategori: beritaKategori,
      ringkasan: beritaRingkasan.trim(),
      isi: beritaIsi.trim(),
      cover_url: beritaCoverUrl.trim() || null,
      caption_gambar: beritaCaption.trim() || null,
      penulis: beritaPenulis.trim() || 'Redaksi Perpustakaan',
      tags: beritaTags.trim() || null,
      is_headline: beritaIsHeadline,
      status: beritaStatus,
      tanggal_terbit: beritaTanggalTerbit,
    };

    const { error } = editingBeritaId
      ? await supabase.from('berita').update(payload).eq('id', editingBeritaId)
      : await supabase.from('berita').insert([payload]);

    if (error) {
      showModal({
        type: 'alert',
        title: 'Gagal Menyimpan Berita',
        message: error.message,
      });
      return;
    }

    setIsBeritaModalOpen(false);
    await fetchBeritaFromDB();
    showModal({
      type: 'alert',
      title: editingBeritaId ? 'Berita Diperbarui' : 'Berita Diterbitkan',
      message: `Artikel "${beritaJudul.trim()}" berhasil disimpan ke database Supabase.`,
    });
  };

  const aksiHapusBerita = (id: number) => {
    showModal({
      type: 'confirm',
      title: 'Hapus Berita',
      message: 'Yakin ingin menghapus berita ini secara permanen dari halaman publik?',
      onConfirm: async () => {
        await supabase.from('berita').delete().eq('id', id);
        await fetchBeritaFromDB();
      }
    });
  };

  // --- AKSI PENGATURAN WEB ---
  const aksiSimpanPengaturan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (updateSettings && settings) {
      updateSettings({
        ...settings,
        siteName: webSiteName,
        districtName: webDistrictName,
        tagline: webDescription,
        address: webAddress,
        email: webEmail,
        phone: webPhone,
        whatsapp: webWa,
        themeColor: webThemeColor,
        heroBannerUrl: webHeroBannerUrl,
        runningText: showRunningText ? webRunningText : '',
      });
    }

    // Simpan pengaturan pop-up informasi beranda
    try {
      localStorage.setItem(
        'portal_popup_info',
        JSON.stringify({ aktif: popupAktif, judul: popupJudul, isi: popupIsi })
      );
    } catch {}

    // Simpan permanen ke Supabase web_settings
    await supabase.from('web_settings').upsert({
      id: 1,
      site_name: webSiteName,
      district_name: webDistrictName,
      tagline: webDescription,
      address: webAddress,
      email: webEmail,
      phone: webPhone,
      whatsapp: webWa,
      theme_color: webThemeColor,
      hero_banner_url: webHeroBannerUrl,
      running_text: webRunningText,
      show_running_text: showRunningText,
      jam_senin_kamis: jamSeninKamis,
      jam_jumat: jamJumat,
      jam_sabtu_minggu: jamSabtuMinggu,
      allow_kontributor_reg: allowKontributorReg,
      is_maintenance_mode: isMaintenanceMode,
    });

    showModal({
      type: 'alert',
      title: 'Pengaturan Portal Tersimpan',
      message: 'Seluruh perubahan identitas, tampilan beranda, pop-up informasi, kontak, dan konfigurasi portal publik telah berhasil disimpan!'
    });
  };

  const aksiResetPengaturanDefault = () => {
    showModal({
      type: 'confirm',
      title: 'Reset ke Pengaturan Awal',
      message: 'Kembalikan seluruh pengaturan tampilan, warna tema, dan teks pengumuman ke standar awal?',
      onConfirm: () => {
        const defaultVals = {
          siteName: 'Dinas Perpustakaan & Kearsipan',
          districtName: 'Kabupaten Bone Bolango',
          tagline: 'Mewujudkan Masyarakat Bone Bolango yang Cerdas, Literat, dan Berdaya Saing',
          address: 'Jl. Nani Wartabone, Kompleks Perkantoran Pemda, Kab. Bone Bolango',
          email: 'perpustakaan@bonebolangokab.go.id',
          phone: '(0435) 821-234',
          whatsapp: '081234567890',
          themeColor: '#1e3a8a',
          heroBannerUrl: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&q=80&w=1200',
          runningText: 'Selamat datang di Portal Resmi Perpustakaan Daerah Kabupaten Bone Bolango. Akses ratusan E-Book gratis sekarang!',
        };

        setWebSiteName(defaultVals.siteName);
        setWebDistrictName(defaultVals.districtName);
        setWebDescription(defaultVals.tagline);
        setWebAddress(defaultVals.address);
        setWebEmail(defaultVals.email);
        setWebPhone(defaultVals.phone);
        setWebWa(defaultVals.whatsapp);
        setWebThemeColor(defaultVals.themeColor);
        setWebHeroBannerUrl(defaultVals.heroBannerUrl);
        setWebRunningText(defaultVals.runningText);
        setIsMaintenanceMode(false);
        setAllowKontributorReg(true);
        setShowRunningText(true);

        if (updateSettings) {
          updateSettings(defaultVals);
        }

        setTimeout(() => {
          showModal({
            type: 'alert',
            title: 'Reset Berhasil',
            message: 'Pengaturan website telah dikembalikan ke konfigurasi standar.'
          });
        }, 250);
      }
    });
  };

  const CustomModal = () => {
    if (!modal.isOpen) return null;

    return (
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              {modal.type === 'alert' && <Info className="w-6 h-6 text-purple-600" />}
              {modal.type === 'confirm' && <AlertTriangle className="w-6 h-6 text-amber-500" />}
              <h3 className="text-lg font-bold text-slate-900">{modal.title}</h3>
            </div>

            <p className="text-slate-600 text-sm mb-6 leading-relaxed whitespace-pre-line">{modal.message}</p>

            <div className="flex justify-end gap-3">
              {modal.type !== 'alert' && (
                <button
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
              )}
              <button
                onClick={() => {
                  closeModal();
                  if (modal.onConfirm) modal.onConfirm();
                }}
                className={`px-4 py-2 text-sm font-bold text-white rounded-xl transition-colors cursor-pointer ${
                  modal.type === 'confirm' && modal.title.includes('Hapus')
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-purple-600 hover:bg-purple-700'
                }`}
              >
                {modal.type === 'alert' ? 'Mengerti' : 'Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CustomModal />

      {/* ================================================================= */}
      {/* 0. VIEW: RINGKASAN PORTAL (MASTER ADMIN / OPERATOR UMUM)          */}
      {/* ================================================================= */}
      {activeMenu === 'ringkasan-admin' && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Ringkasan Administrasi Portal Umum</h2>
            <p className="text-xs text-slate-500">Pengelolaan konten informasi publik, tampilan website, dan akun operator petugas.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Berita & Artikel</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{dataBerita.length}</h3>
                <span className="text-[11px] text-purple-600 font-bold flex items-center gap-1 mt-1">
                  <Newspaper className="w-3 h-3" /> {dataBerita.filter(b => b.status === 'Publikasi').length} Terpublikasi
                </span>
              </div>
              <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-2xl flex items-center justify-center">
                <Newspaper className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Akun Petugas</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{dataPetugas.length}</h3>
                <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                  <ShieldCheck className="w-3 h-3" /> Operator Bidang Aktif
                </span>
              </div>
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status & Identitas Portal</p>
                <h3 className="text-sm font-black text-slate-900 mt-1 line-clamp-1">{webSiteName}</h3>
                <span className={`text-[11px] font-bold flex items-center gap-1 mt-1 ${isMaintenanceMode ? 'text-amber-600' : 'text-blue-600'}`}>
                  <Globe className="w-3 h-3" /> {isMaintenanceMode ? 'Mode Pemeliharaan' : 'Portal Publik Online'}
                </span>
              </div>
              <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center">
                <Globe className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm">Ruang Lingkup Tugas Master Admin vs Petugas Bidang</h3>
              <p className="text-xs text-slate-500 mt-0.5">Data internal sirkulasi peminjaman, buku tamu, dan verifikasi kontributor ditangani penuh oleh Petugas Bidang Perpustakaan.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100 text-xs">
              <div className="p-5 space-y-2 bg-purple-50/40">
                <span className="inline-block px-2.5 py-1 bg-purple-100 text-purple-800 font-extrabold rounded-lg text-[11px]">
                  Master Admin (Administrasi Umum & Publik)
                </span>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  <li>Mengelola publikasi <strong>Berita & Artikel</strong> kegiatan di halaman depan website.</li>
                  <li>Mengatur identitas, tema warna, banner beranda, pop-up informasi, pengumuman berjalan, & kontak portal.</li>
                  <li>Membuat akun operator <strong>Petugas Perpustakaan</strong> dan mengirim kredensial via WhatsApp.</li>
                </ul>
              </div>
              <div className="p-5 space-y-2 bg-amber-50/40">
                <span className="inline-block px-2.5 py-1 bg-amber-100 text-amber-900 font-extrabold rounded-lg text-[11px]">
                  Petugas Bidang Perpustakaan (Internal & Kontributor)
                </span>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  <li>Menyetujui pendaftaran akun <strong>Kontributor</strong> baru & mengirim kredensial via WhatsApp.</li>
                  <li>Memoderasi pengajuan karya <strong>E-Book</strong> dari kontributor.</li>
                  <li>Melayani sirkulasi peminjaman buku (maks. 3 hari), notifikasi WA jatuh tempo, buku tamu, & katalog fisik.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">Berita & Artikel Terkini</h4>
                <button
                  onClick={() => onNavigateMenu && onNavigateMenu('berita')}
                  className="text-xs text-purple-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Kelola Berita <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {dataBerita.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{item.judul}</p>
                      <p className="text-[11px] text-slate-500">{item.tanggal_terbit || item.tanggal || '-'}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${item.status === 'Publikasi' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                      {item.status || 'Publikasi'}
                    </span>
                  </div>
                ))}
                {dataBerita.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Belum ada berita di database Supabase.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">Daftar Akun Petugas Bidang</h4>
                <button
                  onClick={() => onNavigateMenu && onNavigateMenu('akun')}
                  className="text-xs text-purple-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Kelola Petugas <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {dataPetugas.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{p.nama}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{p.username}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-bold">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1. VIEW: MANAJEMEN AKUN PETUGAS                                   */}
      {/* ================================================================= */}
      {activeMenu === 'akun' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Manajemen Akun Petugas Perpustakaan</h2>
              <p className="text-xs text-slate-500">Buat akun operator petugas dengan username & password otomatis yang langsung terkirim ke WhatsApp.</p>
            </div>
            <button
              onClick={aksiBukaModalTambahPetugas}
              className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-purple-700 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Akun Petugas
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-bold">Username</th>
                    <th className="px-6 py-4 font-bold">Nama Petugas</th>
                    <th className="px-6 py-4 font-bold">Kontak WhatsApp & Email</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {dataPetugas.length === 0 ? (
                    <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">Belum ada akun petugas terdaftar.</td></tr>
                  ) : (
                    dataPetugas.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4 font-mono font-bold text-slate-900">{item.username}</td>
                        <td className="px-6 py-4 font-bold text-slate-800">{item.nama}</td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-emerald-700">WA: {item.wa}</div>
                          <div className="text-[11px] text-slate-400">{item.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-extrabold">{item.status}</span>
                        </td>
                        <td className="px-6 py-4 flex items-center justify-center gap-2">
                          <button
                            onClick={() => aksiResetPassword(item)}
                            className="px-2.5 py-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            title="Buat Password Baru & Kirim ke WA"
                          >
                            <Key className="w-3.5 h-3.5" /> Reset PW
                          </button>
                          <button
                            onClick={() => aksiHapusAkunPetugas(item)}
                            className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                            title="Hapus Akun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* ================================================================= */}
      {/* 2. VIEW: KELOLA BERITA & ARTIKEL (CMS SUPABASE)                   */}
      {/* ================================================================= */}
      {activeMenu === 'berita' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Kelola Berita & Informasi Publik</h2>
              <p className="text-xs text-slate-500">Publikasikan kabar kegiatan literasi dan pengumuman resmi langsung ke database Supabase.</p>
            </div>
            <button
              onClick={() => openBeritaModal()}
              className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-purple-700 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tulis Berita Baru
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-bold">Judul Artikel</th>
                    <th className="px-6 py-4 font-bold">Kategori</th>
                    <th className="px-6 py-4 font-bold">Tanggal</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {dataBerita.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                        Belum ada berita di database. Klik <strong>Tulis Berita Baru</strong> untuk mulai menerbitkan.
                      </td>
                    </tr>
                  ) : (
                    dataBerita.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-900">{item.judul}</p>
                            {item.is_headline && (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                Headline
                              </span>
                            )}
                          </div>
                          {item.ringkasan && <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{item.ringkasan}</p>}
                        </td>
                        <td className="px-6 py-4 font-medium">{item.kategori || 'Berita Kegiatan'}</td>
                        <td className="px-6 py-4">{item.tanggal_terbit || item.tanggal || '-'}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${item.status === 'Publikasi' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                            {item.status || 'Publikasi'}
                          </span>
                        </td>
                        <td className="px-6 py-4 flex items-center justify-center gap-2">
                          <button
                            onClick={() => openBeritaModal(item)}
                            className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                            title="Edit Berita"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => aksiHapusBerita(item.id)}
                            className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                            title="Hapus Berita"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* ================================================================= */}
      {/* 3. VIEW: PENGATURAN WEBSITE LENGKAP (4 TAB + LIVE PREVIEW)        */}
      {/* ================================================================= */}
      {activeMenu === 'pengaturan' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Pengaturan Lengkap Portal Website</h2>
              <p className="text-xs text-slate-500">Kustomisasi identitas instansi, warna tema, banner beranda, pop-up informasi, pengumuman berjalan, hingga kontak publik.</p>
            </div>
            <button
              type="button"
              onClick={aksiResetPengaturanDefault}
              className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm self-start cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" /> Reset Standar Awal
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-4">
                <button
                  type="button"
                  onClick={() => setActiveSettingsTab('identitas')}
                  className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeSettingsTab === 'identitas' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Palette className="w-4 h-4" /> Identitas & Tema
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSettingsTab('tampilan')}
                  className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeSettingsTab === 'tampilan' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" /> Banner & Pop-up
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSettingsTab('kontak')}
                  className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeSettingsTab === 'kontak' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <PhoneCall className="w-4 h-4" /> Kontak & Lokasi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSettingsTab('operasional')}
                  className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeSettingsTab === 'operasional' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Clock className="w-4 h-4" /> Operasional & Fitur
                </button>
              </div>

              <form onSubmit={aksiSimpanPengaturan} className="p-6 space-y-5">
                {activeSettingsTab === 'identitas' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Nama Website / Portal *</label>
                        <input
                          type="text"
                          value={webSiteName}
                          onChange={(e) => setWebSiteName(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Nama Daerah / Instansi Induk *</label>
                        <input
                          type="text"
                          value={webDistrictName}
                          onChange={(e) => setWebDistrictName(e.target.value)}
                          placeholder="Contoh: Kabupaten Bone Bolango"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tagline / Deskripsi Singkat Portal *</label>
                      <textarea
                        rows={3}
                        value={webDescription}
                        onChange={(e) => setWebDescription(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-2">Warna Aksen Tema Portal</label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {presetColors.map((preset) => (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() => setWebThemeColor(preset.hex)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                              webThemeColor.toLowerCase() === preset.hex.toLowerCase()
                                ? 'border-slate-900 bg-slate-100 text-slate-900 shadow-sm'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: preset.hex }}></span>
                            {preset.name}
                          </button>
                        ))}
                        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl">
                          <input
                            type="color"
                            value={webThemeColor}
                            onChange={(e) => setWebThemeColor(e.target.value)}
                            className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                            title="Pilih warna kustom"
                          />
                          <span className="text-[11px] font-mono font-bold text-slate-600 uppercase">{webThemeColor}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'tampilan' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">URL Gambar Hero Banner Halaman Depan</label>
                      <input
                        type="url"
                        value={webHeroBannerUrl}
                        onChange={(e) => setWebHeroBannerUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-slate-700">Teks Berjalan (Running Text Pengumuman)</label>
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showRunningText}
                            onChange={(e) => setShowRunningText(e.target.checked)}
                            className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                          />
                          Tampilkan di Beranda
                        </label>
                      </div>
                      <textarea
                        rows={2}
                        disabled={!showRunningText}
                        value={webRunningText}
                        onChange={(e) => setWebRunningText(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600 disabled:opacity-50"
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700">Pop-up Informasi Beranda</label>
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={popupAktif}
                            onChange={(e) => setPopupAktif(e.target.checked)}
                            className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                          />
                          Aktifkan Pop-up
                        </label>
                      </div>
                      <input
                        type="text"
                        disabled={!popupAktif}
                        value={popupJudul}
                        onChange={(e) => setPopupJudul(e.target.value)}
                        placeholder="Judul pop-up informasi..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-50"
                      />
                      <textarea
                        rows={3}
                        disabled={!popupAktif}
                        value={popupIsi}
                        onChange={(e) => setPopupIsi(e.target.value)}
                        placeholder="Isi pesan pop-up yang tampil saat halaman dibuka..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-50"
                      />
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'kontak' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap Kantor / Perpustakaan *</label>
                      <textarea
                        rows={2}
                        value={webAddress}
                        onChange={(e) => setWebAddress(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Email Resmi Publik *</label>
                        <input
                          type="email"
                          value={webEmail}
                          onChange={(e) => setWebEmail(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Telepon Kantor</label>
                        <input
                          type="text"
                          value={webPhone}
                          onChange={(e) => setWebPhone(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Layanan CS *</label>
                        <input
                          type="text"
                          value={webWa}
                          onChange={(e) => setWebWa(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'operasional' && (
                  <div className="space-y-5">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800 mb-2.5">Jadwal Jam Layanan Perpustakaan</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Senin – Kamis</label>
                          <input
                            type="text"
                            value={jamSeninKamis}
                            onChange={(e) => setJamSeninKamis(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Jumat</label>
                          <input
                            type="text"
                            value={jamJumat}
                            onChange={(e) => setJamJumat(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Sabtu – Minggu</label>
                          <input
                            type="text"
                            value={jamSabtuMinggu}
                            onChange={(e) => setJamSabtuMinggu(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <h4 className="text-xs font-extrabold text-slate-800">Kontrol Akses Portal Publik</h4>
                      <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200/70">
                        <div>
                          <p className="text-xs font-bold text-slate-900">Buka Pendaftaran Kontributor Online</p>
                          <p className="text-[11px] text-slate-500">Izinkan masyarakat/penulis mengajukan pembuatan akun kontributor dari halaman depan.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={allowKontributorReg}
                          onChange={(e) => setAllowKontributorReg(e.target.checked)}
                          className="w-4 h-4 accent-purple-600 cursor-pointer"
                        />
                      </div>

                      <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isMaintenanceMode ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200/70'}`}>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Mode Pemeliharaan (Maintenance Mode)</p>
                          <p className="text-[11px] text-slate-500">Jika aktif, pengunjung publik akan melihat pemberitahuan perbaikan sistem sementara.</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={isMaintenanceMode}
                          onChange={(e) => setIsMaintenanceMode(e.target.checked)}
                          className="w-4 h-4 accent-amber-600 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Perubahan akan langsung tersinkron ke database Supabase.</span>
                  <button
                    type="submit"
                    className="bg-purple-600 text-white px-6 py-2.5 rounded-xl text-xs font-bold hover:bg-purple-700 shadow-sm flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Simpan Semua Pengaturan
                  </button>
                </div>
              </form>
            </div>

            {/* KOLOM KANAN: LIVE PREVIEW */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-purple-600" /> Live Preview Portal Publik
                </span>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isMaintenanceMode ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                  {isMaintenanceMode ? 'Maintenance' : 'Online'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                {showRunningText && webRunningText && (
                  <div
                    className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-white truncate"
                    style={{ backgroundColor: webThemeColor }}
                  >
                    📢 {webRunningText}
                  </div>
                )}

                <div className="relative rounded-xl overflow-hidden border border-slate-200 h-40 bg-slate-900">
                  {webHeroBannerUrl && (
                    <img
                      src={webHeroBannerUrl}
                      alt="Preview Banner"
                      className="w-full h-full object-cover opacity-55"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  )}
                  <div className="absolute inset-0 p-4 flex flex-col justify-end bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent">
                    <span
                      className="inline-block w-fit px-2 py-0.5 rounded text-[9px] font-extrabold text-white uppercase tracking-wider mb-1"
                      style={{ backgroundColor: webThemeColor }}
                    >
                      {webDistrictName}
                    </span>
                    <h4 className="text-sm font-black text-white leading-tight line-clamp-1">
                      {webSiteName}
                    </h4>
                    <p className="text-[10px] text-slate-200 line-clamp-2 mt-1 leading-relaxed">
                      {webDescription}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5 text-[11px] text-slate-600">
                  <p className="font-bold text-slate-800 text-xs">Info Footer & Layanan:</p>
                  <p className="line-clamp-2">📍 {webAddress}</p>
                  <p>📧 {webEmail}</p>
                  <p>📞 {webPhone} • WA: {webWa}</p>
                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                    🕒 Sen–Kam: {jamSeninKamis} | Jum: {jamJumat}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL TAMBAH AKUN PETUGAS BARU (WAJIB WA + AUTO CREDENTIALS)      */}
      {/* ================================================================= */}
      {isAddPetugasModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 relative border border-slate-100">
            <button
              onClick={() => setIsAddPetugasModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-9 h-9 bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Tambah Akun Petugas Baru</h3>
                <p className="text-[11px] text-slate-500">Username & password dibuat otomatis dan dikirim via WhatsApp.</p>
              </div>
            </div>

            <form onSubmit={handleCreatePetugasSubmit} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Petugas *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={petugasNamaBaru}
                  onChange={(e) => setPetugasNamaBaru(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati, S.IP"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp Aktif Petugas *</label>
                <input
                  type="tel"
                  required
                  value={petugasWaBaru}
                  onChange={(e) => setPetugasWaBaru(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                />
                <p className="text-[10px] text-slate-400 mt-1">Kredensial login (username & password) akan otomatis dikirimkan ke nomor WhatsApp ini.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Dinas (Opsional)</label>
                <input
                  type="email"
                  value={petugasEmailBaru}
                  onChange={(e) => setPetugasEmailBaru(e.target.value)}
                  placeholder="petugas@perpustakaan.go.id"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-[11px] text-purple-900">
                <span className="font-bold block mb-0.5">Pratinjau Format Kredensial Otomatis:</span>
                Username: <code className="font-mono font-bold">petugas_{petugasNamaBaru.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'staf'}xxx</code> • Password: <code className="font-mono font-bold">PTG-XXXXX</code>
              </div>

              <button
                type="submit"
                disabled={isSavingPetugas}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md mt-2 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {isSavingPetugas ? 'Membuat Akun...' : 'Buat Akun & Kirim ke WhatsApp'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL TULIS / EDIT BERITA (CMS LENGKAP SUPABASE)                  */}
      {/* ================================================================= */}
      {isBeritaModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 relative border border-slate-100">
            <button
              onClick={() => setIsBeritaModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-1">
              <Newspaper className="w-5 h-5 text-purple-600" />
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingBeritaId ? 'Edit Artikel Berita' : 'Editor Berita Baru (CMS)'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">Tersimpan langsung ke tabel berita Supabase dan tayang di portal publik.</p>

            <form onSubmit={handleSaveBerita} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Berita (Headline) *</label>
                <input
                  type="text"
                  required
                  value={beritaJudul}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBeritaJudul(val);
                    if (!editingBeritaId) {
                      setBeritaSlug(
                        val.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
                      );
                    }
                  }}
                  placeholder="Masukkan judul berita..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={beritaKategori}
                    onChange={(e) => setBeritaKategori(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="Berita Kegiatan">Berita Kegiatan</option>
                    <option value="Pengumuman">Pengumuman</option>
                    <option value="Artikel Literasi">Artikel Literasi</option>
                    <option value="Program & Layanan">Program & Layanan</option>
                    <option value="Edukasi">Edukasi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Terbit</label>
                  <input
                    type="date"
                    value={beritaTanggalTerbit}
                    onChange={(e) => setBeritaTanggalTerbit(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL Gambar Cover</label>
                  <input
                    type="url"
                    value={beritaCoverUrl}
                    onChange={(e) => setBeritaCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Caption / Kredit Foto</label>
                  <input
                    type="text"
                    value={beritaCaption}
                    onChange={(e) => setBeritaCaption(e.target.value)}
                    placeholder="Foto: Humas Dispusip Bone Bolango"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              {beritaCoverUrl && (
                <img
                  src={beritaCoverUrl}
                  alt="Preview"
                  className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                />
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lead / Ringkasan Singkat *</label>
                <textarea
                  rows={2}
                  required
                  value={beritaRingkasan}
                  onChange={(e) => setBeritaRingkasan(e.target.value)}
                  placeholder="Tampil sebagai cuplikan di kartu berita..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Isi Berita Lengkap *</label>
                <textarea
                  rows={6}
                  required
                  value={beritaIsi}
                  onChange={(e) => setBeritaIsi(e.target.value)}
                  placeholder="Tuliskan isi artikel berita secara lengkap..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Penulis / Redaktur</label>
                  <input
                    type="text"
                    value={beritaPenulis}
                    onChange={(e) => setBeritaPenulis(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tags (pisahkan dengan koma)</label>
                  <input
                    type="text"
                    value={beritaTags}
                    onChange={(e) => setBeritaTags(e.target.value)}
                    placeholder="literasi, bonebolango, perpustakaan"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={beritaStatus}
                    onChange={(e) => setBeritaStatus(e.target.value as 'Publikasi' | 'Draft')}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="Publikasi">Publikasi (Tampil di Portal)</option>
                    <option value="Draft">Draft (Simpan Sementara)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-5">
                  <input
                    type="checkbox"
                    checked={beritaIsHeadline}
                    onChange={(e) => setBeritaIsHeadline(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                  />
                  Jadikan Berita Utama (Headline)
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md mt-2 cursor-pointer"
              >
                {editingBeritaId ? 'Simpan Perubahan Berita' : 'Terbitkan Berita ke Portal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}