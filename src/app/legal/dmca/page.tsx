import type { Metadata } from "next";
import { LegalPageShell, type LegalSection } from "@/components/legal/LegalPageShell";
import { SITE_LINKS } from "@/lib/config/site-links";

export const metadata: Metadata = {
  title: "DMCA Policy",
  description:
    "Digital Millennium Copyright Act (DMCA) takedown and counter-notification procedures for CodePrism.",
  alternates: {
    canonical: "/legal/dmca",
  },
};

const DMCA_PLAIN_ENGLISH = [
  "CodePrism respects copyright owners and handles valid DMCA requests promptly.",
  "Every takedown notice needs the 5 statutory details listed below so we can act accurately.",
  "Email notices or counter-notifications directly to officialluckylongre@gmail.com with 'DMCA Notice' in the subject.",
] as const;

const DMCA_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Reporting Copyright Infringement",
    body: [
      "CodePrism respects the intellectual property rights of authors, educators, and open-source contributors across educational problem statements, examples, and documentation. If you believe content hosted on CodePrism infringes a valid copyright under 17 U.S.C. § 512 (DMCA), you may submit a written takedown notice.",
    ],
  },
  {
    number: "02",
    heading: "What to Include in a Takedown Notice",
    body: [
      "To process your notice without delay, please include all five statutory items required under 17 U.S.C. § 512(c)(3):",
    ],
    bullets: [
      "Identification of the copyrighted work claimed to have been infringed.",
      "The exact URL or location of the allegedly infringing material on CodePrism.",
      "Your contact information (full name, mailing address, telephone number, and email address).",
      "A statement that you have a good-faith belief the disputed use is not authorized by the copyright owner, its agent, or the law.",
      "A statement under penalty of perjury that the information is accurate and you are authorized to act for the owner, accompanied by your physical or electronic signature.",
    ],
  },
  {
    number: "03",
    heading: "Counter-Notification Procedure",
    body: [
      "If material was removed or disabled due to mistake or misidentification, the affected party may submit a written counter-notification containing sufficient contact details, identification of the removed URL, a good-faith statement under penalty of perjury, and consent to applicable legal jurisdiction.",
    ],
  },
  {
    number: "04",
    heading: "Designated Agent Contact",
    body: [
      `Please transmit DMCA takedown notices and counter-notifications to our designated agent at ${SITE_LINKS.supportEmail} with the subject line 'DMCA Notice'.`,
    ],
  },
];

export default function DmcaPolicyPage() {
  return (
    <LegalPageShell
      title="DMCA Policy"
      lastUpdated="2026-12-25"
      summary="How copyright owners can submit DMCA takedown notices and counter-notifications on CodePrism."
      plainEnglish={DMCA_PLAIN_ENGLISH}
      sections={DMCA_SECTIONS}
      activePath="/legal/dmca"
    />
  );
}
