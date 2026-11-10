"use client";

import React from "react";
import { ProblemDescriptionRenderer } from "./ProblemDescriptionRenderer";

export interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Rich Content Renderer tailored for LeetCode-style problem descriptions.
 * Uses ProblemDescriptionRenderer to transform raw HTML and Markdown into
 * CodePrism dark-mode pill code, example cards, and responsive images.
 */
export function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps) {
  return <ProblemDescriptionRenderer content={content} className={className} />;
}

export { ProblemDescriptionRenderer };
