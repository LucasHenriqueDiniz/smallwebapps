/**
 * The ant, drawn in parts, in the colour of the text around it. It stands still
 * until an element around it, or the svg itself, says what it is doing in
 * `data-ant`; styles/ant.css has the moves.
 */
import { antRig, PAPERS } from "@/lib/logo";

type Props = {
  size: number;
  /** The kind of file on its back, or null when it carries nothing. */
  load?: keyof typeof PAPERS | null;
  className?: string;
};

export const Ant = ({ size, load = "site", className = "" }: Props) => (
  <svg className={`ant ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: antRig(load && PAPERS[load]) }} />
);
