import type { Metadata, Viewport } from "next";

import { getSiteHome } from "@/modules/website";
import { HomePage } from "@/site/home-page";
import { SITE_THEME_COLOR } from "@/site/styles/theme-color";

const TITLE = "Devre Media · Video production στη Θεσσαλονίκη · the voice of amazing people";
const DESCRIPTION =
  "Reels, βίντεο, περιεχόμενο και διαφημίσεις για επιχειρήσεις, με ανθρώπους στο κέντρο. Devre Media, Καλαμαριά Θεσσαλονίκης.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  icons: { icon: [{ url: "/site/favicon-32.png", sizes: "32x32", type: "image/png" }], apple: "/site/favicon-180.png" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

export const viewport: Viewport = { themeColor: SITE_THEME_COLOR };

// Στατική αρχική· ξαναχτίζεται όταν αλλάζει το περιεχόμενο της Ιστοσελίδας (revalidatePath) ή το αργότερο σε 5′.
export const revalidate = 300;

export default async function Page() {
  return <HomePage home={await getSiteHome()} />;
}
