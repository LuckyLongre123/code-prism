import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { SITE_LINKS } from "@/lib/config/site-links";

export const metadata: Metadata = {
  title: "DMCA Policy",
  description:
    "Digital Millennium Copyright Act (DMCA) takedown and counter-notification procedures for CodePrism.",
  alternates: {
    canonical: "/legal/dmca",
  },
};

const DMCA_SECTIONS = [
  {
    heading: "1. Reporting Copyright Infringement",
    body: [
      "CodePrism respects the intellectual property rights of authors, educators, and open-source contributors. If you believe content hosted on CodePrism infringes a valid copyright under 17 U.S.C. § 512 (DMCA), you may submit a written takedown notice.",
    ],
  },
  {
    heading: "2. Required Information in a Takedown Notice",
    body: [
      "To process a notice promptly, include: (a) identification of the copyrighted work claimed to have been infringed, (b) the exact URL or location of the allegedly infringing material, (c) your contact details (full name, mailing address, telephone number, and email), (d) a good-faith belief statement, and (e) a statement under penalty of perjury plus your physical or electronic signature.",
    ],
  },
  {
    heading: "3. Counter-Notification Procedure",
    body: [
      "If material was removed or disabled due to mistake or misidentification, the affected party may submit a written counter-notification containing sufficient contact details, identification of the removed URL, and consent to applicable legal jurisdiction.",
    ],
  },
  {
    heading: "4. Designated Contact",
    body: [
      `Please transmit DMCA notices and counter-notifications to our designated agent via ${SITE_LINKS.supportEmail} with the subject line 'DMCA Notice'.`,
    ],
  },
];

export default function DmcaPolicyPage() {
  return (
    <LegalPageShell
      title="DMCA Policy"
      lastUpdated="2026-11-10"
      summary="Procedures for submitting copyright infringement takedown requests and counter-notifications on CodePrism."
      sections={DMCA_SECTIONS}
      activePath="/legal/dmca"
    />
  );
}
