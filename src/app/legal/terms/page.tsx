import React from "react";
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

const TERMS_SECTIONS: LegalSection[] = [
  {
    number: "01",
    heading: "Acceptance & Free Beta Access",
    body: [
      "CodePrism is a free visual debugger offered during public beta with no account or subscription required. By accessing or using CodePrism, you agree to these Terms of Service. If you do not agree, stop using the site.",
    ],
  },
  {
    number: "02",
    heading: "Your Code Stays Yours",
    body: [
      "You retain full ownership and intellectual property rights over any JavaScript or TypeScript code you write, test, or debug in CodePrism. Because execution happens locally inside your browser Web Worker, CodePrism claims no license or rights over your solutions or editor drafts.",
    ],
  },
  {
    number: "03",
    heading: "Permitted Use & Sandbox Fair Use",
    body: [
      <React.Fragment key="03-body">
        CodePrism enforces client-side safety caps (execution step limits and a
        2,000ms Web Worker timeout) so runaway loops do not freeze your browser
        tab. You agree not to flood, spam, or abuse shared forms and endpoints (
        <code className="font-mono text-[0.9em] text-foreground">/contact</code>
        , Study Portal voting, and waitlist signups), or attempt to disrupt
        platform infrastructure.
      </React.Fragment>,
    ],
  },
  {
    number: "04",
    heading: "Age Eligibility (COPPA Compliance)",
    body: [
      "CodePrism is intended for users who are at least 13 years of age (or the minimum legal age required to consent in your jurisdiction). Users under 13 may only use CodePrism with parental or guardian supervision where required by law.",
    ],
  },
  {
    number: "05",
    heading: "Intellectual Property & As-Is Beta Disclaimer",
    body: [
      <React.Fragment key="05-body">
        All CodePrism interface components, visualizers, and documentation
        remain the property of CodePrism. The service is provided on an as-is
        basis without warranties of any kind, and we are not liable for
        accidental loss of browser{" "}
        <code className="font-mono text-[0.9em] text-foreground">
          localStorage
        </code>{" "}
        drafts, temporary downtime, or interview outcomes.
      </React.Fragment>,
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      lastUpdated="2026-12-25"
      summary="Rules, code ownership, and fair use for CodePrism."
      sections={TERMS_SECTIONS}
      activePath="/legal/terms"
    />
  );
}
