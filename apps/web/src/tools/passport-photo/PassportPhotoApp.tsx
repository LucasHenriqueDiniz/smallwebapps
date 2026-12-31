import { useEffect, useMemo, useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { NOT_A_PICTURE, openPicture } from "@/lib/picture";
import { useHandedFile } from "@/lib/use-handed-file";
import { DocumentPicker } from "./DocumentPicker";
import { DEFAULT_DOCUMENT, DOCUMENTS, OTHER, otherDocument, type OtherSize } from "./documents";
import { Workspace } from "./Workspace";
import "./passport-photo.css";

type Opened = { name: string; picture: ImageBitmap; number: number };

export default function PassportPhotoApp() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [docId, setDocId] = useState(DEFAULT_DOCUMENT);
  const [other, setOther] = useState<OtherSize>({ width: 35, height: 45, unit: "mm" });
  const [error, setError] = useState("");
  const held = useRef<ImageBitmap | null>(null);
  const count = useRef(0);
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  useLanding(isShown);
  useEffect(() => () => held.current?.close(), []);

  async function open(file: File) {
    setError("");
    await trip.start(file.name, "Opening the photo");
    const picture = await openPicture(file);
    if (!picture) {
      setError(NOT_A_PICTURE);
      return trip.giveBack();
    }
    await trip.arrive();
    held.current?.close();
    held.current = picture;
    setOpened({ name: file.name, picture, number: ++count.current });
    trip.rest();
  }
  useHandedFile((file) => void open(file));

  const doc = useMemo(() => (docId === OTHER ? otherDocument(other) : DOCUMENTS.find((one) => one.id === docId)!), [docId, other]);

  return (
    <>
      <DropZone
        kind="portrait"
        title="Drop a photo of one face"
        hint="One from your phone works. Stand in front of a plain wall, in daylight, and let somebody else take it."
        accept={acceptOf("passport-photo")}
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? opened.name : null}
      />

      {error && <ToolError>{error}</ToolError>}

      <section className="rounded-2xl bg-white p-4 sm:p-6">
        <DocumentPicker id={docId} doc={doc} other={other} onId={setDocId} onOther={setOther} />
      </section>

      {isShown && doc && <Workspace key={opened.number} picture={opened.picture} doc={doc} />}
    </>
  );
}
