import { type Cleanup, pad2, qsa } from "./dom";

// Timecodes στα 25fps, μόνο όσο φαίνονται· το rAF σβήνει όταν δεν φαίνεται κανένα.

interface TcState {
  isVisible: boolean;
  t0: number;
  acc: number;
}

export interface Timecodes {
  register: (root: ParentNode) => void;
  reset: (el: Element | null) => void;
  stop: Cleanup;
}

export const formatTimecode = (ms: number): string => {
  const frames = Math.floor(ms / 40);
  const seconds = Math.floor(frames / 25);
  return `00:${pad2(Math.floor(seconds / 60) % 60)}:${pad2(seconds % 60)}:${pad2(frames % 25)}`;
};

export function createTimecodes(): Timecodes {
  const states = new Map<HTMLElement, TcState>();
  let raf = 0;
  const tick = (now: number) => {
    let isAny = false;
    states.forEach((state, el) => {
      if (!state.isVisible || !el.isConnected) return;
      isAny = true;
      const text = formatTimecode(now - state.t0);
      if (el.textContent !== text) el.textContent = text;
    });
    raf = isAny ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            const state = states.get(entry.target as HTMLElement);
            if (!state) return;
            if (entry.isIntersecting && !state.isVisible) Object.assign(state, { isVisible: true, t0: performance.now() - state.acc });
            else if (!entry.isIntersecting && state.isVisible) Object.assign(state, { isVisible: false, acc: performance.now() - state.t0 });
          });
          kick();
        })
      : null;
  return {
    register: (root) => {
      qsa("[data-tc]", root).forEach((el) => {
        if (states.has(el)) return;
        states.set(el, { isVisible: !io, t0: performance.now(), acc: 0 });
        io?.observe(el);
      });
      kick();
    },
    reset: (el) => {
      const state = el ? states.get(el as HTMLElement) : undefined;
      if (state) Object.assign(state, { t0: performance.now(), acc: 0 });
    },
    stop: () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}
