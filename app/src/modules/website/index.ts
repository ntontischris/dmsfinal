// Module «Ιστοσελίδα» (Qα, #290): το περιεχόμενο της Ιστοσελίδας στο DMS (ADR 0013). Δημόσια ανάγνωση για το (site),
// Διαχείριση (Τομείς, Δουλειές, λογότυπα, Ομάδα, Συναίνεση δημοσίευσης) για τις οθόνες που έρχονται.
export type {
  ConsentAction,
  ConsentEntry,
  ConsentState,
  ConsentSubject,
  ManagedLogo,
  ManagedPerson,
  ManagedSector,
  ManagedWork,
  ManagedWorkMedia,
  SiteGalleryImage,
  SiteGraphic,
  SiteHome,
  SiteLogo,
  SitePerson,
  SiteReel,
  SiteSector,
  SiteWork,
  SiteWorkCard,
  SiteWorkMedia,
  UploadPurpose,
  UploadTicket,
  WebsiteEntryKind,
  WebsiteManage,
  WebsiteResult,
} from "./types";
export { emptySiteHome, siteMediaUrl } from "./helpers";
export { getSiteHome, getSiteWork, getSiteWorkSlugs } from "./queries-public";
export { getWebsiteManage } from "./queries";
export {
  saveLogo,
  saveSector,
  saveTeamCard,
  saveWork,
  setWorkMedia,
} from "./actions-content";
export {
  deleteEntry,
  getConsentAttachmentLink,
  moveEntry,
  recordConsent,
  requestSiteUpload,
  setShown,
} from "./actions-entries";
// Οι οθόνες Διαχείρισης Q1–Q4 στη νέα εμφάνιση.
export { SpacesWebsiteSectors } from "./spaces/q1-screen";
export { SpacesWebsiteWork } from "./spaces/q2-screen";
export { SpacesWebsiteLogos } from "./spaces/q3-screen";
export { SpacesWebsiteTeam } from "./spaces/q4-screen";
