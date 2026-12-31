import { useState } from "react";
import { Download } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import { useHandedFile } from "@/lib/use-handed-file";
import { zipFiles } from "@/lib/zip-files";
import { convert, type Photo } from "./convert";
import { closeLibrary } from "./library";
import { fileOf, headline, isConverted } from "./output";
import { PhotoRow } from "./PhotoRow";

const NOTES = [
  { value: "keep", label: "Keep the date and place" },
  { value: "drop", label: "Leave them out" },
] as const;
type Notes = (typeof NOTES)[number]["value"];

/** A hundred rows at once, one press away from the rest. */
const PAGE = 100;

export default function HeicToJpgApp() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [notes, setNotes] = useState<Notes>("keep");
  const [shown, setShown] = useState(PAGE);
  const [error, setError] = useState("");
  const [isPacking, setPacking] = useState(false);
  const trip = useTrip();
  const isShown = photos.length > 0 && trip.phase === "rest";
  useLanding(isShown);

  async function open(files: File[]) {
    const name = files.length === 1 ? files[0].name : `${files.length} photos`;
    setError("");
    setPhotos([]);
    setShown(PAGE);
    await trip.start(name, "Making JPGs");
    const done: Photo[] = [];
    for (const file of files) {
      done.push(await convert(file));
      trip.goTo(done.length / files.length, files.length > 1 ? `Photo ${done.length} of ${files.length}` : undefined);
    }
    closeLibrary();
    if (!done.some(isConverted)) {
      const why = done[0].problem!;
      setError(files.length === 1 ? why : `None of these files could be converted. ${why}`);
      return trip.giveBack();
    }
    await trip.arrive();
    setPhotos(done);
    trip.rest();
  }

  useHandedFile((file) => void open([file]));

  const ready = photos.filter(isConverted);
  const keepsNotes = notes === "keep";

  async function saveAll() {
    if (ready.length === 1) return saveFile(fileOf(ready[0], keepsNotes));
    setPacking(true);
    setError("");
    try {
      saveFile(await zipFiles(ready.map((photo) => fileOf(photo, keepsNotes)), "jpg-photos.zip"));
    } catch {
      setError("The zip could not be made. Download the photos one by one, or convert fewer at a time.");
    }
    setPacking(false);
  }

  return (
    <>
      <DropZone
        kind="photo"
        title="Drop your HEIC photos here"
        hint="One or a hundred. You get JPGs that open anywhere."
        accept={`image/*,${acceptOf("heic-to-jpg")}`}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? (photos.length === 1 ? photos[0].original.name : `${photos.length} photos`) : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="rounded-2xl bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <h2 className="m-0 flex-1 basis-64 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{headline(photos)}</h2>
            <button type="button" className="btn" onClick={() => void saveAll()} disabled={isPacking}>
              <Download size={19} aria-hidden="true" />{ready.length === 1 ? "Download the JPG" : isPacking ? "Packing" : `Download all ${ready.length} in a zip`}
            </button>
          </div>
          <div className="mb-5">
            <Choice legend="Notes in each photo" value={notes} options={NOTES} onChange={setNotes} />
          </div>
          <ul className="m-0 grid list-none gap-3 p-0 lg:grid-cols-2">
            {photos.slice(0, shown).map((photo, i) => <PhotoRow key={i} photo={photo} keepsNotes={keepsNotes} />)}
          </ul>
          {photos.length > shown && (
            <button type="button" className="btn btn-quiet mt-4" onClick={() => setShown(shown + PAGE)}>Show more</button>
          )}
        </section>
      )}

      <p className="m-0 text-center text-sm text-slate-600">
        HEIC files are read with <a className="underline" href="https://github.com/catdad-experiments/libheif-js" rel="noopener noreferrer" target="_blank">libheif-js</a>, free software under the LGPL.
      </p>
    </>
  );
}
