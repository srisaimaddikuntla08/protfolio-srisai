import type { MetadataRoute } from 'next';
import { getSite } from '@/lib/content/load';

export default function sitemap(): MetadataRoute.Sitemap {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || getSite().url || 'http://localhost:3000';
  const base = raw.replace(/\/+$/, '');
  return [
    {
      url: `${base}/`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
  ];
}
