import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/** Opens over the pages, so the place on the page is still there when it closes. A press outside does not close it: a pen that slips off the pad would lose the signature. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingElement = useRef<HTMLHeadingElement>(null);
  const heading = useId();

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    // The browser would pick the close button, which is the last thing anybody wants here.
    headingElement.current!.focus();
    // Closed, and not only taken away: that gives the focus back to the button that opened it.
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="sign-sheet" aria-labelledby={heading} onClose={onClose}>
      <div>
        <header>
          <h2 ref={headingElement} id={heading} tabIndex={-1}>{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose}><X size={22} aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
