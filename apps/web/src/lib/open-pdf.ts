import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

type OperatorList = Awaited<ReturnType<PDFPageProxy["getOperatorList"]>>;

/** Every tool that reads a PDF with pdf.js opens it here, so none can miss an option. */
export async function openPdf(data: ArrayBuffer | Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
  // Published there by integrations/pdfjs-assets.ts.
  const assets = `/pdfjs/${pdfjsLib.version}/`;
  return pdfjsLib.getDocument({
    data,
    // CCITT, JBIG2 and JPEG 2000 images are decoded by WebAssembly files. Without
    // their address pdf.js draws those images as nothing and reports no error.
    wasmUrl: `${assets}wasm/`,
    cMapUrl: `${assets}cmaps/`,
    cMapPacked: true,
    // Fetching from the worker would also turn on the color profile module, which
    // is one more download for an ordinary JPEG scan.
    useWorkerFetch: false,
  }).promise;
}

/**
 * pdf.js stores null for an image it could not decode, then draws the page without it.
 *
 * It drops an undecodable image mask with no trace at all, so this cannot see one.
 */
export async function hasUndecodedImage(page: PDFPageProxy, operations: OperatorList): Promise<boolean> {
  const { OPS } = await import("pdfjs-dist");
  const paintsStoredImage = new Set<number>([OPS.paintImageXObject, OPS.paintImageXObjectRepeat]);
  return operations.fnArray.some((operation, index) => {
    if (!paintsStoredImage.has(operation)) return false;
    const id: string = operations.argsArray[index][0];
    // An image repeated across pages lives in the document's store, not the page's.
    const store = id.startsWith("g_") ? page.commonObjs : page.objs;
    return store.has(id) && store.get(id) === null;
  });
}

/** Draws one page on a new canvas and says whether any image on it is missing. */
export async function renderPdfPage(pdf: PDFDocumentProxy, pageNumber: number, scale: number, intent: "display" | "print" = "display") {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const canvasContext = canvas.getContext("2d")!;

  let operations: OperatorList | undefined;
  await page.render({
    canvas,
    canvasContext,
    viewport,
    intent,
    // Filters nothing: it is how pdf.js hands over the operations of the page it is drawing.
    operationsFilter: (_index, operatorList) => {
      operations = operatorList;
      return true;
    },
  }).promise;
  const missingImage = operations ? await hasUndecodedImage(page, operations) : false;
  // Otherwise pdf.js keeps the decoded images of every page of a long scan.
  page.cleanup();
  return { canvas, viewport, missingImage };
}
