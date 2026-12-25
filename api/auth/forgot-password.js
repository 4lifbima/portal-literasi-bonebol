import {
  buildResetEmailHtml,
  createMailTransporter,
  createResetToken,
  getSupabaseServerClient,
  maskEmail,
  parseJsonBody,
  RESET_EXPIRY_MINUTES,
  resolveAppOrigin,
  sendJson,
} from '../_lib/resetService.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method tidak diizinkan.' });
  }

  try {
    const body = await parseJsonBody(req);
    const identifier = String(body?.identifier || body?.email || '').trim();

    if (!identifier) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Mohon masukkan alamat Email atau Username akun Anda.',
      });
    }

    const supabase = getSupabaseServerClient();

    // Cari akun di public.users_cms berdasarkan email (case-insensitive) atau username
    const isEmailInput = identifier.includes('@');
    let query = supabase
      .from('users_cms')
      .select('id, username, nama, email, role, status, password');

    query = isEmailInput
      ? query.ilike('email', identifier)
      : query.eq('username', identifier);

    const { data: matchedUsers, error: dbErr } = await query.limit(1);

    if (dbErr) {
      return sendJson(res, 500, {
        ok: false,
        error: 'Gagal mengakses database pengguna: ' + dbErr.message,
      });
    }

    const user = matchedUsers?.[0];
    if (!user) {
      return sendJson(res, 404, {
        ok: false,
        error: 'Email atau Username tidak ditemukan pada sistem. Pastikan data yang dimasukkan benar.',
      });
    }

    if (user.status && user.status !== 'Aktif') {
      return sendJson(res, 403, {
        ok: false,
        error: 'Akun Anda saat ini belum aktif atau dinonaktifkan. Silakan hubungi Administrator.',
      });
    }

    if (!user.email || !String(user.email).includes('@')) {
      return sendJson(res, 400, {
        ok: false,
        error:
          'Akun ini belum memiliki alamat email terdaftar di database. Silakan hubungi Master Admin untuk reset manual.',
      });
    }

    const { token } = await createResetToken(supabase, user);
    const origin = resolveAppOrigin(req);
    const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(token)}`;

    const { cfg, transporter } = createMailTransporter();
    await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.fromAddress}>`,
      to: user.email,
      subject: 'Reset Kata Sandi — Portal Literasi Bone Bolango',
      text:
        `Halo ${user.nama},\n\n` +
        `Kami menerima permintaan reset kata sandi untuk akun Anda (Username: ${user.username}).\n` +
        `Buka tautan berikut untuk membuat kata sandi baru (berlaku ${RESET_EXPIRY_MINUTES} menit):\n\n` +
        `${resetUrl}\n\n` +
        `Jika Anda tidak meminta reset kata sandi, abaikan email ini.\n\n` +
        `Salam,\n${cfg.fromName}`,
      html: buildResetEmailHtml({
        nama: user.nama,
        username: user.username,
        role: user.role,
        resetUrl,
      }),
    });

    return sendJson(res, 200, {
      ok: true,
      message: `Tautan reset kata sandi berhasil dikirim ke ${maskEmail(user.email)}. Silakan periksa kotak masuk atau folder Spam Anda.`,
      maskedEmail: maskEmail(user.email),
      expiresMinutes: RESET_EXPIRY_MINUTES,
    });
  } catch (err) {
    console.error('[forgot-password error]:', err);
    return sendJson(res, 500, {
      ok: false,
      error:
        err?.message ||
        'Gagal mengirim email reset kata sandi. Periksa konfigurasi SMTP dan koneksi internet.',
    });
  }
}

