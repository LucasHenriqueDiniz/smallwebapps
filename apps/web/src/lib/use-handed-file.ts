import { useEffect, useRef } from "react";
import { dropForgotten, HANDOFF_HASH, takeFiles } from "./handoff";

/**
 * Opens what was dropped on the home page, once, when the tool page loads: the
 * first file, and all of them, as `DropZone` gives them. The fragment goes away
 * with it, so a reload starts clean.
 */
export function useHandedFile(onFile: (file: File, all: File[]) => void) {
  const handler = useRef(onFile);
  handler.current = onFile;

  useEffect(() => {
    if (window.location.hash !== HANDOFF_HASH) {
      void dropForgotten();
      return;
    }
    history.replaceState(null, "", window.location.pathname);
    void takeFiles().then((files) => files.length > 0 && handler.current(files[0], files));
  }, []);
}
