import { useMemo, useState } from "react";
import { Copy, Download, Search } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { toCsv } from "@/lib/csv";
import { saveFile } from "@/lib/save-file";
import { arranged, type Order } from "./compare";
import type { Account } from "./export";
import "./account-list.css";

const COPIED_MS = 1500;
/** More rows than this at once make a phone slow. */
const PAGE = 150;
const ORDERS = [{ value: "new", label: "Newest" }, { value: "old", label: "Oldest" }, { value: "name", label: "A to Z" }] as const;

const profile = (name: string) => `https://www.instagram.com/${name}/`;
const dayOf = (since: number) => new Date(since).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

type Props = { title: string; about: string; accounts: Account[]; file: string };

export function AccountList({ title, about, accounts, file }: Props) {
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<Order>("new");
  const [shown, setShown] = useState(PAGE);
  const [isCopied, setCopied] = useState(false);
  const list = useMemo(() => arranged(accounts, search, order), [accounts, search, order]);

  async function copy() {
    await navigator.clipboard.writeText(list.map(({ name }) => name).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  }

  function download() {
    const rows = list.map(({ name, since }) => [name, since === null ? "" : new Date(since).toISOString().slice(0, 10), profile(name)]);
    saveFile(new File([toCsv([["account", "since", "link"], ...rows])], `${file}.csv`, { type: "text/csv;charset=utf-8" }));
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="m-0 text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{title}</h2>
          <p className="m-0 text-slate-600">{about}</p>
        </div>
        {list.length > 0 && (
          <>
            <button type="button" className="btn btn-quiet" onClick={() => void copy()}><Copy size={19} aria-hidden="true" />{isCopied ? "Copied" : "Copy names"}</button>
            <button type="button" className="btn btn-quiet" onClick={download}><Download size={19} aria-hidden="true" />CSV</button>
          </>
        )}
      </div>

      {accounts.length > 0 && (
        <div className="flex flex-wrap items-end gap-4">
          <label className="account-search">
            <Search size={19} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setShown(PAGE); }} placeholder="Find an account" aria-label={`Search in ${title}`} />
          </label>
          <Choice legend="Order" value={order} options={ORDERS} onChange={setOrder} />
        </div>
      )}

      {list.length === 0 ? (
        <p className="m-0 rounded-2xl bg-slate-50 p-5 text-slate-600">{accounts.length === 0 ? "Nobody." : "No account with that name in this list."}</p>
      ) : (
        <ul className="accounts">
          {list.slice(0, shown).map(({ name, since }) => (
            <li key={name}>
              <a href={profile(name)} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">{name.replace(/[^a-z0-9]/g, "").charAt(0) || "?"}</span><strong>{name}</strong>{since !== null && <small>{dayOf(since)}</small>}</a>
            </li>
          ))}
        </ul>
      )}
      {list.length > shown && <button type="button" className="btn btn-quiet justify-self-center" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>}
    </div>
  );
}
