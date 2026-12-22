import { useEffect, useRef } from "react";

/** Where a paste belongs to the text being edited, even if it carries an image too. */
const TEXT_FIELDS = "input, textarea, [contenteditable]";

/**
 * Calls `onImage` for an image pasted anywhere on the page while the tool is
 * mounted, and `onNoImage` for a paste without one. A handler on the drop zone
 * only hears a paste after the zone has focus, and clicking the zone to give it
 * focus opens the file picker.
 */
export function useImagePaste(onImage: (file: File) => void, onNoImage?: () => void) {
  const handlers = useRef({ onImage, onNoImage });
  handlers.current = { onImage, onNoImage };

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      if (event.target instanceof Element && event.target.closest(TEXT_FIELDS)) return;
      const item = Array.from(event.clipboardData?.items ?? []).find(({ type }) => type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) handlers.current.onImage(file);
      else handlers.current.onNoImage?.();
    }
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);
}
