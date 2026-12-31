import { useEffect, useRef, useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import type { Piece } from "@/components/tools/piece/piece";
import { PiecePicker } from "@/components/tools/piece/PiecePicker";
import { usePlayer } from "@/components/tools/piece/use-player";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { cutVideo, type CutResult } from "./cut-video";
import { FrameStrip } from "./FrameStrip";
import { openVideo, troubleOf, type Video } from "./open-video";
import { SaveBar } from "./SaveBar";
import { TrimResult } from "./TrimResult";
import { useKeyFrame } from "./use-key-frame";
import { troubles } from "./words";
import "./trim-video.css";

type Opened = { file: File; url: string; video: Video };
type Result = CutResult & { url: string };

export default function TrimVideoApp() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [piece, setPiece] = useState<Piece>({ start: 0, end: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  /** How far the writing has got, or null when nothing is being written. */
  const [share, setShare] = useState<number | null>(null);
  const stopper = useRef<AbortController | null>(null);
  /** Goes up with every new file, so an answer about the old one is known to be late. */
  const round = useRef(0);
  const player = usePlayer();
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  const found = useKeyFrame(opened?.video ?? null, piece.start);
  useLanding(isShown);

  useEffect(() => () => { if (opened) { URL.revokeObjectURL(opened.url); opened.video.close(); } }, [opened]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => () => { round.current++; stopper.current?.abort(); }, []);

  async function open(file: File) {
    const mine = ++round.current;
    stopper.current?.abort();
    setError("");
    await trip.start(file.name, "Opening the video");
    try {
      const video = await openVideo(file);
      if (mine !== round.current) return video.close();
      await trip.arrive();
      setResult(null);
      setPiece({ start: 0, end: video.seconds });
      setOpened({ file, video, url: URL.createObjectURL(file) });
      trip.rest();
    } catch (reason) {
      if (mine !== round.current) return;
      setError(troubles[troubleOf(reason)]);
      await trip.giveBack();
    }
  }

  async function write(isExact: boolean) {
    if (!opened) return;
    const control = (stopper.current = new AbortController());
    setError("");
    setResult(null);
    setShare(0);
    // A phone that goes to sleep stops half way.
    const awake = await navigator.wakeLock?.request("screen").catch(() => null);
    try {
      const onProgress = (done: number) => { if (!control.signal.aborted) setShare(done); };
      const made = await cutVideo(opened.file, piece, { isExact, signal: control.signal, onProgress });
      if (made && !control.signal.aborted) setResult({ ...made, url: URL.createObjectURL(made.file) });
    } catch {
      if (!control.signal.aborted) setError(troubles.other);
    }
    if (stopper.current === control) setShare(null);
    void awake?.release();
  }

  function stop() {
    stopper.current?.abort();
    setShare(null);
  }

  // A result that no longer matches the marks, ready or still being written, would be saved by mistake.
  function mark(next: Piece) {
    stop();
    setPiece(next);
    setResult(null);
  }

  useHandedFile((file) => void open(file));

  return (
    <>
      <DropZone
        kind="clip"
        title="Drop the video to cut here"
        hint="Mark where it should start and end. Nothing is written again, so it takes seconds."
        accept={`video/*,${acceptOf("trim-video")}`}
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? opened.file.name : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="trim-card" key={opened.url}>
          <video ref={player.attach} src={opened.url} playsInline preload="auto" aria-label="Your video" onClick={() => player.playPiece(piece)} />
          {!player.canPlay && <p className="trim-muted" role="status">This browser cannot play this video. You can still mark the times and cut it.</p>}
          <PiecePicker seconds={opened.video.seconds} piece={piece} onPiece={mark} player={player} decimals={1} strip={(from, to) => <FrameStrip track={opened.video.track} from={from} to={to} />} />
          <SaveBar video={opened.video} found={found} share={share} onSave={(isExact) => void write(isExact)} onStop={stop} />
        </section>
      )}

      {isShown && result && <TrimResult result={result} />}
    </>
  );
}
