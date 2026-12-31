import { addressLine, sayBirthday, type Contact, type Entry } from "./contact";
import "./contacts.css";

const Entries = ({ entries }: { entries: Entry[] }) => (
  <>
    {entries.map(({ value, type }, i) => <div key={i}>{value}{type && <small> {type}</small>}</div>)}
  </>
);

/** A table on a wide screen, and a card for each person on a narrow one. */
export function ContactTable({ contacts }: { contacts: readonly Contact[] }) {
  return (
    <table className="contacts">
      <thead>
        <tr>{["Name", "Phones", "Emails", "Company", "Birthday", "Address", "Notes"].map((title) => <th key={title} scope="col">{title}</th>)}</tr>
      </thead>
      <tbody>
        {contacts.map((contact, i) => (
          <tr key={i}>
            <th scope="row">{contact.name}</th>
            <td data-label="Phones">{contact.phones.length > 0 && <Entries entries={contact.phones} />}</td>
            <td data-label="Emails">{contact.emails.length > 0 && <Entries entries={contact.emails} />}</td>
            <td data-label="Company">{contact.company}</td>
            <td data-label="Birthday">{sayBirthday(contact.birthday)}</td>
            <td data-label="Address">{contact.addresses.length > 0 && contact.addresses.map((address, at) => <div key={at}>{addressLine(address)}</div>)}</td>
            <td data-label="Notes">{contact.notes && <div className="contacts-notes">{contact.notes}</div>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
