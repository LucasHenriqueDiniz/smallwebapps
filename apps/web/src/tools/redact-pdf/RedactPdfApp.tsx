import { useRef } from "react";
import { Choice } from "@/components/tools/Choice";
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

const SCOPES = [{ value: "boxed", label: "Pages with a box" }, { value: "all", label: "Every page" }] as const;

export default function RedactPdfApp() {
  const reset = useRef(() => {});
  const { opened, locked, error, problem, isTrying, round, trip, isShown, open, tryPassword } = useDocument(() => reset.current());
  const redaction = useRedaction(round);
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

      {error && <ToolError>{error}</ToolError>}

      {isShown && locked && (
        <section data-result className="rounded-2xl bg-white p-6">
          <PasswordForm title="This PDF has a password" problem={problem} action="Open it" isBusy={isTrying} onPassword={(password) => void tryPassword(password)} />
        </section>
      )}

      {isShown && opened && (
        <section data-result className="redact">
          <div className="redact-scope rounded-2xl bg-white p-6">
            <Choice legend="Turn into pictures" value={redaction.scope} options={SCOPES} onChange={redaction.setScope} />
            <p className="m-0 text-slate-600">
              {redaction.scope === "all" ? "Nothing of the original is left but how it looks. No text can be selected, and the file may be larger." : "A page with a box becomes a picture, so its words can no longer be selected or searched. The other pages keep their text."}
              {opened.wasLocked && " Your copy will open without the password."}
              {opened.hasCertificate && " The certificate signature in this PDF does not carry over to the copy."}
            </p>
          </div>
          <MarkBar redaction={redaction} pages={opened.pdf.numPages} onRedact={() => void redaction.write(opened)} />
          {redaction.problem && <ToolError>{redaction.problem}</ToolError>}
          {redaction.result && <Outcome result={redaction.result} pages={opened.pdf.numPages} onPage={goTo} />}
          <Pages opened={opened} redaction={redaction} />
        </section>
      )}
    </>
  );
}
