import { useEffect, useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { BoxLayer } from "@/components/tools/boxes/BoxLayer";
import { around, type Place } from "@/components/tools/boxes/box";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { canvasFor, NOT_A_PICTURE, openPicture, writePicture } from "@/lib/picture";
import { saveFile } from "@/lib/save-file";
import { useHandedFile } from "@/lib/use-handed-file";
import { useImagePaste } from "@/lib/use-image-paste";
import { CoverBar } from "./CoverBar";
import { drawCovered, type Cover } from "./cover";

/** Enough for a sharp screen, and quick to draw again at every move. */
const PREVIEW_AREA = 1_600_000;
const FACE_SIZED = { w: 0.18, h: 0.18 };
const effectNames = { blur: "Blur", pixels: "Pixels", black: "Black box" };

type Style = Pick<Cover, "effect" | "isRound">;
type Opened = { source: File; picture: ImageBitmap };

export default function BlurPhotoApp() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [covers, setCovers] = useState<Cover[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [style, setStyle] = useState<Style>({ effect: "blur", isRound: false });
  const [squares, setSquares] = useState(7);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const lastId = useRef(0);
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  useLanding(isShown);

  async function open(file: File) {
    setError("");
    setNote("");
    await trip.start(file.name, "Opening the photo");
    const picture = await openPicture(file);
    if (!picture) {
      setError(NOT_A_PICTURE);
      return trip.giveBack();
    }
    await trip.arrive();
    opened?.picture.close();
    setCovers([]);
    setSelected(null);
    setOpened({ source: file, picture });
    trip.rest();
  }

  const isBusy = trip.phase !== "rest";
  useHandedFile((file) => void open(file));
  useImagePaste((file) => { if (!isBusy) void open(file); });

  useEffect(() => {
    if (!isShown || !canvas.current) return;
    const { width, height } = canvasFor(opened.picture, PREVIEW_AREA);
    if (canvas.current.width !== width || canvas.current.height !== height) Object.assign(canvas.current, { width, height });
    const frame = requestAnimationFrame(() => canvas.current && drawCovered(canvas.current, opened.picture, covers, squares));
    return () => cancelAnimationFrame(frame);
  }, [isShown, opened, covers, squares]);

  function add(place: Place) {
    const id = ++lastId.current;
    setCovers((all) => [...all, { ...place, ...style, id }]);
    setSelected(id);
  }

  /** The style of the box in hand, and of the ones to come. */
  function restyle(change: Partial<Style>) {
    setStyle((old) => ({ ...old, ...change }));
    setCovers((all) => all.map((cover) => (cover.id === selected ? { ...cover, ...change } : cover)));
  }

  function select(id: number | null) {
    setSelected(id);
    const cover = covers.find((one) => one.id === id);
    if (cover) setStyle({ effect: cover.effect, isRound: cover.isRound });
  }

  async function save() {
    if (!opened) return;
    try {
      const { file, width, height, isSmaller } = await writePicture(opened.source, opened.picture, (full) => drawCovered(full, opened.picture, covers, squares));
      setNote(isSmaller ? `This browser cannot write a photo as large as yours, so the copy has ${width} × ${height} pixels.` : "");
      saveFile(file);
    } catch (reason) {
      setNote(reason instanceof Error ? reason.message : "The photo could not be written. Try again.");
    }
  }

  return (
    <>
      <DropZone
        kind="portrait"
        title="Drop a photo or a screenshot"
        hint="Then draw a box over a face, a plate or a name. You can also paste a picture."
        accept="image/*"
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? opened.source.name : null}
      />

      {error && (
        <ToolError>
          {error}
          {error === NOT_A_PICTURE && <> <a className="underline" href="/apps/heic-to-jpg/">Open HEIC to JPG</a></>}
        </ToolError>
      )}

      {isShown && (
        <section data-result className="grid gap-5 rounded-2xl bg-white p-4 sm:p-6">
          <CoverBar
            style={style}
            squares={squares}
            count={covers.length}
            onStyle={restyle}
            onSquares={setSquares}
            onAdd={() => add(around({ x: 0.5, y: 0.5 }, FACE_SIZED.w, FACE_SIZED.h))}
            onSave={() => void save()}
          />
          {note && <p className="m-0 font-medium text-amber-800" role="status">{note}</p>}
          <div className="sheet-table">
            <div className="sheet">
              <canvas ref={canvas} role="img" aria-label={`${opened.source.name}, with ${covers.length} ${covers.length === 1 ? "part" : "parts"} covered`} className="rounded-lg" style={{ maxHeight: "82vh" }} />
              <BoxLayer
                boxes={covers}
                selected={selected}
                onSelect={select}
                onChange={(box) => setCovers((all) => all.map((cover) => (cover.id === box.id ? box : cover)))}
                onRemove={(id) => setCovers((all) => all.filter((cover) => cover.id !== id))}
                onAdd={add}
                tapSize={FACE_SIZED}
                label={({ effect }, i) => `${effectNames[effect]}, box ${i + 1} of ${covers.length}`}
              />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
