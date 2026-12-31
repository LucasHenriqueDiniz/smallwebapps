/** A made-up address book, for whoever wants to look before dropping their own. Read like any other file. */
const card = (...lines: string[]) => ["BEGIN:VCARD", "VERSION:3.0", ...lines, "END:VCARD"].join("\r\n");

export const SAMPLE = [
  card("FN:Ana Lima", "N:Lima;Ana;;;", "TEL;TYPE=CELL:+55 11 98888-7777", "EMAIL;TYPE=HOME:ana.lima@example.com", "BDAY:1990-04-01", "ADR;TYPE=HOME:;;12 Garden Street;Springfield;;12345;Brazil"),
  card("FN:Ana", "TEL;TYPE=CELL:011988887777", "EMAIL;TYPE=WORK:ana@example.org"),
  card("FN:João Araújo", "N:Araújo;João;;;", "ORG:Corner Bakery;Deliveries", "TEL;TYPE=WORK:+55 11 3333-4444", "NOTE:Bread on Fridays"),
  card("FN:Marta Silva", "TEL;TYPE=HOME:11 2222-1111", "BDAY:--0923"),
  card("FN:Pedro Silva", "TEL;TYPE=HOME:11 2222-1111", "TEL;TYPE=CELL:+55 11 97777-0000"),
  card("FN:Sofia Müller", "N:Müller;Sofia;;;", "TEL;TYPE=CELL:+49 151 2345678", "EMAIL:sofia@example.com", "TITLE:Architect"),
  card("FN:Sofia Müller", "EMAIL:sofia@example.com", "URL:https://example.com/sofia"),
  card("FN:Dentist", "TEL:0800 555 010"),
].join("\r\n");
