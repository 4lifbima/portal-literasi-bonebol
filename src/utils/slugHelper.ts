export function slugify(text: string): string {
  return (text || '')
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getBeritaSlug(news: {
  id: number | string;
  slug?: string | null;
  judul: string;
}): string {
  const existingSlug = (news.slug || '').trim();
  if (existingSlug) {
    return existingSlug;
  }
  const base = slugify(news.judul) || 'berita';
  return `${base}-${news.id}`;
}

export function matchesBeritaSlug(
  news: { id: number | string; slug?: string | null; judul: string },
  slugParam: string
): boolean {
  const normalizedParam = decodeURIComponent(slugParam || '').trim().toLowerCase();
  if (!normalizedParam) return false;

  if (news.slug && news.slug.trim().toLowerCase() === normalizedParam) {
    return true;
  }

  const generatedSlug = getBeritaSlug(news).toLowerCase();
  if (generatedSlug === normalizedParam) {
    return true;
  }

  const idSuffix = `-${String(news.id).toLowerCase()}`;
  if (normalizedParam === String(news.id).toLowerCase() || normalizedParam.endsWith(idSuffix)) {
    return true;
  }

  return false;
}

/**
 * Membuat URL slug SEO-friendly untuk koleksi buku/e-book:
 * Contoh: "sejarah-kebudayaan-suwawa--ebook-12" atau "laskar-pelangi--fisik-<uuid>"
 * Pemisah "--" menjaga ID UUID (yang memiliki tanda "-") tetap utuh & bebas ambigu.
 */
export function getBookSlug(book: { id: string; title: string }): string {
  const base = slugify(book.title) || 'koleksi';
  return `${base}--${book.id}`;
}

export function extractBookIdFromSlug(slugParam: string): string | null {
  const decoded = decodeURIComponent(slugParam || '').trim();
  if (!decoded) return null;

  const separatorIndex = decoded.lastIndexOf('--');
  if (separatorIndex !== -1) {
    return decoded.slice(separatorIndex + 2);
  }

  // Fallback jika user langsung membuka dengan raw id (misal: ebook-12 atau fisik-<uuid>)
  if (decoded.startsWith('ebook-') || decoded.startsWith('fisik-')) {
    return decoded;
  }

  return decoded;
}

