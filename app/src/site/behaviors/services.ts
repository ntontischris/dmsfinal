import { type Cleanup, listen, qs, qsa, runAll } from "./dom";

// Μεταφορά των form-services.js και services-graphics.js του h34.

// Κλικ σε γραμμή υπηρεσίας (ή στο «Θέλω podcast») τσεκάρει και το αντίστοιχο chip της φόρμας, προσθετικά.
function tickService(root: HTMLElement, title: string): void {
  const chip = qsa<HTMLInputElement>(".chips input[type=checkbox]", root).find((input) => input.value === title);
  if (chip) chip.checked = true;
}

function initServiceTicks(root: HTMLElement): Cleanup {
  return listen(root, "click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const row = target?.closest<HTMLElement>(".svc-row");
    if (row?.dataset.service) tickService(root, row.dataset.service);
    if (target?.closest('#podcast a[href="#contact"]')) tickService(root, "Podcast Production");
  });
}

// Στις οθόνες αφής (≤900px) το γραφικό κάθε γραμμής παίζει όταν η γραμμή μπαίνει στην οθόνη και μηδενίζει όταν βγαίνει.
function initServiceGraphics(root: HTMLElement): Cleanup {
  const list = qs(".svc-list", root);
  if (!list || !("IntersectionObserver" in window)) return () => {};
  const mobile = matchMedia("(max-width:900px)");
  list.classList.add("svc-io");
  const io = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.target.classList.toggle("is-live", mobile.matches && entry.isIntersecting)),
    { rootMargin: "0px 0px -25% 0px", threshold: 0.6 },
  );
  qsa(".svc-row", list).forEach((row) => io.observe(row));
  return () => {
    io.disconnect();
    list.classList.remove("svc-io");
  };
}

export const initServices = (root: HTMLElement): Cleanup =>
  runAll([initServiceTicks(root), initServiceGraphics(root)]);
