import {
  createMailTransporter,
  getSupabaseServerClient,
  parseJsonBody,
  sendJson,
  verifyResetToken,
} from '../_lib/resetService.js';

export default async function handler(req, res) {
  try {
    const supabase = getSupabaseServerClient();

    // GET: Validasi token sebelum menampilkan form kata sandi baru
    if (req.method === 'GET') {
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const token = req.query?.token || urlObj.searchParams.get('token') || '';
      const result = await verifyResetToken(supabase, token);

      if (!result.valid) {
        return sendJson(res, 400, { ok: false, error: result.reason });
      }

      return sendJson(res, 200, {
        ok: true,
        user: {
          nama: result.user.nama,
          username: result.user.username,
          role: result.user.role,
        },
      });
    }

    // POST: Simpan kata sandi baru ke public.users_cms
    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const token = String(body?.token || '').trim();
      const newPassword = String(body?.newPassword || '');

      if (!token) {
        return sendJson(res, 400, { ok: false, error: 'Token reset wajib disertakan.' });
      }

      if (newPassword.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Kata sandi baru minimal harus terdiri dari 6 karakter.',
        });
      }

      const verified = await verifyResetToken(supabase, token);
      if (!verified.valid) {
        return sendJson(res, 400, { ok: false, error: verified.reason });
      }

      const { error: updateErr } = await supabase
        .from('users_cms')
        .update({ password: newPassword })
        .eq('id', verified.user.id)
        .eq('username', verified.user.username);

      if (updateErr) {
        return sendJson(res, 500, {
          ok: false,
          error: 'Gagal memperbarui kata sandi di database: ' + updateErr.message,
        });
      }

      // Tandai token sudah digunakan di tabel password_resets (jika tabel tersedia)
      try {
        await supabase
          .from('password_resets')
          .update({ used_at: new Date().toISOString() })
          .eq('token_hash', verified.tokenHash);
      } catch {
        // Abaikan jika tabel password_resets belum dibuat
      }

      // Kirim email pemberitahuan sukses (best-effort, tidak menggagalkan proses jika email notif gagal)
      if (verified.user.email) {
        try {
          const { cfg, transporter } = createMailTransporter();
          await transporter.sendMail({
            from: `"${cfg.fromName}" <${cfg.fromAddress}>`,
            to: verified.user.email,
            subject: 'Kata Sandi Berhasil Diperbarui — Portal Literasi Bone Bolango',
            text:
              `Halo ${verified.user.nama},\n\n` +
              `Kata sandi untuk akun "${verified.user.username}" pada Portal Literasi Bone Bolango telah berhasil diperbarui.\n` +
              `Jika Anda tidak melakukan perubahan ini, segera hubungi Master Admin.\n\n` +
              `Salam,\n${cfg.fromName}`,
          });
        } catch (mailErr) {
          console.warn('[reset-password confirmation mail note]:', mailErr?.message);
        }
      }

      return sendJson(res, 200, {
        ok: true,
        message: 'Kata sandi baru berhasil disimpan! Silakan masuk menggunakan kata sandi baru Anda.',
      });
    }

    return sendJson(res, 405, { ok: false, error: 'Method tidak diizinkan.' });
  } catch (err) {
    console.error('[reset-password error]:', err);
    return sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Terjadi kesalahan saat memproses reset kata sandi.',
    });
  }
}

