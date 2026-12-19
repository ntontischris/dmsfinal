// Φτιάχνει τους φανταστικούς Χρήστες των τεστ σε τοπικό Supabase. Τρέχει μόνο στο CI, ποτέ σε πραγματική βάση.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey || !/127\.0\.0\.1|localhost/.test(url)) {
  console.error("seed: μόνο σε τοπικό Supabase (NEXT_PUBLIC_SUPABASE_URL στο 127.0.0.1)");
  process.exit(1);
}

export const PASSWORD = "e2e-password-123";
const USERS = [
  { email: "owner@example.com", name: "Γιώργος Ιδιοκτήτης", role: "Ιδιοκτήτης" },
  { email: "admin@example.com", name: "Δημήτρης Διαχείριση", role: "Διαχείριση" },
  { email: "sales@example.com", name: "Άννα Πωλήσεις", role: "Πωλήσεις" },
  { email: "nikos@example.com", name: "Νίκος Πωλήσεις", role: "Πωλήσεις" },
  { email: "production@example.com", name: "Ρένα Παραγωγή", role: "Παραγωγή" },
];

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

const { data: roles, error: rolesError } = await admin.from("roles").select("id, name").eq("kind", "team");
if (rolesError) throw rolesError;

const ids = {};
for (const user of USERS) {
  const { data, error } = await admin.auth.admin.createUser({ email: user.email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  ids[user.email] = data.user.id;
  const { error: memberError } = await admin.from("team_users").insert({ user_id: data.user.id, name: user.name, email: user.email });
  if (memberError) throw memberError;
  const roleId = roles.find((role) => role.name === user.role)?.id;
  const { error: roleError } = await admin.from("team_user_roles").insert({ user_id: data.user.id, role_id: roleId });
  if (roleError) throw roleError;
  console.log(`seed: ${user.email} → ${user.role}`);
}

// ───────────── Πωλήσεις: Πελάτες και Ευκαιρίες για το e2e/sales.spec.ts ─────────────
// Τα δύο projects του Playwright (desktop, mobile) μοιράζονται μία βάση, γι' αυτό κάθε όνομα και email έχει το όνομα του project.
// Σε αντίθεση με τους Χρήστες, οι Πελάτες μπαίνουν απευθείας με service role: δεν υπάρχει ακόμα άλλος τρόπος να γεννηθούν σε κατάσταση «κατειλημμένου».

const ANNA = ids["sales@example.com"];
const NIKOS = ids["nikos@example.com"];

async function codeId(table, code) {
  const { data, error } = await admin.from(table).select("id").eq("code", code).single();
  if (error) throw error;
  return data.id;
}

async function insertRow(table, values) {
  const { data, error } = await admin.from(table).insert(values).select("id").single();
  if (error) throw error;
  return data.id;
}

const stages = { new: await codeId("sales_stages", "new"), meeting: await codeId("sales_stages", "meeting") };
const phoneSource = await codeId("sales_sources", "phone");

// Πελάτης με τον Υπεύθυνό του και μία ανοιχτή Ευκαιρία. Η Πηγή «Τηλέφωνο» χρησιμοποιείται, άρα στις Ρυθμίσεις αποσύρεται, δεν σβήνεται.
async function seedClient({ name, email, contactName, phone = "", managerId, opportunity }) {
  const clientId = await insertRow("clients", {
    name,
    city: "Αθήνα",
    contact_name: contactName,
    contact_email: email,
    contact_phone: phone,
    manager_id: managerId,
  });
  await insertRow("opportunities", {
    client_id: clientId,
    manager_id: managerId,
    stage_id: stages[opportunity.stage],
    source_id: phoneSource,
    title: opportunity.title,
    next_step: opportunity.nextStep,
    next_step_due: opportunity.due,
  });
}

// Ευκαιρία από τη φόρμα της Ιστοσελίδας, με ουρά «Χωρίς υπεύθυνο» όσο τρέχει.
async function intake({ name, email, contactName, phone = "", title }) {
  const { error } = await admin.rpc("sales_intake_form", {
    p_client: { name, contact_name: contactName, contact_email: email, contact_phone: phone },
    p_title: title,
  });
  if (error) throw error;
}

async function setRouting(routing) {
  const { error } = await admin.from("sales_settings").update({ form_routing: routing, form_assignee_id: null }).eq("id", true);
  if (error) throw error;
}

for (const [P, n] of [["desktop", 1], ["mobile", 2]]) {
  await seedClient({
    name: `Κυψέλη Καφέ ${P}`,
    email: `kypseli.${P}@example.com`,
    contactName: "Μαρία Κυψελιώτου",
    managerId: ANNA,
    // Ξεχασμένη: η ημερομηνία του Επόμενου βήματος έχει περάσει.
    opportunity: { title: `Βίντεο εγκαινίων ${P}`, stage: "meeting", nextStep: "Ρώτα αν είδε την πρόταση", due: "2026-01-05" },
  });
  await seedClient({
    name: `Ταβέρνα Αρμύρα ${P}`,
    email: `armyra.${P}@example.com`,
    contactName: "Κώστας Αρμυράκης",
    managerId: NIKOS,
    opportunity: { title: `Νέο βίντεο εστιατορίου ${P}`, stage: "new", nextStep: "Κλείσε συνάντηση", due: "2099-01-01" },
  });
  // Στόχος του τεστ Αιτήματος πρόσβασης.
  await seedClient({
    name: `Γυμναστήριο Κίνηση ${P}`,
    email: `kinisi.${P}@example.com`,
    contactName: "Ελένη Κινητάκη",
    managerId: NIKOS,
    opportunity: { title: `Έξτρα reels ${P}`, stage: "new", nextStep: "Στείλε προσφορά", due: "2099-01-01" },
  });
  // Το τηλέφωνο το ξαναχρησιμοποιεί η φόρμα παρακάτω: έτσι γεννιέται το «Πιθανό διπλό».
  await seedClient({
    name: `Καφέ Αθηνά ${P}`,
    email: `athina.${P}@athina-cafe.example.gr`,
    contactName: "Αθηνά Παπαδοπούλου",
    phone: `231033300${n}`,
    managerId: NIKOS,
    opportunity: { title: `Social πακέτο Αθηνά ${P}`, stage: "new", nextStep: "Τηλεφώνημα γνωριμίας", due: "2099-01-01" },
  });

  await setRouting("queue");
  try {
    await intake({
      name: `Καφέ Αθήναιον ${P}`,
      email: `giannis.${P}@athinaion.example.gr`,
      contactName: "Γιάννης Αθηναίου",
      phone: `231033300${n}`,
      title: `Πακέτο social ${P}`,
    });
    await intake({
      name: `Φούρνος Σπόρος ${P}`,
      email: `niki.${P}@sporos.example.gr`,
      contactName: "Νίκη Σπόρου",
      title: `Βίντεο γνωριμίας ${P}`,
    });
  } finally {
    await setRouting("owner");
  }
  console.log(`seed: Πωλήσεις (${P})`);
}

// ───────────── Κατάλογος και Κόστος: Πακέτα, Υπηρεσίες και Κόστος ώρας για το e2e/catalogue.spec.ts ─────────────
// Οι πίνακες του Καταλόγου είναι κλειστοί στην εφαρμογή (μόνο RPC), αλλά όχι στο service role· τα RPC θέλουν συνδεδεμένο Χρήστη,
// γι' αυτό τα fixtures μπαίνουν απευθείας. Κάθε ενεργό στοιχείο έχει τιμή: το «Κατάλογος» του Ελέγχου ετοιμότητας είναι έτοιμο σε όλο το τρέξιμο.

async function insertPlain(table, values) {
  const { error } = await admin.from(table).insert(values);
  if (error) throw error;
}

const kindIds = {
  shoot: await codeId("provision_kinds", "shoot"),
  reel: await codeId("provision_kinds", "reel"),
  video: await codeId("provision_kinds", "video"),
};

// Ένα στοιχείο σε τέσσερις πίνακες: ονόματα, τιμή, ώρες και Άμεσο κόστος, Παροχές.
async function seedCatalogueItem({ item, price, hours, directCost = 0, directCostNote = "", provisions }) {
  const itemId = await insertRow("catalogue_items", item);
  await insertPlain("catalogue_item_amounts", { item_id: itemId, price });
  await insertPlain("catalogue_item_costs", {
    item_id: itemId,
    hours_shoot: hours[0],
    hours_edit: hours[1],
    direct_cost: directCost,
    direct_cost_note: directCostNote,
  });
  for (const [code, quantity] of provisions) {
    await insertPlain("catalogue_item_provisions", { item_id: itemId, kind_id: kindIds[code], quantity });
  }
}

for (const P of ["desktop", "mobile"]) {
  await seedCatalogueItem({
    item: { kind: "package", billing: "monthly", name: `Μηνιαία Παρουσία ${P}`, description: "Το βασικό μηνιαίο πακέτο social." },
    price: 1300,
    hours: [6, 14],
    provisions: [["shoot", 2], ["reel", 8]],
  });
  await seedCatalogueItem({
    item: { kind: "service", name: `Έξτρα reel ${P}`, unit: "ανά reel" },
    price: 150,
    hours: [1, 3],
    provisions: [["reel", 1]],
  });
  // Το στοιχείο που επεξεργάζεται ο Ιδιοκτήτης στο τεστ.
  await seedCatalogueItem({
    item: { kind: "package", billing: "one_off", name: `Εκδήλωση ${P}` },
    price: 400,
    hours: [4, 6],
    provisions: [["shoot", 1], ["video", 1]],
  });
  await seedCatalogueItem({
    item: { kind: "service", name: `Drone ${P}`, unit: "ανά ώρα" },
    price: 80,
    hours: [0, 0],
    directCost: 40,
    directCostNote: "ενοικίαση",
    provisions: [],
  });
  await seedCatalogueItem({
    item: { kind: "package", billing: "monthly", name: `Παλιό πακέτο ${P}`, retired_at: new Date().toISOString() },
    price: 500,
    hours: [0, 0],
    provisions: [["reel", 4]],
  });
  console.log(`seed: Κατάλογος (${P})`);
}

// Κόστος ώρας του τρέχοντος μήνα Αθήνας: 8.800 € ÷ 220 ώρες = 40,00 €. Οι πολλαπλασιαστές μένουν στα προεπιλεγμένα 1,3 / 1,6 / 2.
const currentMonth =
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Athens", year: "numeric", month: "2-digit" }).format(new Date()) + "-01";
await insertPlain("cost_months", { month: currentMonth, expenses_total: 8800, productive_hours: 220 });
console.log(`seed: Κόστος ώρας (${currentMonth})`);

// ───────────── Συμφωνίες: Πελάτες και Ευκαιρίες για το e2e/agreements.spec.ts ─────────────
// Οι πίνακες των Συμφωνιών είναι κλειστοί και τα RPC θέλουν συνδεδεμένο Χρήστη, άρα το seed βάζει μόνο Πελάτες και Ευκαιρίες·
// κάθε Συμφωνία των τεστ γράφεται από την οθόνη. Τα δύο projects μοιράζονται μία βάση, γι' αυτό κάθε όνομα έχει το όνομα του project.

const proposalStage = await codeId("sales_stages", "proposal");
const threeDaysAhead = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Athens" }).format(new Date(Date.now() + 3 * 24 * 3600 * 1000));

// Πελάτης με το κύριο πρόσωπό του και ανοιχτές Ευκαιρίες στο στάδιο «Πρόταση».
async function seedProposalClient({ name, email, contactName, managerId, titles }) {
  const clientId = await insertRow("clients", {
    name,
    city: "Αθήνα",
    contact_name: contactName,
    contact_email: email,
    contact_phone: "",
    manager_id: managerId,
  });
  for (const title of titles) {
    await insertRow("opportunities", {
      client_id: clientId,
      manager_id: managerId,
      stage_id: proposalStage,
      source_id: phoneSource,
      title,
      next_step: "Πρόταση",
      next_step_due: threeDaysAhead,
    });
  }
}

for (const P of ["desktop", "mobile"]) {
  await seedProposalClient({
    name: `Πελάτης Συμφωνιών ${P}`,
    email: `symfonies.${P}@pelatis.example.gr`,
    contactName: "Μαρία Συμφωνίου",
    managerId: ANNA,
    titles: ["Α", "Β", "Γ", "Δ"].map((letter) => `Πρόταση ${letter} ${P}`),
  });
  await seedProposalClient({
    name: `Πελάτης Νίκου ${P}`,
    email: `nikou.${P}@pelatis.example.gr`,
    contactName: "Νίκος Πελάτου",
    managerId: NIKOS,
    titles: [`Πρόταση Νίκου ${P}`],
  });
  // Πελάτης με μία Ευκαιρία για το e2e/filming.spec.ts: η Συμφωνία του τεστ υπογράφεται εκτός συστήματος από τον Ιδιοκτήτη.
  await seedProposalClient({
    name: `Πελάτης Γυρισμάτων ${P}`,
    email: `gyrismata.${P}@pelatis.example.gr`,
    contactName: "Ελένη Γυρισμάτων",
    managerId: ANNA,
    titles: [`Γυρίσματα ${P}`],
  });
  console.log(`seed: Συμφωνίες (${P})`);
}

// ───────────── Κρατήσεις: Πελάτης με Χρήστη πελάτη για το e2e/booking.spec.ts ─────────────
// Ο Χρήστης πελάτη μπαίνει με τον Ρόλο «Πλήρης» (έχει το c.book)· η Συμφωνία του τεστ υπογράφεται μέσα από τις οθόνες.
const { data: fullClientRole, error: fullRoleError } = await admin
  .from("roles").select("id").eq("name", "Πλήρης").eq("kind", "client").single();
if (fullRoleError) throw fullRoleError;

for (const P of ["desktop", "mobile"]) {
  const clientName = `Πελάτης Κρατήσεων ${P}`;
  await seedProposalClient({
    name: clientName,
    email: `kratiseis.${P}@pelatis.example.gr`,
    contactName: "Σοφία Κρατήσεων",
    managerId: ANNA,
    titles: [`Κρατήσεις ${P}`],
  });
  const { data: clientRow, error: clientError } = await admin.from("clients").select("id").eq("name", clientName).single();
  if (clientError) throw clientError;
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `client.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientRow.id, user_id: created.user.id, name: "Σοφία Κρατήσεων", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Κρατήσεις");

// ───────────── Παραδοτέα πελάτη: Πελάτης με Χρήστη πελάτη για το e2e/deliverables-client.spec.ts ─────────────
// Η Παραγωγή του Πελάτη βγαίνει από μια μηνιαία Συμφωνία που υπογράφεται μέσα από τις οθόνες του τεστ.
for (const P of ["desktop", "mobile"]) {
  const clientName = `Πελάτης Παραδοτέων ${P}`;
  await seedProposalClient({
    name: clientName,
    email: `paradota.${P}@pelatis.example.gr`,
    contactName: "Ελένη Παραδοτέων",
    managerId: ANNA,
    titles: [`Παραδοτέα ${P}`],
  });
  const { data: clientRow, error: clientError } = await admin.from("clients").select("id").eq("name", clientName).single();
  if (clientError) throw clientError;
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `deliv.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientRow.id, user_id: created.user.id, name: "Ελένη Παραδοτέων", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Παραδοτέα πελάτη");
// ───────────── Καρτέλα: Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/ledger.spec.ts ─────────────
for (const P of ["desktop", "mobile"]) {
  const clientId = await insertRow("clients", {
    name: `Πελάτης Καρτέλας ${P}`,
    city: "Αθήνα",
    contact_name: "Κατερίνα Καρτέλα",
    contact_email: `ledger-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ANNA,
  });
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `ledger.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientId, user_id: created.user.id, name: "Κατερίνα Καρτέλα", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Καρτέλα πελάτη");

// ───────────── Μηνύματα: Πελάτης για το e2e/messages.spec.ts ─────────────
// Χωρίς Χρήστη πελάτη (η όψη πελάτη έρχεται στο Jβ)· ο Ιδιοκτήτης γράφει σε κάθε Πελάτη.
for (const P of ["desktop", "mobile"]) {
  await insertRow("clients", {
    name: `Πελάτης Μηνυμάτων ${P}`,
    city: "Αθήνα",
    contact_name: "Μαρίνα Μηνύματα",
    contact_email: `messages-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ANNA,
  });
}
console.log("seed: Μηνύματα");

// ───────────── Συνομιλία πελάτη: Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/messages-client.spec.ts ─────────────
// Η Παραγωγή του Πελάτη (ετικέτα) βγαίνει από μηνιαία Συμφωνία που υπογράφεται μέσα από τις οθόνες του τεστ.
for (const P of ["desktop", "mobile"]) {
  const clientName = `Πελάτης Συνομιλίας ${P}`;
  await seedProposalClient({
    name: clientName,
    email: `synomilia.${P}@pelatis.example.gr`,
    contactName: "Δέσποινα Συνομιλίας",
    managerId: ANNA,
    titles: [`Συνομιλία ${P}`],
  });
  const { data: clientRow, error: clientError } = await admin.from("clients").select("id").eq("name", clientName).single();
  if (clientError) throw clientError;
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `chat.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientRow.id, user_id: created.user.id, name: "Δέσποινα Συνομιλίας", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Συνομιλία πελάτη");

// ───────────── Αιτήματα: Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/message-requests.spec.ts ─────────────
// Ξεχωριστός Πελάτης από της Συνομιλίας, ώστε οι δύο προδιαγραφές να μη μοιράζονται Συνομιλία. Υπεύθυνος η Άννα (Πωλήσεις).
for (const P of ["desktop", "mobile"]) {
  const clientName = `Πελάτης Αιτημάτων ${P}`;
  await seedProposalClient({
    name: clientName,
    email: `aitimata.${P}@pelatis.example.gr`,
    contactName: "Ελπίδα Αιτημάτων",
    managerId: ANNA,
    titles: [],
  });
  const { data: clientRow, error: clientError } = await admin.from("clients").select("id").eq("name", clientName).single();
  if (clientError) throw clientError;
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `requests.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientRow.id, user_id: created.user.id, name: "Ελπίδα Αιτημάτων", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Αιτήματα");

// ───────────── Ειδοποιήσεις: Πελάτης με Υπεύθυνο τον Ιδιοκτήτη και Χρήστη πελάτη «Πλήρης» για το e2e/notifications.spec.ts ─────────────
// Ο Υπεύθυνος είναι ο Ιδιοκτήτης, ώστε το νέο Μήνυμα του πελάτη να φτάσει στο δικό του καμπανάκι (αρχικός Αυτοματισμός).
for (const P of ["desktop", "mobile"]) {
  const clientId = await insertRow("clients", {
    name: `Πελάτης Ειδοποιήσεων ${P}`,
    city: "Αθήνα",
    contact_name: "Ιφιγένεια Ειδοποιήσεων",
    contact_email: `notify-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ids["owner@example.com"],
  });
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `notify.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientId, user_id: created.user.id, name: "Ιφιγένεια Ειδοποιήσεων", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Ειδοποιήσεις");

// ───────────── Ιστορικό αποστολών: Πελάτης με Υπεύθυνο τον Ιδιοκτήτη και Χρήστη πελάτη «Πλήρης» για το e2e/sends.spec.ts ─────────────
for (const P of ["desktop", "mobile"]) {
  const clientId = await insertRow("clients", {
    name: `Πελάτης Αποστολών ${P}`,
    city: "Αθήνα",
    contact_name: "Ελένη Αποστολών",
    contact_email: `sends-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ids["owner@example.com"],
  });
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `sends.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientId, user_id: created.user.id, name: "Ελένη Αποστολών", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Ιστορικό αποστολών");

// ───────────── Σήμερα πελάτη: Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/today-client.spec.ts ─────────────
for (const P of ["desktop", "mobile"]) {
  const clientId = await insertRow("clients", {
    name: `Πελάτης Σήμερα ${P}`,
    city: "Αθήνα",
    contact_name: "Ζωή Σήμερα",
    contact_email: `today-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ANNA,
  });
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `today.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientId, user_id: created.user.id, name: "Ζωή Σήμερα", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Σήμερα πελάτη");

// ───────────── Υπογραφή μέσα στην εφαρμογή (b11): Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/agreements-client-sign.spec.ts ─────────────
// Το email του Χρήστη είναι το email του κύριου προσώπου, άρα και του Υπογράφοντα της πρότασης.
for (const P of ["desktop", "mobile"]) {
  const clientName = `Πελάτης Υπογραφής ${P}`;
  const email = `insign.${P}@example.com`;
  await seedProposalClient({
    name: clientName,
    email,
    contactName: "Θεόδωρος Υπογραφής",
    managerId: ANNA,
    titles: [`Υπογραφή εντός ${P}`],
  });
  const { data: clientRow, error: clientError } = await admin.from("clients").select("id").eq("name", clientName).single();
  if (clientError) throw clientError;
  const { data: created, error: userError } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientRow.id, user_id: created.user.id, name: "Θεόδωρος Υπογραφής", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Υπογραφή μέσα στην εφαρμογή");

// ───────────── Γνώση: Πελάτης με Χρήστη πελάτη «Πλήρης» για το e2e/knowledge.spec.ts ─────────────
for (const P of ["desktop", "mobile"]) {
  const clientId = await insertRow("clients", {
    name: `Πελάτης Γνώσης ${P}`,
    city: "Αθήνα",
    contact_name: "Ιωάννα Γνώσης",
    contact_email: `knowledge-contact.${P}@pelatis.example.gr`,
    contact_phone: "",
    manager_id: ANNA,
  });
  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: `know.${P}@example.com`, password: PASSWORD, email_confirm: true,
  });
  if (userError) throw userError;
  await insertPlain("client_users", {
    client_id: clientId, user_id: created.user.id, name: "Ιωάννα Γνώσης", role_id: fullClientRole.id, is_current: true,
  });
}
console.log("seed: Γνώση");

// ───────────── Βοηθός: Συζήτηση Επισκέπτη με δύο ίδιες Αναπάντητες ανά project για το e2e/assistant-log.spec.ts ─────────────
// Οι Συζητήσεις γράφονται μόνο από τα RPC του server του Βοηθού (service role), όπως θα τις γράφει το Lγ. Ένα δημοσιευμένο
// στοιχείο Γνώσης ανά project, για το «Καλύφθηκε από…» (οι πίνακες της Γνώσης είναι ανοιχτοί μόνο στο service role).
async function rpcData(name, args) {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw error;
  return data;
}

const assistantSection = await insertRow("knowledge_sections", { name: "Βοηθός e2e", description: "", sort: 900 });
for (const P of ["desktop", "mobile"]) {
  const itemId = await insertRow("knowledge_items", {
    section_id: assistantSection,
    kind: "article",
    title: `Γάμοι και εκδηλώσεις ${P}`,
    summary: "Τι γυρίζουμε σε εκδηλώσεις.",
    body_md: "Γυρίζουμε εταιρικές εκδηλώσεις.",
    status: "published",
    published_at: new Date().toISOString(),
  });
  await insertPlain("knowledge_item_audience", { item_id: itemId, is_public: true });
  const question = `Κάνετε και γάμους ${P};`;
  const { id: conversation } = await rpcData("assistant_public_conversation_start", { p_language: "el" });
  for (let i = 0; i < 2; i += 1) {
    const { id: message } = await rpcData("assistant_public_message_append", {
      p_conversation: conversation, p_role: "user", p_content: question,
    });
    await rpcData("assistant_public_message_append", {
      p_conversation: conversation, p_role: "assistant", p_content: "Δεν ξέρω ακόμα· η ερώτηση πήγε στην ομάδα.",
      p_no_source: true,
    });
    await rpcData("assistant_public_unanswered_record", {
      p_conversation: conversation, p_message: message, p_question: question,
    });
  }
}
console.log("seed: Βοηθός");


// ───────────── Εξοπλισμός: ένα αντικείμενο ανά project για το e2e/equipment.spec.ts ─────────────
// Τα αντικείμενα μπαίνουν απευθείας με service role: το Πρότυπο της Παραγωγής δουλεύει πάνω σε αυτά.
async function nameId(table, name) {
  const { data, error } = await admin.from(table).select("id").eq("name", name).single();
  if (error) throw error;
  return data.id;
}

const cameraCategory = await nameId("equipment_categories", "Κάμερες");
for (const P of ["desktop", "mobile"]) {
  await insertRow("equipment_items", {
    category_id: cameraCategory,
    name: `Κάμερα ${P}`,
    code: "SN-A7-001",
    note: "Στο ντουλάπι του studio",
  });
}
console.log("seed: Εξοπλισμός");

// ───────────── Παραγωγές: μία Εσωτερική Παραγωγή ανά project για το e2e/productions.spec.ts ─────────────
// Η Εσωτερική δεν έχει Συμφωνία, άρα μπαίνει με service role. Υπεύθυνος ο Ιδιοκτήτης.
for (const P of ["desktop", "mobile"]) {
  const productionId = await insertRow("productions", { title: `Showreel ${P}`, owner_id: ids["owner@example.com"] });
  // Μέλος από την αρχή: κάθε τεστ στέκει μόνο του, χωρίς να βασίζεται σε άλλο τεστ.
  await insertPlain("production_members", { production_id: productionId, user_id: ids["production@example.com"] });
}
console.log("seed: Παραγωγές");

// ───────────── Αλλαγή κωδικού από το Προφίλ: ένας Χρήστης ανά project για το e2e/profile-password.spec.ts ─────────────
// Δικός του Χρήστης, ώστε η αλλαγή κωδικού να μην αγγίζει την είσοδο κανενός άλλου τεστ.
const productionRole = roles.find((role) => role.name === "Παραγωγή")?.id;
for (const P of ["desktop", "mobile"]) {
  const email = `password.${P}@example.com`;
  const { data: created, error: userError } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (userError) throw userError;
  await insertPlain("team_users", { user_id: created.user.id, name: `Κωδικός ${P}`, email });
  await insertPlain("team_user_roles", { user_id: created.user.id, role_id: productionRole });
}
console.log("seed: Αλλαγή κωδικού");

// ───────────── Ιστοσελίδα: φανταστικό περιεχόμενο για το e2e/site-public.spec.ts ─────────────
// Δύο δικές μας παραγωγές δημοσιευμένες (δεν θέλουν Συναίνεση) και μία Δουλειά πελάτη χωρίς Συναίνεση, κρυφή.
// Τα κλειδιά δείχνουν σε αρχεία που δεν υπάρχουν στο CI: μετράει η δομή, όχι οι εικόνες.
const siteImage = (n) => `img/00000000-0000-4000-8000-${String(n).padStart(12, "0")}.jpg`;
await insertPlain("website_sectors", {
  slug: "corporate-videos", name_el: "Corporate Videos", intro_el: "Ένας φανταστικός τομέας για τα τεστ, με όνομα από τις υπηρεσίες της φόρμας.",
  graphic: "motion", is_shown: true, sort_order: 1,
});
const siteWork = (n, values) => ({
  industry_el: "Δοκιμές", services_el: "Reels", card_image_key: siteImage(n), card_image_alt_el: "Δοκιμαστική κάρτα",
  // Όλες οι γραμμές με τις ίδιες στήλες: σε μαζική εισαγωγή το PostgREST δίνει null σε όσες λείπουν, όχι το default.
  is_featured: false, is_own_production: false, is_shown: false, deeds_el: null, shoot_el: null,
  sort_order: n, ...values,
});
await insertPlain("website_works", [
  siteWork(1, {
    slug: "e2e-proti", client_name: "Πρώτη Δοκιμή", is_own_production: true, is_featured: true, is_shown: true,
    lead_el: "Μια φανταστική ιστορία για τα τεστ.", cover_key: siteImage(11), cover_alt_el: "Δοκιμαστικό εξώφυλλο",
    deeds_el: ["Γύρισμα", "Μοντάζ"], shoot_el: "Ένα φανταστικό γύρισμα.",
  }),
  siteWork(2, {
    slug: "e2e-defteri", client_name: "Δεύτερη Δοκιμή", is_own_production: true, is_shown: true,
    lead_el: "Άλλη μία φανταστική ιστορία.", cover_key: siteImage(12), cover_alt_el: "Δεύτερο εξώφυλλο",
  }),
  siteWork(3, {
    slug: "e2e-krifi", client_name: "Κρυφή Δοκιμή", lead_el: "Δεν φαίνεται χωρίς Συναίνεση.",
    cover_key: siteImage(13), cover_alt_el: "Κρυφό εξώφυλλο",
  }),
]);
console.log("seed: Ιστοσελίδα");
