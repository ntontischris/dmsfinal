import { type Cleanup, listen, qs, qsa, runAll } from "./dom";

// Κλακέτες της Διαδικασίας: χτυπά η σκηνή που περνά το 60% της οθόνης· σε ποντίκι, και με hover.

export interface Slates {
  update: (vh: number) => void;
  stop: Cleanup;
}

export function createSlates(root: HTMLElement, hoverQuery: MediaQueryList): Slates {
  const list = qs(".steps[data-slates]", root);
  const steps = qsa(".step", list ?? root);
  let last = -1;
  const activate = (k: number) => steps.forEach((step, j) => step.classList.toggle("is-active", j === k));
  const update = (vh: number) => {
    if (!list) return;
    const rect = list.getBoundingClientRect();
    const isVisible = rect.bottom > 0 && rect.top < vh;
    list.classList.toggle("is-on", isVisible);
    if (!isVisible) return;
    const k = Math.max(0, Math.min(steps.length - 1, Math.floor(((vh * 0.6 - rect.top) / rect.height) * steps.length)));
    if (k === last) return;
    last = k;
    activate(k);
  };
  const stop = runAll(
    steps.map((step, j) =>
      listen(step, "mouseenter", () => {
        if (hoverQuery.matches) activate(j);
      }),
    ),
  );
  activate(0);
  return { update, stop };
}

export function activateFirstSlate(root: HTMLElement): void {
  qs(".steps[data-slates] .step", root)?.classList.add("is-active");
}
