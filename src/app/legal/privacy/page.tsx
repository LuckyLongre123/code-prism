import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { SITE_LINKS } from "@/lib/config/site-links";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy detailing CodePrism's local-first browser storage, self-hosted GDPR-safe typography, and user data controls.",
  alternates: {
    canonical: "/legal/privacy",
  },
};

const PRIVACY_SECTIONS = [
  {
    heading: "1. Local-First Data Storage",
    body: [
      "CodePrism stores your editor drafts, solved problem progress, theme settings, and UI preferences locally in your browser's storage (localStorage). Algorithm code you execute inside the debugger runs client-side in a sandboxed Web Worker.",
      "You can inspect or permanently erase all locally stored data at any time from the Settings page.",
    ],
  },
  {
    heading: "2. GDPR & Zero External Font Tracking",
    body: [
      "To safeguard user privacy under GDPR and equivalent data protection regulations, CodePrism self-hosts typography assets through Next.js font optimization (`next/font/google`) rather than sending runtime font requests to external CDN hosts.",
    ],
  },
  {
    heading: "3. Children's Privacy (COPPA)",
    body: [
      `CodePrism does not knowingly collect personal information from children under 13 years of age. If you believe a child under 13 has provided personal data without parental consent, please contact ${SITE_LINKS.supportEmail} for immediate deletion.`,
    ],
  },
  {
    heading: "4. Your Rights & Contact",
    body: [
      "Where personal contact data is voluntarily submitted (such as through direct support requests), you retain the right to request access, correction, or erasure in accordance with applicable privacy laws.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      lastUpdated="2026-11-10"
      summary="How CodePrism minimizes data collection, self-hosts assets for GDPR compliance, and empowers users with local data controls."
      sections={PRIVACY_SECTIONS}
      activePath="/legal/privacy"
    />
  );
}
