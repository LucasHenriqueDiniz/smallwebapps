/** The page a mail's body is shown in, with nothing but what is put here. */
export type Body = { styles: string; body: string };

/** Nothing loads but pictures that came in the mail, unless the visitor asks for the ones on the web. */
export const policyOf = (hasWeb: boolean) =>
  `default-src 'none'; img-src data: blob:${hasWeb ? " https:" : ""}; style-src 'unsafe-inline'`;

export const BASE = `html, body { background: #fff; color: #111; }
body { margin: 0; padding: 16px; font: 16px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }
img { max-width: 100% !important; height: auto; }
table { max-width: 100% !important; }
pre { white-space: pre-wrap; }
img[data-blocked] { min-width: 28px; min-height: 28px; background: #e8edf7; outline: 2px dashed #8c98b4; outline-offset: -2px; border-radius: 6px; }
a[href]:focus-visible { outline: 3px solid #1763d1; }`;

/**
 * No address of a link is drawn in here: whatever the frame draws, the mail can cover
 * or imitate. The list under the body says where the links go.
 */
export function frameDocument({ styles, body }: Body, { hasWeb = false, title = "Email" } = {}): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policyOf(hasWeb)}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><title>${escapeHtml(title)}</title><style>${BASE}</style>${styles}</head>${body}</html>`;
}

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (mark) => `&#${mark.charCodeAt(0)};`);
