import { useId, useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";

type Props = {
  title: string;
  /** Said under the field after a password that did not work. */
  problem: string;
  action: string;
  isBusy: boolean;
  onPassword: (password: string) => void;
};

/** Asks for the password of a PDF. It is used in this tab and kept nowhere. */
export function PasswordForm({ title, problem, action, isBusy, onPassword }: Props) {
  const [password, setPassword] = useState("");
  const [isVisible, setVisible] = useState(false);
  const field = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (password) onPassword(password);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor={field} className="text-xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{title}</label>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1 basis-64">
          <input
            id={field}
            type={isVisible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            aria-invalid={problem !== ""}
            aria-describedby={problem ? `${field}-problem` : undefined}
            className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-4 pr-14 text-base text-slate-900"
          />
          <button type="button" className="absolute right-0 top-0 grid h-12 w-12 place-items-center rounded-xl text-slate-600" onClick={() => setVisible(!isVisible)} aria-label={isVisible ? "Hide the password" : "Show the password"}>
            {isVisible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        </div>
        <button type="submit" className="btn" disabled={isBusy || !password}><KeyRound size={19} aria-hidden="true" />{isBusy ? "Trying it" : action}</button>
      </div>
      {problem && <p id={`${field}-problem`} role="alert" className="m-0 font-medium text-red-700">{problem}</p>}
    </form>
  );
}
