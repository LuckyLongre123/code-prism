"use client";

import React from "react";
import Image from "next/image";
import parse, {
  DOMNode,
  Element,
  HTMLReactParserOptions,
  domToReact,
} from "html-react-parser";
import ReactMarkdown from "react-markdown";

const OPTIMIZABLE_IMAGE_HOSTS = new Set([
  "assets.leetcode.com",
  "s3-lc-upload.s3.amazonaws.com",
  "upload.wikimedia.org",
]);

function parsePixelDimension(raw?: string): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw.replace(/px$/i, "").trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function resolveImageDimensions(
  widthAttr?: string,
  heightAttr?: string,
  styleAttr?: string,
): { width: number; height: number } {
  const styleWidthMatch = styleAttr?.match(/width\s*:\s*(\d+)px/i);
  const styleHeightMatch = styleAttr?.match(/height\s*:\s*(\d+)px/i);
  const width =
    parsePixelDimension(widthAttr) ??
    parsePixelDimension(styleWidthMatch?.[1]) ??
    600;
  const height =
    parsePixelDimension(heightAttr) ??
    parsePixelDimension(styleHeightMatch?.[1]) ??
    360;
  return { width, height };
}

function shouldUnoptimizeImageSrc(src: string): boolean {
  if (src.startsWith("/")) return false;
  try {
    const parsed = new URL(src);
    return !OPTIMIZABLE_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return true;
  }
}

export interface ProblemDescriptionRendererProps {
  content: string;
  className?: string;
}

/**
 * Extracts plain text recursively from a DOM node.
 */
export function getNodeText(node: any): string {
  if (!node) return "";
  if (node.type === "text") return node.data || "";
  if (node.children && Array.isArray(node.children)) {
    return node.children.map(getNodeText).join("");
  }
  return "";
}

/**
 * Structured fields parsed from an Example pre/card block.
 */
export interface ParsedExample {
  title?: string;
  input: string;
  output: string;
  explanation?: string | null;
}

/**
 * Parses raw text inside an Example block into Input, Output, and Explanation components.
 */
export function parseExampleBlock(rawText: string): ParsedExample | null {
  const isExample = /Input:\s*/i.test(rawText) && /Output:\s*/i.test(rawText);
  if (!isExample) return null;

  // Optional embedded title (e.g. "Example 1:" or "Example 2:")
  let title: string | undefined = undefined;
  const titleMatch = rawText.match(/^\s*(Example\s*\d+:?)/i);
  if (titleMatch) {
    title = titleMatch[1].trim();
  }

  const inputMatch = rawText.match(/Input:\s*([\s\S]*?)(?=(?:Output:|$))/i);
  const outputMatch = rawText.match(
    /Output:\s*([\s\S]*?)(?=(?:Explanation:|$))/i,
  );
  const explMatch = rawText.match(/Explanation:\s*([\s\S]*)$/i);

  const input = inputMatch ? inputMatch[1].trim() : "";
  const output = outputMatch ? outputMatch[1].trim() : "";
  const explanation = explMatch ? explMatch[1].trim() : null;

  return {
    title,
    input,
    output,
    explanation,
  };
}

/**
 * Dynamic Problem Description Transformer
 *
 * Takes raw HTML (e.g. fetched from LeetCode DB) or Markdown and transforms it into
 * CodePrism's modern, dark-mode styling:
 * 1. Inline Code & Variables: Teal pill styling (`bg-zinc-800/50 text-teal-400 px-1.5 py-0.5 rounded-md font-mono text-[13px]`)
 * 2. Examples Formatting: Transforms Example pre blocks into distinct dark cards
 *    (`bg-zinc-900 border border-zinc-800 rounded-lg p-4 my-4`) with subtle gray labels and white mono values
 * 3. Images Handling: Enforces `max-w-full rounded-md mt-3` and container constraints to prevent layout breaks
 */
export function ProblemDescriptionRenderer({
  content,
  className = "",
}: ProblemDescriptionRendererProps) {
  if (!content) return null;

  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    const options: HTMLReactParserOptions = {
      replace(domNode: DOMNode) {
        if (!(domNode instanceof Element)) return;

        // 1. Inline Code & Variables: intercept <code> tags
        if (domNode.name === "code") {
          // If code is inside pre, let pre handle block rendering
          if (domNode.parent && (domNode.parent as Element).name === "pre") {
            return;
          }
          return (
            <code className="text-[var(--theme-diff-text)] font-mono text-[13px] sm:text-[13.5px] font-semibold break-all select-text">
              {domToReact(domNode.children as DOMNode[], options)}
            </code>
          );
        }

        // 2. Examples Formatting: detect Example blocks (Input/Output/Explanation)
        if (domNode.name === "pre") {
          const fullText = getNodeText(domNode);
          const parsed = parseExampleBlock(fullText);

          if (parsed) {
            return (
              <div className="bg-background dark:bg-zinc-900 border border-border dark:border-zinc-800 rounded-lg p-4 my-4 font-mono text-xs sm:text-[13.5px] space-y-2.5 shadow-sm select-text">
                {parsed.title && (
                  <div className="text-sm font-semibold text-foreground font-sans mb-1 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-diff-text)]" />
                    <span>{parsed.title}</span>
                  </div>
                )}
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-muted dark:text-zinc-400 font-sans select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                    Input:
                  </span>
                  <code className="text-foreground dark:text-zinc-100 font-mono text-xs sm:text-[13.5px] break-all">
                    {parsed.input}
                  </code>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-muted dark:text-zinc-400 font-sans select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                    Output:
                  </span>
                  <code className="text-foreground dark:text-zinc-100 font-mono text-xs sm:text-[13.5px] font-semibold break-all">
                    {parsed.output}
                  </code>
                </div>
                {parsed.explanation && (
                  <div className="flex items-baseline gap-2 pt-1 font-sans text-xs sm:text-[13.5px] leading-relaxed">
                    <span className="font-semibold text-muted dark:text-zinc-400 font-sans select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                      Explanation:
                    </span>
                    <div className="flex-1 text-foreground/85 dark:text-zinc-300 font-sans">
                      {parsed.explanation}
                    </div>
                  </div>
                )}
              </div>
            );
          }

          // Generic pre block fallback
          return (
            <pre className="my-3 overflow-x-auto rounded-lg border border-border dark:border-zinc-800 bg-background dark:bg-zinc-900/90 p-3.5 font-mono text-xs sm:text-[13.5px] text-foreground dark:text-zinc-200">
              {domToReact(domNode.children as DOMNode[], options)}
            </pre>
          );
        }

        // 3. Images Handling: max-w-full rounded-md mt-3 using next/image
        if (domNode.name === "img") {
          const src = domNode.attribs?.src?.trim();
          if (!src) return null;
          const alt =
            domNode.attribs?.alt?.trim() || "Algorithm problem illustration";
          const { width, height } = resolveImageDimensions(
            domNode.attribs?.width,
            domNode.attribs?.height,
            domNode.attribs?.style,
          );
          return (
            <Image
              src={src}
              alt={alt}
              width={width}
              height={height}
              sizes={`(max-width: 768px) 100vw, ${width}px`}
              unoptimized={shouldUnoptimizeImageSrc(src)}
              className="max-w-full rounded-md mt-3 border border-border dark:border-zinc-800/80 bg-background/60 dark:bg-zinc-950/40 shadow-sm mx-auto block object-contain"
              style={{ maxWidth: "100%", height: "auto" }}
            />
          );
        }

        // Prevent duplicate <h1> tags inside embedded HTML problem descriptions
        if (domNode.name === "h1") {
          return (
            <h2 className="text-base sm:text-lg font-bold text-foreground mt-6 mb-2">
              {domToReact(domNode.children as DOMNode[], options)}
            </h2>
          );
        }

        // Example section headers: <strong class="example">Example 1:</strong>
        if (
          domNode.name === "strong" &&
          (domNode.attribs?.class?.includes("example") ||
            /^Example\s+\d+:?/i.test(getNodeText(domNode).trim()))
        ) {
          return (
            <span className="inline-flex items-center gap-2 font-sans font-semibold text-foreground text-sm tracking-tight mt-5 mb-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-[var(--theme-diff-text)]" />
              <span>{domToReact(domNode.children as DOMNode[], options)}</span>
            </span>
          );
        }

        // Constraints header: <p><strong>Constraints:</strong></p>
        if (
          domNode.name === "p" &&
          /^Constraints:?$/i.test(getNodeText(domNode).trim())
        ) {
          return (
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted mt-8 mb-3">
              Constraints
            </h2>
          );
        }

        // Paragraph tags
        if (domNode.name === "p") {
          const text = getNodeText(domNode)
            .replace(/\u00a0/g, " ")
            .trim();
          // Empty paragraph spacing in LeetCode
          if (!text && (!domNode.children || domNode.children.length === 0)) {
            return <div className="h-1.5" />;
          }

          // If paragraph only contains a single example header, unwrap it
          if (
            domNode.children?.length === 1 &&
            domNode.children[0] instanceof Element &&
            ((domNode.children[0] as Element).attribs?.class?.includes(
              "example",
            ) ||
              /^Example\s+\d+:?/i.test(getNodeText(domNode.children[0]).trim()))
          ) {
            return domToReact(domNode.children as DOMNode[], options);
          }

          return (
            <p className="mb-3 leading-relaxed text-foreground/90 text-xs sm:text-[14px] md:text-[15px] last:mb-0">
              {domToReact(domNode.children as DOMNode[], options)}
            </p>
          );
        }

        // Lists (Constraints list)
        if (domNode.name === "ul") {
          return (
            <ul className="space-y-2 my-2.5 pl-0 list-none">
              {domToReact(domNode.children as DOMNode[], options)}
            </ul>
          );
        }

        if (domNode.name === "li") {
          return (
            <li className="flex items-start gap-2 text-foreground/90 text-xs sm:text-[14px] leading-relaxed">
              <span className="text-muted select-none mt-1 font-mono text-xs">
                •
              </span>
              <span className="flex-1">
                {domToReact(domNode.children as DOMNode[], options)}
              </span>
            </li>
          );
        }

        // Links
        if (domNode.name === "a") {
          return (
            <a
              href={domNode.attribs?.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--theme-diff-text)] hover:opacity-80 underline underline-offset-2 transition-colors font-medium"
            >
              {domToReact(domNode.children as DOMNode[], options)}
            </a>
          );
        }
      },
    };

    return (
      <div
        className={`codeprism-description-content text-foreground/90 leading-relaxed select-text ${className}`}
      >
        {parse(content, options)}
      </div>
    );
  }

  // Markdown Fallback
  return (
    <div
      className={`prose-custom text-xs sm:text-[14px] md:text-[15px] text-foreground/90 leading-relaxed select-text ${className}`}
    >
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <h2 className="text-base sm:text-lg font-bold text-foreground mt-6 mb-2">
              {children}
            </h2>
          ),
          p: ({ children }) => (
            <p className="mb-3 leading-relaxed text-foreground/90 last:mb-0">
              {children}
            </p>
          ),
          pre: ({ children }) => (
            <pre className="bg-background dark:bg-zinc-900 border border-border dark:border-zinc-800 rounded-lg p-4 my-4 overflow-x-auto font-mono text-xs sm:text-[13.5px] text-foreground dark:text-zinc-100 shadow-sm [&>code]:text-inherit [&>code]:font-normal [&>code]:break-normal">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isCodeBlock = codeClassName?.includes("language-");

            if (!isCodeBlock) {
              return (
                <code
                  className="text-[var(--theme-diff-text)] font-mono text-[13px] sm:text-[13.5px] font-semibold break-all select-text"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            return (
              <code className={codeClassName} {...props}>
                {children}
              </code>
            );
          },
          img: ({ src, alt }) => {
            if (typeof src !== "string" || !src.trim()) return null;
            const cleanSrc = src.trim();
            return (
              <Image
                src={cleanSrc}
                alt={alt?.trim() || "Algorithm problem diagram"}
                width={600}
                height={360}
                sizes="(max-width: 768px) 100vw, 600px"
                unoptimized={shouldUnoptimizeImageSrc(cleanSrc)}
                className="max-w-full rounded-md mt-3 border border-border dark:border-zinc-800/80 bg-background/60 dark:bg-zinc-950/40 shadow-sm mx-auto block object-contain"
                style={{ maxWidth: "100%", height: "auto" }}
              />
            );
          },
          ul: ({ children }) => (
            <ul className="space-y-2 my-2.5 pl-0 list-none">{children}</ul>
          ),
          li: ({ children }) => (
            <li className="flex items-start gap-2 text-foreground/90 text-xs sm:text-[14px] leading-relaxed">
              <span className="text-muted select-none mt-1 font-mono text-xs">
                •
              </span>
              <span className="flex-1">{children}</span>
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-foreground/95">{children}</em>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--theme-diff-text)] hover:opacity-80 underline underline-offset-2 transition-colors font-medium"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
