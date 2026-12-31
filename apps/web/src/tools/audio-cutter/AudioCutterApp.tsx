import { useEffect, useRef, useState } from "react";
import { Scissors } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import type { Piece } from "@/components/tools/piece/piece";
import { PiecePicker } from "@/components/tools/piece/PiecePicker";
import { formatTime } from "@/components/tools/piece/time";
import { usePlayer } from "@/components/tools/piece/use-player";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { AudioResult } from "./AudioResult";
import { cutAudio, type Cut } from "./cut-audio";
import { readAudio, troubleOf, type AudioInfo } from "./open-audio";
import { loudestOf } from "./peaks";
import { readPeaks } from "./read-peaks";
import { Waveform } from "./Waveform";
import { precisionNote, troubles } from "./words";
import "./audio-cutter.css";

type Opened = { file: File; url: string; info: AudioInfo; peaks: Float32Array | null; loudest: number };
type Result = Cut & { url: string };

export default function AudioCutterApp() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [piece, setPiece] = useState<Piece>({ start: 0, end: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [isWriting, setWriting] = useState(false);
  /** Goes up with every new file and every new mark, so an answer about the old ones is known to be late. */
  const round = useRef(0);
  const player = usePlayer();
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  useLanding(isShown);

  useEffect(() => () => { if (opened) URL.revokeObjectURL(opened.url); }, [opened]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => () => { round.current++; }, []);

  async function open(file: File) {
    const mine = ++round.current;
    const isLate = () => mine !== round.current;
    setError("");
    await trip.start(file.name, "Listening to it");
    try {
      const info = await readAudio(file);
      const peaks = await readPeaks(file, info.seconds, (share) => { if (!isLate()) trip.goTo(share); }, isLate);
      if (isLate()) return;
      await trip.arrive();
      setResult(null);
      setPiece({ start: 0, end: info.seconds });
      setOpened({ file, info, peaks, loudest: peaks ? loudestOf(peaks) : 0, url: URL.createObjectURL(file) });
      trip.rest();
    } catch (reason) {
      if (isLate()) return;
      setError(troubles[troubleOf(reason)]);
      await trip.giveBack();
    }
  }

  async function cut() {
    if (!opened) return;
    const mine = round.current;
    setError("");
    setResult(null);
    setWriting(true);
    try {
      const made = await cutAudio(opened.file, piece);
      if (mine === round.current) setResult({ ...made, url: URL.createObjectURL(made.file) });
    } catch {
      if (mine === round.current) setError(troubles.other);
    }
    setWriting(false);
  }

  // A result that no longer matches the marks, ready or on its way, would be saved by mistake.
  function mark(next: Piece) {
    round.current++;
    setPiece(next);
    setResult(null);
  }

  useHandedFile((file) => void open(file));

  return (
    <>
      <DropZone
        kind="tape"
        title="Drop a song or a recording here"
        hint="Mark the part you want on its waveform and save only that."
        accept={acceptOf("audio-cutter")}
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? opened.file.name : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="tune-card" key={opened.url}>
          <audio ref={player.attach} src={opened.url} preload="auto" />
          <div className="tune-head">
            <h2>{[opened.info.artist, opened.info.title].filter(Boolean).join(", ") || opened.file.name}</h2>
            <p>{formatTime(opened.info.seconds, 0)} long</p>
          </div>
          {!player.canPlay && <p className="tune-note" role="status">This browser cannot play this file. You can still mark the times and cut it.</p>}
          {!opened.peaks && <p className="tune-note" role="status">This browser cannot draw the sound of this file, so the strip is level. Mark by ear or by time.</p>}
          <PiecePicker seconds={opened.info.seconds} piece={piece} onPiece={mark} player={player} decimals={2} strip={(from, to, kept) => <Waveform peaks={opened.peaks} loudest={opened.loudest} from={from} to={to} piece={kept} />} />
          <div className="tune-save">
            <button type="button" className="btn" disabled={isWriting} onClick={() => void cut()}><Scissors size={19} aria-hidden="true" />{isWriting ? "Cutting" : "Cut this piece"}</button>
            <p className="tune-note">{precisionNote(opened.info.codec)}</p>
          </div>
        </section>
      )}

      {isShown && result && <AudioResult result={result} />}
    </>
  );
}
