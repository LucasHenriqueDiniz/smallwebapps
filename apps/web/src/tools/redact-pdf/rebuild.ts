/**
 * Builds a new PDF, page by page: a picture for each page with a box, and for the
 * others a copy of only what draws them. The catalog of the original, with its
 * outline, names, forms, attachments and title, is never read.
 */
import { PDFDocument, PDFHexString, PDFName, PDFString, type PDFPageLeaf } from "pdf-lib";
import { latin1, spokenIn } from "./content";
import { copier } from "./copy";
import { reachable, Unsafe } from "./resources";
import { showsAll } from "./shown";
import { boundsOf, contentOf, hasMarkings, inherited, resourcesOf, webLinks } from "./source-page";

/** A page drawn with its boxes painted on it. `width` and `height` are in points. */
export type Picture = { bytes: Uint8Array; type: "jpeg" | "png"; width: number; height: number };
/** Why a page without a box became a picture all the same. */
export type Why = "annotations" | "layers" | "shared" | "unsafe";

type Options = {
  draw: (page: number) => Promise<Picture>;
  mentions: (text: string) => boolean;
  onPage?: (done: number, of: number) => void;
};
/** What the covered pages draw with. Null when one of them could not be read, and then nothing is kept as it is. */
type Covered = { refs: ReturnType<typeof reachable>; contents: Set<string> } | null;

const saidBy = (value: string) => (value.startsWith("(") ? PDFString.of(value.slice(1, -1)) : PDFHexString.of(value.slice(1, -1).replace(/\s/g, ""))).decodeText();

function look(pages: readonly PDFPageLeaf[]): Covered {
  try {
    const covered: NonNullable<Covered> = { refs: new Set(), contents: new Set() };
    for (const node of pages) {
      const content = contentOf(node);
      reachable(resourcesOf(node), [content], covered.refs);
      if (content.length > 0) covered.contents.add(latin1(content));
    }
    return covered;
  } catch {
    return null;
  }
}

function whyPicture(node: PDFPageLeaf, content: Uint8Array, covered: Covered, mentions: Options["mentions"]): Why | null {
  if (hasMarkings(node)) return "annotations";
  if (!covered) return "shared";
  if (spokenIn(content).some((value) => mentions(saidBy(value)))) return "unsafe";
  const { shown, isCropped } = boundsOf(node);
  if (isCropped && covered.contents.has(latin1(content))) return "shared";
  const shared = new Set([...reachable(resourcesOf(node), [content])].filter((ref) => covered.refs.has(ref)));
  return shared.size > 0 && !showsAll(resourcesOf(node), content, shown, shared) ? "shared" : null;
}

function keep(out: PDFDocument, node: PDFPageLeaf, content: Uint8Array, copy: ReturnType<typeof copier>, mentions: Options["mentions"]) {
  // Everything is copied before the page is added, so a page that fails leaves nothing behind.
  const entries = copy.attempt(() => [
    ["Resources", copy.resources(resourcesOf(node), [content])] as const,
    ...["MediaBox", "CropBox", "Rotate", "UserUnit", "Group", "Contents"].flatMap((key) => {
      const value = key === "Contents" || key === "Group" ? node.get(PDFName.of(key)) : node.context.lookup(inherited(node, key));
      return value === undefined ? [] : [[key, copy.copy(value)] as const];
    }),
  ]);
  const links = webLinks(node, mentions);
  const page = out.addPage();
  entries.forEach(([key, value]) => page.node.set(PDFName.of(key), value));
  for (const { rect, uri } of links) {
    page.node.addAnnot(out.context.register(out.context.obj({ Type: "Annot", Subtype: "Link", Rect: rect, Border: [0, 0, 0], A: { S: "URI", URI: uri } })));
  }
}

async function addPicture(out: PDFDocument, { bytes, type, width, height }: Picture) {
  const image = await (type === "jpeg" ? out.embedJpg(bytes) : out.embedPng(bytes));
  out.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
}

export async function rebuild(source: Uint8Array, marked: ReadonlySet<number>, { draw, mentions, onPage }: Options) {
  const [from, out] = await Promise.all([PDFDocument.load(source, { updateMetadata: false }), PDFDocument.create({ updateMetadata: false })]);
  const nodes = from.getPages().map((page) => page.node);
  const covered = look(nodes.filter((_, i) => marked.has(i + 1)));
  const copy = copier(from.context, out.context, mentions);
  const forced: { page: number; why: Why }[] = [];

  for (const [i, node] of nodes.entries()) {
    const number = i + 1;
    let why: Why | "marked" | null = marked.has(number) ? "marked" : null;
    try {
      if (!why) {
        const content = contentOf(node);
        why = whyPicture(node, content, covered, mentions);
        if (!why) keep(out, node, content, copy, mentions);
      }
    } catch (reason) {
      // Whatever it was that could not be copied, the picture of the page is always safe.
      why = reason instanceof Unsafe ? reason.why : "unsafe";
    }
    if (why) {
      await addPicture(out, await draw(number));
      if (why !== "marked") forced.push({ page: number, why });
    }
    onPage?.(number, nodes.length);
  }
  const pictured = [...new Set([...marked, ...forced.map(({ page }) => page)])].sort((a, b) => a - b);
  return { bytes: await out.save(), pictured, forced, pages: nodes.length };
}
