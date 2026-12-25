import { FieldLines } from '@/components/fx/FieldLines';
import { PointerFx } from '@/components/fx/PointerFx';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { ProjectsOverlay } from '@/components/projects/ProjectsOverlay';
import { AchievementsSection } from '@/components/sections/AchievementsSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { EducationSection } from '@/components/sections/EducationSection';
import { ExperienceSection } from '@/components/sections/ExperienceSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { ProjectsRail } from '@/components/sections/ProjectsRail';
import { SummarySection } from '@/components/sections/SummarySection';
import { ToolkitSection } from '@/components/sections/ToolkitSection';
import { getAllContent } from '@/lib/content/load';
import { getThemeConfig } from '@/lib/theme/load';

export default function HomePage() {
  const content = getAllContent();
  const themeConfig = getThemeConfig();
  const themes = Object.entries(themeConfig.presets).map(([id, preset]) => ({
    id,
    label: preset.label,
    colors: preset.colors,
  }));

  const sameAs = content.site.socials
    .filter((link) => link.external && /^https?:\/\//i.test(link.href))
    .map((link) => link.href);
  const location = content.site.location.trim();
  const address =
    location && location.toLowerCase() !== 'india'
      ? { '@type': 'PostalAddress', addressLocality: location, addressCountry: 'IN' }
      : { '@type': 'PostalAddress', addressCountry: 'IN' };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: content.site.name,
    jobTitle: content.site.role,
    ...(content.site.url ? { url: content.site.url } : {}),
    email: `mailto:${content.site.email}`,
    address,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  return (
    <>
      <SiteHeader site={content.site} themes={themes} defaultTheme={themeConfig.default} />
      <main id="main">
        <HeroSection hero={content.hero} themeConfig={themeConfig} />
        <SummarySection summary={content.summary} />
        {content.experience.items.length > 0 ? <ExperienceSection experience={content.experience} /> : null}
        <AchievementsSection achievements={content.achievements} />
        <ToolkitSection toolkit={content.toolkit} />
        <ProjectsRail projects={content.projects} />
        <EducationSection education={content.education} />
        <ContactSection contact={content.contact} />
      </main>
      <FieldLines themeConfig={themeConfig} />
      <ProjectsOverlay entries={content.overlayEntries} />
      <PointerFx />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
