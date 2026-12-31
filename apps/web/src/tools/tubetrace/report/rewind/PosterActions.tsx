/** Save and share, for the poster drawn in the box they are given. */
import { useState, type RefObject } from "react";
import { Download, Share2 } from "lucide-react";
import { saveFile } from "@/lib/save-file";
import { canShare, posterFile, sharePoster } from "@/lib/poster/save-poster";
import { blobOf } from "../../covers";

type Props = {
  box: RefObject<HTMLElement | null>;
  /** The file name, without its ending. */
  file: string;
  /** What the poster is, for the button that is only an icon. */
  name: string;
};

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;
const sharesImages = () => canShare(new File([], "poster.png", { type: "image/png" }));

function useDelivery({ box, file }: Props) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function deliver(hand: (image: File) => void | Promise<void>) {
    const poster = box.current?.querySelector<SVGSVGElement>(".tt-sheet");
    if (!poster || state === "busy") return;
    setState("busy");
    const image = await posterFile(poster, file, blobOf);
    setState(image ? "idle" : "failed");
    if (image) await hand(image);
  }
  return { state, deliver };
}

/** One round button on the poster. On a phone it opens the share sheet, which is also where a photo is saved. */
export function QuickSave(props: Props) {
  const { state, deliver } = useDelivery(props);
  return (
    <button type="button" className="tt-quick-save" aria-label={`Save “${props.name}” as an image`} title="Save as an image" data-state={state} onClick={() => deliver(isTouch() && sharesImages() ? sharePoster : saveFile)}>
      {state === "failed" ? "Failed" : <Download size={20} aria-hidden="true" />}
    </button>
  );
}

export function PosterActions(props: Props) {
  const { state, deliver } = useDelivery(props);
  return (
    <>
      <button type="button" className="btn" disabled={state === "busy"} onClick={() => deliver(saveFile)}><Download size={19} aria-hidden="true" />Save image</button>
      {sharesImages() && <button type="button" className="btn btn-quiet" disabled={state === "busy"} onClick={() => deliver(sharePoster)}><Share2 size={19} aria-hidden="true" />Share</button>}
      {state === "failed" && <p role="alert">This browser could not make the image. A screenshot works too.</p>}
    </>
  );
}
