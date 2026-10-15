import React from 'react';
import ReactMarkdown from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Rich Markdown renderer tailored for LeetCode-style problem descriptions.
 * - Renders inline code backticks as styled gray chips.
 * - Handles code blocks with monospace font and subtle borders.
 * - Formats images with clean borders, backgrounds, and auto-centering.
 * - Formats lists, links, paragraphs, and emphasis cleanly.
 */
export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose-custom text-xs sm:text-[14px] md:text-[15px] text-foreground/90 leading-relaxed ${className}`}>
      <ReactMarkdown
        components={{
          p: ({ children }) => (
            <p className="mb-2.5 sm:mb-3.5 leading-relaxed text-foreground/90 last:mb-0">
              {children}
            </p>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isCodeBlock = codeClassName?.includes('language-');

            if (!isCodeBlock) {
              return (
                <code
                  className="mx-0.5 inline-block rounded bg-panel-border/80 border border-border px-1.5 py-0.5 font-mono text-[11px] sm:text-xs md:text-[13.5px] font-medium text-foreground tracking-tight align-baseline select-text shadow-2xs break-all"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            return (
              <pre className="my-2.5 sm:my-3 overflow-x-auto rounded-lg border border-border bg-background p-2.5 sm:p-3.5 font-mono text-xs sm:text-[13.5px] text-foreground">
                <code className={codeClassName} {...props}>
                  {children}
                </code>
              </pre>
            );
          },
          img: ({ src, alt, ...props }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={alt || 'Problem Diagram'}
              className="my-3 max-w-full h-auto rounded-lg border border-border bg-background shadow-sm mx-auto block object-contain"
              {...props}
            />
          ),
          ul: ({ children }) => (
            <ul className="mb-3 list-disc pl-5 space-y-1.5 text-[15px] text-foreground/90 marker:text-muted">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 list-decimal pl-5 space-y-1.5 text-[15px] text-foreground/90 marker:text-muted">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed pl-0.5">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-foreground/95">{children}</em>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lc-blue hover:text-lc-blue-hover underline underline-offset-2 transition-colors font-medium"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-2 border-easy/60 pl-3.5 italic text-muted-fg bg-panel/50 py-1 rounded-r">
              {children}
            </blockquote>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
