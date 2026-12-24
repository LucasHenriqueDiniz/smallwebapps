/** The way in: the file, how to get one, and a look at what comes out. */
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import type { Trip } from "@/components/tools/trip/use-trip";

export const ACCEPT = ".zip,.tgz,.tar.gz,.gz,.json,.html,application/zip,application/json,text/html";

type IntakeProps = { peek: ReactNode; error: string; trip: Trip; onFile: (file: File) => void; onExample: () => void };

const Steps = () => (
  <div className="tt-steps">
    <h2>No file yet? Ask Google for it</h2>
    <ol>
      <li>Open <a className="tt-takeout" href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer">takeout.google.com</a> in the account you watch with.</li>
      <li>Click “Deselect all”, then tick only “YouTube and YouTube Music”.</li>
      <li>Create the export. Most people get the email the same day.</li>
      <li>Drop the .zip here, still zipped. If you opened it, drop the <span className="whitespace-nowrap">watch-history.json</span> or <span className="whitespace-nowrap">watch-history.html</span> inside.</li>
    </ol>
    <a className="tt-arrow" href="/guides/how-to-export-youtube-watch-history/">Every screen, step by step <ArrowRight size={18} aria-hidden="true" /></a>
  </div>
);

export function Intake({ peek, error, trip, onFile, onExample }: IntakeProps) {
  return (
    <div className="tt-intake">
      <div className="tt-intake-file">
        <DropZone
          kind="takeout"
          title="Drop your Takeout file here"
          hint="The .zip as Google sent it, or the watch history inside: ZIP, TGZ, JSON or HTML."
          accept={ACCEPT}
          onFile={onFile}
          trip={trip}
        >
          <button type="button" className="btn btn-quiet" onClick={onExample}>See an example</button>
        </DropZone>
        {error && <p className="tt-alert" role="alert">{error}</p>}
      </div>
      {peek}
      <Steps />
    </div>
  );
}
