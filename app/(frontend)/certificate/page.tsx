import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CertificateFormClient from "./CertificateFormClient";

export const metadata: Metadata = {
  title: "Claim Activity Points | Catalyst",
  description: "Request an activity point certificate based on your µLearn karma and rank.",
  alternates: {
    canonical: "/certificate",
  },
  // Admin-only for now; keep it out of search results.
  robots: { index: false, follow: false },
};

export default async function CertificatePage() {
  // Admin-only for now: require a signed-in Supabase (admin) session.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  return <CertificateFormClient />;
}
