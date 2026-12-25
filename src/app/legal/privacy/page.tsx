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

const PRIVACY_PLAIN_ENGLISH = [
  "Your code executes 100% locally in a browser Web Worker, and editor drafts/progress stay in localStorage — never sent to our servers.",
  "Anonymous feature votes and optional Study Portal waitlist emails are stored in Upstash Redis; contact messages and launch emails route via Web3Forms to officialluckylongre@gmail.com.",
  "We run zero ad trackers or external font CDNs, never sell emails, and delete or export your email anytime on request.",
] as const;

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Local-First Code & Storage",
    body: [
      "CodePrism stores your editor drafts, solved problem progress, theme preference, and UI panel settings strictly inside your browser's localStorage. Any JavaScript or TypeScript code you execute runs locally in an isolated client-side Web Worker and is never uploaded to CodePrism servers.",
      "You can inspect or permanently erase all locally stored data at any time from the Settings page.",
    ],
  },
  {
    number: "02",
    heading: "Optional Emails & Feature Votes",
    body: [
      "When you optionally upvote upcoming Study Portal features or join the waitlist, anonymous vote totals and waitlist emails are stored securely in Upstash Redis (using a lightweight cookie/cooldown guard solely to prevent duplicate vote counts). Contact inquiries and waitlist launch notifications are delivered via Web3Forms to officialluckylongre@gmail.com.",
      "We never sell, rent, or share your email address with third-party advertisers, run behavioral ad trackers, or send unsolicited marketing spam.",
    ],
  },
  {
    number: "03",
    heading: "GDPR & Zero External Font Tracking",
    body: [
      "To safeguard user privacy under GDPR and equivalent regulations, CodePrism self-hosts typography assets through Next.js font optimization (`next/font/google`) rather than sending runtime font requests to external CDN hosts.",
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
      `You retain full rights to access, export, correct, or permanently delete any waitlist email or contact message you submitted. Email ${SITE_LINKS.supportEmail} anytime with your email address and we will complete deletion promptly.`,
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      lastUpdated="2026-12-25"
      summary="How CodePrism keeps code execution local-first and handles optional waitlist emails and feature votes transparently."
      plainEnglish={PRIVACY_PLAIN_ENGLISH}
      sections={PRIVACY_SECTIONS}
      activePath="/legal/privacy"
    />
  );
}
