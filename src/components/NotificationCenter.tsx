import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Info, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { supabase } from '../supabase';

interface NotificationCenterProps {
  role: 'admin' | 'petugas' | 'kontributor' | 'pengelola_perpus';
  username?: string;
}

interface NotificationItem {
  id: number | string;
  judul: string;
  pesan: string;
  tipe: 'info' | 'success' | 'warning' | 'urgent';
  is_read: boolean;
  created_at: string;
  isLive?: boolean;
}

export default function NotificationCenter({ role, username }: NotificationCenterProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      // 1. Ambil notifikasi dari tabel `notifikasi`
      let query = supabase
        .from('notifikasi')
        .select('*')
        .eq('target_role', role)
        .order('created_at', { ascending: false })
        .limit(50);

      if (username) {
        query = query.or(`target_username.is.null,target_username.eq.${username}`);
      }

      const { data: dbNotifs } = await query;
      const mappedDb: NotificationItem[] = (dbNotifs || []).map((n: any) => ({
        id: n.id,
        judul: n.judul,
        pesan: n.pesan,
        tipe: n.tipe || 'info',
        is_read: Boolean(n.is_read),
        created_at: n.created_at,
        isLive: false,
      }));

      // 2. Untuk petugas, gabungkan juga data real-time agar sinkron dengan Ringkasan
      const liveItems: NotificationItem[] = [];

      if (role === 'petugas') {
        const [{ data: loans }, { data: ebooks }, { data: ktb }, { data: pgl }] = await Promise.all([
          supabase.from('peminjaman').select('*').eq('status', 'Dipinjam'),
          supabase.from('ebook').select('*'),
          supabase.from('pengajuan_kontributor').select('*'),
          supabase.from('pengajuan_pengelola').select('*'),
        ]);

        // Peminjaman jatuh tempo
        (loans || []).forEach((o: any) => {
          if (o.tanggal_jatuh_tempo && new Date() > new Date(o.tanggal_jatuh_tempo)) {
            const diffMs = Date.now() - new Date(o.tanggal_jatuh_tempo).getTime();
            const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
            liveItems.push({
              id: `live-overdue-${o.id}`,
              judul: 'Peminjaman Jatuh Tempo',
              pesan: `${o.nama_peminjam} (${o.kode_barcode}) terlambat ${days} hari.`,
              tipe: 'urgent',
              is_read: false,
              created_at: o.tanggal_jatuh_tempo,
              isLive: true,
            });
          }
        });

        // E-Book menunggu moderasi
        (ebooks || [])
          .filter((e: any) => !e.status || e.status === 'Pending')
          .forEach((e: any) => {
            liveItems.push({
              id: `live-ebook-${e.id}`,
              judul: 'E-Book Menunggu Moderasi',
              pesan: `"${e.judul}" diajukan oleh ${e.pengunggah || 'Kontributor'}.`,
              tipe: 'info',
              is_read: false,
              created_at: e.created_at || new Date().toISOString(),
              isLive: true,
            });
          });

        // Pendaftar kontributor pending
        (ktb || [])
          .filter(
            (p: any) =>
              !p.status ||
              p.status.toLowerCase() === 'pending' ||
              p.status.toLowerCase() === 'menunggu'
          )
          .forEach((p: any) => {
            const nama = p.nama || p.nama_lengkap || p.nama_pendaftar || p.full_name || 'Tanpa Nama';
            const instansi = p.instansi || p.asal_instansi || p.bidang || 'Umum';
            liveItems.push({
              id: `live-ktb-${p.id}`,
              judul: 'Pendaftar Kontributor Baru',
              pesan: `${nama} (${instansi}) menunggu verifikasi.`,
              tipe: 'warning',
              is_read: false,
              created_at: p.created_at || new Date().toISOString(),
              isLive: true,
            });
          });

        // Pengajuan pengelola perpus pending
        (pgl || [])
          .filter(
            (p: any) =>
              !p.status ||
              p.status.toLowerCase() === 'pending' ||
              p.status.toLowerCase() === 'menunggu'
          )
          .forEach((p: any) => {
            liveItems.push({
              id: `live-pgl-${p.id}`,
              judul: 'Pengajuan Pengelola Baru',
              pesan: `Unit ${p.nama_unit || 'Perpustakaan'} menunggu verifikasi.`,
              tipe: 'warning',
              is_read: false,
              created_at: p.created_at || new Date().toISOString(),
              isLive: true,
            });
          });
      }

      setItems([...liveItems, ...mappedDb]);
    } catch (err) {
      console.error('Gagal memuat notifikasi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [role, username]);

  const markAsRead = async (item: NotificationItem) => {
    if (item.isLive || item.is_read) return;
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
    await supabase.from('notifikasi').update({ is_read: true }).eq('id', item.id);
  };

  const markAllRead = async () => {
    const unreadDbIds = items
      .filter((n) => !n.isLive && !n.is_read && typeof n.id === 'number')
      .map((n) => n.id as number);

    if (unreadDbIds.length === 0) return;
    setItems((prev) => prev.map((n) => (n.isLive ? n : { ...n, is_read: true })));
    await supabase.from('notifikasi').update({ is_read: true }).in('id', unreadDbIds);
  };

  const unreadCount = items.filter((n) => !n.is_read).length;
  const unreadDbCount = items.filter((n) => !n.isLive && !n.is_read).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Pusat Notifikasi {unreadCount > 0 && `(${unreadCount} baru)`}
            </h3>
            <p className="text-[11px] text-slate-500">Pembaruan aktivitas dan perubahan data sistem.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchNotifications}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={markAllRead}
            disabled={unreadDbCount === 0}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Tandai Semua Dibaca
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100 max-h-[65vh] overflow-y-auto">
        {items.map((n) => (
          <div
            key={n.id}
            onClick={() => markAsRead(n)}
            className={`p-4 flex items-start gap-3 transition-colors ${
              n.is_read
                ? 'bg-white'
                : n.isLive
                ? 'bg-amber-50/40'
                : 'bg-amber-50/60 hover:bg-amber-50 cursor-pointer'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {n.tipe === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : n.tipe === 'warning' || n.tipe === 'urgent' ? (
                <AlertTriangle className="w-4 h-4 text-red-600" />
              ) : (
                <Info className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">{n.judul}</p>
                  {n.isLive && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                      Perlu Tindakan
                    </span>
                  )}
                </div>
                {!n.is_read && <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />}
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.pesan}</p>
              <p className="text-[10px] text-slate-400 mt-1">
                {new Date(n.created_at).toLocaleString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                WITA
              </p>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <p className="p-10 text-center text-xs text-slate-400">Belum ada notifikasi masuk.</p>
        )}
      </div>
    </div>
  );
}