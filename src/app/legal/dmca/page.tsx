import React from "react";
import Link from "next/link";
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

const DMCA_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Reporting Copyright Infringement",
    body: [
      "CodePrism respects the intellectual property rights of authors, educators, and open-source contributors. If you believe material hosted on CodePrism infringes a valid copyright under 17 U.S.C. § 512 (DMCA), you may submit a written takedown notice.",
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
      <React.Fragment key="04-body">
        Send DMCA notices and counter-notifications to{" "}
        <a
          href={SITE_LINKS.supportMailto}
          className="font-mono text-[0.9em] text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          {SITE_LINKS.supportEmail}
        </a>{" "}
        with the subject line{" "}
        <span className="font-medium text-foreground">DMCA Notice</span>. For
        general non-copyright questions, use the{" "}
        <Link
          href="/contact"
          className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-xs"
        >
          Contact page
        </Link>
        .
      </React.Fragment>,
    ],
  },
];

export default function DmcaPolicyPage() {
  return (
    <LegalPageShell
      title="DMCA Policy"
      lastUpdated="2026-12-25"
      summary="How to send copyright takedown notices and counter-notifications."
      sections={DMCA_SECTIONS}
      activePath="/legal/dmca"
      showFooterContact={false}
    />
  );
}
