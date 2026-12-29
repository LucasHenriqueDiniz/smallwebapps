import exifr from "exifr";
import { describe, expect, it } from "vitest";
import { formatAltitude, toDms } from "./gps";

/** A TIFF with nothing but the height of the place: the reference byte, and the height in metres. */
function tiffAt(reference: number, metres: number): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(64));
  const GPS_AT = 26;
  const HEIGHT_AT = 56;
  const entry = (at: number, tag: number, type: number, value: (at: number) => void) => {
    view.setUint16(at, tag);
    view.setUint16(at + 2, type);
    view.setUint32(at + 4, 1);
    value(at + 8);
  };
  view.setUint32(0, 0x4d4d002a);
  view.setUint32(4, 8);
  view.setUint16(8, 1);
  entry(10, 0x8825, 4, (at) => view.setUint32(at, GPS_AT));
  view.setUint16(GPS_AT, 2);
  entry(GPS_AT + 2, 5, 1, (at) => view.setUint8(at, reference));
  entry(GPS_AT + 14, 6, 5, (at) => view.setUint32(at, HEIGHT_AT));
  view.setUint32(HEIGHT_AT, metres);
  view.setUint32(HEIGHT_AT + 4, 1);
  return view.buffer;
}

describe("toDms", () => {
  it("writes the coordinate with its side of the world", () => {
    expect(toDms(-23.55042, "latitude")).toBe(`23° 33' 1.5" S`);
    expect(toDms(2.2945, "longitude")).toBe(`2° 17' 40.2" E`);
  });

  it("carries seconds that round to 60 into the minutes and the degrees", () => {
    expect(toDms(10 + 59.99 / 3600, "latitude")).toBe(`10° 1' 0.0" N`);
    expect(toDms(-(9 + 3599.99 / 3600), "longitude")).toBe(`10° 0' 0.0" W`);
  });
});

describe("formatAltitude", () => {
  it.each([[0, "430.0m"], [1, "-430.0m"]])("reads the reference %i as exifr hands it over", async (reference, written) => {
    const data = await exifr.parse(tiffAt(reference, 430), { tiff: true, gps: true });
    expect(formatAltitude(data.GPSAltitude, data.GPSAltitudeRef)).toBe(written);
  });

  it("takes a photo without the reference as above the sea", () => {
    expect(formatAltitude(12)).toBe("12.0m");
  });
});
