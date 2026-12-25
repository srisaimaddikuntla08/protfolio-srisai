# Srisai Maddikuntla — Portfolio

Personal portfolio site built with Next.js.

## Repository layout

- `v1/` — production portfolio: Next.js (App Router), React, TypeScript, Tailwind CSS 4, Zod-validated JSON content, central theme presets, WebGL hero, 2D field-lines layer, project rail with hover preview and native dossier dialog, Playwright end-to-end tests.

## Run locally

Requirements: Node.js `>= 20.9` and npm.

```bash
cd v1
npm install
npm run dev
```

Open <http://localhost:3000>.

Production checks:

```bash
cd v1
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run start
```

End-to-end tests (run `npm run build` first; Playwright uses installed Chrome and starts `next start` on port 3100):

```bash
cd v1
npm run test:e2e
```

## Editing content

All site content is plain JSON in `v1/content/`, validated by the Zod schemas in `v1/src/lib/content/schema.ts`:

- `site.json` — name, role, location, contact email, navigation, social links, metadata
- `hero.json` — hero side lines, name lines, statement, note, profile links, primary actions (Let's connect and Resume)
- `summary.json` — section bar, headline, summary copy
- `projects.json` — project rail entries (blurb, optional placement metric, stack, tags, facts, links, generated cover tone/pattern, optional cover image) and optional dossier detail fields (`role`, `team`, `timeline`, `status`, `overview`, `problem`, `highlights`, `architecture`, `challenges`, `outcomes`, `stackGroups`)
- `achievements.json` — verified courses and credentials (and any future awards or recognition)
- `experience.json` — roles, summaries, key result metrics, highlights, links, technology chips (currently `items: []`, so the Experience section is hidden until populated)
- `toolkit.json` — four skill groups
- `education.json` — education details and coursework/interests
- `contact.json` — contact headline, direct email option, resume button, form copy, links, footer
- `theme.json` — colour presets

The resume PDF lives at `v1/public/Srisai_Maddikuntla_Resume.pdf` and is served at `/Srisai_Maddikuntla_Resume.pdf`.

To add or update a project, edit `v1/content/projects.json`. Cover images are optional:

```json
"cover": { "src": "/covers/aiwebbuilder.png", "alt": "AIWebBuilder preview", "position": "50% 40%" }
```

Place images under `v1/public/covers/` and reference them with an absolute path starting with `/`. If the file is missing or the cover is omitted, the generated SVG cover art is used. Only public links belong in project entries; projects without a public URL show `No public link` in the dossier.

## Contact form

`POST /api/contact` validates form submissions and sends them through Resend to the contact email (`srisaimaddikuntla801@gmail.com` by default). The form includes client/server validation, a honeypot field, a fill-time check, and a best-effort per-IP rate limit. The direct email pill and copy button stay beside the form.

Local configuration lives in `v1/.env` (ignored by git; start from `v1/.env.example`):

- `RESEND_API_KEY` — required Resend API key.
- `CONTACT_TO_EMAIL` — optional recipient override; defaults to the email in `v1/content/contact.json`.
- `CONTACT_FROM_EMAIL` — optional sender; defaults to `Portfolio Contact <onboarding@resend.dev>`.

Add the same variables to the Vercel project for Production, Preview, and Development. Keep the sender on `onboarding@resend.dev` until a domain is verified in Resend, then update `CONTACT_FROM_EMAIL`.

## Theming

Theme presets live in `v1/content/theme.json` (`brass` default, `chorus`). `v1/src/lib/theme/css.ts` turns the JSON into CSS custom properties at render time. Component styles in `v1/src/app/globals.css` and the Tailwind `@theme inline` mapping consume those variables, while the canvas engines resolve the same palette through `v1/src/lib/theme/color.ts`.

To add a preset, add an entry with a label and colour map under `presets`. Colours are referenced by role: `ink`, `ink-2`, `cream`, `cream-2`, `dim`, `lime`, `blue`, `butter`, `pink`, `pink-soft`, `pink-mid`, `magenta`, `mint`. Tone variants on panels, tiles, cards and generated art derive from these roles via `data-tone`.

## Deployment

Hosted on Vercel with:

- Root Directory: `v1`
- Framework preset: Next.js
- Build command: `npm run build`
- Production domain: TBD (Vercel root directory `v1`)
