/** The envelope that is the mail itself: locked, or signed with the message inside. */
import { openSealed } from "./cms";
import { MailProblem } from "./model";
import { formatOf } from "./sniff";

export const ENCRYPTED = "This email is encrypted. Only your own mail program, with your certificate or key, can open it.";
export const SEALED_TYPE = /^application\/(x-)?pkcs7-mime$/i;

/**
 * The message an envelope holds, or null when it holds something else, which then
 * stays an attachment. Only for an envelope that is the whole mail: a signed or locked
 * document somebody attached is theirs to keep, and is never opened here.
 */
export function messageInside(envelope: Uint8Array): Uint8Array | null {
  const inside = openSealed(envelope);
  if (inside?.isLocked) throw new MailProblem(ENCRYPTED);
  return inside && formatOf(inside.content, "") === "eml" ? inside.content : null;
}
