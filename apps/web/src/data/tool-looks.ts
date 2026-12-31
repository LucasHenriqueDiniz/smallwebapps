import { AudioLines, BookUser, Camera, ChartNoAxesColumn, Eraser, EyeOff, FileSearch, FileText, Film, Headphones, History, IdCard, Image, ImageDown, LayoutGrid, LockKeyholeOpen, MailOpen, MapPinOff, MessagesSquare, QrCode, ScanLine, ScanText, Signature, UserRoundX, Video, Wrench } from "lucide-react";

/**
 * How a tool looks wherever it is named: its colour, its icon and a name short
 * enough for the tool bar. The colour belongs to the kind of file a tool opens,
 * so a PDF tool is purple on the home page, in the menu and on its own page.
 */
export type Tone = "tube" | "image" | "pdf" | "chat" | "video" | "audio" | "sheet" | "mail" | "site";
export type ToolLook = { tone: Tone; icon: typeof Camera; short?: string };

const byCategory: Record<string, ToolLook> = {
  "YouTube / Data": { tone: "tube", icon: ChartNoAxesColumn },
  "Image / Inspection": { tone: "image", icon: Image },
  "PDF Tools": { tone: "pdf", icon: FileText },
  "Social / Data": { tone: "chat", icon: MessagesSquare },
  "Video Tools": { tone: "video", icon: Video },
  "Audio Tools": { tone: "audio", icon: AudioLines },
  "Music / Data": { tone: "audio", icon: Headphones },
  "Data Tools": { tone: "sheet", icon: BookUser },
};

const bySlug: Record<string, ToolLook> = {
  tubetrace: { tone: "tube", icon: History, short: "Watch History" },
  "image-to-text": { tone: "image", icon: ScanText, short: "Image to Text" },
  "exif-viewer": { tone: "image", icon: Camera, short: "EXIF Viewer" },
  "heic-to-jpg": { tone: "image", icon: ImageDown, short: "HEIC to JPG" },
  "remove-photo-metadata": { tone: "image", icon: MapPinOff, short: "Remove Metadata" },
  "blur-photo": { tone: "image", icon: EyeOff, short: "Blur Photo" },
  "passport-photo": { tone: "image", icon: IdCard, short: "Passport Photo" },
  "pdf-ocr": { tone: "pdf", icon: FileText, short: "PDF to Text" },
  "photo-to-scan": { tone: "pdf", icon: ScanLine, short: "Photo to Scan" },
  "sign-pdf": { tone: "pdf", icon: Signature, short: "Sign PDF" },
  "unlock-pdf": { tone: "pdf", icon: LockKeyholeOpen, short: "Unlock PDF" },
  "redact-pdf": { tone: "pdf", icon: Eraser, short: "Redact PDF" },
  "arrange-pdf-pages": { tone: "pdf", icon: LayoutGrid, short: "Arrange PDF" },
  "instagram-unfollowers": { tone: "chat", icon: UserRoundX, short: "Unfollowers" },
  "whatsapp-chat-viewer": { tone: "chat", icon: MessagesSquare, short: "WhatsApp Chat" },
  "compress-video": { tone: "video", icon: Video, short: "Compress Video" },
  "trim-video": { tone: "video", icon: Film, short: "Trim Video" },
  "audio-cutter": { tone: "audio", icon: AudioLines, short: "Cut Audio" },
  "spotify-history": { tone: "audio", icon: Headphones, short: "Listening" },
  "vcf-to-csv": { tone: "sheet", icon: BookUser, short: "Contacts" },
  "email-file-viewer": { tone: "mail", icon: MailOpen, short: "Email Files" },
  "qr-code-generator": { tone: "image", icon: QrCode, short: "QR Code" },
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
  "Social / Data": "Social",
  "Video Tools": "Video",
  "Audio Tools": "Audio",
  "Music / Data": "Music",
};
