# AGENTS.md

Guidance for coding agents working in this repository.

## Project layout

- `v1/` — production portfolio. Next.js App Router, strict TypeScript, Tailwind CSS 4, Prettier, ESLint, Playwright. All shipped code and content live here.

## Commands (run from `v1/`)

- `npm install` — install dependencies
- `npm run dev` — local dev server
- `npm run typecheck` — TypeScript without emit
- `npm run lint` — ESLint
- `npm run format:check` / `npm run format` — Prettier check / write
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run test:e2e` — Playwright suite; expects a production build and uses installed Chrome, starting `next start` on port 3100

Run `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build` before finishing. Run `npm run test:e2e` after UI, interaction, content, or theme changes.

## Rules

- **Content is JSON-driven.** Edit `v1/content/*.json`, keep `v1/src/lib/content/schema.ts` in sync, and update loaders/components if a field shape changes. Do not hardcode project, achievement, work, or contact copy in components. An empty `experience.json` (`items: []`) hides the Experience section cleanly until roles are added.
- **No private-link notes.** Project entries include public links only. Keep the `No public link` fallback in the dossier for projects without URLs; never add private-repository labels or placeholder notes.
- **Covers are optional.** Add real cover images under `v1/public/covers/` and reference them as `/covers/<file>`. Missing files fall back to generated cover art with a build-time warning.
- **Theme centrally.** Never hardcode colours in components. Add or change presets in `v1/content/theme.json`; use CSS custom properties (`var(--token)` or tone variables) in `v1/src/app/globals.css`. Canvas engines read palette values through `v1/src/lib/theme/color.ts`.
- **Preserve accessibility and fallbacks.** Keep native `<dialog>` behaviour, keyboard paths, focus restore, `prefers-reduced-motion` handling, reduced-motion/static rail, no-WebGL fallback, no-JS content rendering, and accessible colour contrast in every preset.
- **Keep UI copy concise.** Sentence case for labels; no filler slogans or version numbers in skills/experience copy.
- **Numbers stay inline.** Present metrics in the section they belong to: key results in `experience.json` (`stats`), placement metrics in `projects.json` (`metric`), and keep education details inline in `education.json`. Keep section bars to the left label only; no standalone numbers section or decorative subtitles.
- **Contact form mail.** Keep the Resend API key server-side only, in `v1/.env` locally and Vercel environment variables in deployment. Never commit `.env` or expose the key to client code; `.env.example` contains placeholder names only. `POST /api/contact` is the only email entry point.
- **Docs stay current.** Update `README.md` and this file when scripts, structure, or content conventions change.
- **Keep generated artifacts out of version control.** No `.next`, `node_modules`, test output, environment files, or local tool folders. The root `.gitignore` covers these.
- **Commit messages:** short, imperative, plain text.
