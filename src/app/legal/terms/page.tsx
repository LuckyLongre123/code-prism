import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service governing access to CodePrism interactive Data Structures & Algorithms visualizations and code execution sandboxes.",
  alternates: {
    canonical: "/legal/terms",
  },
};

const TERMS_SECTIONS = [
  {
    heading: "1. Acceptance of Terms",
    body: [
      "By accessing or using CodePrism, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any part of these terms, you must discontinue use of the platform.",
    ],
  },
  {
    heading: "2. Age Eligibility (COPPA Compliance)",
    body: [
      "CodePrism is intended for users who are at least 13 years of age (or the minimum legal age required to consent in your jurisdiction). Users under 13 may only use CodePrism under verified parental or guardian consent where applicable.",
    ],
  },
  {
    heading: "3. Permitted Educational Use & Execution Sandbox",
    body: [
      "CodePrism provides an isolated client-side Web Worker environment for visualizing algorithms and debugging data structures. You agree not to abuse, overload, reverse-engineer platform infrastructure, or attempt to circumvent sandbox limits.",
    ],
  },
  {
    heading: "4. Intellectual Property & Limitation of Liability",
    body: [
      "All platform interface components, visualizers, and documentation remain the property of CodePrism. CodePrism is provided 'as is' without warranties of any kind, and in no event shall CodePrism be liable for any indirect or consequential damages resulting from use of the service.",
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      lastUpdated="2026-11-10"
      summary="Rules, acceptable use standards, and eligibility guidelines for using CodePrism's interactive algorithm visualization and debugging platform."
      sections={TERMS_SECTIONS}
      activePath="/legal/terms"
    />
  );
}
