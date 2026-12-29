import { useState } from "react";
import { Download } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { LOAD_FAILED } from "@/lib/load-failed";
import { saveFile } from "@/lib/save-file";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { useImagePaste } from "@/lib/use-image-paste";
import { zipFiles } from "@/lib/zip-files";
import { cleanFile, type CleanedPhoto } from "./clean-file";
import { CleanedRow } from "./CleanedRow";
import { headline } from "./headline";

const isPhoto = (photo: CleanedPhoto): photo is CleanedPhoto & { cleaned: File } => photo.cleaned !== null;

export default function RemovePhotoMetadataApp() {
  const [photos, setPhotos] = useState<CleanedPhoto[]>([]);
  const [error, setError] = useState("");
  const [isPacking, setPacking] = useState(false);
  const trip = useTrip();
  const isShown = photos.length > 0 && trip.phase === "rest";
  useLanding(isShown);

  async function open(files: File[]) {
    const name = files.length === 1 ? files[0].name : `${files.length} photos`;
    setError("");
    setPhotos([]);
    await trip.start(name, "Taking the notes out");
    if (!(await import("exifr").catch(() => null))) {
      setError(LOAD_FAILED);
      return trip.giveBack();
    }
    const done: CleanedPhoto[] = [];
    for (const file of files) {
      done.push(await cleanFile(file));
      trip.goTo(done.length / files.length, files.length > 1 ? `Photo ${done.length} of ${files.length}` : undefined);
    }
    if (!done.some(isPhoto)) {
      setError(files.length === 1 ? done[0].problem! : `None of these files could be cleaned. ${done[0].problem}`);
      return trip.giveBack();
    }
    await trip.arrive();
    setPhotos(done);
    trip.rest();
  }

  const isBusy = trip.phase !== "rest";
  useHandedFile((file) => void open([file]));
  useImagePaste((file) => { if (!isBusy) void open([file]); });

  const cleaned = photos.filter(isPhoto).map((photo) => photo.cleaned);

  async function saveAll() {
    if (cleaned.length === 1) return saveFile(cleaned[0]);
    setPacking(true);
    try {
      saveFile(await zipFiles(cleaned, "clean-photos.zip"));
    } catch {
      setError("The zip could not be made. Download the photos one by one, or fewer at a time.");
    }
    setPacking(false);
  }

  return (
    <>
      <DropZone
        kind="photo"
        title="Drop your photos here"
        hint="One or a hundred: JPG, PNG, WebP, HEIC or AVIF. The picture is copied as it is, with no loss of quality."
        accept={`image/*,${acceptOf("remove-photo-metadata")}`}
        multiple
        onFile={(_, all) => void open(all)}
        trip={trip}
        file={isShown ? (photos.length === 1 ? photos[0].original.name : `${photos.length} photos`) : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="rounded-2xl bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <h2 className="m-0 flex-1 basis-64 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{headline(photos.map(({ notes }) => notes))}</h2>
            <button type="button" className="btn" onClick={() => void saveAll()} disabled={isPacking}>
              <Download size={19} aria-hidden="true" />{cleaned.length === 1 ? "Download the clean photo" : isPacking ? "Packing" : `Download all ${cleaned.length} in a zip`}
            </button>
          </div>
          <ul className="m-0 grid list-none gap-3 p-0">
            {photos.map((photo, i) => <CleanedRow key={i} photo={photo} canSave={photos.length > 1} />)}
          </ul>
        </section>
      )}
    </>
  );
}
