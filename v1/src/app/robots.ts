import type { MetadataRoute } from 'next';
import { getSite } from '@/lib/content/load';

function baseUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || getSite().url || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
