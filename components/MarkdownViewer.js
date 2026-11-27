'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Copy, Check, Terminal } from 'lucide-react';

/**
 * Normalizes LaTeX delimiters (\( ... \) and \[ ... \]) to $ ... $ and $$ ... $$
 * outside of fenced code blocks so remark-math and rehype-katex render all formulas seamlessly.
 */
function preprocessMath(content) {
  if (!content || typeof content !== 'string') return '';

  // Split by fenced code blocks so we don't mutate code snippets
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, idx) => {
      // Odd indices are fenced code blocks
      if (idx % 2 === 1) return part;

      let processed = part
        // Convert \[ ... \] to $$ ... $$
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
        // Convert \( ... \) to $ ... $
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);

      // Wrap standalone matrix / cases / aligned environments in $$ if not already delimited
      processed = processed.replace(
        /(?<!\$)\s*(\\begin\{(?:pmatrix|bmatrix|vmatrix|matrix|cases|aligned)\}[\s\S]*?\\end\{(?:pmatrix|bmatrix|vmatrix|matrix|cases|aligned)\})\s*(?!\$)/g,
        '\n$$\n$1\n$$\n'
      );

      return processed;
    })
    .join('');
}

/**
 * Code block component with language header and copy button
 */
function CodeBlock({ language, value }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-4 rounded-2xl bg-slate-900 dark:bg-[#080D19] text-sky-50 overflow-hidden shadow-sm border border-slate-800 dark:border-[#293750]">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 dark:bg-[#10192B] border-b border-slate-700/80 dark:border-[#293750]">
        <div className="flex items-center space-x-2">
          <Terminal className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300 dark:text-sky-200">
            {language || 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center space-x-1 text-[11px] font-semibold text-slate-300 dark:text-[#CBD5E1] hover:text-white bg-slate-700/60 dark:bg-[#172338] hover:bg-slate-700 dark:hover:bg-[#1F2E49] px-2.5 py-1 rounded-lg transition border border-transparent dark:border-[#293750]"
          title="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto font-mono text-xs leading-relaxed text-sky-50 dark:text-[#F1F5F9]">
        <pre className="whitespace-pre">{value}</pre>
      </div>
    </div>
  );
}

/**
 * Full-featured Markdown + GFM Tables + KaTeX Math renderer for AI answers.
 */
export default function MarkdownViewer({ content }) {
  if (!content) return null;

  const processedContent = preprocessMath(content);

  return (
    <div className="markdown-body space-y-1 text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        components={{
          h1: ({ children }) => (
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] mt-5 mb-2.5 pb-1 border-b border-slate-100 dark:border-[#293750]">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="text-base font-bold text-brand-900 dark:text-[#F8FAFC] mt-5 mb-2 pb-1 border-b border-sky-100 dark:border-[#293750]">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="text-sm font-bold text-slate-800 dark:text-[#F1F5F9] mt-4 mb-1.5 flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-sky-500 to-purpleBrand-600 mr-2 inline-block flex-shrink-0" />
              <span>{children}</span>
            </h4>
          ),
          h4: ({ children }) => (
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-[#CBD5E1] mt-3 mb-1">
              {children}
            </h5>
          ),
          p: ({ children }) => (
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed my-2">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-5 space-y-1.5 my-2.5 text-sm text-slate-700 dark:text-[#CBD5E1] marker:text-brand-500 dark:marker:text-sky-400">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-5 space-y-1.5 my-2.5 text-sm text-slate-700 dark:text-[#CBD5E1] marker:font-bold marker:text-brand-600 dark:marker:text-sky-400">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed pl-1">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900 dark:text-[#F8FAFC]">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700 dark:text-[#E2E8F0]">{children}</em>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-purpleBrand-400 dark:border-purple-500 bg-purpleBrand-50/40 dark:bg-[#172338]/80 pl-4 pr-3 py-2 my-3 rounded-r-xl text-slate-700 dark:text-[#CBD5E1] text-sm italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-slate-200 dark:border-[#293750]" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-2xl border border-slate-200 dark:border-[#293750] bg-white dark:bg-[#10192B] shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-gradient-to-r from-sky-50 to-purpleBrand-50/60 dark:from-[#172338] dark:to-[#172338] border-b border-slate-200 dark:border-[#293750] text-slate-800 dark:text-[#F8FAFC]">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-100 dark:divide-[#293750]">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-sky-50/40 dark:hover:bg-[#172338]/80 transition-colors even:bg-slate-50/40 dark:even:bg-[#111C30]/50">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-4 py-3 font-bold text-slate-800 dark:text-[#F8FAFC] border-r border-slate-200/70 dark:border-[#293750] last:border-r-0 tracking-wide">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-3 text-slate-700 dark:text-[#CBD5E1] border-r border-slate-100 dark:border-[#293750] last:border-r-0 align-top leading-relaxed">
              {children}
            </td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-600 dark:text-[#60A5FA] hover:text-brand-800 hover:dark:text-blue-300 underline underline-offset-2 font-medium"
            >
              {children}
            </a>
          ),
          code: ({ inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || '');
            const value = String(children).replace(/\n$/, '');
            const isBlock = !inline && (Boolean(match) || value.includes('\n'));

            if (isBlock) {
              return <CodeBlock language={match ? match[1] : ''} value={value} />;
            }

            return (
              <code
                className="bg-sky-50 dark:bg-[#111C30] text-purpleBrand-700 dark:text-[#C084FC] border border-sky-200/80 dark:border-[#293750] px-1.5 py-0.5 rounded-md text-xs font-mono font-medium"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => <>{children}</>,
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}
