// Μικρά βοηθητικά για τη συμπεριφορά του site (μεταφορά του h34.js / main.js).

export type Cleanup = () => void;

export const qs = <T extends Element = HTMLElement>(selector: string, root: ParentNode): T | null =>
  root.querySelector<T>(selector);

export const qsa = <T extends Element = HTMLElement>(selector: string, root: ParentNode): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

export const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

export function listen<K extends keyof WindowEventMap>(
  target: Window,
  type: K,
  handler: (event: WindowEventMap[K]) => void,
  options?: AddEventListenerOptions,
): Cleanup;
export function listen(target: EventTarget, type: string, handler: (event: Event) => void, options?: AddEventListenerOptions): Cleanup;
export function listen(target: EventTarget, type: string, handler: (event: Event) => void, options?: AddEventListenerOptions): Cleanup {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

// Παρακολουθεί αν ένα στοιχείο φαίνεται· χωρίς IntersectionObserver θεωρείται πάντα ορατό.
export function watchVisible(el: Element | null, onChange: (isVisible: boolean) => void, threshold = 0): Cleanup {
  if (!el) return () => {};
  if (!("IntersectionObserver" in window)) {
    onChange(true);
    return () => {};
  }
  const io = new IntersectionObserver((entries) => onChange(entries[entries.length - 1].isIntersecting), { threshold });
  io.observe(el);
  return () => io.disconnect();
}

export const runAll = (cleanups: readonly Cleanup[]): Cleanup => () => cleanups.forEach((cleanup) => cleanup());
