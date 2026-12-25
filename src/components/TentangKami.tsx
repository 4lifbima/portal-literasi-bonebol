import {
  BarChart3, Library, BookOpen, BookCopy, Users, ShieldCheck,
  AlertTriangle, Truck, TrendingUp, Layers, CheckCircle2
} from 'lucide-react';
import { INFOGRAFIS_DATA } from '../data/infografisData';

export default function TentangKami() {
  const {
    judul, periode, sumber, kabid, ringkasan, sebaran,
    npp, klasifikasiDDC, layanan2025, layanan2026, intisari
  } = INFOGRAFIS_DATA;

  const maxPemustaka = Math.max(layanan2025.total, layanan2026.total);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans pb-20">
      {/* HEADER INFOGRAFIS */}
      <section className="pt-12 pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-300 bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-full mb-3">
                  <BarChart3 className="w-3.5 h-3.5" /> Infografis Data Literasi • {periode}
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold mb-2">{judul}</h1>
                <p className="text-slate-300 text-xs md:text-sm max-w-2xl leading-relaxed">
                  Disusun berdasarkan {sumber} ({kabid}).
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 text-center shrink-0 min-w-[160px]">
                <p className="text-[11px] text-slate-300 uppercase font-bold tracking-wider">Total Unit</p>
                <p className="text-4xl font-extrabold text-amber-400 mt-1">
                  {ringkasan.totalPerpustakaan}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">Perpustakaan Terdata</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 01. RINGKASAN UTAMA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full mb-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <Library className="w-6 h-6 text-blue-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Jumlah Perpustakaan</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">
              {ringkasan.totalPerpustakaan.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">Unit perpustakaan</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <BookOpen className="w-6 h-6 text-emerald-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Judul Koleksi</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">
              {ringkasan.totalJudul.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">Judul tercatat</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <BookCopy className="w-6 h-6 text-amber-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Eksemplar Tercetak</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">
              {ringkasan.totalEksemplar.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Rata-rata {ringkasan.rataRataEksemplarPerJudul} eksemplar/judul
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <Users className="w-6 h-6 text-violet-600 mb-3" />
            <p className="text-xs font-bold text-slate-500">Pemustaka 2026 (Okt)</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">
              {layanan2026.total.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-emerald-600 font-bold mt-1">
              +{layanan2026.selisihDari2025} (+{layanan2026.persenSelisih}%) vs 2025
            </p>
          </div>
        </div>
      </section>

      {/* 02. SEBARAN PERPUSTAKAAN & 03. KEPEMILIKAN NPP */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid lg:grid-cols-2 gap-6 mb-10">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900 mb-1">
            Sebaran 390 Perpustakaan
          </h2>
          <p className="text-xs text-slate-500 mb-6">Komposisi empat kelompok utama di Kabupaten Bone Bolango.</p>
          <div className="space-y-4">
            {sebaran.map((item) => (
              <div key={item.kelompok}>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-700">{item.kelompok}</span>
                  <span className="text-slate-900">
                    {item.jumlah} unit ({item.persen}%)
                  </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${item.persen}%`, backgroundColor: item.warna }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Kepemilikan NPP (Nomor Pokok Perpustakaan)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Status pendataan NPP dari total {ringkasan.totalPerpustakaan} unit perpustakaan.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                <p className="text-xs font-bold text-emerald-700">Sudah Ber-NPP</p>
                <p className="text-3xl font-extrabold text-emerald-900 mt-1">{npp.sudah}</p>
                <p className="text-xs font-semibold text-emerald-600 mt-0.5">{npp.sudahPersen}%</p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                <p className="text-xs font-bold text-amber-700">Belum Ber-NPP</p>
                <p className="text-3xl font-extrabold text-amber-900 mt-1">{npp.belum}</p>
                <p className="text-xs font-semibold text-amber-600 mt-0.5">{npp.belumPersen}%</p>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-[11px] text-slate-600">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span><strong>Catatan validasi:</strong> {npp.catatanValidasi}</span>
          </div>
        </div>
      </section>

      {/* 04. LAYANAN PEMUSTAKA 2025 vs 2026 */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid lg:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-1">Layanan Pemustaka 2025</h3>
          <p className="text-[11px] text-slate-500 mb-4">Januari–Desember 2025 (Sirkulasi & Pusteling)</p>
          <p className="text-3xl font-extrabold text-blue-900 mb-4">
            {layanan2025.total.toLocaleString('id-ID')}
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded-xl bg-blue-50 text-blue-900 font-bold">
              <span>Laki-laki</span>
              <span>{layanan2025.lakiLaki.toLocaleString('id-ID')} ({layanan2025.lakiLakiPersen}%)</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-pink-50 text-pink-900 font-bold">
              <span>Perempuan</span>
              <span>{layanan2025.perempuan.toLocaleString('id-ID')} ({layanan2025.perempuanPersen}%)</span>
            </div>
            <p className="text-[11px] text-slate-400 pt-2">
              Sumber: Aplikasi SIM ({layanan2025.aplikasiSIM.toLocaleString('id-ID')}) + buku pengunjung ({layanan2025.bukuPengunjung}).
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-extrabold text-slate-900 mb-1">Layanan Pemustaka 2026</h3>
          <p className="text-[11px] text-slate-500 mb-4">{layanan2026.periode}</p>
          <p className="text-3xl font-extrabold text-teal-700 mb-4">
            {layanan2026.total.toLocaleString('id-ID')}
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded-xl bg-teal-50 text-teal-900 font-bold">
              <span>Luring (Langsung)</span>
              <span>{layanan2026.luring.toLocaleString('id-ID')} ({layanan2026.luringPersen}%)</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-indigo-50 text-indigo-900 font-bold">
              <span>Daring (Online)</span>
              <span>{layanan2026.daring.toLocaleString('id-ID')} ({layanan2026.daringPersen}%)</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-extrabold">Perbandingan 2025 vs 2026</h3>
            </div>
            <div className="space-y-4 mt-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">2025 (Penuh)</span>
                  <span className="font-bold">{layanan2025.total.toLocaleString('id-ID')}</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(layanan2025.total / maxPemustaka) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">2026 (s.d. Okt)</span>
                  <span className="font-bold">{layanan2026.total.toLocaleString('id-ID')}</span>
                </div>
                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full"
                    style={{ width: `${(layanan2026.total / maxPemustaka) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-emerald-300 mt-6 pt-4 border-t border-slate-800">
            Selisih tercatat: <strong>+{layanan2026.selisihDari2025} pemustaka</strong> (~{layanan2026.persenSelisih}% lebih tinggi dibanding total 2025).
          </p>
        </div>
      </section>

      {/* 05. KLASIFIKASI DDC (STANDAR INLISLITE) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full mb-10">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Peta Subjek Koleksi (Klasifikasi DDC / INLISLite)
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {klasifikasiDDC.map((k) => (
              <div key={k.kode} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="inline-block text-[11px] font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md mb-1.5">
                  {k.kode}
                </span>
                <p className="text-xs font-bold text-slate-800 leading-snug">{k.nama}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 06. SLOT IPLM, KOMPOSIT & KUNJUNGAN PERPUSTAKAAN KELILING */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full grid md:grid-cols-2 gap-6 mb-10">
        <div className="bg-white p-6 rounded-3xl border border-dashed border-blue-300 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900 mb-1">
            Data IPLM & Indeks Komposit
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Slot ini siap diisi dengan angka resmi <strong>Indeks Pembangunan Literasi Masyarakat (IPLM)</strong> dan <strong>Data Komposit</strong> begitu dokumen angkanya tersedia dari Bidang Perpustakaan.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-dashed border-emerald-300 shadow-sm flex items-start gap-3">
          <Truck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Data Kunjungan Lapangan Perpustakaan Keliling
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Ringkasan hasil kunjungan lapangan armada mobil perpustakaan keliling (jumlah titik kunjungan, pengunjung, dan buku terbaca) akan terhubung otomatis dari inputan <strong>Panel Petugas</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* 07. INTISARI STRATEGIS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Arah Penguatan Layanan & Pendataan</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {intisari.map((p) => (
              <div key={p.no} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-xs font-extrabold text-blue-600">{p.no}</span>
                <h4 className="font-bold text-sm text-slate-900 mt-1 mb-1">{p.judul}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{p.deskripsi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}