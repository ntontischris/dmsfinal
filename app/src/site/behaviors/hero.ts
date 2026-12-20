import { type Cleanup, listen, qs, qsa, runAll, watchVisible } from "./dom";

// Hero του h34: μέγεθος ώστε πλάνα, κουμπιά και timeline να χωρούν στην πρώτη οθόνη, και «μοντάζ» στο κινητό
// (ένα πλάνο, cut κάθε 3,2s ή με tap· παίζει μόνο το ενεργό).

export function initHeroSize(root: HTMLElement): Cleanup {
  const hero = qs(".h27-hero", root);
  const copy = qs(".h27-copy", root);
  const size = () => {
    if (!hero) return;
    hero.style.setProperty("--rv", "0px");
    if (copy) hero.style.setProperty("--cpy", `${copy.offsetHeight}px`);
  };
  size();
  return runAll([listen(window, "load", size), listen(window, "resize", size)]);
}

const play = (video: HTMLVideoElement | null, isOn: boolean) => {
  if (!video) return;
  if (!isOn) return video.pause();
  video.play().catch(() => undefined); // autoplay μπλοκαρισμένο: μένει το poster
};

export function initHeroReels(root: HTMLElement, cutQuery: MediaQueryList): Cleanup {
  const hero = qs(".h27-hero", root);
  const stage = qs(".h27-stage", root);
  const box = qs(".h27-picture .reels", root);
  const reels = qsa(".h27-picture .reel", root);
  if (!reels.length || !stage) return () => {};
  let index = 0;
  let isHeroVisible = true;
  let timer: ReturnType<typeof setInterval> | undefined;
  const apply = () => {
    const isCut = cutQuery.matches;
    box?.classList.toggle("is-cut", isCut);
    reels.forEach((reel, j) => {
      reel.classList.toggle("is-on", isCut && j === index);
      play(qs<HTMLVideoElement>("video", reel), isHeroVisible && (!isCut || j === index));
    });
    clearInterval(timer);
    timer = isCut && isHeroVisible ? setInterval(next, 3200) : undefined;
  };
  const next = () => {
    index = (index + 1) % reels.length;
    apply();
  };
  return runAll([
    watchVisible(hero, (isVisible) => {
      isHeroVisible = isVisible;
      apply();
    }),
    listen(cutQuery, "change", apply),
    listen(stage, "click", (event) => {
      if (!cutQuery.matches || (event.target instanceof Element && event.target.closest("a,button"))) return;
      next();
    }),
    () => clearInterval(timer),
  ]);
}
