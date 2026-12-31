/** Listens through a recording and keeps its peaks. A piece at a time, so an hour does not hold the page. */
import { load } from "./open-audio";
import { addPeaks, emptyPeaks } from "./peaks";

/** Past these, a browser without a decoder of its own gets a plain bar: the whole file would be decoded at once. */
const [WHOLE_BYTES, WHOLE_SECONDS] = [100e6, 20 * 60];
const WHOLE_RATE = 22_050;
/** The longest the page goes without a chance to draw. */
const BREATH_MS = 60;

const breathe = () => new Promise((resolve) => setTimeout(resolve));

/** Null when this browser cannot read the sound. The piece can still be marked and cut. */
export async function readPeaks(file: File, seconds: number, onShare: (share: number) => void, isLate: () => boolean): Promise<Float32Array | null> {
  const { ALL_FORMATS, AudioSampleSink, BlobSource, Input } = await load();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) return null;
    if (!(await track.canDecode().catch(() => false))) return decodeWhole(file, seconds);
    const peaks = emptyPeaks(seconds);
    let room = new Float32Array(0);
    let since = performance.now();
    for await (const sample of new AudioSampleSink(track).samples()) {
      if (isLate()) {
        sample.close();
        return null;
      }
      if (room.length < sample.numberOfFrames) room = new Float32Array(sample.numberOfFrames);
      const channel = room.subarray(0, sample.numberOfFrames);
      for (let planeIndex = 0; planeIndex < sample.numberOfChannels; planeIndex++) {
        sample.copyTo(channel, { planeIndex, format: "f32-planar" });
        addPeaks(peaks, channel, sample.timestamp, sample.sampleRate);
      }
      const reached = sample.timestamp;
      sample.close();
      if (performance.now() - since > BREATH_MS) {
        onShare(Math.min(1, reached / seconds));
        await breathe();
        since = performance.now();
      }
    }
    return peaks;
  } catch {
    // Half a waveform would mislead. The other way of reading it may still work.
    return decodeWhole(file, seconds);
  } finally {
    input.dispose();
  }
}

/** For Safari before 26, which has no decoder that takes a piece at a time. */
async function decodeWhole(file: File, seconds: number): Promise<Float32Array | null> {
  if (file.size > WHOLE_BYTES || seconds > WHOLE_SECONDS || typeof OfflineAudioContext === "undefined") return null;
  try {
    const sound = await new OfflineAudioContext(1, 1, WHOLE_RATE).decodeAudioData(await file.arrayBuffer());
    const peaks = emptyPeaks(seconds);
    for (let channel = 0; channel < sound.numberOfChannels; channel++) addPeaks(peaks, sound.getChannelData(channel), 0, sound.sampleRate);
    return peaks;
  } catch {
    return null;
  }
}
