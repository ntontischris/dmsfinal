import { expect, test } from "@playwright/test";

// Η αρχική της Ιστοσελίδας (#289): ο σκελετός του h34 στέκεται χωρίς σφάλματα σε όλα τα πλάτη.
// Οι φωτογραφίες και τα βίντεο έρχονται από το Storage και στο CI δεν υπάρχουν, γι' αυτό μετράμε μόνο σφάλματα κώδικα.
const SECTIONS = [
  "#top",
  "#showreel",
  "#work",
  ".clients",
  "#services",
  "#podcast",
  "#process",
  "#team",
  "#contact",
];
const WIDTHS = [1440, 1200, 768, 390];

for (const width of WIDTHS) {
  test(`η αρχική στα ${width}px: όλες οι ενότητες, χωρίς οριζόντια κύλιση και σφάλματα`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    await page.goto("/");

    await expect(page.locator(".dm-site")).toHaveClass(/\bjs\b/);
    for (const id of SECTIONS) await expect(page.locator(id)).toBeAttached();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await page.screenshot({
      path: `e2e-results/screens/site-${width}-${test.info().project.name}.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });
}

test("μειωμένη κίνηση: το περιεχόμενο φαίνεται χωρίς κίνηση", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".dm-site")).not.toHaveClass(/h27-motion/);
  await expect(page.locator("#contact h2")).toBeVisible();
});
