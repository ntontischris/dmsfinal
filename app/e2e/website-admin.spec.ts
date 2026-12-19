import { expect, test, type Page } from "@playwright/test";

import { control } from "./catalogue-parts";
import { button, project, shot, signIn, tableRow } from "./sales-parts";

// Διαχείριση Ιστοσελίδας (Q1–Q4) από άκρη σε άκρη (#290): Τομέας και λογότυπο με Συναίνεση. Ο Ιδιοκτήτης έχει
// «Διαχειρίζεται Ιστοσελίδα». Σειριακά, χωρίς retries· τα δύο projects μοιράζονται μία βάση, γι' αυτό κάθε όνομα
// έχει το project. Καμία σταθερή ημερομηνία: η Συναίνεση παίρνει τη σημερινή, που προσυμπληρώνει η φόρμα.
test.describe.configure({ mode: "serial", retries: 0 });

const OWNER = "owner@example.com";
const SECTOR = (P: string) => `Τομέας δοκιμής ${P}`;
const LOGO = (P: string) => `Λογότυπο Παράδειγμα ${P}`;
const SHOWN = "Φαίνεται στην Ιστοσελίδα";

const shownSwitch = (page: Page, name: string) =>
  tableRow(page, name).getByRole("switch", { name: SHOWN });

// Η διαγραφή ζητά επιβεβαίωση· μετά τη διαγραφή η γραμμή φεύγει από τη λίστα.
async function deleteRow(page: Page, name: string): Promise<void> {
  const row = tableRow(page, name);
  await button(row, "Διαγραφή").click();
  await button(row, "Ναι, διαγραφή").click();
  await expect(row).toHaveCount(0);
}

test("ο Τομέας δημιουργείται κρυφός, ανάβει, σβήνει και διαγράφεται", async ({
  page,
}) => {
  const P = project();
  await signIn(page, OWNER);
  await page.goto("/app/website");
  await expect(page).toHaveURL(/\/app\/website\/sectors$/);

  await page.getByRole("link", { name: "+ Νέος Τομέας" }).click();
  const form = page.getByRole("form", { name: "Τομέας" });
  await control(form, "Όνομα (ελληνικά)").fill(SECTOR(P));
  await control(form, "Εισαγωγή (ελληνικά)").fill(
    "Βίντεο για μικρές επιχειρήσεις.",
  );
  await control(form, "Διεύθυνση (slug)").fill(`e2e-tomeas-${P}`);
  await button(form, "Δημιουργία (θα είναι κρυφή)").click();
  await expect(page).toHaveURL(/\?item=[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { level: 1, name: SECTOR(P) }),
  ).toBeVisible();

  await page.goto("/app/website/sectors");
  const toggle = shownSwitch(page, SECTOR(P));
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(toggle).toBeChecked();
  await shot(page, "website-sectors");

  await toggle.uncheck();
  await expect(toggle).not.toBeChecked();
  await deleteRow(page, SECTOR(P));
});

test("το λογότυπο ανάβει μόνο με Συναίνεση και σβήνει με την ανάκλησή της", async ({
  page,
}) => {
  const P = project();
  await signIn(page, OWNER);
  await page.goto("/app/website/logos?item=new");

  const form = page.getByRole("form", { name: "Λογότυπο" });
  await control(form, "Όνομα πελάτη").fill(LOGO(P));
  await button(form, "Δημιουργία (θα είναι κρυφή)").click();
  await expect(page).toHaveURL(/\?item=[0-9a-f-]{36}$/);

  const shown = page.getByRole("switch", { name: SHOWN });
  await expect(shown).toBeDisabled();
  await expect(
    page.getByText("Κλειδωμένο: λείπει Συναίνεση").first(),
  ).toBeVisible();

  const record = page.getByRole("form", { name: "Καταγραφή Συναίνεσης" });
  await control(record, "Πώς δόθηκε").fill("Γραπτά, με email στο γραφείο.");
  await button(record, "Καταγραφή Συναίνεσης").click();
  const history = page.getByRole("list", { name: "Ιστορικό Συναίνεσης" });
  await expect(history).toContainText("Δόθηκε");

  await expect(shown).toBeEnabled();
  await shown.check();
  await expect(shown).toBeChecked();

  await button(page, "Ανάκληση").click();
  const revoke = page.getByRole("form", { name: "Ανάκληση Συναίνεσης" });
  await control(revoke, "Πώς ανακλήθηκε").fill("Τηλεφωνικά.");
  await button(revoke, "Ανάκληση τώρα").click();
  await expect(history).toContainText("Ανακλήθηκε");
  await expect(shown).not.toBeChecked();
  await expect(shown).toBeDisabled();

  await page.goto("/app/website/logos");
  await deleteRow(page, LOGO(P));
});
