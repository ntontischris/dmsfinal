import { SpacesWebsiteLogos } from "@/modules/website";

export const metadata = { title: "Λογότυπα πελατών" };

// Q3 Λογότυπα: λίστα, ή ένα λογότυπο με ?item=<id> (ή new). Μόνο με «Διαχειρίζεται Ιστοσελίδα»· η βάση ελέγχει ξανά σε κάθε ανάγνωση και εγγραφή.
export default async function WebsiteSectionPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  return <SpacesWebsiteLogos item={(await searchParams).item} />;
}
