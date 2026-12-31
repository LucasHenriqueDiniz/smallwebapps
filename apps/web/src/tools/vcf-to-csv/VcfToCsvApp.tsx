import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { AddressBook } from "./AddressBook";
import { openFiles, type Opened } from "./open";
import { SAMPLE } from "./sample";

type Book = { name: string; opened: Opened };

export default function VcfToCsvApp() {
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState("");
  const trip = useTrip();
  const isShown = book !== null && trip.phase === "rest";
  useLanding(isShown);

  async function open(files: File[], name = files.length === 1 ? files[0].name : `${files.length} files`) {
    setError("");
    setBook(null);
    await trip.start(name, "Reading your contacts");
    const opened = await openFiles(files, (done) => trip.goTo(done / files.length));
    if (typeof opened === "string") {
      setError(opened);
      return trip.giveBack();
    }
    await trip.arrive();
    setBook({ name, opened });
    trip.rest();
  }

  useHandedFile((file) => void open([file]));

  return (
    <>
      <DropZone
        kind="card"
        title="Drop your contacts file here"
        hint="The .vcf from your phone or your address book. Several at once is fine."
        accept={acceptOf("vcf-to-csv")}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? book.name : null}
      >
        {!isShown && (
          <button type="button" className="btn btn-quiet" onClick={() => void open([new File([SAMPLE], "example.vcf")], "Example with made-up people")}>
            <FlaskConical size={19} aria-hidden="true" />See an example
          </button>
        )}
      </DropZone>

      {error && <ToolError>{error}</ToolError>}

      {isShown && <AddressBook opened={book.opened} />}
    </>
  );
}
