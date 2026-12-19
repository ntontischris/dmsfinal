import { type Cleanup, clamp, listen, pad2, qs, qsa, runAll } from "./dom";
import type { Slates } from "./slates";

// Ένα rAF ανά frame για όλα τα scroll εφέ του h34: πρόοδος σελίδας, άνοιγμα κάδρου του hero, απόφθεγμα λέξη-λέξη,
// εστίαση της ομάδας, κλακέτες και το OSD «REC SC xx / yy».

export function initProgress(root: HTMLElement): () => void {
  const bar = qs(".h34-prog", root);
  return () => {
    if (!bar) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? clamp(scrollY / max).toFixed(4) : "0");
  };
}

function createOsd(root: HTMLElement): HTMLElement {
  const osd = document.createElement("div");
  osd.className = "h27-osd";
  osd.setAttribute("aria-hidden", "true");
  osd.innerHTML = '<i class="h27-dot"></i>REC <span>SC <b data-osd-sc>01</b></span>';
  root.appendChild(osd);
  return osd;
}

interface FrameDeps {
  root: HTMLElement;
  quote: HTMLElement | null;
  slates: Slates;
  cutQuery: MediaQueryList;
}

export function initScrollFrame({ root, quote, slates, cutQuery }: FrameDeps): Cleanup {
  const progress = initProgress(root);
  const hero = qs(".h27-hero", root);
  const team = qs("[data-focus]", root);
  const contact = qs("#contact", root);
  const scenes = qsa("main > section", root);
  const osd = createOsd(root);
  const osdScene = qs("[data-osd-sc]", osd);
  const last = new Map<string, string>();
  let quoteProgress = 0;
  let isQueued = false;
  const setVar = (el: HTMLElement | null, key: string, value: string) => {
    if (!el || last.get(key) === value) return;
    last.set(key, value);
    el.style.setProperty(key, value);
  };
  const frame = () => {
    isQueued = false;
    const vh = innerHeight;
    progress();
    if (hero) setVar(hero, "--open", clamp(-hero.getBoundingClientRect().top / (vh * 0.3)).toFixed(3));
    const qr = quote?.getBoundingClientRect();
    if (qr && qr.bottom > 0 && qr.top < vh) {
      quoteProgress = Math.max(quoteProgress, clamp((vh - qr.top) / (vh * 0.65)));
      setVar(quote, "--q", quoteProgress.toFixed(3));
    }
    const tr = team?.getBoundingClientRect();
    if (tr && tr.bottom > 0 && tr.top < vh) setVar(team, "--focus", clamp((vh - tr.top) / (vh * 0.65)).toFixed(3));
    slates.update(vh);
    const current = scenes.reduce((cur, scene, i) => (scene.getBoundingClientRect().top < vh * 0.5 ? i : cur), 0);
    if (osdScene) osdScene.textContent = `${pad2(current + 1)} / ${pad2(scenes.length)}`;
    // όχι πάνω από το hero ούτε πάνω από τη φόρμα στο κινητό
    const isPastHero = !hero || hero.getBoundingClientRect().bottom < vh * 0.5;
    const isInForm = cutQuery.matches && !!contact && contact.getBoundingClientRect().top < vh * 0.8;
    osd.classList.toggle("is-on", isPastHero && !isInForm);
  };
  const request = () => {
    if (isQueued) return;
    isQueued = true;
    requestAnimationFrame(frame);
  };
  frame();
  return runAll([
    listen(window, "scroll", request, { passive: true }),
    listen(window, "resize", request),
    () => osd.remove(),
  ]);
}
