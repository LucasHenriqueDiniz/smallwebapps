import { useState } from "react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { useHandedFile } from "@/lib/use-handed-file";
import { formatExposure } from "./exposure";
import { fileFacts } from "./file-facts";
import { isWebp, webpExif } from "./webp-exif";

/** The decoded size, or null when the browser cannot decode the format. */
function decodePixels(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

interface ExifSection {
  title: string;
  fields: { label: string; value: string }[];
}

function toDMS(decimal: number, isLat: boolean): string {
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFull = (abs - deg) * 60;
  const min = Math.floor(minFull);
  const sec = ((minFull - min) * 60).toFixed(1);
  const dir = isLat ? (decimal >= 0 ? "N" : "S") : (decimal >= 0 ? "E" : "W");
  return `${deg}° ${min}' ${sec}" ${dir}`;
}

export default function ExifViewerApp() {
  const [sections, setSections] = useState<ExifSection[]>([]);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [copied, setCopied] = useState(false);
  const [noExif, setNoExif] = useState(false);

  const trip = useTrip();
  const [isRead, setRead] = useState(false);
  useLanding(isRead);

  async function show(found: ExifSection[]) {
    await trip.arrive();
    setSections(found);
    setRead(true);
    trip.rest();
  }

  async function processFile(file: File) {
    setError("");
    setRead(false);
    setSections([]);
    setNoExif(false);
    setFileName(file.name);
    await trip.start(file.name, "Reading what the camera wrote");
    const pixels = await decodePixels(file);
    // Every image has these, EXIF or not: a PNG screenshot still has a size,
    // a type and dimensions.
    const fileSection: ExifSection = { title: "File", fields: fileFacts(file, pixels) };
    try {
      const exifr = (await import("exifr")).default;
      const source = (await isWebp(file)) ? webpExif(new Uint8Array(await file.arrayBuffer())) : file;
      // Without ihdr: false a PNG's own header counts as data, and one with no EXIF is never told so.
      const data = source && await exifr.parse(source, { tiff: true, exif: true, gps: true, iptc: false, ihdr: false });
      if (!data || Object.keys(data).length === 0) {
        await show([fileSection]);
        setNoExif(true);
        return;
      }

      const camera: ExifSection = { title: "Camera", fields: [] };
      if (data.Make) camera.fields.push({ label: "Make", value: String(data.Make) });
      if (data.Model) camera.fields.push({ label: "Model", value: String(data.Model) });
      if (data.LensModel) camera.fields.push({ label: "Lens", value: String(data.LensModel) });
      if (data.Software) camera.fields.push({ label: "Software", value: String(data.Software) });

      const image: ExifSection = { title: "Image", fields: [] };
      if (data.ImageWidth) image.fields.push({ label: "Width", value: `${data.ImageWidth}px` });
      if (data.ImageHeight) image.fields.push({ label: "Height", value: `${data.ImageHeight}px` });
      if (data.ColorSpace) image.fields.push({ label: "Color Space", value: String(data.ColorSpace) });
      if (data.BitsPerSample) image.fields.push({ label: "Bits per Sample", value: String(data.BitsPerSample) });
      if (data.Orientation) image.fields.push({ label: "Orientation", value: String(data.Orientation) });

      const exposure: ExifSection = { title: "Exposure", fields: [] };
      if (data.ExposureTime) exposure.fields.push({ label: "Exposure Time", value: formatExposure(data.ExposureTime) });
      if (data.FNumber) exposure.fields.push({ label: "Aperture", value: `f/${data.FNumber}` });
      if (data.ISO) exposure.fields.push({ label: "ISO", value: String(data.ISO) });
      if (data.FocalLength) exposure.fields.push({ label: "Focal Length", value: `${data.FocalLength}mm` });
      if (data.Flash !== undefined) exposure.fields.push({ label: "Flash", value: String(data.Flash) });
      if (data.WhiteBalance !== undefined) exposure.fields.push({ label: "White Balance", value: String(data.WhiteBalance) });

      const dates: ExifSection = { title: "Dates", fields: [] };
      if (data.DateTimeOriginal) dates.fields.push({ label: "Date Taken", value: String(data.DateTimeOriginal) });
      if (data.CreateDate) dates.fields.push({ label: "Create Date", value: String(data.CreateDate) });
      if (data.ModifyDate) dates.fields.push({ label: "Modify Date", value: String(data.ModifyDate) });

      const gps: ExifSection = { title: "GPS", fields: [] };
      if (data.latitude !== undefined && data.longitude !== undefined) {
        gps.fields.push({ label: "Latitude", value: `${data.latitude.toFixed(6)} (${toDMS(data.latitude, true)})` });
        gps.fields.push({ label: "Longitude", value: `${data.longitude.toFixed(6)} (${toDMS(data.longitude, false)})` });
        gps.fields.push({ label: "Google Maps", value: `https://maps.google.com/?q=${data.latitude},${data.longitude}` });
      }
      if (data.GPSAltitude) gps.fields.push({ label: "Altitude", value: `${data.GPSAltitude.toFixed(1)}m` });

      await show([fileSection, camera, image, exposure, dates, gps].filter(s => s.fields.length > 0));
    } catch (reason) {
      if (pixels) {
        await show([fileSection]);
        setError(reason instanceof Error ? reason.message : "Could not read EXIF data.");
        return;
      }
      setError("This file could not be read as a photo. Try a JPEG, TIFF, PNG or WebP file.");
      await trip.giveBack();
      setSections([fileSection]);
    }
  }

  useHandedFile(processFile);

  function copyAll() {
    const json = JSON.stringify(
      Object.fromEntries(sections.map(s => [s.title, Object.fromEntries(s.fields.map(f => [f.label, f.value]))])),
      null, 2
    );
    navigator.clipboard.writeText(json).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <>
      <DropZone
        kind="photo"
        title="Drop a photo here"
        hint="See the camera, the date and, if the phone saved it, the place. JPEG and TIFF files carry the most."
        accept="image/*"
        onFile={processFile}
        trip={trip}
        file={isRead ? fileName : null}
      >
        {sections.length > 0 && <button type="button" onClick={copyAll} className="btn btn-quiet">{copied ? "Copied" : "Copy all as JSON"}</button>}
      </DropZone>

      {error && <ToolError>{error}</ToolError>}
      {noExif && (
        <p className="m-0 rounded-2xl bg-white p-6 text-slate-600">
          No EXIF data in this file. Screenshots, and photos that passed through an app that strips
          metadata, usually carry none; the file details below still apply.
        </p>
      )}

      {sections.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((section) => (
            <section key={section.title} data-result className="rounded-2xl bg-white p-6">
              <h3 className="mb-3 mt-0 text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{section.title}</h3>
              <dl className="space-y-2">
                {section.fields.map(({ label, value }) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="shrink-0 text-slate-600">{label}</dt>
                    <dd className="text-right text-slate-800 break-all">
                      {value.startsWith("https://maps") ? (
                        <a href={value} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Open in Maps</a>
                      ) : value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
