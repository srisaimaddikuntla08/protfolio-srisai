import { z } from 'zod';

export const ToneSchema = z.enum(['lime', 'blue', 'butter', 'dark', 'mint', 'magenta', 'cream', 'pink']);
export type Tone = z.infer<typeof ToneSchema>;

export const PatternSchema = z.enum([
  'cells',
  'rings',
  'bars',
  'blocks',
  'sheets',
  'nodes',
  'waves',
  'chain',
  'route',
  'face',
]);
export type Pattern = z.infer<typeof PatternSchema>;

export const LinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
  external: z.boolean().optional(),
});
export type LinkItem = z.infer<typeof LinkSchema>;

export const CoverSchema = z.object({
  src: z.string().trim().min(1),
  alt: z.string().trim().min(1),
  position: z.string().trim().optional(),
});
export type Cover = z.infer<typeof CoverSchema>;

export const SectionBarSchema = z.object({
  left: z.string().min(1),
});
export type SectionBar = z.infer<typeof SectionBarSchema>;

export const StatSchema = z.object({
  value: z.number().nonnegative(),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
  decimals: z.number().int().min(0).max(4).optional(),
  label: z.string().min(1),
});
export type Stat = z.infer<typeof StatSchema>;

export const FactSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});
export type Fact = z.infer<typeof FactSchema>;

export const StepSchema = z.object({
  label: z.string().min(1),
  detail: z.string().min(1),
});
export type Step = z.infer<typeof StepSchema>;

export const ChallengeSchema = z.object({
  title: z.string().min(1),
  detail: z.string().min(1),
});
export type Challenge = z.infer<typeof ChallengeSchema>;

export const StackGroupSchema = z.object({
  label: z.string().min(1),
  items: z.array(z.string().min(1)).min(1),
});
export type StackGroup = z.infer<typeof StackGroupSchema>;

export const TitlePartSchema = z.object({
  text: z.string().min(1),
  style: z.enum(['fill', 'outline', 'display', 'serif-plain', 'serif-em']).optional(),
});
export type TitlePart = z.infer<typeof TitlePartSchema>;

export const SiteSchema = z.object({
  name: z.string().min(1),
  shortName: z.string().min(1),
  initials: z.string().min(1).max(4),
  role: z.string().min(1),
  location: z.string().min(1),
  email: z.string().email(),
  availability: z.string().min(1),
  url: z.union([z.literal(''), z.string().url()]),
  title: z.string().min(1),
  description: z.string().min(1),
  menuKicker: z.string().min(1),
  nav: z.array(LinkSchema).min(1),
  socials: z.array(LinkSchema).min(1),
});
export type SiteContent = z.infer<typeof SiteSchema>;

export const HeroActionSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
  variant: z.enum(['primary', 'text']),
  arrow: z.string().optional(),
  external: z.boolean().optional(),
});

export const HeroSchema = z.object({
  topLine: z.string().min(1),
  topRight: z.string().min(1),
  nameLines: z.array(z.object({ text: z.string().min(1), style: z.enum(['fill', 'outline']) })).min(1),
  statement: z.string().min(1),
  note: z.string().min(1),
  links: z.array(LinkSchema).min(1),
  actions: z.array(HeroActionSchema).min(1),
});
export type HeroContent = z.infer<typeof HeroSchema>;

export const SummarySchema = z.object({
  bar: SectionBarSchema,
  headline: z.string().min(1),
  copy: z.string().min(1),
});
export type SummaryContent = z.infer<typeof SummarySchema>;

export const ProjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and dashes'),
  index: z.string().min(1),
  name: z.string().min(1),
  tag: z.string(),
  metric: z.object({ value: z.string().min(1), label: z.string().min(1) }).optional(),
  year: z.string().min(1),
  meta: z.string().min(1),
  type: z.string().min(1),
  stack: z.string().min(1),
  tags: z.array(z.string().min(1)),
  blurb: z.string().min(1),
  facts: z.array(FactSchema).min(1),
  links: z.array(LinkSchema),
  tone: ToneSchema,
  pattern: PatternSchema,
  cover: CoverSchema.optional(),
  role: z.string().min(1).optional(),
  team: z.string().min(1).optional(),
  timeline: z.string().min(1).optional(),
  status: z.string().min(1).optional(),
  overview: z.string().min(1).optional(),
  problem: z.string().min(1).optional(),
  highlights: z.array(z.string().min(1)).min(1).optional(),
  architecture: z.array(StepSchema).min(1).optional(),
  challenges: z.array(ChallengeSchema).min(1).optional(),
  outcomes: z.array(z.string().min(1)).min(1).optional(),
  stackGroups: z.array(StackGroupSchema).min(1).optional(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ProjectsFileSchema = z.object({
  bar: SectionBarSchema,
  titleParts: z.array(TitlePartSchema).min(1),
  hint: z.string().min(1),
  items: z.array(ProjectSchema).min(1),
});
export type ProjectsFile = z.infer<typeof ProjectsFileSchema>;

export const AchievementSchema = z.object({
  badge: z.string().min(1),
  title: z.string().min(1),
  context: z.string().min(1),
  detail: z.string().min(1),
  projectSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  links: z.array(LinkSchema),
});
export type Achievement = z.infer<typeof AchievementSchema>;

export const AchievementsFileSchema = z.object({
  bar: SectionBarSchema,
  titleParts: z.array(TitlePartSchema).min(1),
  items: z.array(AchievementSchema).min(1),
});
export type AchievementsFile = z.infer<typeof AchievementsFileSchema>;

export const ExperienceItemSchema = z.object({
  company: z.array(z.string().min(1)).min(1),
  label: z.string().min(1),
  role: z.string().min(1),
  summary: z.string().min(1),
  stats: z.array(StatSchema).min(1),
  highlights: z.array(z.string().min(1)).min(1),
  links: z.array(LinkSchema),
  chips: z.array(z.string().min(1)),
  tone: ToneSchema,
});
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;

export const ExperienceFileSchema = z.object({
  bar: SectionBarSchema,
  titleParts: z.array(TitlePartSchema).min(1),
  items: z.array(ExperienceItemSchema),
});
export type ExperienceFile = z.infer<typeof ExperienceFileSchema>;

export const ToolkitFileSchema = z.object({
  bar: SectionBarSchema,
  title: z.string().min(1),
  highlightWord: z.string().min(1),
  groups: z
    .array(
      z.object({
        no: z.string().min(1),
        title: z.string().min(1),
        items: z.array(z.string().min(1)).min(1),
        tone: ToneSchema,
      }),
    )
    .min(1),
});
export type ToolkitFile = z.infer<typeof ToolkitFileSchema>;

export const EducationFileSchema = z.object({
  bar: SectionBarSchema,
  titleParts: z.array(TitlePartSchema).min(1),
  strip: z.array(z.object({ label: z.string().min(1), body: z.string().min(1) })).min(1),
});
export type EducationFile = z.infer<typeof EducationFileSchema>;

export const ContactFormCopySchema = z.object({
  title: z.string().min(1),
  emailNote: z.string().min(1),
  nameLabel: z.string().min(1),
  namePlaceholder: z.string().min(1),
  emailLabel: z.string().min(1),
  emailPlaceholder: z.string().min(1),
  messageLabel: z.string().min(1),
  messagePlaceholder: z.string().min(1),
  submitLabel: z.string().min(1),
  sendingLabel: z.string().min(1),
  successTitle: z.string().min(1),
  successBody: z.string().min(1),
  errorMessage: z.string().min(1),
  emailFallbackLabel: z.string().min(1),
  privacyNote: z.string().min(1),
  errors: z.object({
    name: z.string().min(1),
    email: z.string().min(1),
    message: z.string().min(1),
  }),
});
export type ContactFormCopy = z.infer<typeof ContactFormCopySchema>;

export const ContactFileSchema = z.object({
  bar: SectionBarSchema,
  title: z.array(z.object({ text: z.string().min(1), style: z.enum(['display', 'serif']) })).min(1),
  email: z.string().email(),
  copyLabel: z.string().min(1),
  copiedLabel: z.string().min(1),
  backToTop: z.string().min(1),
  resume: LinkSchema,
  form: ContactFormCopySchema,
  links: z.array(LinkSchema).min(1),
  footer: z.string().min(1),
});
export type ContactFile = z.infer<typeof ContactFileSchema>;

export type OverlayEntry = Omit<Project, 'tag'>;
