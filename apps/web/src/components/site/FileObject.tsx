/**
 * The files the site is about, drawn as things lying on a desk: a scanned page,
 * one with a lock on it, one waiting for a signature, a printed photo, one with
 * words in it, one with words blacked out, a few pages being put in order, one of a person, a Takeout archive, a list of people, a chat, a video, a tape, an address card, an envelope and a record.
 * Decorative, so hidden from assistive technology; whatever holds one carries the words.
 */
export type FileObjectKind = "scan" | "redacted" | "pages" | "locked" | "contract" | "photo" | "sign" | "portrait" | "takeout" | "people" | "chat" | "clip" | "tape" | "card" | "envelope" | "record";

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

/** `isOpen` lifts the shackle: what the tool gives back. */
export const Padlock = ({ isOpen = false }: { isOpen?: boolean }) => (
  <>
    <path d={isOpen ? "M14 38V20a18 18 0 0 1 35-6" : "M14 38V24a18 18 0 0 1 36 0v14"} fill="none" stroke="#8c98b4" strokeWidth="9" strokeLinecap="round" />
    <rect x="2" y="34" width="60" height="48" rx="10" fill="#ff9142" />
    <circle cx="32" cy="54" r="7" fill="#6b2c00" /><path d="M29 55h6l3 15H26z" fill="#6b2c00" />
  </>
);

const Paper = () => (
  <>
    <path d="M6 3h122l39 38v169a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z" fill="#fff" />
    <path d="M128 3l39 38h-35a4 4 0 0 1-4-4z" fill="#d9e2f3" />
    <rect x="20" y="26" width="76" height="11" rx="2" fill="#101a33" />
    <rect x="20" y="44" width="44" height="5" rx="2" fill="#8c98b4" />
  </>
);

const Locked = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    <Paper />
    {TEXT_LINES.map((width, i) => <rect key={i} x="20" y={68 + i * 13} width={width} height="5" rx="2" fill="#d9e2f3" />)}
    <g transform="translate(47 88) scale(1.2)"><Padlock /></g>
  </svg>
);

/** A page with two of its lines blacked out, and the marker that did it. */
const Redacted = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    <Paper />
    {TEXT_LINES.map((width, i) => <rect key={i} x="20" y={68 + i * 14} width={width} height="5" rx="2" fill="#b3bfd6" />)}
    <rect x="54" y="78" width="88" height="14" rx="3" fill="#101a33" />
    <rect x="20" y="120" width="70" height="14" rx="3" fill="#101a33" />
    <g transform="translate(92 127) rotate(38)">
      <path d="M0 0l12-9v18z" fill="#101a33" />
      <rect x="12" y="-11" width="14" height="22" fill="#c9d5ec" /><rect x="26" y="-13" width="56" height="26" rx="6" fill="#6a3fd0" />
      <rect x="40" y="-13" width="10" height="26" fill="#cbb8ff" />
    </g>
  </svg>
);

const SHEETS: [x: number, y: number, turn: number, color: string][] = [[14, 30, -9, "#cbb8ff"], [52, 14, 0, "#a9d2ff"], [92, 40, 11, "#ffd34d"]];

/** Three pages out of order, each with its number. */
const Pages = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    {SHEETS.map(([x, y, turn, color], i) => (
      <g key={color} transform={`translate(${x} ${y + i * 10}) rotate(${turn} 34 60)`}>
        <rect width="68" height="140" rx="6" fill="#fff" stroke="#d9e2f3" strokeWidth="2" />
        <rect x="9" y="11" width="50" height="42" rx="4" fill={color} />
        {[68, 80, 92].map((line) => <rect key={line} x="9" y={line} width="50" height="5" rx="2" fill="#b3bfd6" />)}
        <circle cx="34" cy="118" r="14" fill="#101a33" />
        <text x="34" y="124" textAnchor="middle" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="17" fill="#fff">{[3, 1, 2][i]}</text>
      </g>
    ))}
  </svg>
);

const Contract = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    <Paper />
    {TEXT_LINES.slice(0, 5).map((width, i) => <rect key={i} x="20" y={66 + i * 13} width={width} height="5" rx="2" fill="#b3bfd6" />)}
    <path d="M22 158l8 8m0-8l-8 8" stroke="#6a3fd0" strokeWidth="4" strokeLinecap="round" />
    <rect x="38" y="164" width="104" height="4" rx="2" fill="#101a33" />
    <rect x="38" y="176" width="52" height="5" rx="2" fill="#b3bfd6" />
    <g transform="translate(88 156) rotate(-48)">
      <path d="M0 0l14-8v16z" fill="#ffd9a8" /><path d="M0 0l5-3v6z" fill="#101a33" />
      <rect x="14" y="-8" width="58" height="16" fill="#1763d1" /><rect x="14" y="-3" width="58" height="6" fill="#4b8bea" />
      <rect x="72" y="-8" width="8" height="16" fill="#c9d5ec" /><path d="M80-8h6a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-6z" fill="#e06a86" />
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

const Disc = () => (
  <svg className="file-object" viewBox="0 0 190 176" aria-hidden="true">
    <circle cx="118" cy="88" r="70" fill="#151022" />
    {[60, 50, 40].map((r) => <circle key={r} cx="118" cy="88" r={r} fill="none" stroke="#3a3050" strokeWidth="2.5" />)}
    <circle cx="118" cy="88" r="24" fill="#ffc857" /><circle cx="118" cy="88" r="5" fill="#151022" />
    <rect x="4" y="16" width="128" height="144" rx="10" fill="#a11970" />
    <path d="M4 112c34-34 62 8 92-18 14-12 26-16 36-14v70a10 10 0 0 1-10 10H14a10 10 0 0 1-10-10z" fill="#e0559f" />
    <circle cx="44" cy="58" r="20" fill="#ffc857" />
    <rect x="20" y="136" width="70" height="9" rx="4" fill="#fff" />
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

const FACES: [skin: string, hair: string, back: string][] = [["#efb68b", "#3b2418", "#a9d2ff"], ["#8a5a3c", "#1d1310", "#ffd34d"], ["#f3c9a5", "#c4501a", "#cbb8ff"]];

/** Three people in a list. Two follow back and one does not. */
const People = () => (
  <svg className="file-object" viewBox="0 0 190 176" aria-hidden="true">
    <rect width="190" height="176" rx="16" fill="#fff" />
    {FACES.map(([skin, hair, back], i) => (
      <g key={back} transform={`translate(14 ${12 + i * 53})`}>
        <circle cx="23" cy="23" r="23" fill={back} />
        <path d="M6 38a19 19 0 0 1 34 0 23 23 0 0 1-34 0z" fill="#1f7f42" />
        <path d="M12 24c-3-24 25-24 22 0z" fill={hair} /><ellipse cx="23" cy="23" rx="8.5" ry="10" fill={skin} /><path d="M14 19c5 0 9-2 11-5 2 3 5 5 7 5-1-13-18-13-18 0z" fill={hair} />
        <rect x="58" y="10" width={[62, 46, 56][i]} height="9" rx="2" fill="#101a33" /><rect x="58" y="27" width={[40, 52, 34][i]} height="6" rx="2" fill="#b3bfd6" />
        <circle cx="146" cy="23" r="15" fill={i === 1 ? "#c51f3a" : "#1f7f42"} />
        <path d={i === 1 ? "M140 17l12 12m0-12l-12 12" : "M139 23l5 6 9-11"} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ))}
  </svg>
);

const Chat = () => (
  <svg className="file-object" viewBox="0 0 170 216" aria-hidden="true">
    <rect width="170" height="216" rx="18" fill="#fff" />
    <path d="M0 18A18 18 0 0 1 18 0h134a18 18 0 0 1 18 18v26H0z" fill="#1f7f42" />
    <circle cx="27" cy="22" r="12" fill="#d8f3dc" /><rect x="48" y="13" width="58" height="8" rx="2" fill="#fff" /><rect x="48" y="26" width="34" height="5" rx="2" fill="#a9e4bc" />
    <path d="M14 58h84a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V60z" fill="#e6ecf7" /><rect x="24" y="68" width="66" height="5" rx="2" fill="#8c98b4" /><rect x="24" y="79" width="44" height="5" rx="2" fill="#8c98b4" />
    <path d="M62 104h84a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H72a10 10 0 0 1-10-10z" fill="#bfe9c4" />
    <rect x="70" y="112" width="78" height="38" rx="5" fill="#ffc48a" /><circle cx="132" cy="124" r="6" fill="#fff3df" /><path d="M70 142c14-14 24-12 34-4s26 4 44-6v13a5 5 0 0 1-5 5H75a5 5 0 0 1-5-5z" fill="#e0782f" /><rect x="70" y="156" width="46" height="5" rx="2" fill="#3f7a4e" />
    <path d="M14 178h56a10 10 0 0 1 10 10v4a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10v-12z" fill="#e6ecf7" /><rect x="24" y="187" width="40" height="5" rx="2" fill="#8c98b4" />
  </svg>
);

const HOLES = Array.from({ length: 7 }, (_, i) => 12 + i * 27.5);

/** A strip of film with a dog on a beach in it. */
const Clip = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <rect width="210" height="170" rx="10" fill="#101a33" />
    {HOLES.map((x) => <g key={x} fill="#fff"><rect x={x} y="7" width="15" height="11" rx="3" /><rect x={x} y="152" width="15" height="11" rx="3" /></g>)}
    <rect x="8" y="25" width="194" height="120" rx="4" fill="#8fdcea" />
    <circle cx="164" cy="56" r="15" fill="#fff3df" />
    <path d="M8 88c40-10 60 8 98 2s60-10 96-2v24H8z" fill="#0d7489" /><path d="M8 108c50-10 120-6 194 0v33a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#ffd9a0" />
    <path d="M44 128l5-22c-6-3-10-8-13-13 7 3 11 4 17 4h28l8-15 4 7 13 4-2 8-11 3-6 9 3 15h-7l-4-13H60l-9 13z" fill="#8a4b22" />
    <circle cx="105" cy="85" r="33" fill="#fff" /><path d="M95 68l28 17-28 17z" fill="#0d7489" stroke="#0d7489" strokeWidth="4" strokeLinejoin="round" />
  </svg>
);

/** A card out of an address book, with its letter tabs. */
const AddressCard = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    {["#8fbf2f", "#ffd34d", "#a9d2ff"].map((fill, i) => <rect key={fill} x="178" y={24 + i * 42} width="30" height="34" rx="8" fill={fill} />)}
    <rect width="194" height="170" rx="14" fill="#fff" />
    <path d="M0 14A14 14 0 0 1 14 0h166a14 14 0 0 1 14 14v30H0z" fill="#55780c" />
    <rect x="20" y="17" width="62" height="10" rx="3" fill="#e9f5c9" />
    <circle cx="48" cy="92" r="27" fill="#e9f5c9" />
    <path d="M26 108a24 24 0 0 1 44 0 27 27 0 0 1-44 0z" fill="#55780c" /><ellipse cx="48" cy="83" rx="11" ry="13" fill="#d99a6c" />
    <path d="M36 82c-3-24 27-24 24 0-4-7-18-8-24 0z" fill="#3b2418" />
    <rect x="90" y="74" width="84" height="11" rx="3" fill="#101a33" /><rect x="90" y="93" width="62" height="6" rx="2" fill="#8c98b4" />
    <g fill="#b3bfd6"><rect x="20" y="134" width="120" height="6" rx="2" /><rect x="20" y="148" width="92" height="6" rx="2" /></g>
  </svg>
);

const LOUDNESS = [10, 18, 30, 22, 38, 26, 44, 34, 20, 40, 28, 46, 32, 18, 26, 36, 22, 12];
const SPOKES = [0, 60, 120, 180, 240, 300];

/** A cassette, with the sound of it written on the label. */
const Tape = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <rect width="210" height="170" rx="14" fill="#101a33" />
    <rect x="12" y="12" width="186" height="120" rx="8" fill="#fff" />
    <path d="M12 20a8 8 0 0 1 8-8h170a8 8 0 0 1 8 8v12H12z" fill="#b01e7c" />
    <rect x="24" y="18" width="70" height="7" rx="2" fill="#ffc4e6" />
    {LOUDNESS.map((height, i) => (
      <rect key={i} x={26 + i * 9} y={62 - height / 2} width="5" height={height} rx="2.5" fill={i > 4 && i < 13 ? "#b01e7c" : "#f0c3df"} />
    ))}
    <rect x="34" y="92" width="142" height="32" rx="16" fill="#101a33" />
    {[58, 152].map((x) => (
      <g key={x}>
        <circle cx={x} cy="108" r="12" fill="#fff" />
        {SPOKES.map((turn) => <rect key={turn} x={x - 2} y="96" width="4" height="7" rx="1.5" fill="#101a33" transform={`rotate(${turn} ${x} 108)`} />)}
      </g>
    ))}
    <rect x="82" y="100" width="46" height="16" rx="4" fill="#f0c3df" />
    <path d="M48 170l10-30h94l10 30z" fill="#2a3858" />
    <circle cx="76" cy="156" r="5" fill="#fff" /><circle cx="134" cy="156" r="5" fill="#fff" />
  </svg>
);

/** An opened envelope with the letter half out and a clipped attachment. */
const Envelope = () => (
  <svg className="file-object" viewBox="0 0 210 170" aria-hidden="true">
    <path d="M10 62L105 4l95 58z" fill="#c98f12" />
    <rect x="30" y="26" width="150" height="110" rx="8" fill="#fff" />
    <rect x="46" y="42" width="78" height="10" rx="3" fill="#101a33" />
    <g fill="#b3bfd6"><rect x="46" y="62" width="114" height="6" rx="2" /><rect x="46" y="76" width="100" height="6" rx="2" /><rect x="46" y="90" width="108" height="6" rx="2" /></g>
    <path d="M10 62l95 62 95-62v96a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10z" fill="#f0b429" />
    <path d="M10 162l74-56M200 162l-74-56" fill="none" stroke="#c98f12" strokeWidth="4" strokeLinecap="round" />
    <path d="M152 20v34a9 9 0 0 0 18 0V18a14 14 0 0 0-28 0v40" fill="none" stroke="#8c98b4" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

const drawings = { card: AddressCard, scan: Scan, redacted: Redacted, pages: Pages, locked: Locked, contract: Contract, photo: Photo, sign: Sign, portrait: Portrait, takeout: Takeout, people: People, chat: Chat, clip: Clip, tape: Tape, envelope: Envelope, record: Disc };

export function FileObject({ kind }: { kind: FileObjectKind }) {
  const Drawing = drawings[kind];
  return <Drawing />;
}
