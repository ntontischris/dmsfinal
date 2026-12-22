import { type Cleanup, listen, qs, qsa, runAll } from "./dom";

// main.js του h34: μενού κινητού, γραμμή header στο scroll, autoplay βίντεο, εμφάνιση .rv στο scroll.

function initMobileMenu(root: HTMLElement): Cleanup {
  const button = qs<HTMLButtonElement>(".menu-btn", root);
  const nav = qs(".mobile-nav", root);
  if (!button || !nav) return () => {};
  const close = () => {
    nav.classList.remove("open");
    button.setAttribute("aria-expanded", "false");
  };
  return runAll([
    listen(button, "click", () => button.setAttribute("aria-expanded", String(nav.classList.toggle("open")))),
    listen(nav, "click", (event) => {
      if (event.target instanceof HTMLAnchorElement) close();
    }),
  ]);
}

function initHeaderLine(root: HTMLElement): Cleanup {
  const header = qs(".site-header", root);
  const onScroll = () => header?.classList.toggle("scrolled", scrollY > 8);
  onScroll();
  return listen(window, "scroll", onScroll, { passive: true });
}

function initAutoplay(root: HTMLElement, isReduced: boolean): void {
  qsa<HTMLVideoElement>("video[data-autoplay]", root).forEach((video) => {
    if (isReduced) {
      video.removeAttribute("autoplay");
      video.pause();
      return;
    }
    video.muted = true;
    video.play().catch(() => undefined); // μπλοκαρισμένο autoplay: μένει το poster
  });
}

function initReveal(root: HTMLElement, isReduced: boolean): Cleanup {
  const items = qsa(".rv", root);
  if (!("IntersectionObserver" in window) || isReduced) {
    items.forEach((el) => el.classList.add("in"));
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }),
    { rootMargin: "0px 0px -8% 0px" },
  );
  items.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

export function startBase(root: HTMLElement, isReduced: boolean): Cleanup {
  root.classList.add("js");
  initAutoplay(root, isReduced);
  return runAll([initMobileMenu(root), initHeaderLine(root), initReveal(root, isReduced)]);
}
