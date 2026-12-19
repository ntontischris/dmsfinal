import { type Cleanup, listen, qs, qsa, runAll, watchVisible } from "./dom";
import type { Timecodes } from "./timecode";

// Multicam του podcast: σκόπευτρο πάνω σε κάθε κάμερα (φαίνεται μόνο στη ζωντανή, CSS). Η ζωντανή αλλάζει
// κάθε 2,4s όσο φαίνεται· tap = διάλεξε κάμερα. Το PGM timecode μηδενίζει σε κάθε cut.

const VIEWFINDER =
  '<span class="h27-corners"></span><span class="h34-x"></span>' +
  '<span class="h34-pgm"><b>PGM</b><span data-tc>00:00:00:00</span></span>';

interface Cams {
  pod: HTMLElement;
  list: HTMLElement[];
  live: (i: number) => void;
  current: () => number;
}

function createCams(root: HTMLElement, timecodes: Timecodes | null): Cams | null {
  const pod = qs(".pod-media[data-multicam]", root);
  if (!pod) return null;
  const list = qsa(":scope > div", pod);
  list.forEach((cam) => {
    if (qs(":scope > .h34-vf", cam)) return;
    const vf = document.createElement("div");
    vf.className = "h34-vf";
    vf.setAttribute("aria-hidden", "true");
    vf.innerHTML = VIEWFINDER;
    cam.appendChild(vf);
  });
  let cur = 0;
  return {
    pod,
    list,
    current: () => cur,
    live: (i) => {
      cur = i % list.length;
      list.forEach((cam, j) => cam.classList.toggle("is-live", j === cur));
      timecodes?.reset(qs("[data-tc]", list[cur]));
    },
  };
}

export function initStaticCams(root: HTMLElement): void {
  createCams(root, null)?.live(0);
}

export function initMulticam(root: HTMLElement, timecodes: Timecodes): Cleanup {
  const cams = createCams(root, timecodes);
  if (!cams) return () => {};
  let timer: ReturnType<typeof setInterval> | undefined;
  let isVisible = false;
  const loop = () => {
    clearInterval(timer);
    timer = isVisible ? setInterval(() => cams.live(cams.current() + 1), 2400) : undefined;
  };
  cams.live(0);
  return runAll([
    watchVisible(
      cams.pod,
      (visible) => {
        isVisible = visible;
        cams.pod.classList.toggle("is-on", visible);
        loop();
      },
      0.35,
    ),
    ...cams.list.map((cam, j) =>
      listen(cam, "click", () => {
        cams.live(j);
        loop();
      }),
    ),
    () => clearInterval(timer),
  ]);
}
