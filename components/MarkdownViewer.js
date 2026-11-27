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
    <div className="my-4 rounded-2xl bg-slate-900 text-sky-50 overflow-hidden shadow-sm border border-slate-800">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700/80">
        <div className="flex items-center space-x-2">
          <Terminal className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300">
            {language || 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center space-x-1 text-[11px] font-semibold text-slate-300 hover:text-white bg-slate-700/60 hover:bg-slate-700 px-2.5 py-1 rounded-lg transition"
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
      <div className="p-4 overflow-x-auto font-mono text-xs leading-relaxed">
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
    <div className="markdown-body space-y-1 text-slate-700 leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        components={{
          h1: ({ children }) => (
            <h2 className="text-lg font-extrabold text-slate-900 mt-5 mb-2.5 pb-1 border-b border-slate-100">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="text-base font-bold text-brand-900 mt-5 mb-2 pb-1 border-b border-sky-100">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="text-sm font-bold text-slate-800 mt-4 mb-1.5 flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-sky-500 to-purpleBrand-600 mr-2 inline-block flex-shrink-0" />
              <span>{children}</span>
            </h4>
          ),
          h4: ({ children }) => (
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-700 mt-3 mb-1">
              {children}
            </h5>
          ),
          p: ({ children }) => (
            <p className="text-sm text-slate-700 leading-relaxed my-2">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-5 space-y-1.5 my-2.5 text-sm text-slate-700 marker:text-brand-500">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-5 space-y-1.5 my-2.5 text-sm text-slate-700 marker:font-bold marker:text-brand-600">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed pl-1">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700">{children}</em>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-purpleBrand-400 bg-purpleBrand-50/40 pl-4 pr-3 py-2 my-3 rounded-r-xl text-slate-700 text-sm italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-slate-200" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-gradient-to-r from-sky-50 to-purpleBrand-50/60 border-b border-slate-200 text-slate-800">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-100">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-sky-50/40 transition-colors even:bg-slate-50/40">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-4 py-3 font-bold text-slate-800 border-r border-slate-200/70 last:border-r-0 tracking-wide">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-3 text-slate-700 border-r border-slate-100 last:border-r-0 align-top leading-relaxed">
              {children}
            </td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-600 hover:text-brand-800 underline underline-offset-2 font-medium"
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
                className="bg-sky-50 text-purpleBrand-700 border border-sky-200/80 px-1.5 py-0.5 rounded-md text-xs font-mono font-medium"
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
