/** The files to save, made from the list as it is shown. */
import { writeXlsx } from "@/lib/xlsx";
import type { Contact } from "./contact";
import { outlookRows } from "./outlook";
import { csvText, tableOf } from "./table";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const CSV = "text/csv;charset=utf-8";

export const SAVES = {
  xlsx: async (contacts: readonly Contact[]) => new File([(await writeXlsx(tableOf(contacts), "Contacts")) as BlobPart], "contacts.xlsx", { type: XLSX }),
  csv: async (contacts: readonly Contact[]) => new File([csvText(tableOf(contacts))], "contacts.csv", { type: CSV }),
  outlook: async (contacts: readonly Contact[]) => new File([csvText(outlookRows(contacts))], "contacts-outlook.csv", { type: CSV }),
};
