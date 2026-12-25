import { supabase } from '../supabase';

interface SendNotifParams {
  targetRole: 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus';
  targetUsername?: string | null;
  judul: string;
  pesan: string;
  tipe?: 'info' | 'success' | 'warning' | 'urgent';
}

export async function sendNotif({
  targetRole,
  targetUsername = null,
  judul,
  pesan,
  tipe = 'info',
}: SendNotifParams) {
  try {
    const { error } = await supabase.from('notifikasi').insert([
      {
        target_role: targetRole,
        target_username: targetUsername,
        judul,
        pesan,
        tipe,
        is_read: false,
      },
    ]);
    if (error) console.warn('Gagal kirim notifikasi:', error.message);
  } catch (err) {
    console.warn('Notifikasi error:', err);
  }
}

// Contoh pemakaian di PanelPengelola.tsx saat menyimpan perubahan:
// await sendNotif({
//   targetRole: 'petugas',
//   judul: `Perubahan Data: ${namaUnit}`,
//   pesan: `${namaUnit} baru saja memperbarui bagian "${bagianYangDiubah}".`,
//   tipe: 'info',
// });