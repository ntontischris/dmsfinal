import { type Cleanup, qsa } from "./dom";

// Data-cue: standby → action (rack focus μόλις μπει στο κάδρο).
export function initCues(root: HTMLElement): Cleanup {
  if (!("IntersectionObserver" in window)) return () => {};
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-cue", "action");
        io.unobserve(entry.target);
      }),
    { threshold: 0.3 },
  );
  qsa("[data-cue]", root).forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight * 0.7) {
      el.setAttribute("data-cue", "standby");
      io.observe(el);
    } else el.setAttribute("data-cue", "action");
  });
  return () => io.disconnect();
}
