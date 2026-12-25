import { createClient } from '@supabase/supabase-js';

// URL wajib tanpa '/rest/v1/' di akhir.
// Membaca dari Environment Variables (.env di lokal / Project Settings → Environment Variables di Vercel).
const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/rest\/v1\/?$/, '');

const rawKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawKey &&
    rawUrl.startsWith('http') &&
    !rawUrl.includes('YOUR_PROJECT_REF')
);

if (!isSupabaseConfigured) {
  console.error(
    '[Supabase] VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur. ' +
      'Tambahkan keduanya di Vercel → Project Settings → Environment Variables lalu lakukan Redeploy.'
  );
}

// Placeholder non-kosong mencegah @supabase/supabase-js melempar error
// "supabaseKey is required" saat startup yang menyebabkan halaman blank putih.
const supabaseUrl = isSupabaseConfigured ? rawUrl : 'https://placeholder.supabase.co';
const supabaseKey = isSupabaseConfigured ? rawKey : 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseKey);
