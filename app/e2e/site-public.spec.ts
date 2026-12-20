import { expect, test } from "@playwright/test";

// Το δημόσιο site (#291–#295) με το φανταστικό περιεχόμενο του e2e/seed.mjs: πλέγμα → case study → επόμενο έργο,
// 404 για ό,τι δεν δημοσιεύεται, και η φόρμα επικοινωνίας που γίνεται Ευκαιρία.

test("από το πλέγμα στο case study και στο επόμενο έργο", async ({ page }) => {
  await page.goto("/");
  await page.locator('.work-grid a[href="/work/e2e-proti"]').click();
  await expect(page).toHaveURL(/\/work\/e2e-proti$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Πρώτη Δοκιμή.");
  await expect(page.locator(".cs-hero")).toContainText("Γύρισμα");
  await expect(page.locator(".cs-hero")).toContainText("Ημερομηνία: εκκρεμεί");

  await page.locator('.next a[href="/work/e2e-defteri"]').first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Δεύτερη Δοκιμή.");
});

test("Δουλειά χωρίς Συναίνεση: ούτε στο πλέγμα ούτε σελίδα", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".work-grid")).not.toContainText("Κρυφή Δοκιμή");
  const response = await page.goto("/work/e2e-krifi");
  expect(response?.status()).toBe(404);
});

test("φόρμα επικοινωνίας: η υπηρεσία τσεκάρεται από τη λίστα και η υποβολή ευχαριστεί", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(Date.now() % 200) + 20}` });
  await page.goto("/");
  await page.locator('.svc-row[data-service="Corporate Videos"]').click();
  const form = page.locator("#contact form");
  await expect(form.getByLabel("Corporate Videos")).toBeChecked();

  const run = `${test.info().project.name}-${Date.now()}`;
  await form.locator('input[name="name"]').fill("Ελπίδα Φόρμα");
  await form.locator('input[name="company"]').fill(`Site Α.Ε. ${run}`);
  await form.locator('input[name="email"]').fill(`site.${run}@istoselida.example.gr`);
  await form.locator('textarea[name="msg"]').fill("Θέλουμε ένα βίντεο για το κατάστημα.");
  await form.locator('button[type="submit"]').click();
  await expect(page.locator("#contact").getByRole("status")).toContainText("Ευχαριστούμε!");
});

test("φόρμα επικοινωνίας: λάθος email δείχνει μήνυμα και κρατά τα πεδία", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(Date.now() % 200) + 21}` });
  await page.goto("/");
  const form = page.locator("#contact form");
  await form.locator('input[name="name"]').fill("Λάθος Email");
  await form.locator('input[name="email"]').fill("lathos@");
  await form.evaluate((element) => element.setAttribute("novalidate", ""));
  await form.locator('button[type="submit"]').click();
  await expect(form.getByRole("alert")).toBeVisible();
  await expect(page.locator('#contact input[name="name"]')).toHaveValue("Λάθος Email");
});

test("το «Είσοδος» της κεφαλίδας ανοίγει την Είσοδο του DMS", async ({ page }) => {
  await page.goto("/");
  const menu = page.locator(".menu-btn");
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("link", { name: "Είσοδος", exact: true }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});
