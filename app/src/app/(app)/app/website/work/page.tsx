import { SpacesWebsiteWork } from "@/modules/website";

export const metadata = { title: "Δουλειές και case studies" };

// Q2 Δουλειές: λίστα (φίλτρο ?status=), ή μία Δουλειά με ?item=<id> (ή new). Μόνο με «Διαχειρίζεται Ιστοσελίδα»·
// η βάση ελέγχει ξανά σε κάθε ανάγνωση και εγγραφή.
export default async function WebsiteWorkPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string; status?: string }>;
}) {
  const { item, status } = await searchParams;
  return <SpacesWebsiteWork item={item} status={status} />;
}
