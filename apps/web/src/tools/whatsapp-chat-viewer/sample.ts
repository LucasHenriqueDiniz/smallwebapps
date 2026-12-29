import type { Chat } from "./open-chat";
import { parseChat } from "./parse";

/** A made-up chat, for whoever wants to look before exporting one. */
const TEXT = `14/08/2026 09:12 - Messages and calls are end-to-end encrypted. Only people in this chat can read them.
14/08/2026 09:12 - Marta: Are we still on for the lake on Saturday?
14/08/2026 09:20 - Tom: Yes! I can drive. Leaving at 7?
14/08/2026 09:21 - Marta: 7 is brutal
14/08/2026 09:21 - Marta: 8 and I bring breakfast
14/08/2026 09:25 - Tom: Deal
15/08/2026 07:58 - Marta: Downstairs
15/08/2026 07:59 - Tom: Two minutes. Looking for the other shoe
15/08/2026 18:42 - Tom: photo.jpg (file attached)
The one from the top
15/08/2026 18:50 - Marta: This goes on the wall
15/08/2026 18:51 - Marta: Things to remember for next time:
- water, twice as much
- sun cream
- the other shoe
16/08/2026 10:03 - Tom: My legs do not work
16/08/2026 10:05 - Marta: September then?
16/08/2026 10:06 - Tom: September`;

export const sampleChat = (): Chat => ({
  title: "Marta",
  messages: parseChat(TEXT),
  media: new Map([["photo.jpg", { size: 0, read: async () => (await fetch("/samples/photo.jpg")).blob() }]]),
});
