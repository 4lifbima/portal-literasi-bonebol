import React, { useState, useEffect } from 'react';
import {
  Building2, BookOpen, Users, ShieldCheck, CheckCircle2,
  MapPin, Save, AlertTriangle, Plus, Trash2, Layers,
  MessageSquarePlus, Send, Key, User, Download, Upload,
  FileSpreadsheet, Edit3, X, Phone, Award, Calendar, BarChart3
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../supabase';
import { sendNotif } from '../utils/notifHelper';

interface PanelPengelolaPerpusProps {
  activeMenu: string;
  user: { name: string; role: 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus'; username?: string };
}

interface LaporanBulanan {
  id: number;
  bulan: string;
  tahun: string;
  luring: number;
  daring: number;
  catatan: string;
}

interface UsulanItem {
  id: number;
  jenis: string;
  judul: string;
  detail: Record<string, string>;
  keterangan: string;
  tanggal: string;
  status: string;
}

const DEFAULT_DDC_CLASSES = [
  { kode: '000', label: 'Karya Umum', judul: 0, eksemplar: 0 },
  { kode: '100', label: 'Filsafat & Psikologi', judul: 0, eksemplar: 0 },
  { kode: '200', label: 'Agama', judul: 0, eksemplar: 0 },
  { kode: '300', label: 'Ilmu Sosial', judul: 0, eksemplar: 0 },
  { kode: '400', label: 'Bahasa', judul: 0, eksemplar: 0 },
  { kode: '500', label: 'Ilmu Murni (Sains)', judul: 0, eksemplar: 0 },
  { kode: '600', label: 'Ilmu Terapan / Teknologi', judul: 0, eksemplar: 0 },
  { kode: '700', label: 'Kesenian & Olahraga', judul: 0, eksemplar: 0 },
  { kode: '800', label: 'Kesusastraan', judul: 0, eksemplar: 0 },
  { kode: '900', label: 'Sejarah & Geografi', judul: 0, eksemplar: 0 },
];

const BULAN_LIST = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function PanelPengelolaPerpus({ activeMenu, user }: PanelPengelolaPerpusProps) {
  const storagePrefix = `pengelola_perpus_${user.username || user.name}`;

  const [profil, setProfil] = useState(() => {
    try {
      const saved = localStorage.getItem(`${storagePrefix}_profil`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.jenis === 'Sekolah') parsed.jenis = 'Sekolah';
        return parsed;
      }
    } catch {}
    return {
      namaUnit: user.name || 'Unit Perpustakaan',
      jenis: 'Sekolah',
      kecamatan: 'Suwawa',
      alamat: '',
      penanggungJawab: user.name,
      noWa: '',
      statusNpp: 'Belum Ada',
      nomorNpp: '',
      jumlahJudul: 0,
      jumlahEksemplar: 0,
    };
  });

  const [isEditingProfil, setIsEditingProfil] = useState(false);

  const [ddcList, setDdcList] = useState<typeof DEFAULT_DDC_CLASSES>(() => {
    try {
      const saved = localStorage.getItem(`${storagePrefix}_ddc`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_DDC_CLASSES;
  });

  const [laporanList, setLaporanList] = useState<LaporanBulanan[]>(() => {
    try {
      const saved = localStorage.getItem(`${storagePrefix}_laporan`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [usulanList, setUsulanList] = useState<UsulanItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${storagePrefix}_usulan`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [formLaporan, setFormLaporan] = useState({
    bulan: 'Januari',
    tahun: String(new Date().getFullYear()),
    luring: '',
    daring: '',
    catatan: '',
  });
  const [previewImportLaporan, setPreviewImportLaporan] = useState<LaporanBulanan[]>([]);

  // Form Usulan Dinamis
  const [jenisUsulan, setJenisUsulan] = useState('Jadwal Perpustakaan Keliling (Pusling)');
  const [judulUsulan, setJudulUsulan] = useState('');
  const [keteranganUsulan, setKeteranganUsulan] = useState('');
  const [detailUsulan, setDetailUsulan] = useState<Record<string, string>>({});

  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_laporan`, JSON.stringify(laporanList));
    } catch {}
  }, [laporanList, storagePrefix]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storagePrefix}_usulan`, JSON.stringify(usulanList));
    } catch {}
  }, [usulanList, storagePrefix]);

  const showToast = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 3500);
  };

  const notifyAndLogPetugas = async (
    bagian: string,
    detailTambahan: string,
    tipe: 'info' | 'success' | 'warning' = 'info'
  ) => {
    const namaUnit = profil.namaUnit || user.name;
    await sendNotif({
      targetRole: 'petugas',
      judul: `Perubahan Data: ${namaUnit}`,
      pesan: `${namaUnit} baru saja memperbarui bagian "${bagian}". ${detailTambahan}`,
      tipe,
    });

    try {
      await supabase.from('log_aktivitas').insert([
        {
          actor_name: namaUnit,
          actor_role: 'pengelola_perpus',
          actor_username: user.username || null,
          aksi: `Update ${bagian}`,
          detail: detailTambahan,
        },
      ]);
    } catch {}
  };

  const handleSimpanProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(`${storagePrefix}_profil`, JSON.stringify(profil));
    } catch {}
    setIsEditingProfil(false);

    await notifyAndLogPetugas(
      'Profil & Status NPP',
      `Status NPP: ${profil.statusNpp}${profil.nomorNpp ? ` (${profil.nomorNpp})` : ''}, Kec. ${profil.kecamatan}.`,
      'info'
    );
    showToast('Profil & status NPP berhasil diperbarui.');
  };

  const handleSimpanDdc = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalJudul = ddcList.reduce((sum, d) => sum + Number(d.judul || 0), 0);
    const totalEks = ddcList.reduce((sum, d) => sum + Number(d.eksemplar || 0), 0);

    const updatedProfil = { ...profil, jumlahJudul: totalJudul, jumlahEksemplar: totalEks };
    setProfil(updatedProfil);

    try {
      localStorage.setItem(`${storagePrefix}_ddc`, JSON.stringify(ddcList));
      localStorage.setItem(`${storagePrefix}_profil`, JSON.stringify(updatedProfil));
    } catch {}

    await notifyAndLogPetugas(
      'Data Koleksi Unit (DDC)',
      `Total diperbarui menjadi ${totalJudul.toLocaleString('id-ID')} judul / ${totalEks.toLocaleString('id-ID')} eksemplar.`,
      'info'
    );
    showToast('Rekap koleksi DDC berhasil disimpan & disinkronkan ke profil unit.');
  };

  // === LAPORAN PEMUSTAKA: INPUT, IMPORT & EXPORT EXCEL ===
  const handleTambahLaporan = async (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: LaporanBulanan = {
      id: Date.now(),
      bulan: formLaporan.bulan,
      tahun: formLaporan.tahun,
      luring: Number(formLaporan.luring) || 0,
      daring: Number(formLaporan.daring) || 0,
      catatan: formLaporan.catatan.trim(),
    };
    setLaporanList((prev) => [newItem, ...prev]);
    setFormLaporan({ ...formLaporan, luring: '', daring: '', catatan: '' });

    await notifyAndLogPetugas(
      'Laporan Pemustaka Bulanan',
      `Periode ${newItem.bulan} ${newItem.tahun}: ${newItem.luring} luring, ${newItem.daring} daring.`,
      'success'
    );
    showToast('Laporan kunjungan pemustaka berhasil ditambahkan.');
  };

  const handleDownloadTemplateLaporan = () => {
    const sample = [
      { bulan: 'Januari', tahun: 2026, luring: 120, daring: 35, catatan: 'Kunjungan reguler & literasi pagi' },
      { bulan: 'Februari', tahun: 2026, luring: 145, daring: 40, catatan: 'Bedah buku pelajar' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Laporan');
    XLSX.writeFile(wb, 'Template_Laporan_Pemustaka.xlsx');
  };

  const handleImportLaporanExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);
        const parsed: LaporanBulanan[] = rows.map((r, idx) => ({
          id: Date.now() + idx,
          bulan: String(r.bulan || r.Bulan || 'Januari').trim(),
          tahun: String(r.tahun || r.Tahun || new Date().getFullYear()).trim(),
          luring: Number(r.luring ?? r.Luring ?? 0) || 0,
          daring: Number(r.daring ?? r.Daring ?? 0) || 0,
          catatan: String(r.catatan || r.Catatan || '').trim(),
        }));
        setPreviewImportLaporan(parsed);
      } catch {
        showToast('Gagal membaca file. Pastikan format .xlsx atau .csv valid.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleKonfirmasiImportLaporan = async () => {
    if (previewImportLaporan.length === 0) return;
    setLaporanList((prev) => [...previewImportLaporan, ...prev]);
    const jumlah = previewImportLaporan.length;
    setPreviewImportLaporan([]);

    await notifyAndLogPetugas(
      'Import Laporan Pemustaka (Excel)',
      `Mengimpor ${jumlah} baris data laporan bulanan sekaligus.`,
      'success'
    );
    showToast(`${jumlah} baris laporan pemustaka berhasil diimpor dari Excel.`);
  };

  const handleExportLaporanExcel = () => {
    if (laporanList.length === 0) {
      showToast('Belum ada data laporan untuk diekspor.');
      return;
    }
    const rows = laporanList.map((item, i) => ({
      No: i + 1,
      Unit: profil.namaUnit,
      Bulan: item.bulan,
      Tahun: item.tahun,
      'Pemustaka Luring': item.luring,
      'Pemustaka Daring': item.daring,
      'Total Pemustaka': item.luring + item.daring,
      Catatan: item.catatan || '-',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan_Pemustaka');
    XLSX.writeFile(wb, `Laporan_Pemustaka_${profil.namaUnit.replace(/\s+/g, '_')}.xlsx`);
  };

  // === USULAN DINAMIS ===
  const updateDetail = (key: string, val: string) => {
    setDetailUsulan((prev) => ({ ...prev, [key]: val }));
  };

  const handleKirimUsulan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!judulUsulan.trim()) return;

    const ringkasanDetail = Object.entries(detailUsulan)
      .filter(([, v]) => v.trim())
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');

    const newUsulan: UsulanItem = {
      id: Date.now(),
      jenis: jenisUsulan,
      judul: judulUsulan.trim(),
      detail: { ...detailUsulan },
      keterangan: keteranganUsulan.trim(),
      tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Menunggu Tindak Lanjut',
    };
    setUsulanList((prev) => [newUsulan, ...prev]);
    setJudulUsulan('');
    setKeteranganUsulan('');
    setDetailUsulan({});

    await notifyAndLogPetugas(
      'Usulan & Pendampingan Dinas',
      `[${newUsulan.jenis}] ${newUsulan.judul}${ringkasanDetail ? ` — ${ringkasanDetail}` : ''}`,
      'warning'
    );
    showToast('Usulan berhasil dikirim ke Dinas Perpustakaan.');
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPw || !newPw) return;
    if (user.username) {
      await supabase.from('users_cms').update({ password: newPw }).eq('username', user.username);
    }
    setOldPw('');
    setNewPw('');
    showToast('Kata sandi akun berhasil diperbarui.');
  };

  const totalPemustaka = laporanList.reduce((sum, l) => sum + l.luring + l.daring, 0);
  const totalDdcJudul = ddcList.reduce((sum, d) => sum + Number(d.judul || 0), 0);
  const totalDdcEks = ddcList.reduce((sum, d) => sum + Number(d.eksemplar || 0), 0);
  const maxDdcJudul = Math.max(1, ...ddcList.map((d) => Number(d.judul || 0)));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* 1. RINGKASAN */}
      {activeMenu === 'overview-pengelola' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-teal-900 to-slate-900 rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 px-3 py-1 rounded-full mb-2">
                <Building2 className="w-3.5 h-3.5" /> Dashboard Pengelola Perpus
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold">{profil.namaUnit}</h2>
              <p className="text-xs text-slate-300 mt-1">
                {profil.jenis} • Kec. {profil.kecamatan} • Penanggung jawab: {profil.penanggungJawab}
              </p>
            </div>
            <div className={`rounded-xl px-4 py-3 text-xs font-bold border shrink-0 ${
              profil.statusNpp === 'Sudah Ada'
                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
            }`}>
              <p className="text-[10px] uppercase tracking-wider opacity-80">Status NPP</p>
              <p className="text-sm mt-0.5">
                {profil.statusNpp === 'Sudah Ada' ? `Ber-NPP (${profil.nomorNpp || 'Terdaftar'})` : 'Belum Ber-NPP'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <BookOpen className="w-5 h-5 text-blue-600 mb-2" />
              <p className="text-[11px] font-bold text-slate-400 uppercase">Jumlah Judul</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{Number(profil.jumlahJudul).toLocaleString('id-ID')}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <BookOpen className="w-5 h-5 text-emerald-600 mb-2" />
              <p className="text-[11px] font-bold text-slate-400 uppercase">Total Eksemplar</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{Number(profil.jumlahEksemplar).toLocaleString('id-ID')}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <Users className="w-5 h-5 text-teal-600 mb-2" />
              <p className="text-[11px] font-bold text-slate-400 uppercase">Pemustaka Tercatat</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalPemustaka.toLocaleString('id-ID')}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <ShieldCheck className="w-5 h-5 text-amber-600 mb-2" />
              <p className="text-[11px] font-bold text-slate-400 uppercase">Usulan Terkirim</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{usulanList.length}</p>
            </div>
          </div>

          {profil.statusNpp !== 'Sudah Ada' && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">Perpustakaan Anda belum tercatat memiliki NPP</p>
                <p className="mt-0.5 text-amber-800">
                  Jika sudah memiliki Nomor Pokok Perpustakaan (NPP), perbarui melalui menu <strong>Profil & Status NPP</strong> atau ajukan pendampingan di menu <strong>Usulan & Pusling</strong>.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. PROFIL & INFOGRAFIS UNIT (READ-ONLY VISUAL + TOMBOL EDIT TERPISAH) */}
      {activeMenu === 'profil-unit' && (
        <div className="space-y-6">
          {/* Header Banner Infografis Profil */}
          <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                  <Building2 className="w-8 h-8 text-teal-300" />
                </div>
                <div>
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider bg-teal-400/20 text-teal-200 px-2.5 py-0.5 rounded-full">
                    {profil.jenis}
                  </span>
                  <h2 className="text-2xl font-extrabold mt-1.5">{profil.namaUnit}</h2>
                  <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-teal-300" /> Kec. {profil.kecamatan}
                    {profil.alamat ? ` — ${profil.alamat}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditingProfil((v) => !v)}
                className="px-4 py-2.5 bg-white text-slate-900 hover:bg-teal-50 rounded-xl text-xs font-extrabold flex items-center gap-2 self-start md:self-center shadow-sm cursor-pointer"
              >
                {isEditingProfil ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                {isEditingProfil ? 'Tutup Form Edit' : 'Edit Profil Unit'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10">
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-[10px] text-teal-200 font-bold uppercase">Status NPP</p>
                <p className="text-sm font-extrabold mt-1 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-300" />
                  {profil.statusNpp === 'Sudah Ada' ? 'Ber-NPP' : 'Belum Ada'}
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-[10px] text-teal-200 font-bold uppercase">Total Judul</p>
                <p className="text-lg font-extrabold mt-0.5">{Number(profil.jumlahJudul).toLocaleString('id-ID')}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-[10px] text-teal-200 font-bold uppercase">Total Eksemplar</p>
                <p className="text-lg font-extrabold mt-0.5">{Number(profil.jumlahEksemplar).toLocaleString('id-ID')}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-[10px] text-teal-200 font-bold uppercase">Pemustaka</p>
                <p className="text-lg font-extrabold mt-0.5">{totalPemustaka.toLocaleString('id-ID')}</p>
              </div>
            </div>
          </div>

          {!isEditingProfil ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Kartu Identitas Resmi */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                  Identitas & Kontak Unit
                </h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Penanggung Jawab</p>
                    <p className="font-bold text-slate-800 mt-0.5">{profil.penanggungJawab || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Nomor WhatsApp</p>
                    <p className="font-bold text-teal-700 mt-0.5 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> {profil.noWa || 'Belum diisi'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Nomor Pokok Perpustakaan (NPP)</p>
                    <p className="font-mono font-bold text-slate-800 mt-0.5">
                      {profil.statusNpp === 'Sudah Ada' ? (profil.nomorNpp || 'Terdaftar (belum input nomor)') : 'Belum memiliki NPP'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Alamat Lengkap</p>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">{profil.alamat || 'Belum dilengkapi'}</p>
                  </div>
                </div>
              </div>

              {/* Infografis Sebaran Koleksi DDC */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-teal-600" /> Infografis Sebaran Koleksi (DDC)
                  </h3>
                  <span className="text-[11px] font-bold text-slate-400">{totalDdcJudul.toLocaleString('id-ID')} judul</span>
                </div>
                <div className="space-y-2.5">
                  {ddcList.map((row) => {
                    const pct = Math.round((Number(row.judul || 0) / maxDdcJudul) * 100);
                    return (
                      <div key={row.kode} className="flex items-center gap-3 text-xs">
                        <span className="w-10 font-mono font-bold text-slate-500 shrink-0">{row.kode}</span>
                        <span className="w-40 truncate font-semibold text-slate-700 shrink-0 hidden sm:block">{row.label}</span>
                        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-teal-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-14 text-right font-bold text-slate-800 shrink-0">{row.judul}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-3xl">
              <h3 className="text-base font-extrabold text-slate-900 mb-1">Edit Data Profil Unit</h3>
              <p className="text-xs text-slate-500 mb-5">Setiap perubahan akan otomatis mengirimkan notifikasi ke Petugas Dinas.</p>
              <form onSubmit={handleSimpanProfil} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nama Perpustakaan *</label>
                    <input type="text" required value={profil.namaUnit} onChange={(e) => setProfil({ ...profil, namaUnit: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kelompok / Jenis</label>
                    <select value={profil.jenis} onChange={(e) => setProfil({ ...profil, jenis: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                      <option value="Sekolah">Sekolah</option>
                      <option value="Perpustakaan Umum">Perpustakaan Umum / Desa</option>
                      <option value="Perpustakaan Khusus">Perpustakaan Khusus</option>
                      <option value="Perguruan Tinggi">Perguruan Tinggi</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kecamatan</label>
                    <input type="text" value={profil.kecamatan} onChange={(e) => setProfil({ ...profil, kecamatan: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">No. WhatsApp Penanggung Jawab</label>
                    <input type="text" value={profil.noWa} onChange={(e) => setProfil({ ...profil, noWa: e.target.value })} placeholder="0812xxxxxxxx" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap</label>
                  <textarea rows={2} value={profil.alamat} onChange={(e) => setProfil({ ...profil, alamat: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Status NPP</label>
                    <select value={profil.statusNpp} onChange={(e) => setProfil({ ...profil, statusNpp: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                      <option value="Sudah Ada">Sudah Ber-NPP</option>
                      <option value="Belum Ada">Belum Ber-NPP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nomor NPP (Jika Ada)</label>
                    <input type="text" disabled={profil.statusNpp !== 'Sudah Ada'} value={profil.nomorNpp} onChange={(e) => setProfil({ ...profil, nomorNpp: e.target.value })} placeholder="Contoh: 7503xxxxxxxx" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-50" />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer">
                    <Save className="w-4 h-4" /> Simpan Perubahan
                  </button>
                  <button type="button" onClick={() => setIsEditingProfil(false)} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer">
                    Batal
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 3. DATA KOLEKSI UNIT PER KELAS DDC */}
      {activeMenu === 'koleksi-unit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-teal-600" /> Data Koleksi Unit per Kelas DDC
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Rekap jumlah judul & eksemplar berdasarkan klasifikasi DDC 000–900.</p>
            </div>
            <div className="text-right bg-teal-50 border border-teal-200 rounded-xl px-4 py-2">
              <p className="text-[10px] font-bold uppercase text-teal-700">Total Otomatis</p>
              <p className="text-xs font-extrabold text-teal-900">
                {totalDdcJudul.toLocaleString('id-ID')} Judul • {totalDdcEks.toLocaleString('id-ID')} Eksemplar
              </p>
            </div>
          </div>
          <form onSubmit={handleSimpanDdc} className="space-y-4">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 w-24">Kelas</th>
                    <th className="p-3.5">Kategori DDC</th>
                    <th className="p-3.5 w-40">Jumlah Judul</th>
                    <th className="p-3.5 w-40">Jumlah Eksemplar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ddcList.map((row, idx) => (
                    <tr key={row.kode} className="hover:bg-slate-50">
                      <td className="p-3.5 font-mono font-extrabold text-teal-800">{row.kode}</td>
                      <td className="p-3.5 font-bold text-slate-800">{row.label}</td>
                      <td className="p-2.5">
                        <input type="number" min={0} value={row.judul} onChange={(e) => { const next = [...ddcList]; next[idx] = { ...row, judul: Number(e.target.value) }; setDdcList(next); }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold" />
                      </td>
                      <td className="p-2.5">
                        <input type="number" min={0} value={row.eksemplar} onChange={(e) => { const next = [...ddcList]; next[idx] = { ...row, eksemplar: Number(e.target.value) }; setDdcList(next); }} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="submit" className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer">
              <Save className="w-4 h-4" /> Simpan Rekap Koleksi & Laporkan ke Petugas
            </button>
          </form>
        </div>
      )}

      {/* 4. LAPORAN KUNJUNGAN PEMUSTAKA (MANUAL + IMPORT/EXPORT EXCEL) */}
      {activeMenu === 'laporan-pemustaka' && (
        <div className="space-y-6">
          <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-4 text-xs text-teal-900">
            <p className="font-extrabold">Tentang Laporan Pemustaka Bulanan</p>
            <p className="mt-1 text-teal-800 leading-relaxed">
              Laporan ini merekap jumlah pengunjung <strong>luring</strong> (datang langsung ke perpustakaan) dan <strong>daring</strong> (mengakses layanan digital) tiap bulan sebagai bahan evaluasi kinerja literasi oleh Dinas Perpustakaan & Kearsipan.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-teal-600" /> Input Laporan Pemustaka Bulanan
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleDownloadTemplateLaporan} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Template Excel
                </button>
                <label className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Import Excel
                  <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportLaporanExcel} className="hidden" />
                </label>
                <button type="button" onClick={handleExportLaporanExcel} className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Download className="w-3.5 h-3.5 text-amber-400" /> Export .XLSX
                </button>
              </div>
            </div>

            {previewImportLaporan.length > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs font-bold text-amber-900">
                  Siap mengimpor <strong>{previewImportLaporan.length} baris</strong> laporan dari Excel.
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={handleKonfirmasiImportLaporan} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                    Simpan Semua
                  </button>
                  <button type="button" onClick={() => setPreviewImportLaporan([])} className="px-3 py-2 bg-white border border-amber-300 text-amber-900 rounded-xl text-xs font-bold cursor-pointer">
                    Batal
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleTambahLaporan} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Bulan</label>
                <select value={formLaporan.bulan} onChange={(e) => setFormLaporan({ ...formLaporan, bulan: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                  {BULAN_LIST.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Tahun</label>
                <input type="number" required value={formLaporan.tahun} onChange={(e) => setFormLaporan({ ...formLaporan, tahun: e.target.value })} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Luring</label>
                <input type="number" min={0} required value={formLaporan.luring} onChange={(e) => setFormLaporan({ ...formLaporan, luring: e.target.value })} placeholder="0" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Daring</label>
                <input type="number" min={0} value={formLaporan.daring} onChange={(e) => setFormLaporan({ ...formLaporan, daring: e.target.value })} placeholder="0" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Catatan</label>
                <input type="text" value={formLaporan.catatan} onChange={(e) => setFormLaporan({ ...formLaporan, catatan: e.target.value })} placeholder="Opsional..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
              <button type="submit" className="py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                + Tambah
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5 font-bold">Periode</th>
                    <th className="px-6 py-3.5 font-bold">Luring</th>
                    <th className="px-6 py-3.5 font-bold">Daring</th>
                    <th className="px-6 py-3.5 font-bold">Total</th>
                    <th className="px-6 py-3.5 font-bold">Catatan</th>
                    <th className="px-6 py-3.5 font-bold text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {laporanList.length === 0 ? (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400">Belum ada laporan bulanan yang diinput.</td></tr>
                  ) : (
                    laporanList.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-6 py-3.5 font-bold text-slate-900">{item.bulan} {item.tahun}</td>
                        <td className="px-6 py-3.5">{item.luring.toLocaleString('id-ID')}</td>
                        <td className="px-6 py-3.5">{item.daring.toLocaleString('id-ID')}</td>
                        <td className="px-6 py-3.5 font-bold text-teal-700">{(item.luring + item.daring).toLocaleString('id-ID')}</td>
                        <td className="px-6 py-3.5 text-slate-500">{item.catatan || '-'}</td>
                        <td className="px-6 py-3.5 text-center">
                          <button onClick={() => setLaporanList((prev) => prev.filter((l) => l.id !== item.id))} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer">
                            <Trash2 className="w-4 h-4" />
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

      {/* 5. USULAN DINAMIS SESUAI JENIS PERMINTAAN */}
      {activeMenu === 'usulan-dinas' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-3xl">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
              <MessageSquarePlus className="w-5 h-5 text-teal-600" /> Usulan Bantuan & Jadwal Perpustakaan Keliling
            </h2>
            <p className="text-xs text-slate-500 mb-5">Form akan menyesuaikan secara otomatis berdasarkan jenis usulan yang Anda pilih.</p>

            <form onSubmit={handleKirimUsulan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Permintaan</label>
                <select
                  value={jenisUsulan}
                  onChange={(e) => { setJenisUsulan(e.target.value); setDetailUsulan({}); }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="Jadwal Perpustakaan Keliling (Pusling)">Jadwal Perpustakaan Keliling (Pusling)</option>
                  <option value="Usulan Bantuan / Hibah Buku">Usulan Bantuan / Hibah Buku</option>
                  <option value="Pendampingan NPP & Akreditasi">Pendampingan NPP & Akreditasi</option>
                  <option value="Konsultasi / Pembinaan Teknis">Konsultasi / Pembinaan Teknis</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Judul / Ringkasan Usulan *</label>
                <input type="text" required value={judulUsulan} onChange={(e) => setJudulUsulan(e.target.value)} placeholder="Contoh: Permintaan kunjungan Pusling semester genap" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>

              {/* FIELD DINAMIS: PUSLING */}
              {jenisUsulan === 'Jadwal Perpustakaan Keliling (Pusling)' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-teal-50/50 border border-teal-100 rounded-2xl">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Usulan Tanggal Kunjungan *</label>
                    <input type="date" required value={detailUsulan['Tanggal'] || ''} onChange={(e) => updateDetail('Tanggal', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Usulan Jam Layanan</label>
                    <input type="text" placeholder="09.00 – 12.00 WITA" value={detailUsulan['Jam'] || ''} onChange={(e) => updateDetail('Jam', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Perkiraan Jumlah Peserta *</label>
                    <input type="number" required min={1} placeholder="Misal: 80" value={detailUsulan['Jumlah Peserta'] || ''} onChange={(e) => updateDetail('Jumlah Peserta', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Kelompok Sasaran</label>
                    <input type="text" placeholder="Siswa / Pemuda / Umum" value={detailUsulan['Sasaran'] || ''} onChange={(e) => updateDetail('Sasaran', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Lokasi Titik Parkir Mobil & Kontak Koordinator *</label>
                    <input type="text" required placeholder="Halaman sekolah/desa — Kontak: 0812xxxx" value={detailUsulan['Lokasi & Kontak'] || ''} onChange={(e) => updateDetail('Lokasi & Kontak', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                </div>
              )}

              {/* FIELD DINAMIS: HIBAH BUKU */}
              {jenisUsulan === 'Usulan Bantuan / Hibah Buku' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Estimasi Eksemplar Dibutuhkan *</label>
                    <input type="number" required min={1} placeholder="Misal: 100" value={detailUsulan['Jumlah Eksemplar'] || ''} onChange={(e) => updateDetail('Jumlah Eksemplar', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori / Jenjang Prioritas *</label>
                    <input type="text" required placeholder="Buku anak, fiksi remaja, keterampilan..." value={detailUsulan['Kategori Prioritas'] || ''} onChange={(e) => updateDetail('Kategori Prioritas', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Kondisi Ruang & Rak Buku Saat Ini</label>
                    <input type="text" placeholder="Tersedia 2 rak kayu kosong / ruang baca aktif" value={detailUsulan['Kondisi Rak'] || ''} onChange={(e) => updateDetail('Kondisi Rak', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                </div>
              )}

              {/* FIELD DINAMIS: PENDAMPINGAN NPP */}
              {jenisUsulan === 'Pendampingan NPP & Akreditasi' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-amber-50/60 border border-amber-100 rounded-2xl">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Sudah Punya SK Pendirian Unit? *</label>
                    <select required value={detailUsulan['SK Pendirian'] || ''} onChange={(e) => updateDetail('SK Pendirian', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                      <option value="">Pilih...</option>
                      <option value="Sudah Ada">Sudah Ada</option>
                      <option value="Belum Ada">Belum Ada</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Status NPP Saat Ini</label>
                    <input type="text" placeholder="Belum daftar / Menunggu verifikasi" value={detailUsulan['Status NPP'] || ''} onChange={(e) => updateDetail('Status NPP', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Kendala Utama yang Dihadapi *</label>
                    <input type="text" required placeholder="Dokumen borang akreditasi / login portal NPP" value={detailUsulan['Kendala'] || ''} onChange={(e) => updateDetail('Kendala', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                </div>
              )}

              {/* FIELD DINAMIS: KONSULTASI TEKNIS */}
              {jenisUsulan === 'Konsultasi / Pembinaan Teknis' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Topik Pembinaan *</label>
                    <input type="text" required placeholder="INLISLite / Katalogisasi DDC / Promosi Literasi" value={detailUsulan['Topik'] || ''} onChange={(e) => updateDetail('Topik', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Metode Konsultasi</label>
                    <select value={detailUsulan['Metode'] || 'Daring (Zoom/WA)'} onChange={(e) => updateDetail('Metode', e.target.value)} className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                      <option value="Daring (Zoom/WA)">Daring (Zoom / WA)</option>
                      <option value="Tatap Muka di Dinas">Tatap Muka di Dinas</option>
                      <option value="Kunjungan Pembinaan ke Unit">Kunjungan Pembinaan ke Unit</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Catatan Tambahan</label>
                <textarea rows={2} value={keteranganUsulan} onChange={(e) => setKeteranganUsulan(e.target.value)} placeholder="Tambahkan detail lain bila diperlukan..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>

              <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer">
                <Send className="w-4 h-4" /> Kirim Usulan ke Petugas
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900">Riwayat Usulan Unit ({usulanList.length})</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {usulanList.map((u) => (
                <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold bg-teal-50 text-teal-800 px-2 py-0.5 rounded-md">{u.jenis}</span>
                    <p className="text-xs font-extrabold text-slate-900 mt-1">{u.judul}</p>
                    {u.detail && Object.keys(u.detail).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {Object.entries(u.detail).filter(([, v]) => v).map(([k, v]) => (
                          <span key={k} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                            <strong>{k}:</strong> {v}
                          </span>
                        ))}
                      </div>
                    )}
                    {u.keterangan && <p className="text-[11px] text-slate-500 mt-1">{u.keterangan}</p>}
                    <p className="text-[10px] text-slate-400 mt-1">{u.tanggal}</p>
                  </div>
                  <span className="text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full self-start sm:self-center">
                    {u.status}
                  </span>
                </div>
              ))}
              {usulanList.length === 0 && (
                <p className="p-8 text-center text-xs text-slate-400">Belum ada usulan yang dikirim.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. PENGATURAN AKUN PENGELOLA */}
      {activeMenu === 'pengaturan-pengelola' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="w-4 h-4 text-teal-600" /> Identitas Akun
            </h3>
            <p className="text-xs text-slate-600">Username: <strong className="font-mono text-slate-900">{user.username || '-'}</strong></p>
            <p className="text-xs text-slate-600">Unit: <strong className="text-slate-900">{profil.namaUnit}</strong></p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Key className="w-4 h-4 text-teal-600" /> Ganti Kata Sandi
            </h3>
            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <input type="password" required placeholder="Password saat ini" value={oldPw} onChange={(e) => setOldPw(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              <input type="password" required placeholder="Password baru" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              <button type="submit" className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                Perbarui Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}