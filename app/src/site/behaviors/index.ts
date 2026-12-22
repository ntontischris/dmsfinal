import { startBase } from "./base";
import { initCues } from "./cues";
import { type Cleanup, listen, runAll } from "./dom";
import { initProgress, initScrollFrame } from "./frame";
import { initHeroReels, initHeroSize } from "./hero";
import { initMulticam, initStaticCams } from "./multicam";
import { initServices } from "./services";
import { activateFirstSlate, createSlates } from "./slates";
import { createTimecodes } from "./timecode";
import { splitQuoteWords } from "./words";

// Η συμπεριφορά της αρχικής, μεταφορά του main.js + h34.js του prototype h34 (tag h34-final).
// Το coverflow των Έργων του h34.js δεν μεταφέρεται: στο h34-final δεν ενεργοποιείται ποτέ (δεν έχει .work-foot).

function startReduced(root: HTMLElement): Cleanup {
  // στατική, πλήρως αναγνώσιμη σελίδα: καμία κίνηση, τα timecodes μένουν 00:00:00:00
  activateFirstSlate(root);
  initStaticCams(root);
  const progress = initProgress(root);
  progress();
  return listen(window, "scroll", progress, { passive: true });
}

function startMotion(root: HTMLElement): Cleanup {
  root.classList.add("h27-motion");
  const cutQuery = matchMedia("(max-width:767px)");
  const hoverQuery = matchMedia("(hover:hover) and (pointer:fine)");
  const timecodes = createTimecodes();
  const slates = createSlates(root, hoverQuery);
  const cleanups = [
    initCues(root),
    initHeroReels(root, cutQuery),
    initScrollFrame({ root, quote: splitQuoteWords(root), slates, cutQuery }),
    initMulticam(root, timecodes),
    slates.stop,
    timecodes.stop,
  ];
  timecodes.register(root);
  return runAll(cleanups);
}

export function startSiteBehaviors(root: HTMLElement): Cleanup {
  const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return runAll([
    startBase(root, isReduced),
    initHeroSize(root),
    initServices(root),
    isReduced ? startReduced(root) : startMotion(root),
    () => root.classList.remove("js", "h27-motion"),
  ]);
}

// Σελίδα έργου: μόνο το main.js του h34 (μενού, κεφαλίδα, autoplay, εμφάνιση στο scroll).
export function startCaseBehaviors(root: HTMLElement): Cleanup {
  const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return runAll([startBase(root, isReduced), () => root.classList.remove("js")]);
}
