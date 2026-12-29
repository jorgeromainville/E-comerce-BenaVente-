import { useEffect } from 'react';
import { absoluteUrl, DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, SITE_NAME } from '../lib/site';

export interface SeoOptions {
  /** Título de la página (sin el sufijo de marca). */
  title: string;
  description?: string;
  /** Ruta canónica relativa, p. ej. "/tienda". */
  path?: string;
  image?: string | null;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  /** Datos estructurados schema.org (se inyectan como JSON-LD). */
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>> | null;
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function upsertRobots(content: string): void {
  upsertMeta('meta[name="robots"]', 'name', 'robots', content);
}

const JSON_LD_ID = 'bv-page-jsonld';

/**
 * Actualiza título, descripción, canónica, Open Graph/Twitter y JSON-LD
 * de la página actual. Al desmontar limpia el JSON-LD específico.
 */
export function useSeo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  noindex = false,
  jsonLd = null,
}: SeoOptions): void {
  useEffect(() => {
    const fullTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
    document.title = fullTitle;
    const resolvedImage = absoluteUrl(image || DEFAULT_OG_IMAGE);
    const canonical = absoluteUrl(path ?? window.location.pathname);

    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', type);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', resolvedImage);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedImage);
    upsertRobots(noindex ? 'noindex, nofollow' : 'index, follow');
    upsertCanonical(canonical);

    const previousJsonLd = document.getElementById(JSON_LD_ID);
    if (previousJsonLd) previousJsonLd.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = JSON_LD_ID;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const script = document.getElementById(JSON_LD_ID);
      if (script) script.remove();
    };
  }, [title, description, path, image, type, noindex, jsonLd]);
}
