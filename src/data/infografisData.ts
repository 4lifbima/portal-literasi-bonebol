export const INFOGRAFIS_DATA = {
  judul: 'Potret Perpustakaan Kabupaten Bone Bolango',
  periode: 'Rekap Data 2025–2026',
  sumber: 'Data Base Perpustakaan Bone Bolango — Tim Bidang Perpustakaan',
  kabid: 'Yuddin Yudiawan Maksum (Kabid Perpustakaan)',

  ringkasan: {
    totalPerpustakaan: 390,
    totalJudul: 7235,
    totalEksemplar: 20496,
    rataRataEksemplarPerJudul: 2.83,
  },

  sebaran: [
    { kelompok: 'Sekolah', jumlah: 245, persen: 62.8, warna: '#1e3a8a' },
    { kelompok: 'Perpustakaan Umum', jumlah: 130, persen: 33.3, warna: '#0d9488' },
    { kelompok: 'Perpustakaan Khusus', jumlah: 13, persen: 3.3, warna: '#d97706' },
    { kelompok: 'Perguruan Tinggi', jumlah: 2, persen: 0.5, warna: '#7c3aed' },
  ],

  npp: {
    sudah: 205,
    sudahPersen: 52.5,
    belum: 185,
    belumPersen: 47.5,
    catatanValidasi:
      'Dokumen sumber juga menyebut angka 149 perpustakaan belum memiliki NPP (berbeda dari hitungan 390 - 205 = 185); perlu dikonfirmasi.',
  },

  klasifikasiDDC: [
    { kode: '000–099', nama: 'Karya Umum / Ilmu Komputer' },
    { kode: '100–199', nama: 'Filsafat' },
    { kode: '200–299', nama: 'Agama' },
    { kode: '300–399', nama: 'Ilmu Sosial' },
    { kode: '400–499', nama: 'Bahasa' },
    { kode: '500–599', nama: 'Ilmu Murni' },
    { kode: '600–699', nama: 'Ilmu Terpadu / Kewirausahaan' },
    { kode: '700–799', nama: 'Kesenian & Olahraga' },
    { kode: '800–899', nama: 'Kesusasteraan' },
    { kode: '900–999', nama: 'Sejarah' },
  ],

  layanan2025: {
    total: 2869,
    lakiLaki: 1015,
    lakiLakiPersen: 35.4,
    perempuan: 1854,
    perempuanPersen: 64.6,
    aplikasiSIM: 2729,
    bukuPengunjung: 140,
  },

  layanan2026: {
    periode: 'Hingga Oktober 2026',
    total: 2944,
    luring: 2811,
    luringPersen: 95.5,
    daring: 133,
    daringPersen: 4.5,
    selisihDari2025: 75,
    persenSelisih: 2.6,
  },

  intisari: [
    {
      no: '01',
      judul: 'Perluas cakupan NPP',
      deskripsi: '47,5% perpustakaan belum tercatat memiliki NPP menurut hitungan utama.',
    },
    {
      no: '02',
      judul: 'Perkuat layanan berbasis sekolah',
      deskripsi: '245 perpustakaan sekolah SD dan SMP merupakan kelompok terbesar.',
    },
    {
      no: '03',
      judul: 'Pertahankan layanan langsung',
      deskripsi: 'Layanan luring mencatat 2.811 pemustaka hingga Oktober 2026.',
    },
    {
      no: '04',
      judul: 'Rapikan konsistensi basis data',
      deskripsi: 'Validasi angka NPP 149 vs 185 serta periode pelaporan layanan.',
    },
  ],
};

export const KATEGORI_INLISLITE = [
  '000 - Karya Umum / Ilmu Komputer',
  '100 - Filsafat',
  '200 - Agama',
  '300 - Ilmu Sosial',
  '400 - Bahasa',
  '500 - Ilmu Murni',
  '600 - Ilmu Terpadu / Kewirausahaan',
  '700 - Kesenian & Olahraga',
  '800 - Kesusasteraan',
  '900 - Sejarah',
];