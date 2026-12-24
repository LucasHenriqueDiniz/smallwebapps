/** The language picker of the three text-recognition tools. */
const OCR_LANGUAGES = [
  { code: "eng", label: "English" },
  { code: "por", label: "Portuguese" },
  { code: "spa", label: "Spanish" },
  { code: "fra", label: "French" },
  { code: "deu", label: "German" },
  { code: "ita", label: "Italian" },
  { code: "nld", label: "Dutch" },
  { code: "pol", label: "Polish" },
  { code: "tur", label: "Turkish" },
  { code: "rus", label: "Russian" },
  { code: "jpn", label: "Japanese" },
  { code: "chi_sim", label: "Chinese (Simplified)" },
];

type Props = {
  value: string;
  disabled: boolean;
  onChange: (code: string) => void;
  /** The codes to offer; every language when left out. */
  only?: string[];
};

export function OcrLanguage({ value, disabled, onChange, only }: Props) {
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-white px-6 py-5">
      <label className="font-semibold" htmlFor="ocr-language">Language of the text</label>
      <select
        id="ocr-language"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 font-medium"
      >
        {OCR_LANGUAGES.filter(({ code }) => !only || only.includes(code)).map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
      </select>
      <p className="m-0 flex-1 basis-64 text-slate-600">
        Pick the one the page is written in before you open it. Change it later and the same file is read again.
      </p>
    </section>
  );
}
