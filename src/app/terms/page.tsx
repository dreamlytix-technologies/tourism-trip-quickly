import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
export const metadata: Metadata = { title: "Terms and conditions", alternates: { canonical: "/terms" } };
export default function Page() { return <LegalPage title="Terms and conditions" doc="terms-and-conditions" />; }
