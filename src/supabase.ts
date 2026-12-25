import { createClient } from '@supabase/supabase-js';

// URL wajib tanpa '/rest/v1/' di akhir.
// Membaca dari file .env (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY),
// dengan fallback default agar project tetap berjalan bila .env belum dibuat.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://YOUR_PROJECT_REF.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey);
