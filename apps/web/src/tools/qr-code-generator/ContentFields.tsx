import { Choice } from "@/components/tools/Choice";
import { linkOf, type Contact, type Fields, type Kind, type Wifi } from "./content";

type Props = { kind: Kind; fields: Fields; onFields: (fields: Fields) => void };

const SECURITY = [{ value: "WPA", label: "WPA, the usual" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "No password" }] as const;
const CARD: { field: keyof Contact; label: string; type: string }[] = [
  { field: "name", label: "Name", type: "text" },
  { field: "phone", label: "Phone", type: "tel" },
  { field: "email", label: "Email", type: "email" },
  { field: "company", label: "Company", type: "text" },
  { field: "website", label: "Website", type: "text" },
];

export function ContentFields({ kind, fields, onFields }: Props) {
  const { wifi, contact } = fields;
  const setWifi = (change: Partial<Wifi>) => onFields({ ...fields, wifi: { ...wifi, ...change } });

  if (kind === "link") {
    const link = linkOf(fields.link);
    return (
      <div className="qr-fields">
        <Field label="Where it goes" type="url" value={fields.link} onValue={(value) => onFields({ ...fields, link: value })} placeholder="example.com/menu" />
        {link !== fields.link.trim() && <p>It opens {link}</p>}
      </div>
    );
  }
  if (kind === "wifi") {
    return (
      <div className="qr-fields">
        <Field label="Network name, exactly as it shows" value={wifi.name} onValue={(name) => setWifi({ name })} />
        {wifi.security !== "nopass" && <Field label="Password" value={wifi.password} onValue={(password) => setWifi({ password })} />}
        <Choice legend="Security" value={wifi.security} options={SECURITY} onChange={(security) => setWifi({ security })} />
        <label className="qr-check"><input type="checkbox" checked={wifi.isHidden} onChange={(event) => setWifi({ isHidden: event.target.checked })} />The network is hidden</label>
      </div>
    );
  }
  if (kind === "contact") {
    return (
      <div className="qr-fields is-card">
        {CARD.map(({ field, label, type }) => <Field key={field} label={label} type={type} value={contact[field]} onValue={(value) => onFields({ ...fields, contact: { ...contact, [field]: value } })} />)}
      </div>
    );
  }
  return (
    <div className="qr-fields">
      <label>Your text<textarea rows={4} value={fields.text} onChange={(event) => onFields({ ...fields, text: event.target.value })} /></label>
    </div>
  );
}

type FieldProps = { label: string; type?: string; value: string; onValue: (value: string) => void; placeholder?: string };

function Field({ label, type = "text", value, onValue, placeholder }: FieldProps) {
  return <label>{label}<input type={type} value={value} onChange={(event) => onValue(event.target.value)} placeholder={placeholder} autoComplete="off" autoCapitalize={type === "text" ? undefined : "none"} spellCheck={false} /></label>;
}
