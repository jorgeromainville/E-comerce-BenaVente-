export const SITE_URL = 'https://benavente-pe.vercel.app';
export const SITE_NAME = 'BenaVente';
export const DEFAULT_OG_IMAGE = '/images/og-benavente.png';
export const DEFAULT_DESCRIPTION =
  'BenaVente: ropa funcional peruana. Polos de algodón pima, casacas, pantalones y accesorios. Compra online en soles o dólares con envíos a todo el Perú.';

export function absoluteUrl(path: string): string {
  if (!path) return SITE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function productAlt(name: string): string {
  return `${name} — BenaVente`;
}
