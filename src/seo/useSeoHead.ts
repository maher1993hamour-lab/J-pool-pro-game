import {useEffect} from 'react';
import type {Language} from '../types';
import {findSeoEntryForState, getFormattedEntryTitle, SITE_NAME} from './seoCatalog';
import {buildJsonLdGraph, getAbsoluteImageUrl, getCanonicalUrl} from './seoGenerators';

function upsertMeta(selector: string, attrs: Record<string, string>, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>): void {
  let script = document.getElementById('juzoor-seo-jsonld') as HTMLScriptElement | null;
  if (!script) {
    const existing = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    if (existing) {
      script = existing;
      script.id = 'juzoor-seo-jsonld';
    } else {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'juzoor-seo-jsonld';
      document.head.appendChild(script);
    }
  }
  script.textContent = JSON.stringify(data);
}

export function useSeoHead(
  view: string,
  lang: Language,
  activeGameId?: string | null,
  activeLangId?: string | null
): void {
  useEffect(() => {
    const entry = findSeoEntryForState(view, activeGameId, activeLangId);
    const isAr = lang === 'ar';
    const title = getFormattedEntryTitle(entry, lang);
    const description = isAr ? entry.descriptionAr : entry.descriptionEn;
    const canonical = getCanonicalUrl(entry.path);
    const image = getAbsoluteImageUrl(entry.ogImage);

    document.title = title;
    upsertCanonical(canonical);
    upsertMeta('meta[name="description"]', {name: 'description'}, description);
    upsertMeta('meta[name="keywords"]', {name: 'keywords'}, entry.keywords);

    upsertMeta('meta[property="og:title"]', {property: 'og:title'}, title);
    upsertMeta('meta[property="og:description"]', {property: 'og:description'}, description);
    upsertMeta('meta[property="og:url"]', {property: 'og:url'}, canonical);
    upsertMeta('meta[property="og:site_name"]', {property: 'og:site_name'}, SITE_NAME);
    upsertMeta('meta[property="og:locale"]', {property: 'og:locale'}, isAr ? 'ar_AR' : 'en_US');
    upsertMeta(
      'meta[property="og:locale:alternate"]',
      {property: 'og:locale:alternate'},
      isAr ? 'en_US' : 'ar_AR'
    );
    upsertMeta('meta[property="og:image"]', {property: 'og:image'}, image);
    upsertMeta('meta[property="og:type"]', {property: 'og:type'}, 'website');

    upsertMeta('meta[name="twitter:card"]', {name: 'twitter:card'}, 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', {name: 'twitter:title'}, title);
    upsertMeta('meta[name="twitter:description"]', {name: 'twitter:description'}, description);
    upsertMeta('meta[name="twitter:image"]', {name: 'twitter:image'}, image);

    upsertJsonLd(buildJsonLdGraph(entry, lang));
  }, [view, lang, activeGameId, activeLangId]);
}
