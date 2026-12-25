import type { Metadata, Viewport } from 'next';
import { Asap_Condensed, Geist, Instrument_Serif, Spline_Sans_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { ScrollProgress } from '@/components/layout/ScrollProgress';
import { getSite } from '@/lib/content/load';
import { getThemeConfig } from '@/lib/theme/load';
import { buildThemeCss } from '@/lib/theme/css';
import './globals.css';

const display = Asap_Condensed({
  subsets: ['latin'],
  weight: '800',
  variable: '--font-asap',
  display: 'swap',
});

const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
});

const body = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

const mono = Spline_Sans_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-spline',
  display: 'swap',
});

function siteBaseUrl(siteUrl: string) {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || siteUrl;
  if (!raw) return undefined;
  try {
    return new URL(raw);
  } catch {
    return undefined;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const site = getSite();
  const base = siteBaseUrl(site.url) ?? new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
  return {
    metadataBase: base,
    title: site.title,
    description: site.description,
    applicationName: site.name,
    authors: [{ name: site.name }],
    openGraph: {
      title: site.title,
      description: site.description,
      type: 'website',
      siteName: site.name,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: site.title,
      description: site.description,
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A0A0C',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const themeConfig = getThemeConfig();
  const themeCss = buildThemeCss(themeConfig);
  const themeKeys = Object.keys(themeConfig.presets);
  const bootScript = `(function(){document.documentElement.classList.add('js');try{var k=${JSON.stringify(themeKeys)};var d=${JSON.stringify(themeConfig.default)};var t=localStorage.getItem('v1-theme');document.documentElement.setAttribute('data-theme',t&&k.indexOf(t)>-1?t:d);}catch(e){document.documentElement.setAttribute('data-theme',${JSON.stringify(themeConfig.default)});}})();`;

  return (
    <html
      lang="en"
      data-theme={themeConfig.default}
      suppressHydrationWarning
      className={`${display.variable} ${serif.variable} ${body.variable} ${mono.variable}`}
    >
      <head>
        <style id="theme-vars" dangerouslySetInnerHTML={{ __html: themeCss }} />
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body id="top">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <ScrollProgress />
        {children}
      </body>
    </html>
  );
}
