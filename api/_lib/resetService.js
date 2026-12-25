import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export const RESET_EXPIRY_MINUTES = 30;

function stripQuotes(val) {
  return String(val || '').trim().replace(/^["']|["']$/g, '');
}

export function getSupabaseServerClient() {
  const url = stripQuotes(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL).replace(
    /\/rest\/v1\/?$/,
    ''
  );
  const key = stripQuotes(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  );

  if (!url || !key) {
    throw new Error(
      'Konfigurasi Supabase di server belum lengkap (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).'
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getMailConfig() {
  const host = stripQuotes(process.env.MAIL_HOST || 'smtp.googlemail.com');
  const port = Number(stripQuotes(process.env.MAIL_PORT || '587')) || 587;
  const user = stripQuotes(process.env.MAIL_USERNAME);
  const pass = stripQuotes(process.env.MAIL_PASSWORD);
  const encryption = stripQuotes(process.env.MAIL_ENCRYPTION || 'tls').toLowerCase();
  const fromAddress = stripQuotes(process.env.MAIL_FROM_ADDRESS || user);
  const fromName = stripQuotes(process.env.MAIL_FROM_NAME || 'Portal literasi Bonebolango');

  if (!host || !user || !pass) {
    throw new Error(
      'Konfigurasi SMTP Email (MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD) belum lengkap di Environment Variables.'
    );
  }

  return { host, port, user, pass, encryption, fromAddress, fromName };
}

export function createMailTransporter() {
  const cfg = getMailConfig();
  return {
    cfg,
    transporter: nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465 || cfg.encryption === 'ssl',
      requireTLS: cfg.encryption === 'tls',
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    }),
  };
}

function getSigningBaseSecret() {
  return (
    stripQuotes(process.env.RESET_TOKEN_SECRET) ||
    stripQuotes(process.env.MAIL_PASSWORD) ||
    stripQuotes(process.env.VITE_SUPABASE_ANON_KEY) ||
    'portal-literasi-bonebol-reset-secret'
  );
}

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function computeSignature(encodedPayload, currentPassword) {
  const secret = `${getSigningBaseSecret()}:${sha256(currentPassword || '')}`;
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

/**
 * Membuat token reset password yang:
 * - Berbatas waktu 30 menit
 * - Terikat kriptografis pada hash password lama (otomatis hangus begitu password berubah!)
 * - Juga dicatat hash-nya ke tabel public.password_resets jika tabel tersedia
 */
export async function createResetToken(supabase, user) {
  const expiresAtMs = Date.now() + RESET_EXPIRY_MINUTES * 60 * 1000;
  const payload = {
    uid: user.id,
    u: user.username,
    exp: expiresAtMs,
    jti: crypto.randomBytes(12).toString('hex'),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = computeSignature(encodedPayload, user.password);
  const token = `${encodedPayload}.${signature}`;
  const tokenHash = sha256(token);

  // Simpan audit & single-use record ke public.password_resets jika tabel sudah dibuat
  try {
    await supabase.from('password_resets').insert([
      {
        user_id: user.id,
        username: user.username,
        email: user.email,
        token_hash: tokenHash,
        expires_at: new Date(expiresAtMs).toISOString(),
      },
    ]);
  } catch {
    // Fallback aman: HMAC tetap mengikat token pada hash password lama
  }

  return { token, expiresAt: new Date(expiresAtMs) };
}

export async function verifyResetToken(supabase, rawToken) {
  const token = String(rawToken || '').trim();
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Tautan reset kata sandi tidak valid.' };
  }

  const [encodedPayload, providedSig] = parts;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return { valid: false, reason: 'Format token reset tidak valid.' };
  }

  if (!payload?.uid || !payload?.u || !payload?.exp) {
    return { valid: false, reason: 'Data token reset tidak lengkap.' };
  }

  if (Date.now() > Number(payload.exp)) {
    return {
      valid: false,
      reason: 'Tautan reset kata sandi telah kedaluwarsa. Silakan ajukan permintaan baru.',
    };
  }

  const { data: user, error: userErr } = await supabase
    .from('users_cms')
    .select('id, username, nama, email, role, status, password')
    .eq('id', payload.uid)
    .eq('username', payload.u)
    .maybeSingle();

  if (userErr || !user) {
    return { valid: false, reason: 'Akun pengguna tidak ditemukan.' };
  }

  if (user.status && user.status !== 'Aktif') {
    return { valid: false, reason: 'Akun pengguna sedang tidak aktif.' };
  }

  // Validasi tanda tangan HMAC (otomatis gagal bila password sudah pernah diganti)
  const expectedSig = computeSignature(encodedPayload, user.password);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {
      valid: false,
      reason: 'Tautan reset sudah pernah digunakan atau tidak berlaku lagi.',
    };
  }

  // Cek tabel password_resets jika ada
  try {
    const tokenHash = sha256(token);
    const { data: resetRow } = await supabase
      .from('password_resets')
      .select('id, used_at, expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (resetRow?.used_at) {
      return {
        valid: false,
        reason: 'Tautan reset kata sandi ini sudah pernah digunakan.',
      };
    }
  } catch {
    // Abaikan jika tabel password_resets belum dibuat
  }

  return {
    valid: true,
    user: {
      id: user.id,
      username: user.username,
      nama: user.nama,
      email: user.email,
      role: user.role,
    },
    tokenHash: sha256(token),
  };
}

export function maskEmail(email) {
  const str = String(email || '').trim();
  const [local, domain] = str.split('@');
  if (!local || !domain) return str;
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, Math.min(5, local.length - visible.length)))}@${domain}`;
}

export function resolveAppOrigin(req) {
  const envUrl = stripQuotes(process.env.APP_URL);
  if (envUrl && envUrl.startsWith('http')) {
    return envUrl.replace(/\/+$/, '');
  }

  const originHeader = req.headers?.origin;
  if (originHeader && String(originHeader).startsWith('http')) {
    return String(originHeader).replace(/\/+$/, '');
  }

  const proto = req.headers?.['x-forwarded-proto'] || 'http';
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host || 'localhost:5173';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function buildResetEmailHtml({ nama, username, role, resetUrl }) {
  const roleLabel =
    role === 'admin'
      ? 'Master Admin'
      : role === 'petugas'
      ? 'Petugas Bidang Perpustakaan'
      : role === 'pengelola_perpus'
      ? 'Pengelola Perpustakaan'
      : 'Kontributor Karya Digital';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Kata Sandi — Portal Literasi Bone Bolango</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:#0f172a;padding:26px 28px;border-bottom:4px solid #047857;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#34d399;">
                Dinas Perpustakaan &amp; Kearsipan Kabupaten Bone Bolango
              </p>
              <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;color:#ffffff;">
                Permintaan Reset Kata Sandi
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">
                Halo <strong>${escapeHtml(nama)}</strong>,
              </p>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
                Kami menerima permintaan untuk mengatur ulang kata sandi akun Anda pada <strong>Portal Literasi Bone Bolango</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;color:#334155;">
                    <div style="margin-bottom:4px;"><strong>Username:</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;color:#0f172a;">${escapeHtml(username)}</code></div>
                    <div><strong>Peran:</strong> ${escapeHtml(roleLabel)}</div>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 22px;">
                <tr>
                  <td align="center" style="border-radius:12px;background:#047857;">
                    <a href="${escapeHtml(resetUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">
                      Reset Kata Sandi Sekarang
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 10px;font-size:12px;line-height:1.6;color:#475569;">
                Tautan ini hanya berlaku selama <strong>${RESET_EXPIRY_MINUTES} menit</strong> dan hanya dapat digunakan satu kali. Jika tombol di atas tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:
              </p>
              <p style="margin:0 0 20px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:11px;word-break:break-all;color:#1e3a8a;">
                <a href="${escapeHtml(resetUrl)}" style="color:#1e3a8a;text-decoration:underline;">${escapeHtml(resetUrl)}</a>
              </p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;border-top:1px solid #e2e8f0;padding-top:16px;">
                Jika Anda tidak pernah meminta reset kata sandi, silakan abaikan email ini. Kata sandi akun Anda tetap aman dan tidak berubah.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:16px 28px;text-align:center;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;">
              &copy; 2026 Portal Literasi Perpustakaan Kabupaten Bone Bolango
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body ? JSON.parse(req.body) : {};
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export function sendJson(res, statusCode, data) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

