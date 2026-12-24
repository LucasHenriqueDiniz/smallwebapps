/**
 * The files the site is about, drawn as things lying on a desk: a scanned page,
 * a printed photo, one with words in it, one of a person and a Takeout archive. Decorative, so hidden from
 * assistive technology; whatever holds one carries the words.
 */
export type FileObjectKind = "scan" | "photo" | "sign" | "portrait" | "takeout";

const TEXT_LINES = [118, 132, 96, 126, 110, 134, 70];
const TAKEOUT_BARS = [14, 24, 18, 34, 28];
const ZIP_TEETH = 10;

const Scan = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    <path d="M6 3h122l39 38v169a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z" fill="#fff" />
    <path d="M128 3l39 38h-35a4 4 0 0 1-4-4z" fill="#d9e2f3" />
    <g transform="rotate(-1.4 85 108)">
      <rect x="20" y="26" width="76" height="11" rx="2" fill="#101a33" />
      <rect x="20" y="44" width="44" height="5" rx="2" fill="#8c98b4" />
      {TEXT_LINES.map((width, i) => (
        <rect key={i} x="20" y={68 + i * 13} width={width} height="5" rx="2" fill="#b3bfd6" />
      ))}
      <circle cx="122" cy="178" r="20" fill="none" stroke="#6a3fd0" strokeWidth="3" opacity=".75" />
      <path d="M110 178h24M114 171h16M114 185h16" stroke="#6a3fd0" strokeWidth="2.5" strokeLinecap="round" opacity=".75" />
      <path d="M20 184c10-14 14-14 13-2s6 6 12-4 6 8 16 1" fill="none" stroke="#1763d1" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  </svg>
);

const Photo = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <rect width="210" height="170" rx="4" fill="#fff" />
    <rect x="10" y="10" width="190" height="136" fill="#ffc48a" />
    <circle cx="146" cy="66" r="22" fill="#fff3df" />
    <path d="M10 104c30-26 48-34 70-14s38 20 60-2 40-22 60-8v66H10z" fill="#e0782f" />
    <path d="M10 126c34-20 66-18 94-4s62 12 96-6v30H10z" fill="#8d3608" />
    <path d="M52 124v-22m-7 6l7-9 7 9m-15 8l8-10 8 10" stroke="#5b2205" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <text x="190" y="138" textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="11" fontWeight="700" fill="#ffe08a">14 08 26</text>
  </svg>
);

const Sign = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <rect width="210" height="170" rx="4" fill="#fff" />
    <rect x="10" y="10" width="190" height="136" fill="#a9d2ff" />
    <path d="M10 92l44-40 34 30 40-46 72 62v48H10z" fill="#5f83bd" />
    <path d="M10 118c50-22 130-20 190-2v30H10z" fill="#2f7a4c" />
    <path d="M62 60v86M148 60v86" stroke="#5b3016" strokeWidth="9" />
    <path d="M36 30h132l14 17-14 17H36z" fill="#8a4b22" /><rect x="40" y="72" width="130" height="42" rx="4" fill="#8a4b22" />
    <g fill="#fff4dc" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800">
      <text x="46" y="55" fontSize="22">LAKE TRAIL</text>
      <text x="50" y="91" fontSize="15">2.4 km</text>
      <text x="50" y="108" fontSize="15">No camping</text>
    </g>
  </svg>
);

const Portrait = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <rect width="210" height="170" rx="4" fill="#fff" />
    <rect x="10" y="10" width="190" height="136" fill="#8fd0c6" />
    <path d="M10 10h60v136H10z" fill="#7bc0b6" />
    <rect x="24" y="26" width="32" height="44" rx="3" fill="#fff4dc" /><path d="M30 60l8-14 7 9 5-6 2 11z" fill="#e0782f" />
    <path d="M58 146c2-34 22-48 50-48s48 14 50 48z" fill="#c4501a" />
    <path d="M96 84h24v20c-6 8-18 8-24 0z" fill="#d99a6c" />
    <path d="M78 62c-4-34 14-46 32-46s34 14 29 48c-2 12-6 16-6 16H84s-5-8-6-18z" fill="#3b2418" />
    <ellipse cx="108" cy="64" rx="22" ry="27" fill="#efb68b" />
    <path d="M85 54c10-2 22-8 27-18 4 9 11 14 19 17 0-22-10-31-23-31S85 32 85 54z" fill="#3b2418" />
    <circle cx="100" cy="64" r="2.6" fill="#101a33" /><circle cx="117" cy="64" r="2.6" fill="#101a33" />
    <path d="M100 77c4 5 12 5 16 0" fill="none" stroke="#9c4a2c" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

const Takeout = () => (
  <svg className="file-object" viewBox="0 0 190 176" aria-hidden="true">
    <path d="M4 24a8 8 0 0 1 8-8h52l16 16h98a8 8 0 0 1 8 8v124a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8z" fill="#a01630" />
    <path d="M4 48h182v116a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8z" fill="#d42a46" />
    {Array.from({ length: ZIP_TEETH }, (_, i) => (
      <rect key={i} x={i % 2 ? 95 : 86} y={48 + i * 9} width="9" height="5" fill="#ffd3da" />
    ))}
    <rect x="84" y="136" width="22" height="26" rx="6" fill="#fff" />
    <rect x="91" y="146" width="8" height="10" rx="2" fill="#d42a46" />
    <rect x="18" y="64" width="52" height="60" rx="4" fill="#fff" />
    {TAKEOUT_BARS.map((height, i) => (
      <rect key={i} x={25 + i * 8} y={114 - height} width="5" height={height} rx="1.5" fill="#c51f3a" />
    ))}
  </svg>
);

const drawings = { scan: Scan, photo: Photo, sign: Sign, portrait: Portrait, takeout: Takeout };

export function FileObject({ kind }: { kind: FileObjectKind }) {
  const Drawing = drawings[kind];
  return <Drawing />;
}
