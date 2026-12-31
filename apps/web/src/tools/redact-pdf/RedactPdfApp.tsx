import { useRef } from "react";
import { Square } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { PasswordForm } from "@/components/tools/pdf/PasswordForm";
import { useLanding } from "@/components/tools/trip/land";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { MarkBar } from "./MarkBar";
import { Outcome } from "./Outcome";
import { pageId, Pages } from "./Pages";
import { useDocument } from "./use-document";
import { useRedaction } from "./use-redaction";
import "./redact-pdf.css";

export default function RedactPdfApp() {
  const reset = useRef(() => {});
  const { opened, locked, error, problem, isTrying, round, trip, isShown, open, tryPassword } = useDocument(() => reset.current());
  const redaction = useRedaction(round, trip);
  reset.current = redaction.reset;
  useLanding(isShown);
  useHandedFile((file) => void open(file));

  const goTo = (page: number) => document.getElementById(pageId(page))?.scrollIntoView({ block: "center" });

  return (
    <>
      <DropZone
        kind="redacted"
        title="Drop the PDF with something to hide"
        hint="Draw a box over a number, a name or an address. You get a copy where it is gone, not just covered."
        accept={acceptOf("redact-pdf")}
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? (opened?.name ?? locked?.name) : null}
      />

      {redaction.isWriting && trip.phase === "going" && <button type="button" className="btn btn-quiet justify-self-center" onClick={redaction.stop}><Square size={17} aria-hidden="true" />Stop</button>}

      {error && <ToolError>{error}</ToolError>}

      {isShown && locked && (
        <section data-result className="rounded-2xl bg-white p-6">
          <PasswordForm title="This PDF has a password" problem={problem} action="Open it" isBusy={isTrying} onPassword={(password) => void tryPassword(password)} />
        </section>
      )}

      {isShown && opened && (
        <section data-result className="redact">
          <p className="m-0 rounded-2xl bg-white p-6 text-slate-600">
            The whole copy is pictures of your pages: no text in it can be selected or searched, the file may grow, and a long document needs a lot of memory on a phone.
            {opened.wasLocked && " Your copy will open without the password."}
            {opened.hasCertificate && " The certificate signature in this PDF does not carry over to the copy."}
          </p>
          <MarkBar redaction={redaction} pages={opened.pdf.numPages} onRedact={() => void redaction.write(opened)} />
          {redaction.problem && <ToolError>{redaction.problem}</ToolError>}
          {redaction.result && <Outcome result={redaction.result} pages={opened.pdf.numPages} onPage={goTo} />}
          <Pages opened={opened} redaction={redaction} />
        </section>
      )}
    </>
  );
}
