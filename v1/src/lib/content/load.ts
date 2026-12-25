import fs from 'node:fs';
import path from 'node:path';
import type { ZodType } from 'zod';
import {
  AchievementsFileSchema,
  ContactFileSchema,
  EducationFileSchema,
  ExperienceFileSchema,
  HeroSchema,
  ProjectsFileSchema,
  SiteSchema,
  SummarySchema,
  ToolkitFileSchema,
  type AchievementsFile,
  type ContactFile,
  type Cover,
  type EducationFile,
  type ExperienceFile,
  type HeroContent,
  type OverlayEntry,
  type ProjectsFile,
  type SiteContent,
  type SummaryContent,
  type ToolkitFile,
} from './schema';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const PUBLIC_DIR = path.join(process.cwd(), 'public');

function readJsonFile(name: string): unknown {
  const filePath = path.join(CONTENT_DIR, `${name}.json`);
  let text: string;
  try {
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new Error(`Content file missing: ${filePath} (${error instanceof Error ? error.message : String(error)})`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new Error(`Invalid JSON in ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function parseContent<T>(name: string, schema: ZodType<T>): T {
  const raw = readJsonFile(name);
  const result = schema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n  ');
    throw new Error(`Invalid content in content/${name}.json:\n  ${details}`);
  }
  return result.data;
}

function resolveCover<T extends { cover?: Cover }>(item: T, context: string): T {
  if (!item.cover) return item;
  const { src } = item.cover;
  if (/^https?:\/\//i.test(src)) return item;
  if (!src.startsWith('/')) {
    console.warn(`[content] ${context}: cover.src must start with "/" or be an http(s) URL; using generated cover.`);
    return { ...item, cover: undefined };
  }
  const filePath = path.join(PUBLIC_DIR, src.replace(/^\/+/, ''));
  if (!fs.existsSync(filePath)) {
    console.warn(`[content] ${context}: cover file public${src} was not found; using generated cover.`);
    return { ...item, cover: undefined };
  }
  return item;
}

const cache = new Map<string, unknown>();

function cached<T>(key: string, load: () => T): T {
  if (!cache.has(key)) cache.set(key, load());
  return cache.get(key) as T;
}

export function getSite(): SiteContent {
  return cached('site', () => parseContent('site', SiteSchema));
}

export function getHero(): HeroContent {
  return cached('hero', () => parseContent('hero', HeroSchema));
}

export function getSummary(): SummaryContent {
  return cached('summary', () => parseContent('summary', SummarySchema));
}

export function getProjects(): ProjectsFile {
  return cached('projects', () => {
    const file = parseContent('projects', ProjectsFileSchema);
    return {
      ...file,
      items: file.items.map((item) => resolveCover(item, `project "${item.slug}"`)),
    };
  });
}

export function getAchievements(): AchievementsFile {
  return cached('achievements', () => {
    const file = parseContent('achievements', AchievementsFileSchema);
    const projectSlugs = new Set(getProjects().items.map((item) => item.slug));
    for (const item of file.items) {
      if (item.projectSlug && !projectSlugs.has(item.projectSlug)) {
        throw new Error(
          `Achievement "${item.title}" references unknown projectSlug "${item.projectSlug}".`,
        );
      }
    }
    return file;
  });
}

export function getExperience(): ExperienceFile {
  return cached('experience', () => parseContent('experience', ExperienceFileSchema));
}

export function getToolkit(): ToolkitFile {
  return cached('toolkit', () => parseContent('toolkit', ToolkitFileSchema));
}

export function getEducation(): EducationFile {
  return cached('education', () => parseContent('education', EducationFileSchema));
}

export function getContact(): ContactFile {
  return cached('contact', () => parseContent('contact', ContactFileSchema));
}

export function getOverlayEntries(): OverlayEntry[] {
  return cached('overlay-entries', () =>
    getProjects().items.map<OverlayEntry>(({ tag, ...entry }) => {
      void tag;
      return entry;
    }),
  );
}

export function getAllContent() {
  return {
    site: getSite(),
    hero: getHero(),
    summary: getSummary(),
    projects: getProjects(),
    achievements: getAchievements(),
    experience: getExperience(),
    toolkit: getToolkit(),
    education: getEducation(),
    contact: getContact(),
    overlayEntries: getOverlayEntries(),
  };
}
