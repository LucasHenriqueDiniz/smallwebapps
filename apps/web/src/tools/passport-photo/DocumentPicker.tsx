import { ExternalLink } from "lucide-react";
import { DOCUMENTS, OTHER, type OtherSize, type PhotoDocument } from "./documents";

type Props = {
  id: string;
  /** Null while the size typed is not one a photo can have. */
  doc: PhotoDocument | null;
  other: OtherSize;
  onId: (id: string) => void;
  onOther: (other: OtherSize) => void;
};

const COUNTRIES = [...new Set(DOCUMENTS.map((doc) => doc.country))].sort((a, b) => (a === "United States" ? -1 : b === "United States" ? 1 : a.localeCompare(b)));

export function DocumentPicker({ id, doc, other, onId, onOther }: Props) {
  return (
    <div className="pp-pick">
      <div className="pp-fields">
        <label>
          Which photo is it for?
          <select value={id} onChange={(event) => onId(event.target.value)}>
            {COUNTRIES.map((country) => (
              <optgroup key={country} label={country}>
                {DOCUMENTS.filter((one) => one.country === country).map((one) => <option key={one.id} value={one.id}>{country}: {one.name}</option>)}
              </optgroup>
            ))}
            <option value={OTHER}>Other size</option>
          </select>
        </label>
        {id === OTHER && <OtherFields other={other} onOther={onOther} />}
      </div>
      {doc && id !== OTHER && <Rules doc={doc} />}
      {!doc && <p className="m-0 font-medium text-amber-800" role="status">Type a width and a height between 15 and 200 mm.</p>}
    </div>
  );
}

function OtherFields({ other, onOther }: Pick<Props, "other" | "onOther">) {
  const field = (side: "width" | "height", label: string) => (
    <label className="pp-side">
      {label}
      <input type="number" inputMode="decimal" min="0" step="any" value={Number.isNaN(other[side]) ? "" : other[side]} onChange={(event) => onOther({ ...other, [side]: event.target.valueAsNumber })} />
    </label>
  );
  return (
    <>
      {field("width", "Width")}
      {field("height", "Height")}
      <label className="pp-side">
        Unit
        <select value={other.unit} onChange={(event) => onOther({ ...other, unit: event.target.value as OtherSize["unit"] })}>
          <option value="mm">mm</option>
          <option value="in">inches</option>
        </select>
      </label>
    </>
  );
}

function Rules({ doc }: { doc: PhotoDocument }) {
  const [min, max] = doc.head ?? [];
  const head = doc.head && (doc.unit === "px" ? `${Math.round((min! / doc.height) * 100)} to ${Math.round((max! / doc.height) * 100)}% of the height` : `${Math.round(min!)} to ${Math.round(max!)} mm`);
  return (
    <div className="pp-rules">
      {doc.refused && <p className="pp-refused">{doc.refused}</p>}
      <dl>
        <div><dt>Size</dt><dd>{doc.size}</dd></div>
        {head && <div><dt>Head, chin to top</dt><dd>{head}</dd></div>}
        <div><dt>Background</dt><dd>{doc.background}</dd></div>
      </dl>
      {doc.rules.length > 0 && <ul>{doc.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>}
      <p className="pp-sources">
        {doc.sources.map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname.replace(/^www\./, "")}<ExternalLink size={14} aria-hidden="true" /></a>
        ))}
        <span>Read 31 December 2026. Rules change.</span>
      </p>
    </div>
  );
}
