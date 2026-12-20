import { qs } from "./dom";

// «Ποιοι είμαστε»: το απόφθεγμα σπάει σε λέξεις (span.h34-w με --i) για την εμφάνιση λέξη-λέξη.
export function splitQuoteWords(root: HTMLElement): HTMLElement | null {
  const quote = qs(".manifesto .quote", root) ?? qs(".quote", root);
  if (!quote) return null;
  if (quote.classList.contains("h34-words")) return quote;
  let i = 0;
  const split = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) return split(child);
      if (child.nodeType !== Node.TEXT_NODE) return;
      const frag = document.createDocumentFragment();
      (child.textContent ?? "").split(/(\s+)/).forEach((word) => {
        if (!word) return;
        if (/^\s+$/.test(word)) return frag.appendChild(document.createTextNode(word));
        const span = document.createElement("span");
        span.className = "h34-w";
        span.style.setProperty("--i", String(i++));
        span.textContent = word;
        frag.appendChild(span);
      });
      child.parentNode?.replaceChild(frag, child);
    });
  };
  split(quote);
  quote.style.setProperty("--n", String(i));
  quote.style.setProperty("--q", "0");
  quote.classList.add("h34-words");
  return quote;
}
