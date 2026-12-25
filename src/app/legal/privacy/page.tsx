import React from "react";
import type { Metadata } from "next";
import { LegalPageShell, type LegalSection } from "@/components/legal/LegalPageShell";
import { SITE_LINKS } from "@/lib/config/site-links";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy detailing CodePrism's local-first browser storage, self-hosted GDPR-safe typography, and user data controls.",
  alternates: {
    canonical: "/legal/privacy",
  },
};

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Local-First Code & Storage",
    body: [
      <React.Fragment key="01-a">
        CodePrism saves your editor drafts, solved problem progress, theme
        preference, and UI panel settings locally in your browser{" "}
        <code className="font-mono text-[0.9em] text-foreground">
          localStorage
        </code>
        . All JavaScript and TypeScript code runs inside a client-side Web
        Worker and is never sent to CodePrism servers.
      </React.Fragment>,
      "You can inspect or erase all locally stored data at any time from the Settings page.",
    ],
  },
  {
    number: "02",
    heading: "Optional Emails & Feature Votes",
    body: [
      "If you vote on upcoming Study Portal features, CodePrism stores anonymous aggregate vote totals in Upstash Redis, sets two HTTP-only cookies for up to one year to prevent repeat votes from the same browser, and applies a 30-second in-memory IP cooldown on repeat vote requests.",
      `If you submit the optional Study Portal waitlist form, your normalized email address, selected feature preference, and timestamp are stored in Upstash Redis for deduplication, and newly registered signups trigger a notification via Web3Forms to ${SITE_LINKS.supportEmail}. Contact form submissions are also delivered via Web3Forms to ${SITE_LINKS.supportEmail}. We do not run behavioral ad trackers, sell data, or send marketing newsletters.`,
    ],
  },
  {
    number: "03",
    heading: "GDPR & Zero External Font Tracking",
    body: [
      "CodePrism self-hosts its fonts during the build rather than loading them from external font CDNs at runtime.",
    ],
  },
  {
    number: "04",
    heading: "Children's Privacy (COPPA)",
    body: [
      `CodePrism does not knowingly collect personal information from children under 13 years of age. If you believe a child under 13 has provided personal data without parental consent, please contact ${SITE_LINKS.supportEmail} for immediate deletion.`,
    ],
  },
  {
    number: "05",
    heading: "Your Rights & Data Deletion",
    body: [
      `You can request access, export, correction, or deletion of any waitlist email or contact inquiry you submitted by emailing ${SITE_LINKS.supportEmail}.`,
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      lastUpdated="2026-12-25"
      summary="What stays in your browser and what optional data we handle."
      sections={PRIVACY_SECTIONS}
      activePath="/legal/privacy"
    />
  );
}
