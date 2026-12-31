import type { AppDefinition } from "@smallwebapps/data";

export const vcfToCsv: AppDefinition = {
  slug: "vcf-to-csv",
  name: "Contacts (VCF) to Excel",
  category: "Data Tools",
  status: "live",
  mode: "embedded",
  layout: "intake",
  implemented: true,
  shortDescription: "Open the .vcf your phone exported as a table, join the duplicates and save it for Excel or Outlook.",
  longDescription:
    "A phone hands over all your contacts as one .vcf file that a computer does not show as a list. Drop it here to see everybody in a table, join the ones saved twice and take the list to Excel or Outlook.",
  appUrl: "/apps/vcf-to-csv/",
  landingUrl: "/apps/vcf-to-csv/",
  tags: ["vcf", "vcard", "contacts", "excel", "csv", "outlook", "duplicates"],
  features: [
    "Reads vCard 2.1, 3.0 and 4.0, many files at once",
    "Saves a real Excel file where phone numbers keep their + and their zeros",
    "Saves a CSV, or a CSV with the columns Outlook imports",
    "Finds contacts that look saved twice and joins them when you say so",
  ],
  faq: [
    { question: "How do I get a .vcf file out of my phone?", answer: "For an iPhone, open Contacts on iCloud.com, select all of them and choose Export vCard. On Android, open Google Contacts, tap Fix & manage, then Export to file." },
    { question: "Why an Excel file and not only a CSV?", answer: "Excel reads a phone number in a CSV as a number, and can drop the + or the zeros at the start. In the .xlsx every cell is text, so numbers stay as you saved them." },
    { question: "Does joining duplicates delete anything?", answer: "No. The joined contact has every different phone and email of both, and what has no room goes to its notes. Undo brings the list back, and your file never changes." },
    { question: "How do I get them into Google Contacts?", answer: "Give it the .vcf you already have. Google Contacts imports that file as it is." },
  ],
  content: {
    howToUse: [
      "Drop your .vcf file on the page, or click to choose it. Several files make one list.",
      "Look through the table and search it. If some contacts look like duplicates, check them and join them.",
      "Save it as Excel, CSV or CSV for Outlook. What you save is the list as you see it.",
    ],
    limitations: [
      "Pictures of contacts are left out, and so are lines a table has no column for, such as social profiles. The page counts them.",
      "Duplicates are a guess from names, phones and emails. Look at them before you join.",
      "Outlook has a set number of columns, so a fourth email or a third home number goes to Notes there.",
      "In the CSV files, a text that begins like a formula gets an apostrophe in front, so a spreadsheet does not run it. A phone number is left as it is.",
    ],
    privacy: "Your contacts are read in this tab. They are never uploaded, and the page keeps nothing of them.",
  },
  seo: {
    title: "VCF to Excel: Open and Convert a Contacts File",
    description: "Turn a .vcf contacts file from an iPhone or Android into Excel or CSV, and join duplicates on the way. Your contacts are never uploaded.",
  },
};
