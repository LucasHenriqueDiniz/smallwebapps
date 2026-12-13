<p align="center">
  <img src=".github/banner.png" alt="Small Web Apps" width="100%" />
</p>

# Small Web Apps

> Free browser tools for YouTube watch history, OCR and photo metadata. Files are processed on your device and never uploaded.

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Website](https://img.shields.io/badge/website-smallwebapps.com-green.svg)](https://smallwebapps.com)

- **Website:** [smallwebapps.com](https://smallwebapps.com)
- **Tools:** [smallwebapps.com/apps/](https://smallwebapps.com/apps/)
- **Guides:** [smallwebapps.com/guides/](https://smallwebapps.com/guides/)

---

## ✨ Why Small Web Apps?

The tools run in your browser. Files and pasted text are processed on your device, not uploaded to a server, and there is no account to create.

- 🔒 **Private** — your files stay on your device
- 🎯 **Focused** — one job per tool
- 🆓 **Free** — no account, no paywall

The OCR tools download the Tesseract engine and language data the first time they run, so they need a connection.

---

## 🛠️ Tools

The site lists five tools:

- **YouTube Watch History Analyzer** (TubeTrace) — reads a Google Takeout export and shows totals, top channels, viewing patterns and a recap for any year
- **Image to Text (OCR)** — text out of a screenshot, scan or photo
- **PDF OCR** — text out of a scanned, image-only PDF
- **Searchable PDF** — adds an invisible OCR text layer to a scanned PDF
- **EXIF Viewer** — the camera, GPS and timestamp metadata inside a photo

About 120 more utilities (PDF, image, developer, text and data) are still built and served at `/apps/{slug}/`, but kept out of navigation and out of Google's index on purpose. `apps/web/src/data/indexing.ts` decides which tools are listed, and `docs/architecture/ARCHITECTURE.md` explains why.

---

## 🏗️ Architecture

A lightweight, **content-first** monorepo optimized for speed, SEO, and privacy:

- **Astro** — static pages, routing, metadata, sitemaps
- **React** — interactive tool islands (hydrated on-demand)
- **TypeScript** — type-safe tools and metadata
- **Tailwind CSS** — responsive design with CSS variables for dark mode
- **Cloudflare Pages** — CDN-fast static hosting

Each tool is a self-contained React component; the site renders SEO-optimized pages via Astro, hydrating only the tool UI when needed.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 24 (the version is pinned in `.nvmrc`)
- pnpm 11 (pinned in the `packageManager` field of `package.json`)

### Development

```bash
# Install dependencies
pnpm install

# Start dev server (Astro on port 4321 by default)
pnpm dev

# Full monorepo build
pnpm build

# Preview production build
pnpm preview

# Type check
pnpm check

# Unit tests
pnpm --dir apps/web test --run
```

`CLAUDE.md` lists the full set of checks CI runs on every pull request.

### Project Structure

```
smallwebapps/
├── apps/
│   └── web/                          # Main Astro site
│       ├── src/
│       │   ├── pages/                # Routes (landing, /apps/[slug], etc)
│       │   ├── tools/                # React tool implementations
│       │   ├── components/           # Astro + React shared UI
│       │   ├── data/apps.ts          # Tool metadata (single source of truth)
│       │   └── styles/               # Global CSS + design tokens
│       └── astro.config.mjs
└── packages/
    └── data/                         # Shared TypeScript types
```

### Adding a Tool

1. **Define metadata** in [`apps/web/src/data/apps.ts`](./apps/web/src/data/apps.ts): name, category, descriptions, features, FAQ, page content and SEO title. They have to match what the tool does.
2. **Create the React component** at `apps/web/src/tools/my-tool/MyToolApp.tsx`.
3. **Register it** in [`apps/web/src/components/tools/ToolMount.astro`](./apps/web/src/components/tools/ToolMount.astro): the import, the mount line and the `ALL_SLUGS` list. A slug missing from `ALL_SLUGS` shows "Tool coming soon".
4. **Decide its indexing** in `apps/web/src/data/indexing.ts` and `apps/web/src/data/listed.ts`. A new slug is indexable and listed by default.

The site then builds the page with metadata, breadcrumbs, FAQ and related links. `CLAUDE.md` has the full checklist and the content every tool page needs.

---

## 📦 Deployment

**Production:** https://smallwebapps.com (Cloudflare Pages)

Cloudflare Pages builds every push, and `main` is the production branch: merging a pull request into `main` publishes the site.

To publish from a local machine instead:

```bash
pnpm run deploy:cloudflare
```

This runs `pnpm build`, then deploys `apps/web/dist` to the `smallwebapps` Pages project.

---

## 📝 License

MIT © 2024 [Lucas Diniz](https://github.com/LucasHenriqueDiniz)

See [LICENSE](./LICENSE) for the full text.

---

## 🤝 Contributing

Found a bug or have a feature idea? [Open an issue](https://github.com/LucasHenriqueDiniz/smallwebapps/issues) or submit a pull request.

---

## 📖 More Info

- **Privacy Policy:** https://smallwebapps.com/privacy/
- **Terms of Service:** https://smallwebapps.com/terms/
- **Contact:** https://smallwebapps.com/contact/
