import { longDate, personText } from "./format";
import type { Mail, Person } from "./model";

const EXPLAINED = {
  item: "A calendar or contact item, not an email. This is what it holds.",
  tnef: "A winmail.dat: the attachments, and what else Outlook packed with them.",
  mail: "",
};

export function MailHeader({ mail }: { mail: Mail }) {
  const rows: [string, Person[]][] = [["From", mail.from], ["To", mail.to], ["Cc", mail.cc], ["Bcc", mail.bcc]];
  return (
    <header className="mail-head">
      <h2 dir="auto">{mail.subject || "(no subject)"}</h2>
      {EXPLAINED[mail.kind] && <p>{EXPLAINED[mail.kind]}</p>}
      <dl>
        {rows.filter(([, people]) => people.length > 0).map(([label, people]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{people.map((person, i) => <span key={i}>{personText(person)}</span>)}</dd>
          </div>
        ))}
        {mail.date && (
          <div>
            <dt>Date</dt>
            <dd><time dateTime={new Date(mail.date.at).toISOString()} title={mail.date.written ? `As sent: ${mail.date.written}` : "The file does not record the sender's time zone"}>{longDate(mail.date.at)}</time></dd>
          </div>
        )}
        {mail.details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
