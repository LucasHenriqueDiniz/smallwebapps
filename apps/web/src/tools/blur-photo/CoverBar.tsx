import { Download, Plus } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { FEWEST_SQUARES, MOST_SQUARES, type Cover, type Effect } from "./cover";

type Props = {
  style: Pick<Cover, "effect" | "isRound">;
  squares: number;
  count: number;
  onStyle: (change: Partial<Pick<Cover, "effect" | "isRound">>) => void;
  onSquares: (squares: number) => void;
  onAdd: () => void;
  onSave: () => void;
};

const EFFECTS: { value: Effect; label: string }[] = [
  { value: "blur", label: "Blur" },
  { value: "pixels", label: "Pixels" },
  { value: "black", label: "Black" },
];
const SHAPES = [{ value: "box", label: "Box" }, { value: "oval", label: "Oval" }] as const;

export function CoverBar({ style, squares, count, onStyle, onSquares, onAdd, onSave }: Props) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <Choice legend="Cover with" value={style.effect} options={EFFECTS} onChange={(effect) => onStyle({ effect })} />
      <Choice legend="Shape" value={style.isRound ? "oval" : "box"} options={SHAPES} onChange={(shape) => onStyle({ isRound: shape === "oval" })} />
      {style.effect !== "black" && (
        <label className="grid min-w-40 flex-1 gap-1 font-semibold text-slate-600" style={{ fontSize: ".92rem" }}>
          How strong
          <input
            type="range"
            className="slider"
            min={FEWEST_SQUARES}
            max={MOST_SQUARES}
            value={FEWEST_SQUARES + MOST_SQUARES - squares}
            onChange={(event) => onSquares(FEWEST_SQUARES + MOST_SQUARES - Number(event.target.value))}
          />
        </label>
      )}
      <div className="ml-auto flex flex-1 flex-wrap gap-3 sm:flex-none">
        <button type="button" className="btn btn-quiet flex-1 whitespace-nowrap" onClick={onAdd}><Plus size={19} aria-hidden="true" />Add a box</button>
        <button type="button" className="btn flex-1 whitespace-nowrap" onClick={onSave} disabled={count === 0}><Download size={19} aria-hidden="true" />Download</button>
      </div>
      <p className="m-0 basis-full text-slate-600" aria-live="polite">
        {count === 0
          ? "Drag over the photo to draw a box, or tap it to drop one."
          : style.effect === "black"
            ? "Black hides everything. It is the one to use on numbers, names and codes."
            : "For a number, a name or a code, use black. Large letters under a blur can sometimes be guessed by their shape."}
      </p>
    </div>
  );
}
