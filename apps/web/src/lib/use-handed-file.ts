import { useEffect, useRef } from "react";
import { dropForgotten, HANDOFF_HASH, takeFile } from "./handoff";

/**
 * Opens the file dropped on the home page, once, when the tool page loads. The
 * fragment goes away with it, so a reload starts clean.
 */
export function useHandedFile(onFile: (file: File) => void) {
  const handler = useRef(onFile);
  handler.current = onFile;

  useEffect(() => {
    if (window.location.hash !== HANDOFF_HASH) {
      void dropForgotten();
      return;
    }
    history.replaceState(null, "", window.location.pathname);
    void takeFile().then((file) => file && handler.current(file));
  }, []);
}
