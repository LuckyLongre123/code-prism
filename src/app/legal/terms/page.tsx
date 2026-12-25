import type { Metadata } from "next";
import { LegalPageShell, type LegalSection } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service governing access to CodePrism interactive Data Structures & Algorithms visualizations and code execution sandboxes.",
  alternates: {
    canonical: "/legal/terms",
  },
};

const TERMS_PLAIN_ENGLISH = [
  "CodePrism is free during beta and requires no account to write, run, or debug algorithms.",
  "You keep 100% ownership of all code, drafts, and solutions you write inside the editor.",
  "Use the browser sandbox and APIs fairly — no automated spam on voting, waitlist, or contact forms.",
] as const;

const TERMS_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Acceptance & Free Beta Access",
    body: [
      "CodePrism is a free, educational visual debugger currently offered in public beta with no login or paid subscription required. By accessing or using CodePrism, you agree to these Terms of Service and applicable laws. If you do not agree, please discontinue use of the site.",
    ],
  },
  {
    number: "02",
    heading: "Your Code Stays Yours",
    body: [
      "You retain full ownership and intellectual property rights to any JavaScript or TypeScript code you write, test, or debug in CodePrism. Because execution happens locally inside your browser Web Worker, CodePrism does not claim any license or rights over your submitted solutions or editor drafts.",
    ],
  },
  {
    number: "03",
    heading: "Permitted Use & Sandbox/API Fair Use",
    body: [
      "CodePrism enforces client-side safety limits (such as step caps and Web Worker timeout guards) to protect your browser tab, alongside rate limits on shared endpoints (/contact, Study Portal voting, and waitlist signups). You agree not to abuse, flood, or spam these endpoints, or attempt to bypass sandbox safeguards or scrape platform infrastructure.",
    ],
  },
  {
    number: "04",
    heading: "Age Eligibility (COPPA Compliance)",
    body: [
      "CodePrism is intended for users who are at least 13 years of age (or the minimum legal age required to consent in your jurisdiction). Users under 13 may only access CodePrism under verified parental or guardian supervision where required by law.",
    ],
  },
  {
    number: "05",
    heading: "Intellectual Property & As-Is Beta Disclaimer",
    body: [
      "All CodePrism interface design, visualizer components, and documentation belong to CodePrism. CodePrism is provided 'as is' without warranties of any kind. We are not liable for accidental loss of browser localStorage drafts, temporary service interruptions, or interview outcomes.",
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      lastUpdated="2026-12-25"
      summary="Clear rules, ownership guarantees, and fair-use boundaries for CodePrism's browser-based visual DSA platform."
      plainEnglish={TERMS_PLAIN_ENGLISH}
      sections={TERMS_SECTIONS}
      activePath="/legal/terms"
    />
  );
}
