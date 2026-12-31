import { startTransition, useEffect, useRef, useState } from "react";
import { FlaskConical } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { LOAD_FAILED } from "@/lib/load-failed";
import { useHandedFile } from "@/lib/use-handed-file";
import type { History } from "./history";
import { openFiles, type Opening } from "./open-files";
import { Report } from "./Report";
import "./spotify-history.css";

type Open = { name: string; history: History; note: string; isExample: boolean; number: number };

export default function SpotifyHistoryApp() {
  const [open, setOpen] = useState<Open | null>(null);
  const [error, setError] = useState("");
  const trip = useTrip();
  const isShown = open !== null && trip.phase === "rest";
  useLanding(isShown);
  /** Counts what has been asked for, so a late answer about an old file is thrown away. */
  const round = useRef(0);
  const opening = useRef<Opening | null>(null);
  useEffect(() => () => opening.current?.stop(), []);

  function begin() {
    opening.current?.stop();
    setError("");
    setOpen(null);
    return ++round.current;
  }

  async function turnDown(why: string) {
    setError(why);
    await trip.giveBack();
  }

  async function openWith(files: File[]) {
    const mine = begin();
    const name = files.length === 1 ? files[0].name : `${files.length} files`;
    await trip.start(name, "Reading your listening");
    if (mine !== round.current) return;
    opening.current = openFiles(files, (share) => trip.goTo(share));
    const opened = await opening.current.result;
    if (mine !== round.current) return;
    if (typeof opened === "string") return turnDown(opened);
    await trip.arrive("Counting your years");
    if (mine !== round.current) return;
    // A transition: a long history takes a moment to draw, and the page answers meanwhile.
    startTransition(() => {
      setOpen({ name, ...opened, isExample: false, number: mine });
      trip.rest();
    });
  }

  // Fetched on request: whoever comes with a file has no use for it.
  async function openExample() {
    const mine = begin();
    try {
      const { sampleHistory } = await import("./sample");
      if (mine === round.current) setOpen({ name: "Example, a made-up listener", history: sampleHistory(), note: "", isExample: true, number: mine });
    } catch {
      setError(LOAD_FAILED);
    }
  }

  useHandedFile((file) => void openWith([file]));

  return (
    <div className="sh">
      <DropZone
        kind="record"
        title="Drop your Spotify data here"
        hint="The my_spotify_data.zip that Spotify sends you, or the .json files inside it, all together."
        accept={acceptOf("spotify-history")}
        multiple
        onFile={(_, all) => void openWith(all)}
        trip={trip}
        file={isShown ? open.name : null}
      >
        {!isShown && <button type="button" className="btn btn-quiet" onClick={() => void openExample()}><FlaskConical size={19} aria-hidden="true" />See an example</button>}
      </DropZone>
      {error && <ToolError>{error}</ToolError>}
      {isShown && open.note && <p className="sh-alert" role="status">{open.note}</p>}
      {isShown && <Report key={open.number} history={open.history} isExample={open.isExample} />}
    </div>
  );
}
