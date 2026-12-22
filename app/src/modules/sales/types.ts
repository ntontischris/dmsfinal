// Τύποι του module «Πελάτες και Ευκαιρίες». Οι τιμές των λιστών (Στάδια, Πηγές…) είναι δεδομένα, όχι τύποι.

export type Outcome = "open" | "won" | "lost";
export type ActivityEvent = "created" | "stage_changed" | "assigned" | "lost" | "agreement";
export type FormRouting = "owner" | "person" | "queue";
export type DuplicateReason = "phone" | "email_domain" | "name";
export type ListName = "stages" | "sources" | "loss_reasons" | "activity_kinds";

export interface ListItem {
  id: string;
  code: string | null;
  label: string;
  sort: number;
  isSystem: boolean;
  isRetired: boolean;
  needsDetail?: boolean; // μόνο Πηγές: θέλει περιγραφή («Ποια πηγή;») στη Νέα Ευκαιρία
  probability?: number | null; // μόνο Στάδια: προεπιλεγμένη Πιθανότητα (%) των Ευκαιριών του Σταδίου
}
export interface SalesLists {
  stages: ListItem[];
  sources: ListItem[];
  lossReasons: ListItem[];
  activityKinds: ListItem[];
}

export interface ClientRow {
  id: string;
  name: string;
  city: string;
  managerId: string | null;
  managerName: string | null;
  canOpen: boolean;
  openOpportunities: number | null;
  isPossibleDuplicate: boolean;
  // Μόνο όταν ανοίγεις τον Πελάτη (αλλιώς null / ""): ξεχωρίζουν συνονόματους στις επιλογές Πελάτη.
  afm: string | null;
  contactEmail: string;
  // Όνομα και τηλέφωνο επαφής (στήλη «Επαφή» της λίστας)· "" όταν δεν ανοίγεις τον Πελάτη.
  contactName: string;
  contactPhone: string;
}
export interface ClientDetail {
  id: string;
  name: string;
  legalName: string;
  city: string;
  afm: string | null;
  address: string;
  filmingLocation: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  managerId: string | null;
  managerName: string | null;
  archivedAt: string | null;
  mergedIntoId: string | null;
  createdAt: string;
}
// «Υπενθύμισέ με»: προσωπική υπενθύμιση του χρήστη πάνω σε Πελάτη (μέρα YYYY-MM-DD + σημείωση).
export interface ClientReminder {
  id: string;
  remindOn: string;
  note: string;
}
export interface Opportunity {
  id: string;
  clientId: string;
  clientName: string | null;
  clientManagerId: string | null;
  title: string;
  stageId: string;
  sourceId: string;
  referredBy: string;
  managerId: string | null;
  managerName: string | null;
  outcome: Outcome;
  lossReasonId: string | null;
  nextStep: string;
  nextStepDue: string | null; // YYYY-MM-DD
  followsId: string | null;
  followsTitle: string | null;
  closedAt: string | null;
  createdAt: string;
}
export interface Pipeline {
  open: Opportunity[];
  closed: Opportunity[];
}

// Πρόβλεψη ανά ανοιχτή Ευκαιρία (sales_pipeline_rows). Αξία null χωρίς «Βλέπει ποσά» ή χωρίς εκτίμηση και πρόταση.
export interface ForecastRow {
  opportunityId: string;
  value: number | null;
  valueSource: "estimate" | "proposal" | null;
  probability: number; // 0–100
  probabilitySource: "opportunity" | "stage" | null;
  weighted: number | null;
  expectedClose: string | null; // YYYY-MM-DD
  isLate: boolean;
}
// Τα στοιχεία που γράφει ο Υπεύθυνος (B4): null = δεν γράφτηκε (η Αξία πέφτει στην πρόταση, η Πιθανότητα στο Στάδιο).
export interface OpportunityForecast {
  row: ForecastRow | null;
  estimate: number | null;
  probability: number | null;
  expectedClose: string | null;
}
// Το σύνολο της ανοιχτής πρόβλεψης (sales_pipeline_value): ποσά null χωρίς «Βλέπει ποσά».
export interface PipelineValue {
  hasAmounts: boolean;
  open: number;
  valued: number;
  total: number | null;
  weighted: number | null;
  thisMonth: { count: number; weighted: number | null };
  late: number;
}

export interface ActivityRow {
  id: string;
  opportunityId: string | null; // null = κατευθείαν στον Πελάτη
  opportunityTitle: string | null;
  occurredAt: string;
  createdAt: string; // η ώρα καταγραφής (από αυτήν μετράει το 24ωρο της διόρθωσης)
  isEdited: boolean;
  actorId: string | null;
  actorName: string | null;
  kindId: string | null;
  event: ActivityEvent | null;
  body: string;
  previousId: string | null;
  subjectId: string | null;
}
// Αντιστοίχιση id → όνομα για να γραφτούν οι αυτόματες Δραστηριότητες (απλά αντικείμενα: περνούν σε client components).
export interface ActivityLookups {
  stages: Readonly<Record<string, string>>;
  kinds: Readonly<Record<string, string>>;
  lossReasons: Readonly<Record<string, string>>;
  users: Readonly<Record<string, string>>;
}

export interface QueueItem {
  opportunityId: string;
  title: string;
  clientId: string;
  clientName: string;
  sourceId: string;
  createdAt: string;
  isNewClient: boolean;
  isPossibleDuplicate: boolean;
}
export interface AccessRequestRow {
  id: string;
  clientId: string;
  clientName: string;
  clientManagerName: string | null;
  requesterId: string;
  requesterName: string;
  topic: string;
  comment: string;
  sourceId: string;
  createdAt: string;
}
export interface AssignableUser {
  userId: string;
  name: string;
}

export interface DuplicateSide {
  id: string;
  name: string;
  legalName: string;
  afm: string | null;
  city: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  managerName: string | null;
  opportunities: number;
  agreements: readonly DuplicateAgreement[];
  productions: number;
  invoices: number;
  clientUsers: number;
}
// Συμφωνία μιας πλευράς στην προεπισκόπηση συγχώνευσης (χωρίς ποσά): τίτλος και «μηνιαία, ενεργή».
export interface DuplicateAgreement {
  title: string;
  label: string;
}
export interface DuplicatePair {
  flagId: string;
  reason: DuplicateReason;
  createdAt: string;
  candidate: DuplicateSide;
  existing: DuplicateSide;
}

export interface SalesSettings {
  formRouting: FormRouting;
  formAssigneeId: string | null;
  guideSectionId: string | null; // «Οδηγός πωλήσεων»: Ενότητα της Γνώσης
  updatedAt: string;
}
export interface GuideSection {
  id: string;
  name: string;
}
export type ListUsage = Readonly<Record<string, number>>; // κλειδί: id της τιμής

export interface SalesCaps {
  userId: string | null;
  canViewClients: boolean; // clients.view ή clients.manage
  canManage: boolean; // clients.manage
  manageScope: "all" | "mine" | null;
  canTransfer: boolean; // clients.transfer
  canMerge: boolean; // clients.merge
  canDelete: boolean; // clients.delete
  canManageSettings: boolean; // settings.manage
}
// Σβήνεται ο Πελάτης; deleteBlock = ο λόγος που δεν σβήνεται (κείμενο της βάσης), ή null.
export interface ClientDeleteState {
  canDelete: boolean;
  deleteBlock: string | null;
}
export type ClientAccess = "all" | "owner" | "granted";
export interface BoardColumn {
  stage: ListItem;
  cards: Opportunity[];
}
export interface PickerClient {
  id: string;
  name: string;
  isMine: boolean;
  managerName: string | null;
}

// Πλούσια λίστα Πελατών (B1): ό,τι δεν δίνει η sales_client_list, από τη sales_client_overview.
export type ClientStatus = "candidate" | "active" | "inactive";
export interface ClientProvision {
  kindId: string;
  unit: string;
  isShoot: boolean; // είδος που καταναλώνεται από Γυρίσματα
  given: number;
  carried: number;
  used: number;
  reserved: number; // Γυρίσματα κλεισμένα, όχι ακόμα γυρισμένα
}
export interface ClientOverview {
  clientId: string;
  status: ClientStatus;
  activeAgreements: number | null; // null = ο Χρήστης δεν βλέπει Συμφωνίες
  packageName: string | null;
  provisions: readonly ClientProvision[];
  nextFilming: string | null; // ISO
  balanceCents: number | null; // null = ο Χρήστης δεν βλέπει Οικονομικά
  lastContact: string | null; // ISO
  // Η τελευταία μέρα της ενεργής Συμφωνίας· χωρίς ενεργή, πότε έληξε η τελευταία (YYYY-MM-DD). null = καμία ή δεν βλέπεις.
  agreementEnds: string | null;
  // Το Επόμενο βήμα της ανοιχτής Ευκαιρίας με την πιο κοντινή προθεσμία· null = καμία ή δεν βλέπεις Ευκαιρίες.
  nextStep: { text: string; due: string } | null;
}
