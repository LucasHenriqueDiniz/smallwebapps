/** The page a mail's body is shown in, with nothing but what is put here. */
export type Body = { styles: string; body: string };

/** Nothing loads but pictures that came in the mail, unless the visitor asks for the ones on the web. */
export const policyOf = (hasWeb: boolean) =>
  `default-src 'none'; img-src data: blob:${hasWeb ? " https:" : ""}; style-src 'unsafe-inline'`;

/**
 * In a layer of its own, declared first: there the important rules beat anything the
 * mail says, so it cannot hide where its links go or pass a wrong address for one.
 */
const guard = (layer: string) => `@layer ${layer} {
a[data-address]:is(:hover, :focus-visible)::after { content: attr(data-address) !important; display: block !important; position: fixed !important; left: 0 !important; right: 0 !important; bottom: 0 !important; z-index: 2147483647 !important; margin: 0 !important; padding: 8px 12px !important; background: #101a33 !important; color: #fff !important; font: 500 14px/1.4 system-ui, sans-serif !important; text-align: left !important; text-indent: 0 !important; letter-spacing: 0 !important; text-transform: none !important; white-space: normal !important; overflow-wrap: anywhere !important; opacity: 1 !important; visibility: visible !important; transform: none !important; width: auto !important; height: auto !important; clip-path: none !important; direction: ltr !important; unicode-bidi: bidi-override !important; }
a[data-address] { transform: none !important; filter: none !important; opacity: 1 !important; }
a[data-address]:focus-visible { outline: 3px solid #1763d1 !important; }
}`;

const BASE = `html, body { background: #fff; color: #111; }
body { margin: 0; padding: 16px; font: 16px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
img { max-width: 100% !important; height: auto; }
table { max-width: 100% !important; }
pre { white-space: pre-wrap; }
img[data-blocked] { min-width: 28px; min-height: 28px; background: #e8edf7; outline: 2px dashed #8c98b4; outline-offset: -2px; border-radius: 6px; }`;

export function frameDocument({ styles, body }: Body, { hasWeb = false, layer = "guard", above = "", title = "Email" } = {}): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policyOf(hasWeb)}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><title>${escapeHtml(title)}</title><style>${guard(layer)}\n${BASE}</style>${styles}</head>${above ? body.replace(/^<body\b[^>]*>/i, (open) => open + above) : body}</html>`;
}

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (mark) => `&#${mark.charCodeAt(0)};`);
