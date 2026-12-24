/**
 * Runs the reel: a year at a time from the newest back, and round again.
 *
 * A custom element, because React puts this markup back on the page as plain
 * HTML each time a report is closed, and the element starts by itself then.
 * YouTube is asked for the pictures only once the visitor has accepted the
 * cookie banner; until then, and after a no, our drawings show. Only the year on
 * screen is drawn, so its pictures are the only ones asked for; the next year's
 * are fetched while this one is being looked at.
 */
import { CONSENT_EVENT, hasAccepted } from "@/lib/consent";

const YEAR_MS = 4200;
/** How long a slow connection may hold the next year back. */
const PATIENCE_MS = 2500;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Six years are some 80 pictures: whoever asked for less motion or less data gets the first, and the others when they pick them. */
const wantsQuiet = () => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData === true;
};

/** A phone shows one strip of covers, and has no use for the pictures of the other. */
const isWanted = (image: HTMLImageElement) => {
  const strip = image.closest(".reel-strip");
  return !strip || getComputedStyle(strip).display !== "none";
};

/** A strip runs past itself and starts over: a second copy after the first hides the jump. */
function appendTwin(strip: Element) {
  if (strip.childElementCount > 1) return;
  const twin = strip.firstElementChild?.cloneNode(true) as HTMLElement;
  twin.dataset.twin = "";
  strip.append(twin);
}

class WatchReel extends HTMLElement {
  #years: HTMLElement[] = [];
  #picks: HTMLButtonElement[] = [];
  #at = 0;
  #timer = 0;
  #onScreen = false;
  #watcher?: IntersectionObserver;
  #untilGone?: AbortController;

  connectedCallback() {
    this.#untilGone = new AbortController();
    const { signal } = this.#untilGone;
    this.#years = [...this.querySelectorAll<HTMLElement>("[data-year]")];
    this.#picks = [...this.querySelectorAll<HTMLButtonElement>("[data-pick]")];
    // React copies this markup when it takes over the page, which may be some years into the reel.
    this.#at = Math.max(0, this.#years.findIndex((year) => year.hasAttribute("data-on")));
    for (const strip of this.querySelectorAll(".reel-strip")) appendTwin(strip);
    this.#dress(hasAccepted());
    document.addEventListener(CONSENT_EVENT, (event) => this.#dress((event as CustomEvent<boolean>).detail), { signal });
    this.#picks.forEach((button, i) => button.addEventListener("click", () => { this.#hold(true); this.#show(i); }, { signal }));
    this.querySelector("[data-hold]")?.addEventListener("click", () => this.#hold(!this.hasAttribute("data-held")), { signal });
    if (wantsQuiet()) this.#hold(true);
    this.#watcher = new IntersectionObserver(([entry]) => {
      this.#onScreen = entry.isIntersecting;
      this.toggleAttribute("data-running", this.#onScreen);
      this.#plan();
    });
    this.#watcher.observe(this);
  }

  disconnectedCallback() {
    this.#untilGone?.abort();
    this.#watcher?.disconnect();
    // Also ends the turn of a year that is halfway, which looks at the timer when its pictures arrive.
    this.#onScreen = false;
    this.#plan();
  }

  /** Puts the pictures over the drawings, or takes them off. */
  #dress(isAllowed: boolean) {
    for (const image of this.querySelectorAll<HTMLImageElement>("img[data-picture]")) {
      if (isAllowed) image.src = image.dataset.picture ?? "";
      else image.removeAttribute("src");
    }
  }

  #hold(held: boolean) {
    this.toggleAttribute("data-held", held);
    this.querySelector("[data-hold]")?.setAttribute("aria-label", held ? "Play the years" : "Pause the years");
    this.#plan();
  }

  #plan() {
    clearTimeout(this.#timer);
    this.#timer = 0;
    if (!this.#onScreen || this.hasAttribute("data-held")) return;
    const next = (this.#at + 1) % this.#years.length;
    this.#timer = window.setTimeout(async () => {
      const planned = this.#timer;
      // Asked for halfway, so they do not compete with the pictures being looked at.
      const ready = this.#fetch(next);
      await wait(YEAR_MS / 2);
      await Promise.race([ready, wait(PATIENCE_MS)]);
      if (planned !== this.#timer) return;
      if (document.hidden) this.#plan();
      else this.#show(next);
    }, YEAR_MS / 2);
  }

  /** Pictures of a year that is not drawn wait for this, being lazy. */
  #fetch(index: number) {
    const images = [...this.#years[index].querySelectorAll("img")].filter((image) => !image.closest("[data-twin]") && isWanted(image));
    return Promise.all(images.map((image) => {
      image.loading = "eager";
      return image.decode().catch(() => undefined);
    }));
  }

  #show(index: number) {
    this.#at = index;
    this.#years.forEach((year, i) => year.toggleAttribute("data-on", i === index));
    this.#picks.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    this.style.setProperty("--paper", this.#years[index].dataset.paper ?? "");
    this.#plan();
  }
}

if (!customElements.get("watch-reel")) customElements.define("watch-reel", WatchReel);
