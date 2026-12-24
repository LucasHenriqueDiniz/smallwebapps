import { Camera, ChartNoAxesColumn, EyeOff, FileSearch, FileText, History, Image, LockKeyholeOpen, MapPinOff, ScanText, Signature, Wrench } from "lucide-react";

/**
 * How a tool looks wherever it is named: its colour, its icon and a name short
 * enough for the tool bar. The colour belongs to the kind of file a tool opens,
 * so a PDF tool is purple on the home page, in the menu and on its own page.
 */
export type Tone = "tube" | "image" | "pdf" | "site";
export type ToolLook = { tone: Tone; icon: typeof Camera; short?: string };

const byCategory: Record<string, ToolLook> = {
  "YouTube / Data": { tone: "tube", icon: ChartNoAxesColumn },
  "Image / Inspection": { tone: "image", icon: Image },
  "PDF Tools": { tone: "pdf", icon: FileText },
};

const bySlug: Record<string, ToolLook> = {
  tubetrace: { tone: "tube", icon: History, short: "Watch History" },
  "image-to-text": { tone: "image", icon: ScanText, short: "Image to Text" },
  "exif-viewer": { tone: "image", icon: Camera, short: "EXIF Viewer" },
  "remove-photo-metadata": { tone: "image", icon: MapPinOff, short: "Remove Metadata" },
  "blur-photo": { tone: "image", icon: EyeOff, short: "Blur Photo" },
  "pdf-ocr": { tone: "pdf", icon: FileText, short: "PDF to Text" },
  "sign-pdf": { tone: "pdf", icon: Signature, short: "Sign PDF" },
  "unlock-pdf": { tone: "pdf", icon: LockKeyholeOpen, short: "Unlock PDF" },
  "searchable-pdf": { tone: "pdf", icon: FileSearch, short: "Searchable PDF" },
};

export function toolLook(tool: { slug: string; category: string }): ToolLook {
  return bySlug[tool.slug] ?? byCategory[tool.category] ?? { tone: "site", icon: Wrench };
}

/** What people call a category, where the catalog's own label is too stiff. */
export const categoryNames: Record<string, string> = {
  "PDF Tools": "PDF",
  "Image / Inspection": "Image",
  "Developer Tools": "Developer",
  "Data Tools": "Data",
  "YouTube / Data": "YouTube",
};
