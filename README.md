# Small Web Apps

<img src=".github/home.webp" alt="The home page: File tools that never upload your files, a button to choose a file, and a row of tools" width="100%" />

**[smallwebapps.com](https://smallwebapps.com)** · Small tools for PDFs, photos, videos and data exports that run in your browser. The file stays on your device, there is no account, and each tool does one thing.

Some of them:

- **[YouTube Watch History](https://smallwebapps.com/apps/tubetrace/):** turns a Google Takeout export into a recap of each year
- **Image to Text and PDF OCR:** take the text out of a photo, a scan or a PDF
- **Searchable PDF:** puts a layer of text you can search over a scanned PDF
- **EXIF Viewer:** the camera, place and time hidden inside a photo
- **Sign PDF, Compress Video, QR Code, Blur Photo** and [the others](https://smallwebapps.com/apps/)

The tools that read text from images download the Tesseract engine and the language the first time, so they need a connection for that.

## Running it

With Node 24 and pnpm 11, both pinned in the repository:

```bash
pnpm install
pnpm dev                              # http://localhost:4321
pnpm check                            # types
pnpm --dir apps/web test --run        # tests
```

## How it was made

The pages are static, made with [Astro](https://astro.build), and each tool is a React component that only loads on its own page. It is published on Cloudflare Pages: what reaches `main` goes online.

| In `apps/web/src` | What is in it |
| --- | --- |
| `data/apps.ts` | the name, text and settings of each tool |
| `tools/` | the tools |
| `components/` | what they share |
| `data/indexing.ts`, `data/listed.ts` | which tools are listed. More are built than the site shows, and [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) says why |

To add a tool, follow the checklist in [CLAUDE.md](CLAUDE.md).

Found a problem or miss a tool? [Open an issue](https://github.com/LucasHenriqueDiniz/smallwebapps/issues).

## License

[MIT](LICENSE)
