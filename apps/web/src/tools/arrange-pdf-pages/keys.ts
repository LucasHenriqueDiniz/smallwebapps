/** What each key does to the page that has the focus. */
export type Action =
  | { do: "focus" | "carry"; by: number }
  | { do: "pick" | "drop" | "cancel" | "select" | "range" | "delete" | "turn" | "undo" }
  | null;

type Press = { key: string; altKey: boolean; shiftKey: boolean; metaKey: boolean; ctrlKey: boolean };

export function actionOf({ key, altKey, shiftKey, metaKey, ctrlKey }: Press, isCarrying: boolean, columns: number): Action {
  if ((metaKey || ctrlKey) && key.toLowerCase() === "z") return { do: "undo" };
  if (metaKey || ctrlKey) return null;
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key];
  if (by !== undefined) return { do: altKey || isCarrying ? "carry" : "focus", by };
  if (key === " ") return { do: isCarrying ? "drop" : "pick" };
  if (key === "Enter") return { do: isCarrying ? "drop" : shiftKey ? "range" : "select" };
  if (key === "Escape") return isCarrying ? { do: "cancel" } : null;
  if (key === "Delete" || key === "Backspace") return { do: "delete" };
  return key.toLowerCase() === "r" ? { do: "turn" } : null;
}
